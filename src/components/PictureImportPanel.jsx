import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ImageUp,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { isNonGpaGrade, isPendingGrade, NON_GPA_GRADE, PENDING_GRADE } from '@/utils/gpa';
import { supabase } from '@/lib/supabase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Alert, AlertDescription } from './ui/alert';
import { cn } from '@/lib/utils';

const MAX_BYTES = 5 * 1024 * 1024;

export default function PictureImportPanel({ scale, onImport, onClose }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (rootRef.current) {
      rootRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, []);

  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showRawResponse, setShowRawResponse] = useState(false);
  const [lastRawResponse, setLastRawResponse] = useState('');
  const lastImageRef = useRef(null);

  const canImport =
    rows.some(row => row.name.trim()) &&
    rows
      .filter(r => r.name.trim())
      .every(
        row => row.credits !== '' && !Number.isNaN(Number(row.credits)) && Number(row.credits) > 0
      );

  const readPicture = async file => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (JPEG, PNG, WebP, etc.).');
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('Image is too large (max 5 MB). Try a smaller or compressed picture.');
      return;
    }

    setBusy(true);
    setError('');
    setFileName(file.name);
    setRows([]);
    setRawText('');
    setLastRawResponse('');
    setShowRawResponse(false);
    lastImageRef.current = file;
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const base64 = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const MAX_DIM = 1500;

          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round(height * (MAX_DIM / width));
              width = MAX_DIM;
            } else {
              width = Math.round(width * (MAX_DIM / height));
              height = MAX_DIM;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl.split(',')[1]);
        };
        img.onerror = reject;

        const reader = new FileReader();
        reader.onload = () => {
          img.src = reader.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setRawText(base64);

      await analyzeWithAi(base64, 'image/jpeg');
    } catch (err) {
      console.error('Picture processing failed', err);
      setError('Could not process that picture. Check your image and try again.');
    } finally {
      setBusy(false);
    }
  };

  const analyzeWithAi = async (imageBase64 = rawText, mimeType = 'image/jpeg') => {
    if (!imageBase64) return;
    setAiBusy(true);
    setError('');
    setLastRawResponse('');
    setShowRawResponse(false);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error(
          'Supabase is not configured. Please set up Supabase to use transcript image import.'
        );
      }

      let accessToken = supabaseAnonKey;
      if (supabase) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.access_token) {
            accessToken = session.access_token;
          }
        } catch {
          // Fall back to anon key
        }
      }

      const fetchUrl = `${supabaseUrl}/functions/v1/analyze-picture`;
      const response = await fetch(fetchUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          apikey: supabaseAnonKey,
        },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          allowedGrades: [...scale.grades, 'Pending', PENDING_GRADE, 'Pass', NON_GPA_GRADE],
        }),
      });

      const responseText = await response.text();
      if (!responseText) {
        throw new Error(
          `Server returned an empty response (HTTP ${response.status}). Try a smaller image.`
        );
      }

      let resData;
      try {
        resData = JSON.parse(responseText);
      } catch {
        setLastRawResponse(responseText);
        throw new Error(
          `Server returned invalid data (HTTP ${response.status}). Try a clearer image.`
        );
      }

      if (!response.ok || resData?.error) {
        const errorMsg =
          resData?.error ||
          resData?.message ||
          resData?.msg ||
          resData?.detail ||
          `Extraction failed (HTTP ${response.status}).`;
        setLastRawResponse(JSON.stringify(resData, null, 2));
        throw new Error(errorMsg);
      }

      let aiData = resData?.data ?? resData;
      if (typeof aiData === 'string') {
        try {
          aiData = JSON.parse(aiData);
        } catch {
          // ignore
        }
      }

      setLastRawResponse(JSON.stringify(aiData, null, 2));

      const rawCourses = Array.isArray(aiData)
        ? aiData
        : aiData?.courses || aiData?.modules || aiData?.results || [];

      if (!rawCourses || !Array.isArray(rawCourses) || !rawCourses.length) {
        throw new Error(
          'No course records were found in this image. Ensure the transcript is clear and upright.'
        );
      }

      const nextRows = rawCourses
        .map(course => {
          const rawGrade = String(course.grade ?? '').trim();
          const isPending = isPendingGrade(rawGrade) || rawGrade.toLowerCase().includes('pending');
          const isNonGpa = Boolean(
            course.isNonGpa ||
              course.nonGpa ||
              isNonGpaGrade(rawGrade) ||
              (course.name && String(course.name).toLowerCase().includes('non-gpa'))
          );
          const gradeInScale = scale.grades.includes(rawGrade);
          const creditsVal =
            course.credits !== undefined && course.credits !== null && course.credits !== ''
              ? Number(course.credits)
              : 3;

          let resolvedGrade = PENDING_GRADE;
          if (isPending) {
            resolvedGrade = PENDING_GRADE;
          } else if (isNonGpa && (isNonGpaGrade(rawGrade) || !rawGrade)) {
            resolvedGrade = NON_GPA_GRADE;
          } else if (gradeInScale) {
            resolvedGrade = rawGrade;
          } else if (rawGrade) {
            resolvedGrade = rawGrade;
          } else {
            resolvedGrade = isNonGpa ? NON_GPA_GRADE : PENDING_GRADE;
          }

          return {
            name: String(course.name ?? '').trim(),
            credits: Number.isNaN(creditsVal) ? 3 : creditsVal,
            isNonGpa,
            grade: resolvedGrade,
            gradeMismatch: !gradeInScale && !isPending && !isNonGpa && rawGrade ? rawGrade : '',
          };
        })
        .filter(course => course.name);

      if (!nextRows.length) {
        throw new Error('Could not parse valid modules from this image.');
      }
      setRows(nextRows);
    } catch (aiError) {
      console.error('Image extraction failed', aiError);
      setError(aiError.message || 'Image extraction failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const updateRow = (index, patch) => {
    setRows(current =>
      current.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const updated = { ...row, ...patch };
        if ('grade' in patch && patch.grade) updated.gradeMismatch = '';
        return updated;
      })
    );
  };

  const removeRow = index => {
    setRows(current => current.filter((_, rowIndex) => rowIndex !== index));
  };

  const addBlankRow = () => {
    setRows(current => [
      ...current,
      { name: '', credits: 3, grade: PENDING_GRADE, isNonGpa: false, gradeMismatch: '' },
    ]);
  };

  const importRows = () => {
    const cleanRows = rows
      .map(row => ({
        name: row.name.trim(),
        credits: Number(row.credits) || 3,
        grade: row.grade || (row.isNonGpa ? NON_GPA_GRADE : PENDING_GRADE),
        isNonGpa: Boolean(row.isNonGpa),
      }))
      .filter(row => row.name && !Number.isNaN(row.credits) && row.credits > 0);

    if (!cleanRows.length) return;
    onImport(cleanRows, { replaceExisting });
    onClose();
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div ref={rootRef} className="mt-3 rounded-lg border border-border bg-muted/30 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-foreground">Import from Transcript Image</h4>
          <p className="text-[11px] text-muted-foreground">
            Upload a clear screenshot or photo of your result sheet (max 5 MB).
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close image import"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className={cn('inline-flex', busy && 'pointer-events-none opacity-60')}>
          <span className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            <ImageUp className="h-3.5 w-3.5" />
            Choose image
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={event => readPicture(event.target.files?.[0])}
            className="hidden"
          />
        </label>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => lastImageRef.current && readPicture(lastImageRef.current)}
          disabled={busy || !lastImageRef.current}
        >
          <RotateCcw className="h-3 w-3" />
          Retry
        </Button>

        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
          <Switch checked={replaceExisting} onCheckedChange={setReplaceExisting} />
          <span>Replace existing modules</span>
        </label>
      </div>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="Selected transcript"
          className="max-h-28 max-w-full rounded-md border border-border object-contain bg-background"
        />
      )}

      <div aria-live="polite" className="space-y-1">
        {fileName && (
          <p className="text-xs text-muted-foreground">
            {busy || aiBusy ? `Processing ${fileName}…` : `Extracted from ${fileName}`}
          </p>
        )}
        {aiBusy && (
          <div className="inline-flex items-center gap-1.5 text-xs text-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Reading transcript rows…
          </div>
        )}
      </div>

      {error && (
        <div className="space-y-1.5">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>

          {lastRawResponse && (
            <div>
              <button
                type="button"
                onClick={() => setShowRawResponse(v => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground underline"
              >
                {showRawResponse ? (
                  <>
                    <ChevronUp className="h-3 w-3" /> Hide raw response
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" /> View raw response
                  </>
                )}
              </button>
              {showRawResponse && (
                <pre className="mt-1.5 max-h-32 overflow-auto rounded-md border border-border bg-background p-2 font-mono text-[10px] text-muted-foreground whitespace-pre-wrap break-all">
                  {lastRawResponse}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-2">
          <div className="hidden sm:grid sm:grid-cols-[1fr_64px_76px_138px_28px] gap-2 px-1 text-[11px] font-medium text-muted-foreground">
            <span>Module</span>
            <span className="text-center">Credits</span>
            <span className="text-center">Type</span>
            <span>Grade</span>
            <span />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {rows.map((row, index) => {
              const isPending = isPendingGrade(row.grade);
              const isNonGpa = Boolean(row.isNonGpa);

              return (
                <div
                  key={`${row.name}-${index}`}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_64px_76px_138px_28px] gap-1.5 items-center rounded-md border border-border bg-card p-1.5 sm:border-transparent sm:bg-transparent sm:p-0"
                >
                  <Input
                    value={row.name}
                    onChange={event => updateRow(index, { name: event.target.value })}
                    placeholder="Module name"
                    className="h-8 bg-background text-xs"
                  />

                  <div className="grid grid-cols-[64px_76px_1fr_28px] sm:contents gap-1.5 items-center">
                    <Input
                      type="number"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={row.credits}
                      onChange={event => updateRow(index, { credits: event.target.value })}
                      className="h-8 bg-background font-mono text-xs text-center tabular-nums"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        const nextIsNonGpa = !isNonGpa;
                        updateRow(index, {
                          isNonGpa: nextIsNonGpa,
                          grade:
                            nextIsNonGpa && (!row.grade || isPending)
                              ? NON_GPA_GRADE
                              : !nextIsNonGpa && row.grade === NON_GPA_GRADE
                              ? PENDING_GRADE
                              : row.grade,
                        });
                      }}
                      className={cn(
                        'h-8 rounded-md border px-2 text-[11px] font-medium transition-colors',
                        isNonGpa
                          ? 'border-border bg-secondary text-foreground'
                          : 'border-input bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {isNonGpa ? 'Non-GPA' : 'GPA'}
                    </button>

                    <div className="relative flex items-center gap-1">
                      <select
                        value={
                          isNonGpa && isNonGpaGrade(row.grade)
                            ? NON_GPA_GRADE
                            : isPending
                            ? PENDING_GRADE
                            : row.grade
                        }
                        onChange={event => updateRow(index, { grade: event.target.value })}
                        className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
                      >
                        <option value="" disabled>
                          —
                        </option>
                        <option value={PENDING_GRADE}>Result Pending</option>
                        {isNonGpa && <option value={NON_GPA_GRADE}>Pass (Non-GPA)</option>}
                        {scale.grades.map(grade => (
                          <option key={grade} value={grade}>
                            {scale.labels?.[grade] ?? grade}
                          </option>
                        ))}
                      </select>

                      {row.gradeMismatch && (
                        <span
                          title={`Extracted "${row.gradeMismatch}" — not in active scale`}
                          className="shrink-0 text-amber-600 dark:text-amber-400 cursor-help"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeRow(index)}
                      aria-label={`Remove ${row.name || 'course'}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={addBlankRow}>
              <Plus className="h-3.5 w-3.5" />
              Add row
            </Button>
            <Button type="button" size="sm" onClick={importRows} disabled={!canImport}>
              {replaceExisting ? 'Replace semester modules' : 'Insert modules'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
