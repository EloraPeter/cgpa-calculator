# CGPA Calculator

A small browser app for calculating a cumulative grade point average from semester course results.

## Run locally

No build tools or package installation are needed. Open `main/index.html` in a modern browser. The primary interactive calculator is in the `main/` folder. The root `index.html` and `script.js` are an earlier, prompt-based version retained in the repository.

## How the main calculator works

Enter the number of semesters, then add each course's grade point and credit units. Semester GPA is calculated from that semester's courses. Cumulative CGPA weights every course by its credit units across all completed semesters.

## Files

- `main/index.html`, `main/style.css`, `main/script.js` — primary interface and calculator
- `index.html`, `style.css`, `script.js` — earlier prompt-based version

## Notes

The calculator is an estimate based on the values entered by the user. Confirm your institution's grading scale and official transcript before relying on a result. Data is handled in the browser; there is no account or server-side storage.
