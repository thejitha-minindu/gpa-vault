import { useState } from 'react';
import {
  ChevronDown,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import PictureImportPanel from './PictureImportPanel';
import GradeSelect from './GradeSelect';
import {
  calcGPA,
  fmt,
  isNonGpaCourse,
  isPendingGrade,
  semCreds,
  semNonGpaCreds,
  semPendingCreds,
} from '@/utils/gpa';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';

export default function SemesterCard({
  semester,
  scale,
  isOpen,
  onToggle,
  onUpdate,
  onDelete,
  onAddCourse,
  onAddNonGpaCourse,
  onUpdateCourse,
  onDeleteCourse,
  onImportCourses,
}) {
  const [internalOpen, setInternalOpen] = useState(true);
  const open = isOpen !== undefined ? isOpen : internalOpen;
  const toggleOpen = () => {
    if (onToggle) onToggle();
    else setInternalOpen(v => !v);
  };

  const [editing, setEditing] = useState(false);
  const [showPictureImport, setShowPictureImport] = useState(false);
  const [nameVal, setNameVal] = useState(semester.name);

  const gpa = calcGPA(semester.courses, scale);
  const credits = semCreds(semester, scale.points);
  const pendingCredits = semPendingCreds(semester);
  const nonGpaCredits = semNonGpaCreds(semester);

  const commitName = () => {
    const trimmed = nameVal.trim();
    if (trimmed) onUpdate({ name: trimmed });
    else setNameVal(semester.name);
    setEditing(false);
  };

  return (
    <section
      id={`semester-${semester.id}`}
      className="mb-4 scroll-mt-28 rounded-lg border border-border bg-card transition-shadow"
    >
      {/* Header Row */}
      <div
        onClick={toggleOpen}
        className={cn(
          'flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none transition-colors hover:bg-accent/35',
          open ? 'rounded-t-lg' : 'rounded-lg'
        )}
      >
        <div className="flex flex-1 items-center gap-2.5 min-w-0">
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150',
              !open && '-rotate-90'
            )}
          />

          {editing ? (
            <Input
              autoFocus
              value={nameVal}
              onChange={e => setNameVal(e.target.value)}
              onBlur={commitName}
              onKeyDown={e => {
                if (e.key === 'Enter') commitName();
                if (e.key === 'Escape') {
                  setNameVal(semester.name);
                  setEditing(false);
                }
              }}
              onClick={e => e.stopPropagation()}
              className="h-7 max-w-[240px] bg-background font-medium text-sm"
            />
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h2
                className="truncate text-sm font-semibold text-foreground"
                onDoubleClick={e => {
                  e.stopPropagation();
                  setEditing(true);
                  setNameVal(semester.name);
                }}
              >
                {semester.name}
              </h2>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setEditing(true);
                  setNameVal(semester.name);
                }}
                aria-label={`Rename ${semester.name}`}
                className="rounded p-1 text-muted-foreground/50 transition-colors hover:bg-accent hover:text-foreground"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          )}

          <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums truncate">
            {credits} cr
            {nonGpaCredits > 0 ? ` · ${nonGpaCredits} non-GPA` : ''}
            {pendingCredits > 0 ? ` · ${pendingCredits} pending` : ''}
            {!open
              ? ` · ${semester.courses.length} ${semester.courses.length === 1 ? 'module' : 'modules'}`
              : ''}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3 shrink-0 ml-auto">
          <label
            className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap"
            onClick={e => e.stopPropagation()}
            title="Semester GPA weight multiplier"
          >
            <span className="text-[11px]">Weight</span>
            <Input
              type="number"
              min="0.1"
              step="0.1"
              value={semester.weight ?? 1}
              onChange={e => onUpdate({ weight: Number(e.target.value) })}
              onClick={e => e.stopPropagation()}
              className="h-7 w-14 px-1.5 font-mono text-xs text-center tabular-nums"
            />
          </label>

          <div className="flex items-baseline gap-1 min-w-[68px] justify-end">
            <span className="font-mono text-base font-semibold text-foreground tabular-nums">
              {fmt(gpa)}
            </span>
            <span className="text-[10px] uppercase text-muted-foreground">
              {gpa === null && pendingCredits > 0
                ? 'pend'
                : gpa === null && nonGpaCredits > 0 && credits === 0
                ? 'ngpa'
                : 'gpa'}
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={e => {
              e.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${semester.name}`}
            className="text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Ledger Table */}
      {open && (
        <div>
          {/* Desktop Table Header */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_68px_82px_148px_52px_32px] gap-2 border-y border-border bg-muted/40 px-4 py-1.5 text-[11px] font-medium text-muted-foreground">
            <span>Module</span>
            <span className="text-center">Credits</span>
            <span className="text-center">Type</span>
            <span>Grade</span>
            <span className="text-right pr-1">Points</span>
            <span />
          </div>

          {semester.courses.length === 0 ? (
            <div className="border-t border-border sm:border-t-0 px-4 py-8 text-center text-xs text-muted-foreground">
              No modules in this semester yet. Add a module below or import from an image.
            </div>
          ) : (
            <div className="divide-y divide-border/70 border-t border-border sm:border-t-0">
              {semester.courses.map(course => {
                const isCourseNonGpa = isNonGpaCourse(course);
                const isPending = isPendingGrade(course.grade);
                const gradePoints = scale.points[course.grade];

                return (
                  <div
                    key={course.id}
                    className="group px-4 py-2 sm:py-1.5 grid grid-cols-1 sm:grid-cols-[1fr_68px_82px_148px_52px_32px] gap-2 items-center transition-colors hover:bg-muted/25"
                  >
                    {/* Course Name */}
                    <div className="flex items-center gap-2 sm:contents">
                      <Input
                        placeholder="Untitled module"
                        value={course.name}
                        onChange={e => onUpdateCourse(course.id, { name: e.target.value })}
                        className="h-8 border-transparent bg-transparent px-2 text-[13px] hover:border-border focus-visible:border-ring focus-visible:bg-background"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDeleteCourse(course.id)}
                        aria-label={`Delete ${course.name || 'course'}`}
                        className="sm:hidden text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {/* Mobile Sub-row */}
                    <div className="grid grid-cols-[64px_76px_1fr_44px] sm:contents gap-2 items-center">
                      <Input
                        type="number"
                        value={course.credits}
                        min={0.5}
                        max={12}
                        step={0.5}
                        aria-label="Credits"
                        onChange={e => onUpdateCourse(course.id, { credits: e.target.value })}
                        className="h-8 border-transparent bg-transparent px-1.5 text-center font-mono text-xs tabular-nums hover:border-border focus-visible:border-ring focus-visible:bg-background"
                      />

                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCourse(course.id, { isNonGpa: !isCourseNonGpa })
                          }
                          title={
                            isCourseNonGpa
                              ? 'Excluded from GPA calculation. Click to include.'
                              : 'Included in GPA calculation. Click to mark Non-GPA.'
                          }
                          className={cn(
                            'h-6 rounded border px-2 text-[11px] font-medium transition-colors whitespace-nowrap',
                            isCourseNonGpa
                              ? 'border-border bg-secondary text-foreground'
                              : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
                          )}
                        >
                          {isCourseNonGpa ? 'Non-GPA' : 'GPA'}
                        </button>
                      </div>

                      <GradeSelect
                        value={course.grade}
                        onChange={grade => onUpdateCourse(course.id, { grade })}
                        scale={scale}
                      />

                      <div className="text-right pr-1 font-mono text-xs tabular-nums">
                        {isCourseNonGpa ? (
                          <span className="text-[11px] text-muted-foreground">Excl.</span>
                        ) : isPending ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className="text-foreground font-medium">
                            {gradePoints?.toFixed(scale.max >= 10 ? 0 : 1) ?? '—'}
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDeleteCourse(course.id)}
                      aria-label={`Delete ${course.name || 'course'}`}
                      className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-opacity"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer Action Strip */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/20 px-3 py-2 rounded-b-lg">
            <Button type="button" variant="ghost" size="sm" onClick={onAddCourse}>
              <Plus className="h-3.5 w-3.5" />
              Add module
            </Button>

            {onAddNonGpaCourse && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onAddNonGpaCourse}
                className="text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
                Non-GPA module
              </Button>
            )}

            <Button
              type="button"
              variant={showPictureImport ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowPictureImport(value => !value)}
              className="text-muted-foreground hover:text-foreground"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Import from image
            </Button>
          </div>

          {showPictureImport && (
            <div className="border-t border-border px-4 pb-4">
              <PictureImportPanel
                scale={scale}
                onClose={() => setShowPictureImport(false)}
                onImport={(courses, options) => onImportCourses(courses, options)}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
