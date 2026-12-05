export const uid = () =>
  crypto?.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2, 11)}`;

export const PENDING_GRADE = 'Result Pending';
export const NON_GPA_GRADE = 'Pass (Non-GPA)';

export const isPendingGrade = grade => {
  if (!grade || typeof grade !== 'string') return false;
  const normalized = grade.trim().toLowerCase();
  return (
    normalized === 'result pending' ||
    normalized === 'pending' ||
    normalized === 'in progress' ||
    normalized === 'awaiting result' ||
    normalized === 'result awaited' ||
    normalized === 'ip' ||
    normalized === 'pr'
  );
};

export const isNonGpaGrade = grade => {
  if (!grade || typeof grade !== 'string') return false;
  const normalized = grade.trim().toLowerCase();
  return (
    normalized.includes('non-gpa') ||
    normalized.includes('non gpa') ||
    normalized.includes('ngpa') ||
    normalized === 'pass' ||
    normalized === 'p' ||
    normalized === 'satisfactory' ||
    normalized === 's' ||
    normalized === 'audit' ||
    normalized === 'au'
  );
};

export const isNonGpaCourse = course => {
  if (!course) return false;
  return Boolean(course.isNonGpa || course.nonGpa || isNonGpaGrade(course.grade));
};

export const normalizeSemesters = (value, fallbackGrade = 'A') => {
  if (!Array.isArray(value)) return [];

  return value.map((semester, semesterIndex) => ({
    id: semester?.id || uid(),
    name:
      typeof semester?.name === 'string' && semester.name.trim()
        ? semester.name
        : `Semester ${semesterIndex + 1}`,
    weight: Number(semester?.weight) > 0 ? Number(semester.weight) : 1,
    courses: Array.isArray(semester?.courses)
      ? semester.courses.map(course => {
          const hasTag = typeof course?.grade === 'string' && course.grade.includes('(Non-GPA)');
          const isNonGpa = Boolean(
            course?.isNonGpa || course?.nonGpa || hasTag || isNonGpaGrade(course?.grade)
          );
          const cleanGrade = hasTag ? course.grade.replace('(Non-GPA)', '').trim() : course?.grade;
          return {
            id: course?.id || uid(),
            name: typeof course?.name === 'string' ? course.name : '',
            credits: Number(course?.credits) > 0 ? Number(course.credits) : 3,
            grade: typeof cleanGrade === 'string' && cleanGrade ? cleanGrade : fallbackGrade,
            isNonGpa,
          };
        })
      : [],
  }));
};

export const fmt = g => (g != null && !Number.isNaN(g) ? g.toFixed(2) : '—');

export const gColDyn = (g, max) => {
  if (g === null || g === undefined || Number.isNaN(g)) return '#6b7280';
  const r = g / max;
  if (r >= 0.875) return '#34d399';
  if (r >= 0.675) return '#fbbf24';
  if (r >= 0.5) return '#fb923c';
  return '#f87171';
};

export const calcGPA = (courses, scale) => {
  const pts = scale?.points || {};
  const valid = (courses || []).filter(
    c => !isNonGpaCourse(c) && !isPendingGrade(c.grade) && c.grade in pts && Number(c.credits) > 0
  );
  if (!valid.length) return null;
  const totalPoints = valid.reduce((sum, c) => sum + pts[c.grade] * Number(c.credits), 0);
  const totalCredits = valid.reduce((sum, c) => sum + Number(c.credits), 0);
  return totalCredits > 0 ? totalPoints / totalCredits : null;
};

/**
 * Computes weighted grade-point and credit totals across all semesters,
 * optionally including a prior transfer record (entered on the active scale).
 */
export const getWeightedTotals = (semesters, scale, { priorGPA = '', priorCreds = '' } = {}) => {
  const pts = scale?.points || {};
  let weightedPoints = 0;
  let weightedCredits = 0;

  (semesters || []).forEach(semester => {
    const semGpa = calcGPA(semester?.courses, scale);
    const credits = semCreds(semester, pts);
    const weight = Number(semester?.weight) > 0 ? Number(semester.weight) : 1;
    if (semGpa !== null && credits > 0) {
      weightedPoints += semGpa * credits * weight;
      weightedCredits += credits * weight;
    }
  });

  const priorGpaValue = parseFloat(priorGPA);
  const priorCreditsValue = parseFloat(priorCreds);
  if (
    !Number.isNaN(priorGpaValue) &&
    !Number.isNaN(priorCreditsValue) &&
    priorGpaValue >= 0 &&
    priorGpaValue <= (scale?.max ?? 4.0) &&
    priorCreditsValue > 0
  ) {
    weightedPoints += priorGpaValue * priorCreditsValue;
    weightedCredits += priorCreditsValue;
  }

  return { weightedPoints, weightedCredits };
};

/**
 * Unified CGPA & What-If projection calculator respecting semester weights and prior records.
 */
export const calcWeightedCGPA = (
  semesters,
  scale,
  { priorGPA = '', priorCreds = '', extraCourses = [], extraWeight = 1 } = {}
) => {
  const pts = scale?.points || {};
  const { weightedPoints, weightedCredits } = getWeightedTotals(semesters, scale, {
    priorGPA,
    priorCreds,
  });

  let totalPoints = weightedPoints;
  let totalCredits = weightedCredits;

  const validExtra = (extraCourses || []).filter(
    c => !isNonGpaCourse(c) && !isPendingGrade(c.grade) && c.grade in pts && Number(c.credits) > 0
  );
  const safeExtraWeight = Number(extraWeight) > 0 ? Number(extraWeight) : 1;

  validExtra.forEach(course => {
    const cr = Number(course.credits);
    totalPoints += pts[course.grade] * cr * safeExtraWeight;
    totalCredits += cr * safeExtraWeight;
  });

  return totalCredits > 0 ? totalPoints / totalCredits : null;
};

/**
 * Target GPA solver using the exact same weighted CGPA formula.
 */
export const calcTargetGPA = (
  semesters,
  scale,
  { priorGPA = '', priorCreds = '', targetGPA = '', futureCredits = 0, futureWeight = 1 } = {}
) => {
  if (targetGPA === '' || targetGPA === null || targetGPA === undefined) return null;
  const targetValue = parseFloat(targetGPA);
  const maxScale = scale?.max ?? 4.0;
  if (Number.isNaN(targetValue) || targetValue <= 0 || targetValue > maxScale) return null;

  const creditsNum = Number(futureCredits);
  const weightNum = Number(futureWeight) > 0 ? Number(futureWeight) : 1;
  const weightedFutureCredits = creditsNum * weightNum;
  if (!Number.isFinite(weightedFutureCredits) || weightedFutureCredits <= 0) return null;

  const { weightedPoints, weightedCredits } = getWeightedTotals(semesters, scale, {
    priorGPA,
    priorCreds,
  });

  const neededAverage =
    (targetValue * (weightedCredits + weightedFutureCredits) - weightedPoints) /
    weightedFutureCredits;

  const entries = Object.entries(scale?.points || {}).sort(
    (left, right) => Math.abs(left[1] - neededAverage) - Math.abs(right[1] - neededAverage)
  );

  return {
    neededAvg: parseFloat(neededAverage.toFixed(2)),
    closest: entries[0]?.[0],
    feasible: neededAverage <= maxScale + 1e-9 && neededAverage >= -1e-9,
  };
};

/**
 * Safely merges guest semesters into an authenticated user's semesters without ID collisions.
 */
export const mergeSemesters = (existingSemesters = [], incomingSemesters = []) => {
  const existingIds = new Set(existingSemesters.map(s => s.id));
  const existingCourseIds = new Set(
    existingSemesters.flatMap(s => (s.courses || []).map(c => c.id))
  );

  const remappedIncoming = (incomingSemesters || []).map(semester => ({
    ...semester,
    id: existingIds.has(semester.id) ? uid() : semester.id,
    courses: (semester.courses || []).map(course => ({
      ...course,
      id: existingCourseIds.has(course.id) ? uid() : course.id,
    })),
  }));

  return [...existingSemesters, ...remappedIncoming];
};

export const semCreds = (semester, points) =>
  (semester?.courses || [])
    .filter(
      c =>
        !isNonGpaCourse(c) &&
        !isPendingGrade(c.grade) &&
        c.grade in (points || {}) &&
        Number(c.credits) > 0
    )
    .reduce((sum, c) => sum + Number(c.credits), 0);

export const semPendingCreds = semester =>
  (semester?.courses || [])
    .filter(c => !isNonGpaCourse(c) && isPendingGrade(c.grade) && Number(c.credits) > 0)
    .reduce((sum, c) => sum + Number(c.credits), 0);

export const semNonGpaCreds = semester =>
  (semester?.courses || [])
    .filter(c => isNonGpaCourse(c) && Number(c.credits) > 0)
    .reduce((sum, c) => sum + Number(c.credits), 0);

export const semTotalCreds = semester =>
  (semester?.courses || [])
    .filter(c => Number(c.credits) > 0)
    .reduce((sum, c) => sum + Number(c.credits), 0);
