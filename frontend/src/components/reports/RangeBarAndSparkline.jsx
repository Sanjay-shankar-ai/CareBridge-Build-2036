import React from 'react';

export const STATUS_STYLES = {
  normal: {
    pill: 'bg-[#E6ECDB] text-[#3F4E22] border-[#C5D3AE]',
    dot: '#4A5A2A',
    text: 'text-[#3F4E22]',
  },
  all_normal: {
    pill: 'bg-[#E6ECDB] text-[#3F4E22] border-[#C5D3AE]',
    dot: '#4A5A2A',
    text: 'text-[#3F4E22]',
  },
  slightly_off: {
    pill: 'bg-[#F3E7CC] text-[#7D5A18] border-[#DFC793]',
    dot: '#9E7324',
    text: 'text-[#7D5A18]',
  },
  attention: {
    pill: 'bg-[#F6E4DC] text-[#9A4426] border-[#E4BFB0]',
    dot: '#B85D3B',
    text: 'text-[#9A4426]',
  },
  needs_attention: {
    pill: 'bg-[#F3E7CC] text-[#7D5A18] border-[#DFC793]',
    dot: '#B85D3B',
    text: 'text-[#9A4426]',
  },
  critical: {
    pill: 'bg-[#F5D8CF] text-[#842B1A] border-[#DBA495]',
    dot: '#8D2E1D',
    text: 'text-[#842B1A]',
  },
};

export function StatusChip({ status, label, size = 'sm' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.normal;
  const pad = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${pad} ${style.pill}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: style.dot }}
      />
      {label}
    </span>
  );
}

const ZONE_FILLS = {
  normal: '#C7D4B1',     // calm olive sage
  slight: '#E9D6AA',     // warm sand / ochre
  attention: '#E3B6A2',  // muted clay / terracotta
};

export function RangeBar({ bar, status = 'normal' }) {
  if (!bar || !Array.isArray(bar.zones) || bar.zones.length === 0) return null;
  const markerColor = (STATUS_STYLES[status] || STATUS_STYLES.normal).dot;

  return (
    <div className="w-full select-none pt-1">
      <div className="relative h-2.5 w-full rounded-full overflow-hidden bg-[#E7E0CE]">
        {bar.zones.map((z, idx) => {
          const left = Math.max(0, Math.min(100, z.from_pct));
          const width = Math.max(0.5, Math.min(100 - left, z.to_pct - z.from_pct));
          return (
            <div
              key={`${z.kind}-${idx}`}
              style={{
                position: 'absolute',
                left: `${left}%`,
                width: `${width}%`,
                top: 0,
                bottom: 0,
                backgroundColor: ZONE_FILLS[z.kind] || '#E7E0CE',
              }}
            />
          );
        })}

        {/* Boundary ticks */}
        {bar.low_pct != null && (
          <div
            style={{ left: `${bar.low_pct}%` }}
            className="absolute top-0 bottom-0 w-[1.5px] bg-[#4A5A2A]/45"
          />
        )}
        {bar.high_pct != null && (
          <div
            style={{ left: `${bar.high_pct}%` }}
            className="absolute top-0 bottom-0 w-[1.5px] bg-[#4A5A2A]/45"
          />
        )}
      </div>

      {/* Marker dot sitting cleanly over the track */}
      <div className="relative h-0">
        <div
          style={{
            left: `${Math.max(3, Math.min(97, bar.marker_pct))}%`,
            backgroundColor: markerColor,
          }}
          className="absolute -top-[13px] -translate-x-1/2 h-4 w-4 rounded-full border-2 border-[#F6F1E4] shadow-sm transition-all duration-300"
          aria-hidden="true"
        />
      </div>

      {/* Subtle numeric anchors */}
      {(bar.low_label != null || bar.high_label != null) && (
        <div className="relative h-4 mt-1.5 text-[10px] text-[#6B695D] font-medium">
          {bar.low_label != null && bar.low_pct != null && (
            <span
              style={{ left: `${Math.max(6, Math.min(86, bar.low_pct))}%` }}
              className="absolute -translate-x-1/2 whitespace-nowrap"
            >
              {bar.low_label}
            </span>
          )}
          {bar.high_label != null && bar.high_pct != null && (
            <span
              style={{ left: `${Math.max(14, Math.min(94, bar.high_pct))}%` }}
              className="absolute -translate-x-1/2 whitespace-nowrap"
            >
              {bar.high_label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function TrendSparkline({
  points = [],
  refLow = null,
  refHigh = null,
  status = 'normal',
  height = 76,
}) {
  if (!points || points.length === 0) return null;

  const width = 240;
  const padX = 18;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 14;

  const numericVals = points.map((p) => Number(p.value)).filter((n) => !Number.isNaN(n));
  if (numericVals.length === 0) return null;

  const domainVals = [...numericVals];
  if (refLow != null) domainVals.push(Number(refLow));
  if (refHigh != null) domainVals.push(Number(refHigh));

  let minV = Math.min(...domainVals);
  let maxV = Math.max(...domainVals);
  const spread = Math.max(maxV - minV, Math.abs(maxV) * 0.12, 0.5);
  minV -= spread * 0.2;
  maxV += spread * 0.2;

  const xFor = (i) =>
    points.length === 1 ? padX + plotW / 2 : padX + (i / (points.length - 1)) * plotW;
  const yFor = (val) => padY + plotH - ((val - minV) / (maxV - minV)) * plotH;

  const pathD = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(Number(pt.value)).toFixed(1)}`)
    .join(' ');

  // Soft normal band
  const bandTop = refHigh != null ? yFor(Number(refHigh)) : padY;
  const bandBottom = refLow != null ? yFor(Number(refLow)) : padY + plotH;
  const bandY = Math.max(padY, Math.min(bandTop, bandBottom));
  const bandH = Math.max(2, Math.min(padY + plotH, Math.max(bandTop, bandBottom)) - bandY);

  const lineColor = (STATUS_STYLES[status] || STATUS_STYLES.normal).dot;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto overflow-visible"
      role="img"
      aria-label="Trend over time"
    >
      {/* Shaded normal reference zone */}
      {(refLow != null || refHigh != null) && (
        <rect
          x={padX - 6}
          y={bandY}
          width={plotW + 12}
          height={bandH}
          rx={4}
          fill="#DCE4CE"
          opacity={0.65}
        />
      )}

      {/* Connecting path */}
      {points.length > 1 && (
        <path
          d={pathD}
          fill="none"
          stroke={lineColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Data points & date/value labels */}
      {points.map((pt, idx) => {
        const cx = xFor(idx);
        const cy = yFor(Number(pt.value));
        const isLast = idx === points.length - 1;
        const ptColor = (STATUS_STYLES[pt.status] || STATUS_STYLES.normal).dot;
        return (
          <g key={`${pt.date_label}-${idx}`}>
            <circle
              cx={cx}
              cy={cy}
              r={isLast ? 4.5 : 3.2}
              fill={isLast ? ptColor : '#F6F1E4'}
              stroke={ptColor}
              strokeWidth="2"
            />
            <text
              x={cx}
              y={cy - 8}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight={isLast ? '700' : '500'}
              fill="#24241E"
            >
              {pt.value}
            </text>
            <text
              x={cx}
              y={height - 2}
              textAnchor="middle"
              fontSize="8.5"
              fill="#6B695D"
            >
              {pt.date_label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
