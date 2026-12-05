import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CloudUpload, Moon, Sun, Undo2, X } from 'lucide-react';
import AuthModal from './components/AuthModal';
import TopNav from './components/TopNav';
import DashboardView from './views/DashboardView';
import SemestersView from './views/SemestersView';
import AnalyticsView from './views/AnalyticsView';
import WhatIfView from './views/WhatIfView';
import { SCALES } from './data/gradeScales';
import {
  calcGPA,
  calcTargetGPA,
  calcWeightedCGPA,
  isNonGpaCourse,
  isNonGpaGrade,
  isPendingGrade,
  mergeSemesters,
  NON_GPA_GRADE,
  normalizeSemesters,
  PENDING_GRADE,
  semCreds,
  uid,
} from './utils/gpa';
import { loadJSON, removeJSON, saveJSON } from './utils/storage';
import { getCurrentSession, loadUserData, logoutUser, saveUserData } from './utils/auth';
import { supabase } from './lib/supabase';
import { loadUserDataFromSupabase, saveUserDataToSupabase } from './utils/supabaseSync';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './components/ui/dialog';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Badge } from './components/ui/badge';
import { Switch } from './components/ui/switch';
import { Separator } from './components/ui/separator';
import { cn } from './lib/utils';

const GUEST_USER_ID = 'guest-user';

