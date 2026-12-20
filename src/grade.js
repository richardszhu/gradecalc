/*
 * Pure grade math, shared by the web app and the tests.
 * Loaded as a classic script in the browser (window.GradeCalc) so the page
 * also works when opened straight from disk, and via require() in Node.
 */
(function (root) {
  "use strict";

  const WEIGHT_TOLERANCE = 0.01;

  /**
   * @typedef {Object} Category
   * @property {string} name
   * @property {number} weight     Percent of the course grade (0-100].
   * @property {number} earned     Points earned so far.
   * @property {number} possible   Points graded so far.
   * @property {boolean} hasFinal  Whether the final exam belongs to this category.
   */

  /**
   * Checks the inputs and returns a list of human-readable problems.
   * An empty list means calculate() can run.
   */
  function validate(categories, finalPoints) {
    const errors = [];
    if (categories.length === 0) {
      errors.push("Add at least one category.");
      return errors;
    }

    categories.forEach((c, i) => {
      const label = c.name || `Category ${i + 1}`;
      for (const key of ["weight", "earned", "possible"]) {
        if (!Number.isFinite(c[key])) errors.push(`${label}: ${key} must be a number.`);
      }
      if (c.weight <= 0) errors.push(`${label}: weight must be greater than 0.`);
      if (c.earned < 0 || c.possible < 0) errors.push(`${label}: points can't be negative.`);
      if (!c.hasFinal && c.possible === 0) {
        errors.push(`${label}: nothing graded yet. Enter points so far, or remove it.`);
      }
    });

    const total = categories.reduce((s, c) => s + (Number.isFinite(c.weight) ? c.weight : 0), 0);
    if (Math.abs(total - 100) > WEIGHT_TOLERANCE) {
      errors.push(`Weights add up to ${round(total)}%, they need to add up to 100%.`);
    }

    const finals = categories.filter((c) => c.hasFinal);
    if (finals.length === 0) errors.push("Mark which category the final exam counts toward.");
    if (finals.length > 1) errors.push("Only one category can contain the final exam.");

    if (!Number.isFinite(finalPoints) || finalPoints <= 0) {
      errors.push("The final exam must be worth more than 0 points.");
    }
    return errors;
  }

  /**
   * Course grade (percent) as a function of the points scored on the final.
   * Returns { gradeFor(score), needFor(target), min, max, current }.
   */
  function calculate(categories, finalPoints) {
    const errors = validate(categories, finalPoints);
    if (errors.length) throw new Error(errors.join("\n"));

    const finalCat = categories.find((c) => c.hasFinal);
    const fixed = categories
      .filter((c) => !c.hasFinal)
      .reduce((sum, c) => sum + (c.weight * c.earned) / c.possible, 0);
    const finalDenominator = finalCat.possible + finalPoints;

    const gradeFor = (score) =>
      fixed + (finalCat.weight * (finalCat.earned + score)) / finalDenominator;

    // Inverse of gradeFor: points needed on the final to finish with `target`%.
    const needFor = (target) =>
      ((target - fixed) * finalDenominator) / finalCat.weight - finalCat.earned;

    // Grade on work graded so far, ignoring the final entirely.
    const graded = categories.filter((c) => c.possible > 0);
    const gradedWeight = graded.reduce((s, c) => s + c.weight, 0);
    const current = gradedWeight
      ? graded.reduce((s, c) => s + (c.weight * c.earned) / c.possible, 0) / gradedWeight * 100
      : null;

    return {
      gradeFor,
      needFor,
      min: gradeFor(0),
      max: gradeFor(finalPoints),
      current,
      finalPoints,
    };
  }

  /** Classifies what a target requires: "locked" | "possible" | "impossible". */
  function outlook(needed, finalPoints) {
    if (needed <= 0) return "locked";
    if (needed > finalPoints + 1e-9) return "impossible";
    return "possible";
  }

  function round(n, digits = 2) {
    const f = 10 ** digits;
    return Math.round(n * f) / f;
  }

  const api = { validate, calculate, outlook, round };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GradeCalc = api;
})(typeof window !== "undefined" ? window : globalThis);
