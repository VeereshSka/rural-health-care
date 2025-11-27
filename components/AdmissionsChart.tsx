
import React, { useState, useMemo } from 'react';
import type { AdmissionDataPoint } from '../types';

interface ChartProps {
  data: AdmissionDataPoint[];
}

const AdmissionsChart: React.FC<ChartProps> = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxCount = useMemo(() => Math.max(...data.map(d => d.count), 1), [data]);

  if (!data || data.length === 0) {
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg flex items-center justify-center h-64">
            <p className="text-gray-500 dark:text-gray-400">Loading chart data...</p>
        </div>
    );
  }

  const svgWidth = 500;
  const svgHeight = 250; // Slightly shorter to fit container
  const margin = { top: 20, right: 20, bottom: 30, left: 35 };
  const width = svgWidth - margin.left - margin.right;
  const height = svgHeight - margin.top - margin.bottom;

  const xScale = (index: number) => (index / (data.length - 1)) * width;
  const yScale = (count: number) => height - (count / maxCount) * height;

  const pathData = data.map((point, index) => {
    const x = xScale(index);
    const y = yScale(point.count);
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  const areaData = `${pathData} L ${xScale(data.length - 1)} ${height} L ${xScale(0)} ${height} Z`;

  // Determine label frequency based on data length (to avoid crowding)
  const labelInterval = data.length > 10 ? 5 : 1;

  return (
      <div className="w-full h-full relative" onMouseLeave={() => setHoveredIndex(null)}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full overflow-visible">
          <g transform={`translate(${margin.left}, ${margin.top})`}>
            {/* Grid Lines & Y-axis Labels */}
            {[0, 0.25, 0.5, 0.75, 1].map(tick => {
                const val = Math.round(tick * maxCount);
                const y = yScale(val);
                return (
                  <g key={tick} className="text-gray-300 dark:text-gray-600">
                    <line x1={0} y1={y} x2={width} y2={y} stroke="currentColor" strokeDasharray="4,4" strokeWidth="1" opacity="0.3" />
                    <text x="-8" y={y} dy="0.32em" textAnchor="end" fontSize="10" className="fill-gray-400 dark:fill-gray-500 font-mono">
                      {val}
                    </text>
                  </g>
                );
            })}
            
            {/* X-axis Labels */}
            {data.map((point, index) => {
                if (index % labelInterval !== 0) return null;
                return (
                    <g key={index} transform={`translate(${xScale(index)}, ${height})`} className="text-gray-500 dark:text-gray-400">
                        <text y="20" textAnchor="middle" fontSize="10" fill="currentColor" fontWeight="500">{point.day}</text>
                    </g>
                );
            })}

            {/* Gradient */}
            <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" className="text-sky-500" stopColor="currentColor" stopOpacity="0.4" />
                    <stop offset="100%" className="text-sky-500" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
            </defs>

            {/* Area */}
            <path d={areaData} fill="url(#areaGradient)" />

            {/* Line */}
            <path d={pathData} fill="none" className="text-sky-500" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            
            {/* Hover Trigger Zones */}
            {data.map((point, index) => (
                <rect
                    key={`trigger-${index}`}
                    x={xScale(index) - (width / data.length) / 2}
                    y={0}
                    width={width / data.length}
                    height={height}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIndex(index)}
                    className="cursor-pointer"
                />
            ))}

            {/* Interactive Elements */}
            {hoveredIndex !== null && (
                <g className="pointer-events-none">
                    <line 
                        x1={xScale(hoveredIndex)} 
                        y1={0} 
                        x2={xScale(hoveredIndex)} 
                        y2={height} 
                        stroke="currentColor" 
                        strokeWidth="1" 
                        strokeDasharray="4,4"
                        className="text-gray-400 dark:text-gray-500"
                    />
                     <circle
                        cx={xScale(hoveredIndex)}
                        cy={yScale(data[hoveredIndex].count)}
                        r="5"
                        className="text-sky-600 fill-white dark:fill-gray-800 stroke-current"
                        strokeWidth="2"
                    />
                    
                    {/* Dynamic Tooltip Position */}
                    {(() => {
                        const x = xScale(hoveredIndex);
                        const y = yScale(data[hoveredIndex].count);
                        const tooltipWidth = 90;
                        const tooltipX = Math.min(Math.max(x - tooltipWidth / 2, 0), width - tooltipWidth);
                        const tooltipY = Math.max(y - 50, -10);

                        return (
                            <g transform={`translate(${tooltipX}, ${tooltipY})`}>
                                <rect 
                                    width={tooltipWidth}
                                    height="40"
                                    rx="6"
                                    className="fill-gray-800 dark:fill-white shadow-xl opacity-90"
                                />
                                <text 
                                     x={tooltipWidth / 2}
                                     y="18"
                                     textAnchor="middle"
                                     fontSize="10"
                                     className="fill-gray-300 dark:fill-gray-500"
                                >
                                    {data[hoveredIndex].day}
                                </text>
                                <text 
                                     x={tooltipWidth / 2}
                                     y="32"
                                     textAnchor="middle"
                                     fontSize="12"
                                     fontWeight="bold"
                                     className="fill-white dark:fill-gray-900"
                                >
                                    {data[hoveredIndex].count} Admissions
                                </text>
                            </g>
                        );
                    })()}
                </g>
            )}
          </g>
        </svg>
      </div>
  );
};

export default AdmissionsChart;
