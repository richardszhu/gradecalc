# Final Grade Calculator

Work out what you need on your final exam to get the grade you want, for classes graded by **weighted categories with point totals** (for example, homework 20%, midterms 35%, final 30%).

- Shows the exact points (and percent) you need on the final
- Tells you when a grade is already locked in, or out of reach
- Shows your grade range (0 on the final to full marks) and what you need for each letter grade
- Handles a final that is its own category or shares one with other exams
- Runs entirely in your browser. Nothing is uploaded, and your inputs are saved locally.

## Use it

**Web:** open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

It's a static site with no build step, so it can be deployed as-is to GitHub Pages (Settings → Pages → deploy from `master`, root folder).

**Terminal:**

```sh
python3 calculator.py
```

## How the math works

Each category *i* has a weight *wᵢ* (percent), points earned *eᵢ* and points graded so far *pᵢ*. The final exam is worth *F* points and is graded inside category *f*. If you score *x* on it:

```
grade(x) = Σ_{i≠f} wᵢ · eᵢ / pᵢ  +  w_f · (e_f + x) / (p_f + F)
```

Solving `grade(x) = target` for *x*:

```
x = (target − Σ_{i≠f} wᵢ · eᵢ / pᵢ) · (p_f + F) / w_f − e_f
```

Weights must add up to 100%. If the final is its own category, its row is 0 earned out of 0 graded.

## Development

```sh
npm test    # runs the math tests (Node 18+, no dependencies)
```

| File | Purpose |
| --- | --- |
| `index.html`, `src/app.js`, `src/style.css` | Web UI |
| `src/grade.js` | Grade math, shared by the UI and the tests |
| `tests/grade.test.js` | Hand-worked cases, validation and a randomized check against a first-principles model |
| `calculator.py` | Terminal version |
