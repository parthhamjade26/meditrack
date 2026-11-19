import { VitalRecord, SymptomEntry } from '@/types';

export function VitalsChart({
  vitals,
  type,
  height = 180,
}: {
  vitals: VitalRecord[];
  type: 'bp' | 'sugar' | 'temp' | 'spo2';
  height?: number;
}) {
  const filtered = vitals
    .filter((v) => v.type === type)
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-12);

  if (filtered.length < 2) {
    return (
      <div className="flex items-center justify-center text-slate-400 text-sm h-[180px]">
        Not enough data to chart
      </div>
    );
  }

  const width = 600;
  const padding = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  let values: number[];
  if (type === 'bp') {
    values = filtered.flatMap((v) => [v.systolic!, v.diastolic!]);
  } else {
    values = filtered.map((v) =>
      type === 'sugar' ? v.sugar! : type === 'temp' ? v.temp! : v.spo2!
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = range * 0.15;
  const yMin = min - pad;
  const yMax = max + pad;
  const yRange = yMax - yMin;

  const xStep = filtered.length > 1 ? innerW / (filtered.length - 1) : innerW;

  const y = (val: number) => padding.top + innerH - ((val - yMin) / yRange) * innerH;
  const x = (i: number) => padding.left + i * xStep;

  const color = '#0d9488';
  const color2 = '#6366f1';

  const pathFor = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(v)}`).join(' ');

  const areaPathFor = (vals: number[]) =>
    `${pathFor(vals)} L ${x(vals.length - 1)} ${padding.top + innerH} L ${x(0)} ${padding.top + innerH} Z`;

  const sysVals = filtered.map((v) => v.systolic!);
  const diaVals = filtered.map((v) => v.diastolic!);
  const singleVals = filtered.map((v) =>
    type === 'sugar' ? v.sugar! : type === 'temp' ? v.temp! : v.spo2!
  );

  const gridLines = 4;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={`grad-${type}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        {type === 'bp' && (
          <linearGradient id={`grad2-${type}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color2} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color2} stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {/* grid */}
      {Array.from({ length: gridLines + 1 }).map((_, i) => {
        const gy = padding.top + (innerH / gridLines) * i;
        const val = yMax - (yRange / gridLines) * i;
        return (
          <g key={i}>
            <line x1={padding.left} y1={gy} x2={width - padding.right} y2={gy} stroke="#e2e8f0" strokeWidth="1" />
            <text x={padding.left - 6} y={gy + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
              {val.toFixed(type === 'temp' ? 1 : 0)}
            </text>
          </g>
        );
      })}

      {type === 'bp' ? (
        <>
          <path d={areaPathFor(sysVals)} fill={`url(#grad-${type})`} />
          <path d={pathFor(sysVals)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {sysVals.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#fff" stroke={color} strokeWidth="2" />
          ))}
          <path d={areaPathFor(diaVals)} fill={`url(#grad2-${type})`} />
          <path d={pathFor(diaVals)} fill="none" stroke={color2} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {diaVals.map((v, i) => (
            <circle key={`d${i}`} cx={x(i)} cy={y(v)} r="3" fill="#fff" stroke={color2} strokeWidth="2" />
          ))}
        </>
      ) : (
        <>
          <path d={areaPathFor(singleVals)} fill={`url(#grad-${type})`} />
          <path d={pathFor(singleVals)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {singleVals.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#fff" stroke={color} strokeWidth="2" />
          ))}
        </>
      )}

      {/* x labels */}
      {filtered.map((v, i) => (
        <text
          key={i}
          x={x(i)}
          y={height - 8}
          textAnchor="middle"
          fontSize="8"
          fill="#94a3b8"
        >
          {new Date(v.timestamp).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
        </text>
      ))}

      {type === 'bp' && (
        <g>
          <rect x={width - padding.right - 90} y={padding.top - 4} width="90" height="28" rx="6" fill="#f8fafc" />
          <circle cx={width - padding.right - 78} cy={padding.top + 6} r="3" fill={color} />
          <text x={width - padding.right - 70} y={padding.top + 9} fontSize="8" fill="#475569">Systolic</text>
          <circle cx={width - padding.right - 78} cy={padding.top + 18} r="3" fill={color2} />
          <text x={width - padding.right - 70} y={padding.top + 21} fontSize="8" fill="#475569">Diastolic</text>
        </g>
      )}
    </svg>
  );
}

export function SymptomChart({ symptoms }: { symptoms: SymptomEntry[] }) {
  const sorted = symptoms.slice().sort((a, b) => a.timestamp - b.timestamp).slice(-15);

  if (sorted.length < 2) {
    return (
      <div className="flex items-center justify-center text-slate-400 text-sm h-[200px]">
        Log at least 2 symptoms to see the trend
      </div>
    );
  }

  const width = 600;
  const height = 220;
  const padding = { top: 16, right: 16, bottom: 36, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const yMin = 0;
  const yMax = 10;
  const xStep = sorted.length > 1 ? innerW / (sorted.length - 1) : innerW;

  const y = (val: number) => padding.top + innerH - ((val - yMin) / (yMax - yMin)) * innerH;
  const x = (i: number) => padding.left + i * xStep;

  const path = sorted.map((s, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(s.severity)}`).join(' ');
  const areaPath = `${path} L ${x(sorted.length - 1)} ${padding.top + innerH} L ${x(0)} ${padding.top + innerH} Z`;

  const gridLines = 5;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id="symgrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d9488" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
        </linearGradient>
      </defs>

      {Array.from({ length: gridLines + 1 }).map((_, i) => {
        const gy = padding.top + (innerH / gridLines) * i;
        const val = yMax - ((yMax - yMin) / gridLines) * i;
        return (
          <g key={i}>
            <line x1={padding.left} y1={gy} x2={width - padding.right} y2={gy} stroke="#e2e8f0" strokeWidth="1" />
            <text x={padding.left - 6} y={gy + 3} textAnchor="end" fontSize="9" fill="#94a3b8">{val}</text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#symgrad)" />
      <path d={path} fill="none" stroke="#0d9488" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

      {sorted.map((s, i) => {
        const color = s.severity >= 8 ? '#e11d48' : s.severity >= 5 ? '#f59e0b' : '#0d9488';
        return (
          <g key={s.id}>
            <circle cx={x(i)} cy={y(s.severity)} r="4" fill="#fff" stroke={color} strokeWidth="2.5" />
            <text x={x(i)} y={y(s.severity) - 10} textAnchor="middle" fontSize="8" fill="#64748b">{s.severity}</text>
          </g>
        );
      })}

      {sorted.map((s, i) => (
        <text key={i} x={x(i)} y={height - 22} textAnchor="middle" fontSize="7" fill="#94a3b8">
          {new Date(s.timestamp).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
        </text>
      ))}
      {sorted.map((s, i) => (
        <text key={`n${i}`} x={x(i)} y={height - 10} textAnchor="middle" fontSize="7" fill="#cbd5e1">
          {s.symptom.length > 8 ? s.symptom.slice(0, 8) + '…' : s.symptom}
        </text>
      ))}
    </svg>
  );
}
