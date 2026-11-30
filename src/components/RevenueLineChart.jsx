import React, { useMemo, useRef, useState } from 'react';
import { getNearestPointIndex } from '../hooks/useMobileViewport';

/**
 * Computes clean nice upper bound and 4 Y-axis tick values for real data.
 */
function computeNiceScale(maxVal, isCurrency = true) {
  const floor = isCurrency ? 10000 : 4;
  const rawMax = Math.max(maxVal, floor);

  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let niceFactor = 1;
  if (normalized <= 1.2) niceFactor = 1.2;
  else if (normalized <= 1.5) niceFactor = 1.5;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 3) niceFactor = 3;
  else if (normalized <= 4) niceFactor = 4;
  else if (normalized <= 5) niceFactor = 5;
  else if (normalized <= 6) niceFactor = 6;
  else if (normalized <= 8) niceFactor = 8;
  else niceFactor = 10;

  // Ensure divisibility cleanly for 3 intervals (4 ticks)
  let niceMax = Math.ceil((niceFactor * magnitude) / 3) * 3;
  if (niceMax < rawMax) niceMax += 3 * Math.max(1, Math.floor(magnitude / 3));

  return {
    max: niceMax,
    ticks: [niceMax, Math.round((niceMax * 2) / 3), Math.round(niceMax / 3), 0],
  };
}

function formatAxisTick(val, isCurrency) {
  if (val === 0) return isCurrency ? '₹0' : '0';
  if (!isCurrency) return String(val);
  if (val >= 100000) return `₹${(val / 100000).toFixed(val % 100000 === 0 ? 0 : 1)}L`;
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${val}`;
}

function formatCurrencyFull(val) {
  return `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;
}

/**
 * Converts data coordinates into a smooth Monotone/Catmull-Rom cubic Bezier SVG path,
 * clamped safely so curves never dip below baselineY.
 */
