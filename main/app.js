import { getAcademicYearTerm, getCumulativeStats, getGradePoint, getSemesterStats, GRADE_POINTS } from './calculator-core.js';

const STORAGE_KEY = 'cgpa-calculator-state-v2';
const LEGACY_KEY = 'naijaCGPA';
const $ = selector => document.querySelector(selector);
const semesterHost = $('#semesters');
let toastTimer;

function makeId() {
    return globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function blankCourse() { return { id: makeId(), code: '', credits: '', grade: '' }; }
function blankSemester(year, number) { return { id: makeId(), year, number, courses: [blankCourse()] }; }
function termLabel(count = state.termsPerYear) { return count === 2 || count === 3 ? 'semester' : 'term'; }

function readInitialState() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved?.semesters?.length) return normalizeState(saved);
        const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
        if (legacy?.allCourses?.length) {
            return normalizeState({ scale: 5, termsPerYear: 2, semesters: legacy.allCourses.map((term, index) => ({
                id: makeId(), number: term.semester || index + 1,
                courses: (term.courses || []).map(course => ({ id: makeId(), code: course.code || '', credits: course.credits, grade: gradeForPoint(course.grade, 5) }))
            })) });
        }
    } catch (error) {
        console.warn('Saved CGPA data could not be read:', error);
    }
    return { scale: 5, termsPerYear: 2, semesters: [blankSemester(1, 1)] };
}

function gradeForPoint(point, scale) {
    return Object.entries(GRADE_POINTS[scale]).find(([, value]) => value === Number(point))?.[0] || '';
}

function normalizeState(value) {
    const scale = Number(value.scale) === 4 ? 4 : 5;
    const termsPerYear = Math.min(4, Math.max(1, Number(value.termsPerYear) || 2));
    const semesters = Array.isArray(value.semesters) ? value.semesters.map((semester, index) => {
      const legacyPosition = getAcademicYearTerm(index, termsPerYear);
      return {
        id: semester.id || makeId(), year: Math.max(1, Number(semester.year) || legacyPosition.year),
        number: Math.max(1, Number(semester.year) ? Number(semester.number) || 1 : legacyPosition.semester),
        courses: Array.isArray(semester.courses) ? semester.courses.map(course => ({
            id: course.id || makeId(), code: String(course.code || '').slice(0, 24),
            credits: course.credits === '' ? '' : Number(course.credits),
            grade: getGradePoint(scale, course.grade) === null ? '' : course.grade
        })) : [blankCourse()]
      };
    }) : [];
    return { scale, termsPerYear, semesters: semesters.length ? semesters : [blankSemester(1, 1)] };
}

let state = readInitialState();

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function renderCourse(course) {
    const options = Object.keys(GRADE_POINTS[state.scale]).map(grade =>
        `<option value="${grade}" ${course.grade === grade ? 'selected' : ''}>${grade} · ${getGradePoint(state.scale, grade)}</option>`
    ).join('');
    return `<div class="course-row" data-course-id="${escapeHtml(course.id)}">
      <label class="sr-only" for="code-${escapeHtml(course.id)}">Course name or code</label>
      <input id="code-${escapeHtml(course.id)}" data-field="code" type="text" maxlength="24" placeholder="e.g. BIO 204" value="${escapeHtml(course.code)}" autocomplete="off">
      <label class="sr-only" for="credits-${escapeHtml(course.id)}">Credit units</label>
      <input id="credits-${escapeHtml(course.id)}" data-field="credits" type="number" min="0.5" max="30" step="0.5" placeholder="Units" value="${course.credits === '' ? '' : escapeHtml(course.credits)}" inputmode="decimal">
      <label class="sr-only" for="grade-${escapeHtml(course.id)}">Grade</label>
      <select id="grade-${escapeHtml(course.id)}" data-field="grade" aria-label="Course grade"><option value="">Grade</option>${options}</select>
      <button class="icon-button remove-course" type="button" data-action="remove-course" aria-label="Remove course" title="Remove course">×</button>
    </div>`;
}

