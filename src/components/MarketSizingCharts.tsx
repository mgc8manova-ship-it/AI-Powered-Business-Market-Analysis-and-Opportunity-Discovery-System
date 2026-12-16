import React, { useState } from 'react';
import type { MarketSizing } from '../types/research.ts';

interface MarketSizingChartsProps {
  sizing: MarketSizing;
}

export function MarketSizingCharts({ sizing }: MarketSizingChartsProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const projections = sizing.projections ?? [];
  const maxVal = Math.max(
    ...projections.map((p) => p.marketSizeBillions),
    1
  );
  const minVal = Math.min(
    ...projections.map((p) => p.marketSizeBillions),
    0
  );
  const yFloor = Math.max(0, minVal * 0.75);
  const yRange = Math.max(maxVal - yFloor, 0.1);

  const width = 560;
  const height = 220;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = projections.map((p, idx) => {
    const x =
      projections.length > 1
        ? padLeft + (idx / (projections.length - 1)) * plotW
        : padLeft + plotW / 2;
    const y = padTop + plotH - ((p.marketSizeBillions - yFloor) / yRange) * plotH;
    return { x, y, ...p };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const tamVal = Math.max(sizing.tam.valueBillions, 0.001);
  const samPct = Math.min(100, Math.max(6, (sizing.sam.valueBillions / tamVal) * 100));
  const somPct = Math.min(100, Math.max(3, (sizing.som.valueBillions / tamVal) * 100));

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: TAM / SAM / SOM Structural Breakdown */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Addressable Market Funnel</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sizing.cagrPercent.toFixed(1)}% CAGR · {sizing.forecastHorizon}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-semibold text-slate-800">{sizing.tam.label || 'TAM (Total Addressable)'}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {sizing.tam.displayValue}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                <div className="h-full bg-slate-800 w-full rounded-sm" />
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{sizing.tam.methodology}</p>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-semibold text-slate-800">{sizing.sam.label || 'SAM (Serviceable Available)'}</span>
                <span className="font-mono font-semibold text-blue-800 tabular-nums">
                  {sizing.sam.displayValue}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-blue-700 rounded-sm transition-all"
                  style={{ width: `${samPct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{sizing.sam.methodology}</p>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-semibold text-slate-800">{sizing.som.label || 'SOM (Obtainable Share)'}</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {sizing.som.displayValue}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-sm transition-all"
                  style={{ width: `${somPct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{sizing.som.methodology}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right: 5-Year Trajectory Chart + Tabular Schedule */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">5-Year Market Trajectory</h3>
            <p className="text-xs text-slate-500">Projected global/regional category volume in USD billions</p>
          </div>
          {activePoint && (
            <div className="text-right font-mono text-xs tabular-nums">
              <span className="text-slate-500 mr-2">{activePoint.year}</span>
              <span className="font-semibold text-slate-900 mr-2">
                ${activePoint.marketSizeBillions.toFixed(2)}B
              </span>
              <span className="text-emerald-700">+{activePoint.growthRatePercent.toFixed(1)}% YoY</span>
            </div>
          )}
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-48 select-none"
            role="img"
            aria-label="5-Year Market Growth Trajectory"
          >
            <defs>
              <linearGradient id="marketAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH * ratio;
              const val = yFloor + yRange * (1 - ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    ${val.toFixed(1)}B
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#marketAreaFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.25"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {points.map((pt, idx) => {
              const isHovered = hoveredIndex === idx;
              return (
                <g
                  key={pt.year}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  <line
                    x1={pt.x}
                    y1={padTop}
                    x2={pt.x}
                    y2={padTop + plotH}
                    stroke={isHovered ? '#cbd5e1' : 'transparent'}
                    strokeWidth="1"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 3.5}
                    fill="#ffffff"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    {pt.year}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 overflow-x-auto border-t border-slate-100 pt-3">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-500 border-b border-slate-100">
                <th className="py-1.5 text-left font-medium">Year</th>
                <th className="py-1.5 text-right font-medium">Market Size</th>
                <th className="py-1.5 text-right font-medium">YoY Growth</th>
                <th className="py-1.5 pl-4 text-left font-medium">Primary Catalyst</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projections.map((row) => (
                <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2 font-mono font-medium text-slate-900 tabular-nums">{row.year}</td>
                  <td className="py-2 text-right font-mono text-slate-900 tabular-nums">
                    ${row.marketSizeBillions.toFixed(2)}B
                  </td>
                  <td className="py-2 text-right font-mono text-emerald-700 tabular-nums">
                    +{row.growthRatePercent.toFixed(1)}%
                  </td>
                  <td className="py-2 pl-4 text-slate-600">{row.driverNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