function buildSmoothSpline(points, baselineY, topY) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    let cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    let cp2y = p2.y - (p3.y - p1.y) / 6;

    // Prevent overshoot past chart floor or ceiling
    cp1y = Math.max(topY, Math.min(baselineY, cp1y));
    cp2y = Math.max(topY, Math.min(baselineY, cp2y));

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function RevenueLineChart({ data = [], metric = 'revenue', animationKey = '' }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const svgRef = useRef(null);
  const isCurrency = metric === 'revenue';

  // Chart dimensions in SVG coordinate space
  const width = 680;
  const height = 228;
  const padLeft = 52;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const baselineY = padTop + plotH;

  const { scale, points, linePath, areaPath, activePointIndex } = useMemo(() => {
    const values = data.map((d) => (isCurrency ? d.revenue : d.bookings));
    const peak = Math.max(...values, 0);
    const nice = computeNiceScale(peak, isCurrency);

    const count = Math.max(data.length, 1);
    const pts = data.map((item, idx) => {
      const val = isCurrency ? item.revenue : item.bookings;
      const x = count === 1 ? padLeft + plotW / 2 : padLeft + (idx / (count - 1)) * plotW;
      const ratio = nice.max > 0 ? val / nice.max : 0;
      const y = baselineY - ratio * plotH;
      return { x, y, val, item, idx };
    });

    const smoothLine = buildSmoothSpline(pts, baselineY, padTop);
    const smoothArea =
      pts.length > 0
        ? `${smoothLine} L ${pts[pts.length - 1].x.toFixed(2)} ${baselineY} L ${pts[0].x.toFixed(2)} ${baselineY} Z`
        : '';

    // Highlight hovered node, or default to latest month with activity / last month
    let defaultIdx = pts.length - 1;
    for (let i = pts.length - 1; i >= 0; i--) {
      if (pts[i].val > 0) {
        defaultIdx = i;
        break;
      }
    }

    return {
      scale: nice,
      points: pts,
      linePath: smoothLine,
      areaPath: smoothArea,
      activePointIndex: hoveredIndex !== null && pts[hoveredIndex] ? hoveredIndex : defaultIdx,
    };
  }, [data, isCurrency, hoveredIndex]);

  const activePoint = points[activePointIndex] || null;
  const colHitWidth = points.length > 1 ? plotW / (points.length - 1) : plotW;

  return (
    <div className="relative w-full select-none">
      {/* Live Summary Strip for Selected / Active Point */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 mb-2 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF4A1C]" />
            <span className="font-semibold text-[#1D3B2C]">
              {activePoint.item.fullLabel}
            </span>
            <span className="text-[#7A857E] hidden sm:inline">·</span>
            <span className="text-[#4E5D55] text-[11px]">
              {activePoint.item.bookings} {activePoint.item.bookings === 1 ? 'booking' : 'bookings'} · {activePoint.item.pax} pax
            </span>
          </div>
          <div className="font-mono font-bold text-[#1D3B2C] tabular-nums">
            {isCurrency ? formatCurrencyFull(activePoint.item.revenue) : `${activePoint.item.bookings} bookings`}
          </div>
        </div>
      )}

      <div className="relative w-full overflow-hidden">
        <svg
          ref={svgRef}
          key={`${animationKey}-${metric}`}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[200px] sm:h-[228px] overflow-visible touch-scrub"
          role="img"
          aria-label="CRM Revenue and Booking Performance Line Chart"
          onTouchStart={(e) => {
            if (!e.touches?.[0] || !svgRef.current) return;
            const idx = getNearestPointIndex(e.touches[0].clientX, svgRef.current.getBoundingClientRect(), points, width);
            if (idx !== null) setHoveredIndex(idx);
          }}
          onTouchMove={(e) => {
            if (!e.touches?.[0] || !svgRef.current) return;
            const idx = getNearestPointIndex(e.touches[0].clientX, svgRef.current.getBoundingClientRect(), points, width);
            if (idx !== null) setHoveredIndex(idx);
          }}
        >
          <defs>
            <linearGradient id="coralRocketAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF4A1C" stopOpacity="0.24" />
              <stop offset="75%" stopColor="#FF4A1C" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#FF4A1C" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Dynamic Y-Axis Labels */}
          {scale.ticks.map((tickVal, idx) => {
            const ratio = scale.max > 0 ? tickVal / scale.max : 0;
            const yPos = baselineY - ratio * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={yPos}
                  x2={width - padRight}
                  y2={yPos}
                  stroke={tickVal === 0 ? '#C4BDB0' : '#D4CEC2'}
                  strokeWidth={tickVal === 0 ? 1.2 : 1}
                  strokeDasharray={tickVal === 0 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 10}
                  y={yPos + 3.5}
                  textAnchor="end"
                  className="fill-[#7A857E] text-[10.5px] font-mono"
                >
                  {formatAxisTick(tickVal, isCurrency)}
                </text>
              </g>
            );
          })}

          {/* Area Gradient Fill */}
          {areaPath && (
            <path
              d={areaPath}
              fill="url(#coralRocketAreaGrad)"
              className="animate-area-fade"
            />
          )}

          {/* Smooth Animated Coral Rocket Spline */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#FF4A1C"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-line-draw"
            />
          )}

          {/* Vertical Scrub Crosshair Line */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={baselineY}
              stroke="#FF4A1C"
              strokeOpacity="0.35"
              strokeWidth="1.25"
              strokeDasharray="3 3"
              style={{ transition: 'x1 180ms cubic-bezier(0.16, 1, 0.3, 1), x2 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          )}

          {/* Data Nodes, X-Axis Labels & Interactive Hover Columns */}
          {points.map((pt) => {
            const isActive = pt.idx === activePointIndex;
            return (
              <g key={pt.item.key}>
                {/* Subtle Halo on Active Point */}
                {isActive && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={10}
                    fill="#FF4A1C"
                    fillOpacity="0.16"
                    style={{ transition: 'all 200ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                  />
                )}

                {/* Node Dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : 3.25}
                  fill={isActive ? '#FF4A1C' : '#E9E4DA'}
                  stroke="#FF4A1C"
                  strokeWidth={isActive ? 2.5 : 2}
                  style={{ transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />

                {/* Month Label */}
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  className={isActive ? 'fill-[#FF4A1C] text-[11px] font-semibold' : 'fill-[#7A857E] text-[10.5px] font-medium'}
                >
                  {pt.item.label}
                </text>

                {/* Invisible Hover Column for Effortless Scrubbing */}
                <rect
                  x={pt.x - colHitWidth / 2}
                  y={padTop - 8}
                  width={colHitWidth}
                  height={plotH + 34}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(pt.idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => setHoveredIndex(pt.idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
