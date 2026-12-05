import { useEffect, useState } from 'react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Focus,
  Loader2,
  Plus,
  Save,
} from 'lucide-react';
import SemesterCard from '@/components/SemesterCard';
import { calcGPA, fmt, semCreds } from '@/utils/gpa';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function SemestersView({
  semesters,
  scale,
  addSemester,
  updateSemester,
  deleteSemester,
  addCourse,
  addNonGpaCourse,
  updateCourse,
  deleteCourse,
  importCourses,
  onSave,
  saveStatus,
  totalCreds,
  totalNonGpaCreds = 0,
  targetSemesterId,
  onClearTargetSemester,
}) {
  const [collapsedMap, setCollapsedMap] = useState({});
  const [focusMode, setFocusMode] = useState(false);
  const [activeSemId, setActiveSemId] = useState(
    semesters[0]?.id ? String(semesters[0].id) : null
  );

  const allCollapsed = semesters.length > 0 && semesters.every(s => collapsedMap[s.id]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const semId = entry.target.id.replace('semester-', '');
            setActiveSemId(semId);
          }
        });
      },
      { rootMargin: '-80px 0px -55% 0px', threshold: 0.1 }
    );

    semesters.forEach(s => {
      const el = document.getElementById(`semester-${s.id}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [semesters]);

  const toggleAll = () => {
    if (allCollapsed) {
      setCollapsedMap({});
    } else {
      const all = {};
      semesters.forEach(s => {
        all[s.id] = true;
      });
      setCollapsedMap(all);
    }
  };

  const toggleFocusMode = () => {
    setFocusMode(prev => {
      const next = !prev;
      if (next) {
        const targetId = activeSemId || semesters[0]?.id;
        const newMap = {};
        semesters.forEach(s => {
          newMap[s.id] = String(s.id) !== String(targetId);
        });
        setCollapsedMap(newMap);
      }
      return next;
    });
  };

  const handleToggleCard = id => {
    if (focusMode) {
      if (collapsedMap[id]) {
        const newMap = {};
        semesters.forEach(s => {
          newMap[s.id] = s.id !== id;
        });
        setCollapsedMap(newMap);
        setActiveSemId(String(id));
      } else {
        setCollapsedMap(prev => ({ ...prev, [id]: true }));
      }
    } else {
      setCollapsedMap(prev => ({ ...prev, [id]: !prev[id] }));
    }
  };

  const scrollToSemester = id => {
    const el = document.getElementById(`semester-${id}`);
    if (el) {
      const stickyHeader = document.getElementById('semesters-sticky-header');
      const stickyH = stickyHeader ? stickyHeader.offsetHeight : 88;
      const topOffset = stickyH + 24;
      const y = el.getBoundingClientRect().top + window.pageYOffset - topOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });

      el.classList.add('ring-1', 'ring-foreground/50');
      setTimeout(() => {
        el.classList.remove('ring-1', 'ring-foreground/50');
      }, 1200);
    }
  };

  const handleJump = id => {
    if (focusMode) {
      const newMap = {};
      semesters.forEach(s => {
        newMap[s.id] = String(s.id) !== String(id);
      });
      setCollapsedMap(newMap);
    } else {
      setCollapsedMap(prev => ({ ...prev, [id]: false }));
    }
    setActiveSemId(String(id));
    setTimeout(() => scrollToSemester(id), 60);
  };

  useEffect(() => {
    if (!targetSemesterId) return;

    if (focusMode) {
      const newMap = {};
      semesters.forEach(s => {
        newMap[s.id] = String(s.id) !== String(targetSemesterId);
      });
      setCollapsedMap(newMap);
    } else {
      setCollapsedMap(prev => ({ ...prev, [targetSemesterId]: false }));
    }
    setActiveSemId(String(targetSemesterId));

    const timer = setTimeout(() => {
      scrollToSemester(targetSemesterId);
      if (onClearTargetSemester) onClearTargetSemester();
    }, 120);

    return () => clearTimeout(timer);
  }, [targetSemesterId, semesters, focusMode, onClearTargetSemester]);

  return (
    <div className="space-y-5">
      {/* Sticky Minimal Header & Quick-Jump Bar */}
      <div
        id="semesters-sticky-header"
        className="sticky top-12 lg:top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3 pb-3 bg-background/95 backdrop-blur-md border-b border-border space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Semesters</h1>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {semesters.length} {semesters.length === 1 ? 'semester' : 'semesters'} ·{' '}
              {totalCreds || 0} GPA cr
              {totalNonGpaCreds > 0 ? ` · ${totalNonGpaCreds} non-GPA cr` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {semesters.length >= 2 && (
              <Button
                type="button"
                variant={focusMode ? 'secondary' : 'outline'}
                size="sm"
                onClick={toggleFocusMode}
                title="Keep only one semester expanded at a time"
              >
                <Focus className="h-3.5 w-3.5" />
                Focus{focusMode ? ': On' : ''}
              </Button>
            )}

            {semesters.length > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={toggleAll}>
                {allCollapsed ? (
                  <>
                    <ChevronsUpDown className="h-3.5 w-3.5" />
                    Expand all
                  </>
                ) : (
                  <>
                    <ChevronsDownUp className="h-3.5 w-3.5" />
                    Collapse all
                  </>
                )}
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSave}
              disabled={saveStatus?.busy}
            >
              {saveStatus?.busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save
            </Button>

            <Button type="button" size="sm" onClick={addSemester}>
              <Plus className="h-3.5 w-3.5" />
              New semester
            </Button>
          </div>
        </div>

        {/* Clean Horizontal Semester Strip */}
        {semesters.length >= 2 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {semesters.map(semester => {
              const semGpa = calcGPA(semester.courses, scale);
              const semCredits = semCreds(semester, scale.points);
              const isActive = activeSemId === String(semester.id);

              return (
                <button
                  key={semester.id}
                  type="button"
                  onClick={() => handleJump(semester.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs whitespace-nowrap shrink-0 transition-colors',
                    isActive
                      ? 'border-foreground/30 bg-accent text-foreground font-medium'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/50'
                  )}
                >
                  <span>{semester.name}</span>
                  <span className="font-mono text-[11px] font-medium text-foreground tabular-nums">
                    {fmt(semGpa)}
                  </span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {semCredits}cr
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Semester Ledger List */}
      {semesters.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/50 py-14 px-6 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            No semesters yet. Create your first semester to start logging courses.
          </p>
          <Button type="button" size="sm" onClick={addSemester}>
            <Plus className="h-3.5 w-3.5" />
            Add Semester 1
          </Button>
        </div>
      ) : (
        <div>
          {semesters.map(semester => (
            <SemesterCard
              key={semester.id}
              semester={semester}
              scale={scale}
              isOpen={!collapsedMap[semester.id]}
              onToggle={() => handleToggleCard(semester.id)}
              onUpdate={patch => updateSemester(semester.id, patch)}
              onDelete={() => deleteSemester(semester.id)}
              onAddCourse={() => addCourse(semester.id)}
              onAddNonGpaCourse={() => addNonGpaCourse(semester.id)}
              onUpdateCourse={(courseId, patch) => updateCourse(semester.id, courseId, patch)}
              onDeleteCourse={courseId => deleteCourse(semester.id, courseId)}
              onImportCourses={(courses, options) => importCourses(semester.id, courses, options)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
