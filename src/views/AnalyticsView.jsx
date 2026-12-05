import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { fmt, isNonGpaCourse, isPendingGrade } from '@/utils/gpa';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const DIST_COLORS = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#f97316', '#ef4444'];

export default function AnalyticsView({
  scale,
  theme,
  chartData,
  allCourses,
  cgpa,
  gradeDistData,
}) {
  const ttStyle = {
    background: theme.ttBg,
    border: `1px solid ${theme.border}`,
    borderRadius: 6,
    color: theme.text,
    fontSize: 12,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
  };

  const nonGpaCount = allCourses.filter(course => isNonGpaCourse(course)).length;
  const pendingCount = allCourses.filter(
    course => !isNonGpaCourse(course) && isPendingGrade(course.grade)
  ).length;
  const gradedCount = allCourses.filter(
    course =>
      !isNonGpaCourse(course) &&
      course.grade in scale.points &&
      !isPendingGrade(course.grade)
  ).length;

  const summaryItems = chartData.length
    ? [
        { label: 'Cumulative GPA', val: fmt(cgpa) },
        { label: 'Best Term', val: fmt(Math.max(...chartData.map(item => item.gpa))) },
        { label: 'Lowest Term', val: fmt(Math.min(...chartData.map(item => item.gpa))) },
        {
          label: 'Avg Credits / Term',
          val: (
            chartData.reduce((sum, item) => sum + item.credits, 0) / chartData.length
          ).toFixed(1),
        },
        { label: 'Graded Courses', val: `${gradedCount} / ${allCourses.length}` },
        ...(nonGpaCount > 0 || pendingCount > 0
          ? [
              {
                label: 'Excluded',
                val: [
                  nonGpaCount > 0 ? `${nonGpaCount} ngpa` : null,
                  pendingCount > 0 ? `${pendingCount} pend` : null,
                ]
                  .filter(Boolean)
                  .join(' · '),
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Term-by-term performance, credit load, and grade distribution.
        </p>
      </div>

      {!chartData.length ? (
        <div className="rounded-lg border border-dashed border-border bg-card/50 py-14 text-center text-sm text-muted-foreground">
          Add at least one graded semester to view analytics.
        </div>
      ) : (
        <>
          {/* Clean Hairline Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 rounded-lg border border-border bg-card divide-y sm:divide-y-0 sm:divide-x divide-border">
            {summaryItems.map(({ label, val }) => (
              <div key={label} className="p-4">
                <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
                <div className="mt-1.5 font-mono text-lg font-semibold text-foreground tabular-nums">
                  {val}
                </div>
              </div>
            ))}
          </div>

          {chartData.length >= 2 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>GPA Progression</CardTitle>
                <CardDescription>Semester GPA across all graded terms</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
                    <defs>
                      <linearGradient id="analyticsArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={theme.chartStroke} stopOpacity={0.18} />
                        <stop offset="95%" stopColor={theme.chartStroke} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 11 }}
                    />
                    <YAxis
                      domain={[0, scale.max]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 11 }}
                      tickCount={5}
                    />
                    <Tooltip contentStyle={ttStyle} formatter={value => [value, 'GPA']} />
                    <Area
                      type="monotone"
                      dataKey="gpa"
                      stroke={theme.chartStroke}
                      fill="url(#analyticsArea)"
                      strokeWidth={2}
                      dot={{ fill: theme.chartStroke, r: 3.5, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Credit Load</CardTitle>
                <CardDescription>Graded credits completed per semester</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData} margin={{ top: 6, right: 8, bottom: 0, left: -24 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.sub, fontSize: 11 }}
                    />
                    <Tooltip contentStyle={ttStyle} formatter={value => [value, 'Credits']} />
                    <Bar
                      dataKey="credits"
                      fill={theme.barFill}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Grade Distribution</CardTitle>
                <CardDescription>Share of graded modules by letter grade</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                {gradeDistData.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    No graded courses yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={gradeDistData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={66}
                        innerRadius={38}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {gradeDistData.map((_, index) => (
                          <Cell
                            key={index}
                            fill={DIST_COLORS[index % DIST_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={ttStyle}
                        formatter={(value, name) => [
                          `${value} ${value === 1 ? 'course' : 'courses'}`,
                          name,
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: 11, color: theme.sub }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