export default function App() {
  const [semesters, setSemesters] = useState([]);
  const [dark, setDark] = useState(true);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('dashboard');
  const [scaleName, setScaleName] = useState('4.2 Standard');
  const [showSettings, setShowSettings] = useState(false);
  const [priorGPA, setPriorGPA] = useState('');
  const [priorCreds, setPriorCreds] = useState('');
  const [whatIf, setWhatIf] = useState([{ id: uid(), name: '', credits: 3, grade: 'A' }]);
  const [whatIfWeight, setWhatIfWeight] = useState(1);
  const [targetGPA, setTargetGPA] = useState('');
  const [targetCr, setTargetCr] = useState(15);
  const [currentUser, setCurrentUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ busy: false, message: '' });
  const [targetSemesterId, setTargetSemesterId] = useState(null);
  const [undoToast, setUndoToast] = useState(null);
  const [guestMergeCandidate, setGuestMergeCandidate] = useState(null);

  const isHydratingRef = useRef(true);
  const userModifiedRef = useRef(false);
  const saveTimerRef = useRef(null);
  const undoTimerRef = useRef(null);

  const scale = SCALES[scaleName] ?? SCALES['4.2 Standard'];
  const isSupabaseConfigured = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );
  const isGuest = currentUser?.id === GUEST_USER_ID;

  // Neutral shadcn Zinc theme object for SVG charts & VaultLogo
  const theme = useMemo(
    () => ({
      bg: dark ? '#09090b' : '#fafafa',
      card: dark ? '#111113' : '#ffffff',
      border: dark ? '#27272a' : '#e4e4e7',
      text: dark ? '#f4f4f5' : '#09090b',
      sub: dark ? '#a1a1aa' : '#71717a',
      accent: dark ? '#f4f4f5' : '#18181b',
      chartStroke: dark ? '#e4e4e7' : '#18181b',
      barFill: dark ? '#a1a1aa' : '#3f3f46',
      grid: dark ? '#27272a' : '#e4e4e7',
      ttBg: dark ? '#18181b' : '#ffffff',
      isDark: dark,
    }),
    [dark]
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.body.style.backgroundColor = theme.bg;
    document.documentElement.style.backgroundColor = theme.bg;
  }, [dark, theme.bg]);

  useEffect(() => {
    let isMounted = true;

    const restoreLocalPreferences = () => {
      const savedPreferences = loadJSON('gpa-vault-preferences', null);
      if (savedPreferences) {
        setDark(savedPreferences.dark ?? true);
        if (savedPreferences.scaleName && SCALES[savedPreferences.scaleName]) {
          setScaleName(savedPreferences.scaleName);
        }
        setPriorGPA(savedPreferences.priorGPA ?? '');
        setPriorCreds(savedPreferences.priorCreds ?? '');
      }
    };

    const bootstrap = async () => {
      restoreLocalPreferences();

      if (isSupabaseConfigured && supabase) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.user && isMounted) {
            setCurrentUser({ id: session.user.id, email: session.user.email });
          }
        } catch (error) {
          console.error('Failed to restore Supabase session', error);
        }
      } else {
        const savedSession = getCurrentSession();
        if (savedSession && isMounted) {
          setCurrentUser({ id: savedSession.userId, username: savedSession.username });
        }
      }

      if (isMounted) setReady(true);
    };

    bootstrap();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!isMounted) return;
        if (session?.user) {
          setCurrentUser(prev => {
            if (prev?.id === session.user.id) return prev;
            return { id: session.user.id, email: session.user.email };
          });
        } else {
          setCurrentUser(prev => (prev?.id === GUEST_USER_ID ? prev : null));
        }
      });

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      isMounted = false;
    };
  }, [isSupabaseConfigured]);

  useEffect(() => {
    if (!currentUser || !ready) return;

    let isCancelled = false;
    isHydratingRef.current = true;
    userModifiedRef.current = false;
    const useLocalOnly = currentUser.id === GUEST_USER_ID || !isSupabaseConfigured;

    const finishHydration = () => {
      requestAnimationFrame(() => {
        if (!isCancelled) {
          isHydratingRef.current = false;
        }
      });
    };

    const hydrate = async () => {
      if (useLocalOnly) {
        const savedData = loadUserData(currentUser.id);
        if (savedData && !isCancelled) {
          const resolvedScaleName =
            savedData.scaleName && SCALES[savedData.scaleName]
              ? savedData.scaleName
              : '4.2 Standard';
          const fallbackGrade = SCALES[resolvedScaleName].grades[0];
          setSemesters(normalizeSemesters(savedData.semesters, fallbackGrade));
          setDark(savedData.dark ?? true);
          setScaleName(resolvedScaleName);
          setPriorGPA(savedData.priorGPA ?? '');
          setPriorCreds(savedData.priorCreds ?? '');
        }
        finishHydration();
        return;
      }

      try {
        const savedData = await loadUserDataFromSupabase(currentUser.id);
        if (isCancelled) return;

        if (savedData) {
          const resolvedScaleName =
            savedData.scaleName && SCALES[savedData.scaleName]
              ? savedData.scaleName
              : '4.2 Standard';
          const fallbackGrade = SCALES[resolvedScaleName].grades[0];
          setSemesters(normalizeSemesters(savedData.semesters, fallbackGrade));
          setDark(savedData.dark ?? true);
          setScaleName(resolvedScaleName);
          setPriorGPA(savedData.priorGPA ?? '');
          setPriorCreds(savedData.priorCreds ?? '');
        }

        const guestLocal = loadUserData(GUEST_USER_ID);
        if (Array.isArray(guestLocal?.semesters) && guestLocal.semesters.length > 0) {
          setGuestMergeCandidate(guestLocal);
        }
      } catch (error) {
        console.error('Failed to hydrate Supabase data', error);
      } finally {
        if (!isCancelled) finishHydration();
      }
    };

    hydrate();

    return () => {
      isCancelled = true;
    };
  }, [currentUser, ready, isSupabaseConfigured]);

  useEffect(() => {
    if (!ready) return;
    saveJSON('gpa-vault-preferences', { dark, scaleName, priorGPA, priorCreds });
  }, [dark, scaleName, priorGPA, priorCreds, ready]);

  useEffect(() => {
    if (!currentUser || !ready) return;
    if (isHydratingRef.current) return;
    if (!userModifiedRef.current) {
      userModifiedRef.current = true;
      return;
    }

    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const payload = { semesters, dark, scaleName, priorGPA, priorCreds };
      if (currentUser.id === GUEST_USER_ID || !isSupabaseConfigured) {
        saveUserData(currentUser.id, payload);
        setSaveStatus({ busy: false, message: 'Saved locally' });
      } else {
        setSaveStatus({ busy: true, message: 'Syncing…' });
        saveUserDataToSupabase(currentUser.id, payload)
          .then(() => {
            setSaveStatus({ busy: false, message: 'Synced' });
          })
          .catch(error => {
            console.error('Failed to sync data to Supabase', error);
            setSaveStatus({ busy: false, message: 'Sync failed' });
          });
      }
    }, 800);

    return () => clearTimeout(saveTimerRef.current);
  }, [currentUser, semesters, dark, scaleName, priorGPA, priorCreds, ready, isSupabaseConfigured]);

  const pushUndoSnapshot = useCallback((label, snapshot) => {
    clearTimeout(undoTimerRef.current);
    setUndoToast({ label, snapshot });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 6500);
  }, []);

  const handleUndo = useCallback(() => {
    if (!undoToast?.snapshot) return;
    clearTimeout(undoTimerRef.current);
    setSemesters(undoToast.snapshot);
    setUndoToast(null);
  }, [undoToast]);

  useEffect(() => {
    if (!undoToast) return;
    const onKeyDown = e => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoToast, handleUndo]);

  useEffect(() => () => clearTimeout(undoTimerRef.current), []);

  const allCourses = useMemo(
    () => semesters.flatMap(semester => semester.courses),
    [semesters]
  );

  const cgpa = useMemo(
    () => calcWeightedCGPA(semesters, scale, { priorGPA, priorCreds }),
    [semesters, scale, priorGPA, priorCreds]
  );

  const cgpaOwn = useMemo(() => calcWeightedCGPA(semesters, scale), [semesters, scale]);

  const totalCreds = useMemo(
    () =>
      allCourses
        .filter(
          course =>
            !isNonGpaCourse(course) &&
            course.grade in scale.points &&
            !isPendingGrade(course.grade) &&
            Number(course.credits) > 0
        )
        .reduce((sum, course) => sum + Number(course.credits), 0),
    [allCourses, scale]
  );

  const totalNonGpaCreds = useMemo(
    () =>
      allCourses
        .filter(course => isNonGpaCourse(course) && Number(course.credits) > 0)
        .reduce((sum, course) => sum + Number(course.credits), 0),
    [allCourses]
  );

  const chartData = useMemo(
    () =>
      semesters
        .map(semester => {
          const gpaValue = calcGPA(semester.courses, scale);
          return gpaValue !== null
            ? {
                id: semester.id,
                name: semester.name,
                gpa: parseFloat(gpaValue.toFixed(2)),
                credits: semCreds(semester, scale.points),
              }
            : null;
        })
        .filter(Boolean),
    [semesters, scale]
  );

  const gradeDistData = useMemo(() => {
    const counts = {};
    scale.grades.forEach(grade => {
      counts[grade] = 0;
    });
    allCourses.forEach(course => {
      if (!isNonGpaCourse(course) && course.grade in counts) counts[course.grade] += 1;
    });
    return scale.grades
      .filter(grade => counts[grade] > 0)
      .map(grade => ({ name: scale.labels?.[grade] ?? grade, value: counts[grade] }));
  }, [allCourses, scale]);

  const projGPA = useMemo(
    () =>
      calcWeightedCGPA(semesters, scale, {
        priorGPA,
        priorCreds,
        extraCourses: whatIf,
        extraWeight: Number(whatIfWeight) || 1,
      }),
    [semesters, scale, priorGPA, priorCreds, whatIf, whatIfWeight]
  );

  const targetResult = useMemo(
    () =>
      calcTargetGPA(semesters, scale, {
        priorGPA,
        priorCreds,
        targetGPA,
        futureCredits: targetCr,
        futureWeight: Number(whatIfWeight) || 1,
      }),
    [semesters, scale, priorGPA, priorCreds, targetGPA, targetCr, whatIfWeight]
  );

  const bestEntry = chartData.length
    ? chartData.reduce((best, current) => (current.gpa > best.gpa ? current : best), chartData[0])
    : null;

  const addSemester = useCallback(() => {
    const newId = uid();
    setSemesters(current => [
      ...current,
      { id: newId, name: `Semester ${current.length + 1}`, weight: 1, courses: [] },
    ]);
    return newId;
  }, []);

  const handleSelectSemester = useCallback(semesterId => {
    setTargetSemesterId(semesterId);
    setView('semesters');
  }, []);

  const updateSemester = (semesterId, patch) =>
    setSemesters(current =>
      current.map(semester =>
        semester.id === semesterId ? { ...semester, ...patch } : semester
      )
    );

  const deleteSemester = semesterId => {
    setSemesters(current => {
      const target = current.find(s => s.id === semesterId);
      if (target) {
        pushUndoSnapshot(`Deleted "${target.name}"`, current);
      }
      return current.filter(semester => semester.id !== semesterId);
    });
  };

  const addCourse = semesterId =>
    setSemesters(current =>
      current.map(semester =>
        semester.id === semesterId
          ? {
              ...semester,
              courses: [
                ...semester.courses,
                { id: uid(), name: '', credits: 3, grade: PENDING_GRADE, isNonGpa: false },
              ],
            }
          : semester
      )
    );

  const addNonGpaCourse = semesterId =>
    setSemesters(current =>
      current.map(semester =>
        semester.id === semesterId
          ? {
              ...semester,
              courses: [
                ...semester.courses,
                { id: uid(), name: '', credits: 2, grade: NON_GPA_GRADE, isNonGpa: true },
              ],
            }
          : semester
      )
    );

  const updateCourse = (semesterId, courseId, patch) =>
    setSemesters(current =>
      current.map(semester =>
        semester.id === semesterId
          ? {
              ...semester,
              courses: semester.courses.map(course =>
                course.id === courseId ? { ...course, ...patch } : course
              ),
            }
          : semester
      )
    );

  const deleteCourse = (semesterId, courseId) => {
    setSemesters(current => {
      const sem = current.find(s => s.id === semesterId);
      const course = sem?.courses?.find(c => c.id === courseId);
      if (course) {
        pushUndoSnapshot(`Removed "${course.name || 'Untitled module'}"`, current);
      }
      return current.map(semester =>
        semester.id === semesterId
          ? { ...semester, courses: semester.courses.filter(c => c.id !== courseId) }
          : semester
      );
    });
  };

  const importCourses = (semesterId, courses, options = {}) => {
    setSemesters(current =>
      current.map(semester => {
        if (semester.id !== semesterId) return semester;
        const importedCourses = courses.map(course => {
          const isNonGpa = Boolean(course.isNonGpa || isNonGpaGrade(course.grade));
          return {
            id: uid(),
            name: course.name,
            credits: course.credits || 3,
            grade: isPendingGrade(course.grade)
              ? PENDING_GRADE
              : scale.grades.includes(course.grade)
              ? course.grade
              : isNonGpa
              ? NON_GPA_GRADE
              : scale.grades[0],
            isNonGpa,
          };
        });
        return {
          ...semester,
          courses: options.replaceExisting
            ? importedCourses
            : [...semester.courses, ...importedCourses],
        };
      })
    );
  };

  const saveData = useCallback(async () => {
    if (!currentUser) {
      setSaveStatus({ busy: false, message: 'Sign in to save' });
      return;
    }

    const payload = { semesters, dark, scaleName, priorGPA, priorCreds };
    if (currentUser.id === GUEST_USER_ID || !isSupabaseConfigured) {
      saveUserData(currentUser.id, payload);
      setSaveStatus({ busy: false, message: 'Saved locally' });
      return;
    }

    setSaveStatus({ busy: true, message: 'Saving…' });
    try {
      await saveUserDataToSupabase(currentUser.id, payload);
      setSaveStatus({ busy: false, message: 'Synced' });
    } catch (error) {
      console.error('Failed to save user data', error);
      setSaveStatus({ busy: false, message: 'Save failed' });
    }
  }, [currentUser, dark, isSupabaseConfigured, priorCreds, priorGPA, scaleName, semesters]);

  const handleConfirmGuestMerge = () => {
    if (!guestMergeCandidate?.semesters?.length) {
      setGuestMergeCandidate(null);
      return;
    }
    const normalizedGuest = normalizeSemesters(guestMergeCandidate.semesters, scale.grades[0]);
    userModifiedRef.current = true;
    setSemesters(current => mergeSemesters(current, normalizedGuest));
    removeJSON(`gpa-vault-data-${GUEST_USER_ID}`);
    setGuestMergeCandidate(null);
  };

  const handleDismissGuestMerge = (clearGuest = false) => {
    if (clearGuest) {
      removeJSON(`gpa-vault-data-${GUEST_USER_ID}`);
    }
    setGuestMergeCandidate(null);
  };

  const exportCSV = () => {
    const rows = [
      ['Semester', 'Course', 'Credits', 'Type', 'Grade', 'Grade Points'],
      ...semesters.flatMap(semester =>
        semester.courses.map(course => {
          const nonGpa = isNonGpaCourse(course);
          return [
            `"${semester.name.replace(/"/g, '""')}"`,
            `"${course.name.replace(/"/g, '""')}"`,
            course.credits,
            nonGpa ? 'Non-GPA' : 'GPA',
            course.grade,
            nonGpa ? 'N/A' : (scale.points[course.grade] ?? ''),
          ];
        })
      ),
    ];
    const blob = new Blob([rows.map(row => row.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gpa_data.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setGoogleLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        setAuthError('Google sign-in requires Supabase environment variables.');
        return;
      }

      if (isGuest && semesters.length > 0) {
        saveUserData(GUEST_USER_ID, { semesters, dark, scaleName, priorGPA, priorCreds });
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });

      if (error) throw error;
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await saveData();
    } catch (error) {
      console.error('Failed to save before logout', error);
    }

    if (!isGuest) {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      } else {
        logoutUser();
      }
    }

    clearTimeout(saveTimerRef.current);
    setCurrentUser(null);
    setSemesters([]);
    setSaveStatus({ busy: false, message: '' });
    isHydratingRef.current = true;
    userModifiedRef.current = false;
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {!currentUser ? (
        <AuthModal
          onGoogleLogin={handleGoogleLogin}
          onContinueAsGuest={() => setCurrentUser({ id: GUEST_USER_ID, email: 'Guest' })}
          isGoogleLoading={googleLoading}
          error={authError}
          theme={theme}
        />
      ) : (
        <div className="min-h-screen flex flex-col lg:flex-row">
          <TopNav
            view={view}
            setView={setView}
            theme={theme}
            currentUser={currentUser}
            isGuest={isGuest}
            onGoogleLogin={isSupabaseConfigured ? handleGoogleLogin : null}
            onLogout={handleLogout}
            onToggleTheme={() => setDark(value => !value)}
            onToggleSettings={() => setShowSettings(value => !value)}
            onExportCSV={exportCSV}
            saveStatus={saveStatus}
            cgpa={cgpa}
            scale={scale}
            scaleName={scaleName}
            totalCreds={totalCreds}
            semesterCount={semesters.length}
          />

          {/* Settings Slide-Over Sheet */}
          <Sheet open={showSettings} onOpenChange={setShowSettings}>
            <SheetContent side="right" className="overflow-y-auto space-y-6">
              <SheetHeader>
                <SheetTitle>Settings</SheetTitle>
                <SheetDescription>
                  Manage grading scale, prior transfer credits, and display theme.
                </SheetDescription>
              </SheetHeader>

              <Separator />

              <div className="space-y-2.5">
                <h3 className="text-xs font-medium text-muted-foreground">Grading Scale</h3>
                <div className="space-y-1.5">
                  {Object.entries(SCALES).map(([name, sc]) => {
                    const active = scaleName === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setScaleName(name)}
                        className={cn(
                          'flex w-full items-center justify-between rounded-md border px-3 py-2.5 text-left transition-colors',
                          active
                            ? 'border-foreground/40 bg-accent'
                            : 'border-border bg-card hover:bg-accent/40'
                        )}
                      >
                        <div>
                          <div className="text-[13px] font-medium text-foreground">{name}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                            Max {sc.max} · {sc.grades.slice(0, 4).join(', ')}…
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 text-foreground shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium text-muted-foreground">
                    Prior Transfer Record
                  </h3>
                  {priorGPA !== '' && priorCreds !== '' && (
                    <Badge variant="secondary">Active</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Optional prior GPA on the {scale.max} scale and completed credits.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-muted-foreground">
                      Previous GPA (0–{scale.max})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={scale.max}
                      step={0.01}
                      placeholder={`0–${scale.max}`}
                      value={priorGPA}
                      onChange={e => setPriorGPA(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-muted-foreground">Prior Credits</label>
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      placeholder="60"
                      value={priorCreds}
                      onChange={e => setPriorCreds(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </div>
                </div>
                {(priorGPA !== '' || priorCreds !== '') && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPriorGPA('');
                      setPriorCreds('');
                    }}
                    className="h-7 px-2 text-xs text-muted-foreground"
                  >
                    Clear prior record
                  </Button>
                )}
              </div>

              <Separator />

              <div className="flex items-center justify-between rounded-md border border-border p-3">
                <div className="flex items-center gap-2.5">
                  {dark ? (
                    <Moon className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Sun className="h-4 w-4 text-muted-foreground" />
                  )}
                  <div>
                    <div className="text-[13px] font-medium text-foreground">Dark appearance</div>
                    <div className="text-xs text-muted-foreground">
                      {dark ? 'Neutral dark surface' : 'Clean light surface'}
                    </div>
                  </div>
                </div>
                <Switch checked={dark} onCheckedChange={setDark} />
              </div>

              {isGuest && isSupabaseConfigured && (
                <div className="rounded-md border border-border bg-secondary/40 p-3.5 space-y-2.5">
                  <div className="text-xs font-medium text-foreground">Guest session</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Your semesters are saved locally. Sign in with Google anytime to merge them into cloud sync.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                    className="w-full"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Sign in with Google
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>

          {/* Guest-to-Google Merge Dialog */}
          <Dialog
            open={Boolean(guestMergeCandidate)}
            onOpenChange={open => !open && handleDismissGuestMerge(false)}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Import guest semesters?</DialogTitle>
                <DialogDescription>
                  We found{' '}
                  <strong className="text-foreground">
                    {guestMergeCandidate?.semesters?.length || 0}{' '}
                    {(guestMergeCandidate?.semesters?.length || 0) === 1
                      ? 'semester'
                      : 'semesters'}
                  </strong>{' '}
                  saved locally from your guest session. Merge them into your Google account?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="mt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleDismissGuestMerge(true)}
                >
                  Discard local data
                </Button>
                <Button type="button" onClick={handleConfirmGuestMerge}>
                  <CloudUpload className="h-3.5 w-3.5" />
                  Merge semesters
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Main Workspace Canvas */}
          <main className="flex-1 min-w-0">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-6 pb-28">
              {view === 'dashboard' && (
                <DashboardView
                  semesters={semesters}
                  scale={scale}
                  scaleName={scaleName}
                  theme={theme}
                  priorGPA={priorGPA}
                  priorCreds={priorCreds}
                  chartData={chartData}
                  cgpa={cgpa}
                  cgpaOwn={cgpaOwn}
                  totalCreds={totalCreds}
                  totalNonGpaCreds={totalNonGpaCreds}
                  bestEntry={bestEntry}
                  addSemester={addSemester}
                  setView={setView}
                  onSelectSemester={handleSelectSemester}
                />
              )}

              {view === 'semesters' && (
                <SemestersView
                  semesters={semesters}
                  scale={scale}
                  scaleName={scaleName}
                  theme={theme}
                  addSemester={addSemester}
                  updateSemester={updateSemester}
                  deleteSemester={deleteSemester}
                  addCourse={addCourse}
                  addNonGpaCourse={addNonGpaCourse}
                  updateCourse={updateCourse}
                  deleteCourse={deleteCourse}
                  importCourses={importCourses}
                  onSave={saveData}
                  saveStatus={saveStatus}
                  cgpa={cgpa}
                  cgpaOwn={cgpaOwn}
                  totalCreds={totalCreds}
                  totalNonGpaCreds={totalNonGpaCreds}
                  priorGPA={priorGPA}
                  priorCreds={priorCreds}
                  bestEntry={bestEntry}
                  targetSemesterId={targetSemesterId}
                  onClearTargetSemester={() => setTargetSemesterId(null)}
                />
              )}

              {view === 'analytics' && (
                <AnalyticsView
                  semesters={semesters}
                  scale={scale}
                  theme={theme}
                  chartData={chartData}
                  allCourses={allCourses}
                  cgpa={cgpa}
                  gradeDistData={gradeDistData}
                />
              )}

              {view === 'whatif' && (
                <WhatIfView
                  scale={scale}
                  theme={theme}
                  allCourses={allCourses}
                  whatIf={whatIf}
                  setWhatIf={setWhatIf}
                  whatIfWeight={whatIfWeight}
                  setWhatIfWeight={setWhatIfWeight}
                  targetGPA={targetGPA}
                  setTargetGPA={setTargetGPA}
                  targetCr={targetCr}
                  setTargetCr={setTargetCr}
                  projGPA={projGPA}
                  targetResult={targetResult}
                  scaleName={scaleName}
                  cgpa={cgpa}
                />
              )}
            </div>
          </main>

          {/* Undo Toast */}
          {undoToast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs shadow-lg animate-in fade-in slide-in-from-bottom-3"
            >
              <span className="text-foreground font-medium">{undoToast.label}</span>
              <Button type="button" size="sm" variant="outline" onClick={handleUndo}>
                <Undo2 className="h-3 w-3" />
                Undo
              </Button>
              <button
                type="button"
                onClick={() => setUndoToast(null)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