function renderSemester(semester) {
    const stats = getSemesterStats(semester.courses, state.scale);
    const gpa = stats.gpa === null ? '—' : stats.gpa.toFixed(2);
    return `<article class="semester-card" data-semester-id="${escapeHtml(semester.id)}" data-year="${escapeHtml(semester.year)}" data-term="${escapeHtml(semester.number)}">
      <div class="semester-header">
        <div><p class="eyebrow">Year ${semester.year} · ${termLabel()} ${semester.number}</p><h3>${termLabel().replace(/^./, letter => letter.toUpperCase())} ${semester.number}</h3></div>
        <div class="semester-stats"><span>GPA</span><strong>${gpa}</strong><span>${stats.credits} credits</span></div>
        <button class="text-button remove-semester" data-action="remove-semester" type="button" aria-label="Remove semester ${semester.number}">Remove</button>
      </div>
      <div class="course-labels" aria-hidden="true"><span>Course name or code</span><span>Units</span><span>Grade</span><span></span></div>
      <div class="course-list">${semester.courses.map(renderCourse).join('')}</div>
      <button class="add-course" type="button" data-action="add-course">＋ Add a course</button>
    </article>`;
}

function getCurrentStateFromForm() {
    return {
        scale: Number($('#grade-scale').value),
        termsPerYear: Number($('#terms-per-year').value),
        semesters: [...semesterHost.querySelectorAll('.semester-card')].map(card => ({
            id: card.dataset.semesterId,
            year: Number(card.dataset.year),
            number: Number(card.dataset.term),
            courses: [...card.querySelectorAll('.course-row')].map(row => ({
                id: row.dataset.courseId,
                code: row.querySelector('[data-field="code"]').value.trim(),
                credits: row.querySelector('[data-field="credits"]').value,
                grade: row.querySelector('[data-field="grade"]').value
            }))
        }))
    };
}

function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('#save-status').textContent = 'Saved on this device';
}

function renderSummary() {
    const totals = getCumulativeStats(state.semesters, state.scale);
    $('#cgpa-value').textContent = totals.cgpa === null ? '—' : totals.cgpa.toFixed(2);
    $('#cgpa-context').textContent = totals.cgpa === null ? 'Add a course grade to begin' : `On a ${state.scale}.0 scale`;
    $('#credits-value').textContent = totals.credits;
    $('#courses-value').textContent = totals.courses;
    document.title = totals.cgpa === null ? 'CGPA Calculator — Grade by grade' : `CGPA ${totals.cgpa.toFixed(2)} — Grade by grade`;
}

function render() {
    $('#grade-scale').value = String(state.scale);
    $('#terms-per-year').value = String(state.termsPerYear);
    const years = [...new Set(state.semesters.map(semester => semester.year))].sort((a, b) => a - b);
    semesterHost.innerHTML = years.map(year => {
        const terms = state.semesters.filter(semester => semester.year === year).sort((a, b) => a.number - b.number);
        const canAddTerm = terms.length < state.termsPerYear;
        const label = termLabel();
        return `<section class="year-group" aria-labelledby="year-${year}-title">
          <div class="year-heading"><div><p class="eyebrow">Academic year</p><h3 id="year-${year}-title">Year ${year}</h3></div><p>${terms.length} ${label}${terms.length === 1 ? '' : 's'} recorded</p></div>
          <div class="year-terms">${terms.map(renderSemester).join('')}</div>
          ${canAddTerm ? `<button class="add-course add-term" type="button" data-action="add-term" data-year="${year}">＋ Add ${label} to Year ${year}</button>` : ''}
        </section>`;
    }).join('');
    renderSummary();
    persist();
}

function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function csvCell(value) {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}

