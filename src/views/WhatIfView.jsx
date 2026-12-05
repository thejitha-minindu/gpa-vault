import { AlertTriangle, Plus, RotateCcw, X } from 'lucide-react';
import { fmt, uid } from '@/utils/gpa';
import GradeSelect from '@/components/GradeSelect';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function WhatIfView({
  scale,
  whatIf,
  setWhatIf,
  whatIfWeight,
  setWhatIfWeight,
  targetGPA,
  setTargetGPA,
  targetCr,
  setTargetCr,
  projGPA,
  targetResult,
  scaleName,
  cgpa,
}) {
  const delta = cgpa != null && projGPA != null ? projGPA - cgpa : null;
  const hypotheticalCredits = whatIf
    .filter(row => row.grade in scale.points && Number(row.credits) > 0)
    .reduce((sum, row) => sum + Number(row.credits), 0);

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">What-If Planner</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Simulate upcoming courses against your weighted CGPA or solve for a target cumulative GPA.
        </p>
      </div>

      {/* Split-Pane Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5 items-start">
        <div className="space-y-5">
          {/* Hypothetical Courses Ledger */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0 border-b border-border py-3.5 px-4">
              <div>
                <CardTitle>Hypothetical Courses</CardTitle>
                <CardDescription className="mt-0.5">
                  Updates projected CGPA live using your active semester weights.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>Weight</span>
                  <Input
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={whatIfWeight}
                    onChange={e => setWhatIfWeight(e.target.value)}
                    className="h-7 w-14 text-center font-mono text-xs tabular-nums"
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setWhatIf([{ id: uid(), name: '', credits: 3, grade: scale.grades[0] }])
                  }
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </Button>
              </div>
            </CardHeader>

            <div>
              <div className="hidden sm:grid sm:grid-cols-[1fr_72px_156px_32px] gap-2 border-b border-border bg-muted/40 px-4 py-1.5 text-[11px] font-medium text-muted-foreground">
                <span>Course</span>
                <span className="text-center">Credits</span>
                <span>Expected Grade</span>
                <span />
              </div>

              <div className="divide-y divide-border/70">
                {whatIf.map((row, index) => (
                  <div
                    key={row.id}
                    className="group px-4 py-2 sm:py-1.5 grid grid-cols-1 sm:grid-cols-[1fr_72px_156px_32px] gap-2 items-center hover:bg-muted/25 transition-colors"
                  >
                    <div className="flex items-center gap-2 sm:contents">
                      <Input
                        placeholder={`Hypothetical course ${index + 1}`}
                        value={row.name}
                        onChange={e =>
                          setWhatIf(items =>
                            items.map(item =>
                              item.id === row.id ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        className="h-8 border-transparent bg-transparent px-2 text-[13px] hover:border-border focus-visible:border-ring focus-visible:bg-background"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          setWhatIf(items => items.filter(item => item.id !== row.id))
                        }
                        aria-label={`Remove ${row.name || 'course'}`}
                        className="sm:hidden text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-[72px_1fr] sm:contents gap-2 items-center">
                      <Input
                        type="number"
                        value={row.credits}
                        min={0.5}
                        max={12}
                        step={0.5}
                        onChange={e =>
                          setWhatIf(items =>
                            items.map(item =>
                              item.id === row.id ? { ...item, credits: e.target.value } : item
                            )
                          )
                        }
                        className="h-8 border-transparent bg-transparent px-1.5 text-center font-mono text-xs tabular-nums hover:border-border focus-visible:border-ring focus-visible:bg-background"
                      />

                      <GradeSelect
                        value={row.grade}
                        onChange={grade =>
                          setWhatIf(items =>
                            items.map(item =>
                              item.id === row.id ? { ...item, grade } : item
                            )
                          )
                        }
                        scale={scale}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setWhatIf(items => items.filter(item => item.id !== row.id))
                      }
                      aria-label={`Remove ${row.name || 'course'}`}
                      className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="border-t border-border bg-muted/20 px-3 py-2 rounded-b-lg">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setWhatIf(items => [
                      ...items,
                      { id: uid(), name: '', credits: 3, grade: scale.grades[0] },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add course
                </Button>
              </div>
            </div>
          </Card>

          {/* Target GPA Calculator */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Target GPA Solver</CardTitle>
              <CardDescription>
                Calculate the average grade points needed over your remaining credits to hit a target CGPA.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Target CGPA (0–{scale.max})
                  </label>
                  <Input
                    type="number"
                    placeholder={`e.g. ${(scale.max * 0.875).toFixed(2)}`}
                    value={targetGPA}
                    onChange={e => setTargetGPA(e.target.value)}
                    min={0}
                    max={scale.max}
                    step={0.05}
                    className="font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Remaining Credits
                  </label>
                  <Input
                    type="number"
                    value={targetCr}
                    min={1}
                    max={200}
                    onChange={e => setTargetCr(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              {targetResult && (
                <Alert variant={targetResult.feasible ? 'default' : 'destructive'}>
                  {!targetResult.feasible && <AlertTriangle className="h-4 w-4" />}
                  <AlertTitle>
                    {targetResult.feasible
                      ? `Required average: ${targetResult.neededAvg.toFixed(2)} pts`
                      : 'Target exceeds maximum achievable GPA'}
                  </AlertTitle>
                  <AlertDescription className="mt-1">
                    {targetResult.feasible ? (
                      <>
                        Closest grade on the {scaleName} scale:{' '}
                        <strong className="text-foreground">{targetResult.closest}</strong> (
                        {scale.points[targetResult.closest]?.toFixed(scale.max >= 10 ? 0 : 1)} pts)
                        across {targetCr} remaining credits.
                      </>
                    ) : (
                      <>
                        Reaching {targetGPA} over {targetCr} credits requires{' '}
                        <span className="font-mono">{targetResult.neededAvg.toFixed(2)}</span> pts,
                        which is outside the 0–{scale.max} scale. Adjust your target or credit count.
                      </>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sticky Live Projection Summary */}
        <Card className="xl:sticky xl:top-6">
          <CardHeader className="border-b border-border py-3.5 px-4">
            <CardTitle>Projection Summary</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">Current CGPA</span>
                <span className="font-mono text-lg font-medium text-muted-foreground tabular-nums">
                  {fmt(cgpa)}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-border pt-3">
                <span className="text-xs font-medium text-foreground">Projected CGPA</span>
                <span className="font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {fmt(projGPA)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Net Change</span>
                {delta !== null ? (
                  delta > 0.0001 ? (
                    <Badge variant="emerald" className="font-mono tabular-nums">
                      +{delta.toFixed(2)}
                    </Badge>
                  ) : delta < -0.0001 ? (
                    <Badge variant="destructive" className="font-mono tabular-nums">
                      {delta.toFixed(2)}
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="font-mono tabular-nums">
                      0.00
                    </Badge>
                  )
                ) : (
                  <span className="font-mono text-xs text-muted-foreground">—</span>
                )}
              </div>
            </div>

            <div className="border-t border-border pt-3 space-y-1.5 text-xs text-muted-foreground">
              <div className="flex items-center justify-between">
                <span>Simulated Credits</span>
                <span className="font-mono text-foreground tabular-nums">
                  {hypotheticalCredits} cr
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Simulated Weight</span>
                <span className="font-mono text-foreground tabular-nums">
                  ×{Number(whatIfWeight) || 1}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Scale</span>
                <span className="text-foreground">{scaleName}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
