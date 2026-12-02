export const GRADE_POINTS = {
    5: { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 },
    4: { A: 4, B: 3, C: 2, D: 1, F: 0 }
};

export function getGradePoint(scale, grade) {
    return GRADE_POINTS[Number(scale)]?.[grade] ?? null;
}

export function getAcademicYearTerm(index, termsPerYear) {
    const terms = Math.min(4, Math.max(1, Number(termsPerYear) || 2));
    const position = Math.max(0, Math.floor(Number(index) || 0));
    return { year: Math.floor(position / terms) + 1, semester: position % terms + 1 };
}

export function getSemesterStats(courses, scale) {
    const graded = courses.filter(course => Number(course.credits) > 0 && Number(course.credits) <= 30 && getGradePoint(scale, course.grade) !== null);
    const credits = graded.reduce((sum, course) => sum + Number(course.credits), 0);
    const points = graded.reduce((sum, course) => sum + Number(course.credits) * getGradePoint(scale, course.grade), 0);
    return { credits, points, gpa: credits ? points / credits : null, courses: graded.length };
}

export function getCumulativeStats(semesters, scale) {
    const totals = semesters.reduce((result, semester) => {
        const stats = getSemesterStats(semester.courses, scale);
        result.credits += stats.credits;
        result.points += stats.points;
        result.courses += stats.courses;
        return result;
    }, { credits: 0, points: 0, courses: 0 });
    return { ...totals, cgpa: totals.credits ? totals.points / totals.credits : null };
}
