import { useState } from 'react';
import { Check, ChevronDown, Clock } from 'lucide-react';
import { isPendingGrade, PENDING_GRADE } from '@/utils/gpa';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';

export default function GradeSelect({
  value,
  onChange,
  scale,
  width,
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);

  const isPending = isPendingGrade(value);
  const currentGrade = isPending ? PENDING_GRADE : value;
  const gradePoints = scale?.points?.[currentGrade];

  const handleSelect = gradeVal => {
    onChange(gradeVal);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={next => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          style={width ? { width } : undefined}
          className={cn(
            'flex h-8 w-full items-center justify-between gap-2 rounded-md border px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            isPending
              ? 'border-amber-500/30 bg-amber-500/5 font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-500/10'
              : 'border-transparent bg-transparent font-medium text-foreground hover:border-border hover:bg-accent/50',
            open && 'border-ring bg-background',
            className
          )}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            {isPending ? (
              <>
                <Clock className="h-3 w-3 shrink-0" />
                <span className="truncate">Pending</span>
              </>
            ) : (
              <>
                <span className="font-semibold truncate">
                  {scale?.labels?.[currentGrade] ?? currentGrade}
                </span>
                {gradePoints !== undefined && (
                  <span className="font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
                    {gradePoints.toFixed(scale?.max >= 10 ? 0 : 1)}
                  </span>
                )}
              </>
            )}
          </span>
          <ChevronDown
            className={cn(
              'h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-150',
              open && 'rotate-180'
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-48 p-1">
        <button
          type="button"
          onClick={() => handleSelect(PENDING_GRADE)}
          className={cn(
            'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors',
            isPending
              ? 'bg-accent font-medium text-amber-700 dark:text-amber-400'
              : 'text-amber-700 dark:text-amber-400 hover:bg-accent'
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            Result Pending
          </span>
          {isPending && <Check className="h-3.5 w-3.5 shrink-0" />}
        </button>

        <div className="my-1 border-t border-border" />

        <div className="max-h-60 overflow-y-auto space-y-0.5">
          {(scale?.grades || []).map(grade => {
            const pts = scale.points[grade];
            const isSelected = !isPending && currentGrade === grade;

            return (
              <button
                key={grade}
                type="button"
                onClick={() => handleSelect(grade)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors',
                  isSelected
                    ? 'bg-accent font-semibold text-foreground'
                    : 'text-foreground hover:bg-accent/70'
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>{scale.labels?.[grade] ?? grade}</span>
                  {isSelected && <Check className="h-3 w-3 text-foreground" />}
                </span>
                {pts !== undefined && (
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {pts.toFixed(scale.max >= 10 ? 0 : 1)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
