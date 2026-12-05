export default function GpaRing({ gpa, max, col }) {
  const r = 44;
  const cx = 56;
  const cy = 56;
  const circ = 2 * Math.PI * r;
  const dash = gpa !== null && gpa !== undefined ? Math.min(Math.max(gpa / max, 0), 1) * circ : 0;

  return (
    <svg width={112} height={112} viewBox="0 0 112 112" className="select-none">
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        className="stroke-secondary"
        strokeWidth={6}
      />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={col}
        strokeWidth={6}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: 'stroke-dasharray 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
      <text
        x={cx}
        y={cy - 2}
        textAnchor="middle"
        className="fill-foreground font-mono"
        fontSize={20}
        fontWeight={600}
      >
        {gpa != null ? gpa.toFixed(2) : '—'}
      </text>
      <text
        x={cx}
        y={cy + 14}
        textAnchor="middle"
        className="fill-muted-foreground font-sans"
        fontSize={10.5}
      >
        of {max}
      </text>
    </svg>
  );
}
