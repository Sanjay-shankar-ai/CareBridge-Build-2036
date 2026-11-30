import React from 'react';

const ZONE_FILLS = {
  normal: '#C7D4B1', // calm olive sage
  slight: '#E9D6AA', // warm sand / ochre
  attention: '#E3B6A2', // muted clay / terracotta
};

const MARKER_DOTS = {
  normal: '#4A5A2A',
  slightly_off: '#9E7324',
  attention: '#B85D3B',
  critical: '#9E3B28',
};

export default function RangeBar({ bar, status = 'normal' }) {
  if (!bar || !Array.isArray(bar.zones) || bar.zones.length === 0) return null;
  const markerColor = MARKER_DOTS[status] || MARKER_DOTS.normal;

  return (
    <div className="w-full select-none pt-1">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#E7E0CE]">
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

        {bar.low_pct != null && (
          <div
            style={{ left: `${bar.low_pct}%` }}
            className="absolute top-0 bottom-0 w-[1.5px] bg-[#4A5A2A]/50"
          />
        )}
        {bar.high_pct != null && (
          <div
            style={{ left: `${bar.high_pct}%` }}
            className="absolute top-0 bottom-0 w-[1.5px] bg-[#4A5A2A]/50"
          />
        )}
      </div>

      {/* Marker dot */}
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

      {/* Subtle boundary anchors */}
      {(bar.low_label != null || bar.high_label != null) && (
        <div className="relative mt-1.5 h-4 text-[10px] font-medium text-[#6B695D]">
          {bar.low_label != null && bar.low_pct != null && (
            <span
              style={{ left: `${Math.max(8, Math.min(84, bar.low_pct))}%` }}
              className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums"
            >
              {bar.low_label}
            </span>
          )}
          {bar.high_label != null && bar.high_pct != null && (
            <span
              style={{ left: `${Math.max(16, Math.min(92, bar.high_pct))}%` }}
              className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums"
            >
              {bar.high_label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
