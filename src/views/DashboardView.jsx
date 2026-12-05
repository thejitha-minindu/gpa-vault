import {
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, ChevronRight, Plus } from 'lucide-react';
import GpaRing from '@/components/GpaRing';
import {
  calcGPA,
  fmt,
  gColDyn,
  isNonGpaCourse,
  isPendingGrade,
  semCreds,
  semNonGpaCreds,
  semPendingCreds,
} from '@/utils/gpa';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export default function DashboardView({
  semesters,
  scale,
  scaleName,
  theme,
  priorGPA,
  priorCreds,
  chartData,
  cgpa,
  cgpaOwn,
  totalCreds,
  totalNonGpaCreds = 0,
  bestEntry,
  addSemester,
  setView,
  onSelectSemester,
}) {
  const standingColor = gColDyn(cgpa, scale.max);
  const ttStyle = {
    background: theme.ttBg,
    border: `1px solid ${theme.border}`,
    borderRadius: 6,
    color: theme.text,
    fontSize: 12,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
  };

  const totalPendingCreds = (semesters || [])
    .flatMap(s => s.courses || [])
    .filter(c => !isNonGpaCourse(c) && isPendingGrade(c.grade) && Number(c.credits) > 0)
    .reduce((sum, c) => sum + Number(c.credits), 0);

  const standing = cgpa
    ? cgpa >= scale.max * 0.875
      ? 'First Class'
      : cgpa >= scale.max * 0.75
      ? 'Good Standing'
      : 'Passing'
    : 'No graded data';

  const handleNewSemester = () => {
    const newId = addSemester();
    if (newId && onSelectSemester) onSelectSemester(newId);
    else setView('semesters');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {scaleName}
            {priorGPA && priorCreds
              ? ` · Prior transfer record: ${parseFloat(priorGPA).toFixed(2)} GPA (${priorCreds} cr)`
              : ' · Live academic performance summary'}
          </p>
        </div>

        <Button type="button" onClick={handleNewSemester}>
          <Plus className="h-3.5 w-3.5" />
          New semester
        </Button>
      </div>

      {/* Unified 4-Cell Metric Strip (Zero Card-ception) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-border bg-card divide-y lg:divide-y-0 lg:divide-x divide-border">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-muted-foreground">Cumulative GPA</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {fmt(cgpa)}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              / {scale.max}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className="h-1.5 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: standingColor }}
            />
            <span>{priorGPA && priorCreds ? 'Incl. prior record' : standing}</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-l border-border lg:border-l-0">
          <div className="text-xs font-medium text-muted-foreground">Own GPA</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {fmt(cgpaOwn)}
          </div>
          <div className="mt-1.5 text-xs text-muted-foreground">Logged semesters only</div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-muted-foreground">Total Credits</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {(totalCreds || 0) + (totalNonGpaCreds || 0)}
          </div>
          <div className="mt-1.5 text-xs text-muted-foreground truncate">
            {[
              totalNonGpaCreds > 0
                ? `${totalCreds} GPA · ${totalNonGpaCreds} non-GPA`
                : `${semesters.length} ${semesters.length === 1 ? 'semester' : 'semesters'}`,
              totalPendingCreds > 0 ? `${totalPendingCreds} pending` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>

        <button
          type="button"
          disabled={!bestEntry?.id}
          onClick={() => bestEntry?.id && onSelectSemester?.(bestEntry.id)}
          className={cn(
            'p-4 sm:p-5 text-left border-l border-border lg:border-l-0 transition-colors',
            bestEntry?.id && 'hover:bg-accent/40 cursor-pointer'
          )}
        >
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Best Semester</span>
            {bestEntry?.id && <ArrowUpRight className="h-3.5 w-3.5" />}
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {bestEntry ? fmt(bestEntry.gpa) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-muted-foreground truncate">
            {bestEntry?.name ?? 'No graded terms'}
          </div>
        </button>
      </div>

      {/* Main Asymmetric Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5 items-start">
        {/* Semesters Ledger Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border py-3.5 px-4">
            <CardTitle className="text-sm font-semibold">Semester Breakdown</CardTitle>
            {semesters.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setView('semesters')}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Open editor
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </CardHeader>

          {semesters.length === 0 ? (
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                No semesters recorded yet. Add your first semester to begin calculating your GPA.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={handleNewSemester}>
                <Plus className="h-3.5 w-3.5" />
                Add Semester 1
              </Button>
            </CardContent>
          ) : (
            <div>
              <div className="grid grid-cols-[1fr_92px_72px_20px] gap-3 border-b border-border bg-muted/40 px-4 py-2 text-[11px] font-medium text-muted-foreground">
                <span>Semester</span>
                <span className="text-right">Credits</span>
                <span className="text-right">GPA</span>
                <span />
              </div>

              <div className="divide-y divide-border/70">
                {semesters.map(semester => {
                  const gpaValue = calcGPA(semester.courses, scale);
                  const creditsValue = semCreds(semester, scale.points);
                  const pendingCredits = semPendingCreds(semester);
                  const nonGpaCredits = semNonGpaCreds(semester);
                  const pct = gpaValue !== null ? (gpaValue / scale.max) * 100 : 0;

                  return (
                    <button
                      key={semester.id}
                      type="button"
                      onClick={() =>
                        onSelectSemester
                          ? onSelectSemester(semester.id)
                          : setView('semesters')
                      }
                      className="group w-full grid grid-cols-[1fr_92px_72px_20px] gap-3 items-center px-4 py-3 text-left transition-colors hover:bg-muted/35"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-foreground">
                            {semester.name}
                          </span>
                          {Number(semester.weight ?? 1) !== 1 && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              ×{semester.weight}
                            </span>
                          )}
                        </div>
                        <Progress
                          value={pct}
                          className="h-1 max-w-[220px]"
                          indicatorClassName="bg-foreground/80"
                        />
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-xs text-foreground tabular-nums">
                          {creditsValue} cr
                        </div>
                        {(nonGpaCredits > 0 || pendingCredits > 0) && (
                          <div className="text-[10px] text-muted-foreground truncate">
                            {[
                              nonGpaCredits > 0 ? `${nonGpaCredits} ngpa` : null,
                              pendingCredits > 0 ? `${pendingCredits} pend` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                      </div>

                      <div className="text-right font-mono text-sm font-semibold text-foreground tabular-nums">
                        {fmt(gpaValue)}
                      </div>

                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Right Side Column: Standing + Sparkline */}
        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Academic Standing</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center pt-2 pb-5">
              <GpaRing gpa={cgpa} max={scale.max} col={standingColor} />
              <div className="mt-4 w-full space-y-2 border-t border-border pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Classification</span>
                  <span className="font-medium text-foreground">{standing}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">GPA Credits</span>
                  <span className="font-mono text-foreground tabular-nums">{totalCreds || 0}</span>
                </div>
                {totalNonGpaCreds > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Non-GPA Credits</span>
                    <span className="font-mono text-foreground tabular-nums">
                      {totalNonGpaCreds}
                    </span>
                  </div>
                )}
                {totalPendingCreds > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Pending Credits</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                      {totalPendingCreds}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {chartData.length >= 2 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold">GPA Trend</CardTitle>
                <button
                  type="button"
                  onClick={() => setView('analytics')}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Details →
                </button>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={124}>
                  <AreaChart data={chartData} margin={{ top: 6, right: 6, bottom: 0, left: -28 }}>
                    <defs>
                      <linearGradient id="overviewTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={theme.chartStroke} stopOpacity={0.18} />
                        <stop offset="95%" stopColor={theme.chartStroke} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 10 }}
                    />
                    <YAxis
                      domain={[0, scale.max]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 10 }}
                      tickCount={4}
                    />
                    <Tooltip contentStyle={ttStyle} />
                    <Area
                      type="monotone"
                      dataKey="gpa"
                      stroke={theme.chartStroke}
                      fill="url(#overviewTrend)"
                      strokeWidth={1.75}
                      dot={{ fill: theme.chartStroke, r: 3, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