function downloadFile(name, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
    state = getCurrentStateFromForm();
    const rows = [['Academic year', 'Semester', 'Course', 'Credits', 'Grade', 'Grade points']];
    state.semesters.forEach(semester => semester.courses.forEach(course => {
        if (course.credits && course.grade) rows.push([
            `Year ${semester.year}`, `Semester ${semester.number}`, course.code, course.credits, course.grade, getGradePoint(state.scale, course.grade)
        ]);
    }));
    downloadFile('cgpa-course-record.csv', 'text/csv;charset=utf-8', rows.map(row => row.map(csvCell).join(',')).join('\r\n'));
}

document.addEventListener('input', event => {
    if (!event.target.closest('.semester-card')) return;
    state = getCurrentStateFromForm();
    persist();
    renderSummary();
    const card = event.target.closest('.semester-card');
    const stats = getSemesterStats(state.semesters.find(item => item.id === card.dataset.semesterId).courses, state.scale);
    const stat = card.querySelector('.semester-stats');
    stat.innerHTML = `<span>GPA</span><strong>${stats.gpa === null ? '—' : stats.gpa.toFixed(2)}</strong><span>${stats.credits} credits</span>`;
});

document.addEventListener('change', event => {
    if (event.target.id === 'grade-scale') {
        state = getCurrentStateFromForm();
        render();
        return;
    }
    if (event.target.closest('.semester-card')) {
        state = getCurrentStateFromForm();
        persist();
        renderSummary();
        render();
    }
});

document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    state = getCurrentStateFromForm();
    const semesterCard = button.closest('.semester-card');
    const semester = state.semesters.find(item => item.id === semesterCard?.dataset.semesterId);
    if (button.dataset.action === 'add-term') {
        const year = Number(button.dataset.year);
        const number = Math.max(0, ...state.semesters.filter(item => item.year === year).map(item => item.number)) + 1;
        if (number <= state.termsPerYear) state.semesters.push(blankSemester(year, number));
    }
    if (button.dataset.action === 'add-year') {
        const year = Math.max(0, ...state.semesters.map(item => item.year)) + 1;
        state.semesters.push(blankSemester(year, 1));
    }
    if (button.dataset.action === 'add-course' && semester) semester.courses.push(blankCourse());
    if (button.dataset.action === 'remove-course' && semester) semester.courses = semester.courses.filter(course => course.id !== button.closest('.course-row').dataset.courseId);
    if (button.dataset.action === 'remove-semester' && state.semesters.length > 1) state.semesters = state.semesters.filter(item => item.id !== semester.id);
    const years = [...new Set(state.semesters.map(item => item.year))];
    years.forEach(year => state.semesters.filter(item => item.year === year).sort((a, b) => a.number - b.number).forEach((item, index) => { item.number = index + 1; }));
    render();
});

$('#terms-per-year').addEventListener('change', () => {
    state = getCurrentStateFromForm();
    state.termsPerYear = Math.min(4, Math.max(1, Number($('#terms-per-year').value) || 2));
    render();
});
$('#add-year').addEventListener('click', () => {
    state = getCurrentStateFromForm();
    const year = Math.max(0, ...state.semesters.map(item => item.year)) + 1;
    state.semesters.push(blankSemester(year, 1));
    render();
    semesterHost.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('#export-button').addEventListener('click', exportCsv);
$('#backup-button').addEventListener('click', () => {
    state = getCurrentStateFromForm();
    downloadFile('cgpa-backup.json', 'application/json', JSON.stringify({ version: 2, ...state }, null, 2));
    showToast('Backup downloaded');
});
$('#restore-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
        const backup = JSON.parse(await file.text());
        if (!Array.isArray(backup.semesters)) throw new Error('That file is not a CGPA backup.');
        state = normalizeState(backup);
        render();
        showToast('Your backup has been restored');
    } catch (error) {
        showToast(error.message || 'Could not read that backup');
    } finally { event.target.value = ''; }
});
$('#clear-data').addEventListener('click', () => {
    if (!window.confirm('Clear all semesters and grades saved in this browser?')) return;
    state = { scale: 5, termsPerYear: 2, semesters: [blankSemester(1, 1)] };
    render();
    showToast('Your record has been cleared');
});

render();
