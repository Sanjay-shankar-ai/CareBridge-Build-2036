import React from 'react';

const LINE_COLORS = {
  normal: '#4A5A2A',
  slightly_off: '#9E7324',
  attention: '#B85D3B',
  critical: '#9E3B28',
};

export default function Sparkline({
  points = [],
  refLow = null,
  refHigh = null,
  status = 'normal',
  height = 82,
}) {
  if (!points || points.length === 0) return null;

  const width = 260;
  const padX = 22;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 16;

  const numeric = points.map((p) => Number(p.value)).filter((n) => !Number.isNaN(n));
  if (!numeric.length) return null;

  const all = [...numeric];
  if (refLow != null) all.push(Number(refLow));
  if (refHigh != null) all.push(Number(refHigh));

  const minVal = Math.min(...all);
  const maxVal = Math.max(...all);
  const pad = Math.max((maxVal - minVal) * 0.22, 0.5);
  const yMin = minVal - pad;
  const yMax = maxVal + pad;
  const ySpan = yMax > yMin ? yMax - yMin : 1;

  const getY = (val) => padY + plotH - ((val - yMin) / ySpan) * plotH;
  const getX = (idx) =>
    points.length === 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW;

  const coords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(Number(p.value)),
    date: p.date,
    display: p.display ?? p.value,
  }));

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const stroke = LINE_COLORS[status] || LINE_COLORS.normal;

  const bandTop = refHigh != null ? getY(Number(refHigh)) : padY;
  const bandBottom = refLow != null ? getY(Number(refLow)) : padY + plotH;
  const bandHeight = Math.max(0, bandBottom - bandTop);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label="Trend over time"
    >
      {/* Shaded normal reference band */}
      {(refLow != null || refHigh != null) && bandHeight > 0 && (
        <rect
          x={padX - 6}
          y={bandTop}
          width={plotW + 12}
          height={bandHeight}
          rx={4}
          fill="#C7D4B1"
          fillOpacity={0.34}
        />
      )}

      {/* Connecting line */}
      {coords.length > 1 && (
        <path
          d={pathD}
          fill="none"
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Data dots & labels */}
      {coords.map((c, i) => {
        const isLast = i === coords.length - 1;
        return (
          <g key={`${c.date}-${i}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r={isLast ? 4.4 : 3.2}
              fill={isLast ? stroke : '#FBF8F0'}
              stroke={stroke}
              strokeWidth={2}
            />
            <text
              x={c.x}
              y={c.y - 8}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight={isLast ? '700' : '500'}
              fill="#24241E"
            >
              {c.display}
            </text>
            <text
              x={c.x}
              y={height - 2}
              textAnchor="middle"
              fontSize="9"
              fill="#6B695D"
            >
              {c.date}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
