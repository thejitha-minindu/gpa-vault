import { supabase } from '../lib/supabase';
import { isNonGpaGrade, NON_GPA_GRADE } from './gpa';

const serializeProfile = ({ dark, scaleName, priorGPA, priorCreds, userId }) => ({
  id: userId,
  theme: dark ? 'dark' : 'light',
  scale_name: scaleName,
  prior_gpa: priorGPA === '' ? null : Number(priorGPA),
  prior_credits: priorCreds === '' ? null : Number(priorCreds),
  updated_at: new Date().toISOString(),
});

export const loadUserDataFromSupabase = async userId => {
  if (!supabase || !userId || userId === 'guest-user') return null;

  const [{ data: profileData }, { data: semesterRows }, { data: courseRows }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('semester_records').select('*').eq('user_id', userId).order('order_index', { ascending: true }),
    supabase.from('course_records').select('*').eq('user_id', userId).order('semester_id', { ascending: true }).order('order_index', { ascending: true }),
  ]);

  const profile = profileData && typeof profileData === 'object' ? profileData : {};

  const semesters = (semesterRows ?? []).map(row => ({
    id: row.local_id,
    name: row.name,
    weight: Number(row.weight ?? 1),
    courses: (courseRows ?? [])
      .filter(course => course.semester_id === row.id)
      .sort((a, b) => Number(a.order_index) - Number(b.order_index))
      .map(course => {
        const rawGrade = course.grade || '';
        const hasNonGpaTag = rawGrade.includes('(Non-GPA)');
        const isNonGpa = Boolean(course.is_non_gpa || hasNonGpaTag || isNonGpaGrade(rawGrade));
        let grade = rawGrade;
        if (hasNonGpaTag) {
          const stripped = rawGrade.replace('(Non-GPA)', '').trim();
          grade = stripped || NON_GPA_GRADE;
        }
        return {
          id: course.local_id,
          name: course.name,
          credits: Number(course.credits),
          grade,
          isNonGpa,
        };
      }),
  }));

  return {
    semesters,
    dark: profile.theme ? profile.theme === 'dark' : true,
    scaleName: profile.scale_name || '4.2 Standard',
    priorGPA: profile.prior_gpa ?? '',
    priorCreds: profile.prior_credits ?? '',
  };
};

/**
 * Fallback upsert-then-prune sync for databases that have not yet run the
 * sync_user_vault RPC migration. Safer than delete-all-first because existing
 * rows are updated in-place before removed rows are pruned.
 */
const saveUserDataLegacySafe = async (
  userId,
  { semesters, dark, scaleName, priorGPA, priorCreds }
) => {
  const now = new Date().toISOString();

  const profileResult = await supabase
    .from('profiles')
    .upsert(serializeProfile({ dark, scaleName, priorGPA, priorCreds, userId }), {
      onConflict: 'id',
    });
  if (profileResult.error) throw profileResult.error;

  const semesterRows = semesters.map((semester, index) => ({
    user_id: userId,
    local_id: semester.id,
    name: semester.name,
    weight: Number(semester.weight ?? 1),
    order_index: index,
    updated_at: now,
  }));

  let savedSemesters = [];
  if (semesterRows.length > 0) {
    const semUpsert = await supabase
      .from('semester_records')
      .upsert(semesterRows, { onConflict: 'user_id,local_id' })
      .select('id, local_id');
    if (semUpsert.error) throw semUpsert.error;
    savedSemesters = semUpsert.data ?? [];
  }

  const semesterMap = new Map(savedSemesters.map(row => [row.local_id, row.id]));
  const keepSemIds = new Set(semesters.map(s => s.id));
  const keepCourseIds = new Set();

  const courseRows = semesters.flatMap(semester =>
    (semester.courses ?? []).map((course, courseIndex) => {
      const semesterId = semesterMap.get(semester.id);
      if (semesterId == null) {
        throw new Error(`Failed to map semester ${semester.id} to a persisted database row`);
      }
      keepCourseIds.add(course.id);

      let grade = course.grade || '';
      if (course.isNonGpa && !grade.includes('(Non-GPA)') && grade !== NON_GPA_GRADE) {
        grade = `${grade} (Non-GPA)`.trim();
      }

      return {
        user_id: userId,
        local_id: course.id,
        semester_id: semesterId,
        name: course.name,
        credits: Number(course.credits),
        grade,
        order_index: courseIndex,
        updated_at: now,
      };
    })
  );

  if (courseRows.length > 0) {
    const courseUpsert = await supabase
      .from('course_records')
      .upsert(courseRows, { onConflict: 'user_id,local_id' });
    if (courseUpsert.error) throw courseUpsert.error;
  }

  // Prune courses & semesters that were removed locally
  const { data: existingCourses } = await supabase
    .from('course_records')
    .select('id, local_id')
    .eq('user_id', userId);
  const removedCourseDbIds = (existingCourses ?? [])
    .filter(c => !keepCourseIds.has(c.local_id))
    .map(c => c.id);
  if (removedCourseDbIds.length > 0) {
    const delCourses = await supabase
      .from('course_records')
      .delete()
      .in('id', removedCourseDbIds);
    if (delCourses.error) throw delCourses.error;
  }

  const { data: existingSems } = await supabase
    .from('semester_records')
    .select('id, local_id')
    .eq('user_id', userId);
  const removedSemDbIds = (existingSems ?? [])
    .filter(s => !keepSemIds.has(s.local_id))
    .map(s => s.id);
  if (removedSemDbIds.length > 0) {
    const delSems = await supabase
      .from('semester_records')
      .delete()
      .in('id', removedSemDbIds);
    if (delSems.error) throw delSems.error;
  }

  return { savedSemesters, courseRows, mode: 'legacy-upsert' };
};

export const saveUserDataToSupabase = async (
  userId,
  { semesters, dark, scaleName, priorGPA, priorCreds }
) => {
  if (!supabase || !userId || userId === 'guest-user') return null;

  const payload = {
    theme: dark ? 'dark' : 'light',
    scale_name: scaleName,
    prior_gpa: priorGPA === '' ? null : Number(priorGPA),
    prior_credits: priorCreds === '' ? null : Number(priorCreds),
    semesters: semesters.map(semester => ({
      id: semester.id,
      name: semester.name,
      weight: Number(semester.weight ?? 1),
      courses: (semester.courses ?? []).map(course => ({
        id: course.id,
        name: course.name,
        credits: Number(course.credits),
        grade: course.grade || '',
        isNonGpa: Boolean(course.isNonGpa),
      })),
    })),
  };

  const rpcResult = await supabase.rpc('sync_user_vault', { payload });
  if (!rpcResult.error) {
    return { mode: 'atomic-rpc' };
  }

  // If the RPC hasn't been deployed yet on the user's Supabase project, fall back safely
  const code = rpcResult.error?.code;
  const msg = String(rpcResult.error?.message || '');
  if (code === 'PGRST202' || code === '42883' || msg.includes('sync_user_vault')) {
    return saveUserDataLegacySafe(userId, { semesters, dark, scaleName, priorGPA, priorCreds });
  }

  throw rpcResult.error;
};
