const test = require("node:test");
const assert = require("node:assert/strict");
const { calculate, validate, outlook } = require("../src/grade.js");

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

const cat = (name, weight, earned, possible, hasFinal = false) => ({
  name, weight, earned, possible, hasFinal,
});

test("final as its own category", () => {
  // 60% at 90% avg + final worth 40%: need 80% on final for 86 overall.
  const r = calculate([cat("HW", 60, 90, 100), cat("Final", 40, 0, 0, true)], 100);
  close(r.min, 54);
  close(r.max, 94);
  close(r.needFor(86), 80);
  close(r.gradeFor(r.needFor(86)), 86);
});

test("final shares a category with other graded work", () => {
  // Exams 50%: 80/100 so far, final adds 100 points. HW 50% at 100%.
  // grade = 50 + 50 * (80 + x) / 200 -> 90 needs x = 80.
  const r = calculate([cat("HW", 50, 50, 50), cat("Exams", 50, 80, 100, true)], 100);
  close(r.needFor(90), 80);
  close(r.current, 90);
});

test("weights that only sum to 100 within float error are accepted", () => {
  const cats = [cat("A", 33.3, 1, 1), cat("B", 33.3, 1, 1), cat("C", 33.4, 0, 0, true)];
  assert.deepEqual(validate(cats, 10), []);
});

test("validation catches common mistakes", () => {
  const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join(" | "));
  has(validate([cat("A", 50, 1, 1, true)], 10), /add up to 50%/);
  has(validate([cat("A", 100, 1, 1)], 10), /final exam counts toward/);
  has(validate([cat("A", 50, 0, 0), cat("B", 50, 0, 0, true)], 10), /nothing graded yet/);
  has(validate([cat("A", 100, 0, 0, true)], 0), /more than 0 points/);
  has(validate([cat("A", 50, 1, 1, true), cat("B", 50, 1, 1, true)], 10), /Only one/);
  assert.throws(() => calculate([], 10));
});

test("outlook classifies needed scores", () => {
  assert.equal(outlook(-5, 100), "locked");
  assert.equal(outlook(0, 100), "locked");
  assert.equal(outlook(50, 100), "possible");
  assert.equal(outlook(100, 100), "possible");
  assert.equal(outlook(100.5, 100), "impossible");
});

test("hand-worked example matches (the page's default data)", () => {
  // 172/190*20 + 41/50*15 + 151/200*35 = 56.83026...; final is 30% on its own.
  const r = calculate(
    [cat("HW", 20, 172, 190), cat("Quizzes", 15, 41, 50), cat("Midterms", 35, 151, 200), cat("Final", 30, 0, 0, true)],
    150
  );
  close(r.min, 56.830263157894734);
  close(r.max, 86.83026315789473);
  // (85 - 56.83026...) * 150 / 30
  close(r.needFor(85), (85 - r.min) * 5);
  assert.equal(Math.round(r.needFor(85) * 100) / 100, 140.85);
});

test("agrees with a first-principles model on random inputs", () => {
  // Grade computed directly: final's points folded into its category.
  const direct = (cats, F, x) =>
    cats.reduce((g, c) => g + (c.weight * (c.earned + (c.hasFinal ? x : 0))) / (c.possible + (c.hasFinal ? F : 0)), 0);
  let seed = 7;
  const rnd = (a, b) => a + ((seed = (seed * 16807) % 2147483647) % (b - a + 1));
  for (let t = 0; t < 500; t++) {
    const w1 = rnd(1, 60), w2 = rnd(1, 99 - w1), w3 = 100 - w1 - w2;
    const cats = [cat("a", w1, rnd(0, 50), 50), cat("b", w2, rnd(0, 80), 80), cat("c", w3, rnd(0, 30), rnd(30, 60), true)];
    const F = rnd(10, 200), target = rnd(0, 100);
    const r = calculate(cats, F);
    close(direct(cats, F, r.needFor(target)), target);
  }
});
