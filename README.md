# CGPA Calculator

The active `/main/` calculator uses the GradebyGrade identity. Its standalone logo, supplied logo package, and browser icon are in [`main/brand`](main/brand/). The interface follows the brand's navy, green, and gold palette.

A small browser app for calculating a cumulative grade point average from semester course results.

## Run locally

No build tools or package installation are needed. Open [`main/index.html`](https://elorapeter.github.io/cgpa-calculator/main/index.html) in a modern browser. This is the working calculator route and the page linked as the repository homepage. The root `index.html` is an earlier trial version; use the `main/` app for the complete calculator.

## How the main calculator works

Add semesters and courses as you receive results. Choose your institution's 4.0 or 5.0 grading scale, enter credit units and letter grades, and see each semester GPA and overall CGPA update immediately. Every course is weighted by its credits. Your work auto-saves in this browser; download a JSON backup to move it to another device, or export a CSV for a spreadsheet.

## Files

- `main/index.html`, `main/style.css`, `main/app.js` — primary interface and interactions
- `main/calculator-core.js` — grade scale and weighted GPA calculations
- `main/calculator.test.mjs` — calculation checks
- `main/script.js` — earlier step-based calculator retained for reference
- `index.html`, `style.css`, `script.js` — earlier prompt-based version

## Notes

The calculator uses the grade points on the selected scale and does not assume a degree-classification threshold. Confirm your institution's grading rules and official transcript before relying on a result. Data stays in browser storage unless you export a backup; there is no account or server-side storage.

## Check the calculations

Run `node main/calculator.test.mjs` with Node.js to check 4.0 and 5.0 grade mapping, credit-weighted semester GPA, and cumulative GPA across semesters.
