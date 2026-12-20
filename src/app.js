(function () {
  "use strict";

  const { calculate, validate, outlook, round } = window.GradeCalc;
  const STORAGE_KEY = "gradecalc:v1";

  const EXAMPLE = {
    categories: [
      { name: "Homework", weight: 20, earned: 172, possible: 190, hasFinal: false },
      { name: "Quizzes", weight: 15, earned: 41, possible: 50, hasFinal: false },
      { name: "Midterms", weight: 35, earned: 151, possible: 200, hasFinal: false },
      { name: "Final exam", weight: 30, earned: 0, possible: 0, hasFinal: true },
    ],
    finalPoints: 150,
    target: 85,
  };

  const CUTOFFS = [
    ["A", 90],
    ["B", 80],
    ["C", 70],
    ["D", 60],
  ];

  const rowsEl = document.getElementById("cat-rows");
  const template = document.getElementById("row-template");
  const finalPointsEl = document.getElementById("final-points");
  const targetEl = document.getElementById("target");
  const resultEl = document.getElementById("result");
  const weightTotalEl = document.getElementById("weight-total");

  // ---------- state <-> DOM ----------

  function addRow(cat = { name: "", weight: "", earned: "", possible: "", hasFinal: false }) {
    const row = template.content.firstElementChild.cloneNode(true);
    row.querySelector(".name").value = cat.name;
    row.querySelector(".weight").value = cat.weight;
    row.querySelector(".earned").value = cat.earned;
    row.querySelector(".possible").value = cat.possible;
    row.querySelector(".has-final").checked = cat.hasFinal;
    row.querySelector(".remove").addEventListener("click", () => {
      row.remove();
      update();
    });
    rowsEl.appendChild(row);
    return row;
  }

  const num = (el) => (el.value.trim() === "" ? NaN : Number(el.value));

  function readState() {
    return {
      categories: [...rowsEl.rows].map((row) => ({
        name: row.querySelector(".name").value.trim(),
        weight: num(row.querySelector(".weight")),
        earned: num(row.querySelector(".earned")),
        possible: num(row.querySelector(".possible")),
        hasFinal: row.querySelector(".has-final").checked,
      })),
      finalPoints: num(finalPointsEl),
      target: num(targetEl),
    };
  }

  function load(state) {
    rowsEl.replaceChildren();
    state.categories.forEach((c) => addRow(c));
    finalPointsEl.value = state.finalPoints;
    targetEl.value = state.target;
    update();
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable (private mode etc.): not essential */
    }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.categories)) return saved;
    } catch {
      /* fall through */
    }
    return EXAMPLE;
  }

  // ---------- rendering ----------

  const fmt = (n) => round(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

  function renderWeightTotal(categories) {
    const total = categories.reduce((s, c) => s + (Number.isFinite(c.weight) ? c.weight : 0), 0);
    const ok = Math.abs(total - 100) <= 0.01;
    weightTotalEl.textContent = `Total weight: ${fmt(total)}%`;
    weightTotalEl.className = `pill ${ok ? "pill-good" : "pill-warn"}`;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function verdict(needed, finalPoints, target) {
    switch (outlook(needed, finalPoints)) {
      case "locked":
        return { cls: "good", text: `You've locked in ${fmt(target)}% even with a 0 on the final.` };
      case "impossible":
        return {
          cls: "bad",
          text: `Not reachable. You'd need ${fmt(needed - finalPoints)} more points than the final is worth.`,
        };
      default:
        return { cls: "ok", text: `That's ${fmt((needed / finalPoints) * 100)}% on the final.` };
    }
  }

  function renderErrors(errors) {
    resultEl.replaceChildren(el("h2", null, "Almost there"));
    const list = el("ul", "errors");
    errors.forEach((e) => list.appendChild(el("li", null, e)));
    resultEl.appendChild(list);
  }

  function renderResult(r, target) {
    resultEl.replaceChildren();

    if (Number.isFinite(target)) {
      const needed = r.needFor(target);
      const v = verdict(needed, r.finalPoints, target);
      const big = el("p", `headline ${v.cls}`);
      if (v.cls === "ok") {
        big.append(
          "You need ",
          el("strong", null, `${fmt(needed)} / ${fmt(r.finalPoints)}`),
          ` on the final to get ${fmt(target)}%.`
        );
      } else {
        big.textContent = v.cls === "good" ? "You're safe." : `${fmt(target)}% is out of reach.`;
      }
      resultEl.append(big, el("p", `sub ${v.cls}`, v.text));
    } else {
      resultEl.append(el("p", "headline", "Enter the grade you want to see what you need."));
    }

    const stats = el("dl", "stats");
    const stat = (label, value) => {
      const wrap = el("div");
      wrap.append(el("dt", null, label), el("dd", null, value));
      stats.appendChild(wrap);
    };
    if (r.current != null) stat("Current grade (graded work)", `${fmt(r.current)}%`);
    stat("If you get 0 on the final", `${fmt(r.min)}%`);
    stat("If you get 100% on the final", `${fmt(r.max)}%`);
    resultEl.appendChild(stats);

    const table = el("table", "cutoffs");
    const head = el("tr");
    ["Letter grade", "Need on final", "As a percentage"].forEach((h) => head.appendChild(el("th", null, h)));
    table.appendChild(el("thead")).appendChild(head);
    const body = table.appendChild(el("tbody"));
    CUTOFFS.forEach(([letter, cutoff]) => {
      const needed = r.needFor(cutoff);
      const state = outlook(needed, r.finalPoints);
      const tr = el("tr", state);
      tr.appendChild(el("td", null, `${letter} (${cutoff}%)`));
      if (state === "locked") {
        tr.appendChild(el("td", null, "Locked in"));
        tr.appendChild(el("td", null, "–"));
      } else if (state === "impossible") {
        tr.appendChild(el("td", null, "Not reachable"));
        tr.appendChild(el("td", null, `${fmt((needed / r.finalPoints) * 100)}%`));
      } else {
        tr.appendChild(el("td", null, `${fmt(needed)} / ${fmt(r.finalPoints)}`));
        tr.appendChild(el("td", null, `${fmt((needed / r.finalPoints) * 100)}%`));
      }
      body.appendChild(tr);
    });
    resultEl.append(el("h3", null, "By letter grade"), table);
  }

  function update() {
    const state = readState();
    save(state);
    renderWeightTotal(state.categories);
    const errors = validate(state.categories, state.finalPoints);
    if (errors.length) renderErrors(errors);
    else renderResult(calculate(state.categories, state.finalPoints), state.target);
  }

  // ---------- theme ----------

  const THEME_KEY = "gradecalc:theme";
  const themeBtn = document.getElementById("theme-toggle");

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const next = theme === "dark" ? "light" : "dark";
    themeBtn.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
    themeBtn.setAttribute("aria-label", `Switch to ${next} mode`);
  }

  themeBtn.addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* not essential */
    }
  });
  applyTheme(document.documentElement.dataset.theme || "dark");

  // ---------- wiring ----------

  document.addEventListener("input", update);
  document.addEventListener("change", update);
  document.getElementById("add-cat").addEventListener("click", () => {
    addRow().querySelector(".name").focus();
    update();
  });
  document.getElementById("reset").addEventListener("click", () => load(EXAMPLE));

  load(restore());
})();
