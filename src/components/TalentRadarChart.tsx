import React from 'react';

interface TalentRadarChartProps {
  rhythmScore: number;
  pitchDiscriminationScore: number;
  solfegeScore: number;
  vocalAccuracyScore: number;
  instrumentScore: number;
  size?: number;
  showLabels?: boolean;
}

export const TalentRadarChart: React.FC<TalentRadarChartProps> = ({
  rhythmScore,
  pitchDiscriminationScore,
  solfegeScore,
  vocalAccuracyScore,
  instrumentScore,
  size = 280,
  showLabels = true
}) => {
  const center = size / 2;
  const radius = size * 0.36;

  const axes = [
    { label: 'Tek Ses Duyum', score: Math.min(100, Math.max(0, rhythmScore)), color: '#3b82f6' },
    { label: '2 Ses Duyum', score: Math.min(100, Math.max(0, pitchDiscriminationScore)), color: '#8b5cf6' },
    { label: 'Ritm Tekrarı', score: Math.min(100, Math.max(0, solfegeScore)), color: '#10b981' },
    { label: 'Ezgi Tekrarı', score: Math.min(100, Math.max(0, vocalAccuracyScore)), color: '#f59e0b' },
    { label: 'Enstrüman Çalma Düzeyi', score: Math.min(100, Math.max(0, instrumentScore)), color: '#ec4899' }
  ];

  const totalAxes = axes.length;

  // Helper to compute (x, y) coordinates for a given axis index and value [0-100]
  const getCoordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / totalAxes - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle)
    };
  };

  // Helper to get outer label coordinates
  const getLabelCoordinates = (index: number) => {
    const angle = (Math.PI * 2 * index) / totalAxes - Math.PI / 2;
    const r = radius + 24;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle)
    };
  };

  // Build grid rings (20, 40, 60, 80, 100)
  const rings = [20, 40, 60, 80, 100];

  // Polygon points for student score
  const scorePoints = axes
    .map((axis, i) => {
      const { x, y } = getCoordinates(i, axis.score);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        width={size}
        height={size}
        className="overflow-visible"
        viewBox={`0 0 ${size} ${size}`}
      >
        <defs>
          <linearGradient id="talentRadarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id="talentRadarGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Glow behind center */}
        <circle cx={center} cy={center} r={radius} fill="url(#talentRadarGlow)" />

        {/* Concentric Polygonal Guide Rings */}
        {rings.map((ringValue) => {
          const ringPoints = axes
            .map((_, i) => {
              const { x, y } = getCoordinates(i, ringValue);
              return `${x},${y}`;
            })
            .join(' ');

          return (
            <g key={ringValue}>
              <polygon
                points={ringPoints}
                fill={ringValue === 100 ? '#f8fafc' : 'none'}
                stroke="#e2e8f0"
                strokeWidth={ringValue === 100 ? '1.5' : '1'}
                strokeDasharray={ringValue === 100 ? 'none' : '2,2'}
              />
              <text
                x={center + 3}
                y={center - (ringValue / 100) * radius + 9}
                fontSize="9"
                fill="#94a3b8"
                className="font-mono font-medium"
              >
                {ringValue}
              </text>
            </g>
          );
        })}

        {/* Axis Spokes from Center */}
        {axes.map((_, i) => {
          const outer = getCoordinates(i, 100);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={outer.x}
              y2={outer.y}
              stroke="#cbd5e1"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Student Value Polygon */}
        <polygon
          points={scorePoints}
          fill="url(#talentRadarGrad)"
          stroke="#4f46e5"
          strokeWidth="2.5"
          strokeLinejoin="round"
          className="transition-all duration-300 drop-shadow-sm"
        />

        {/* Score Vertex Nodes */}
        {axes.map((axis, i) => {
          const { x, y } = getCoordinates(i, axis.score);
          return (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r="5"
                fill={axis.color}
                stroke="#ffffff"
                strokeWidth="2"
                className="transition-all duration-300 drop-shadow-xs"
              />
              <text
                x={x}
                y={y - 8}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                fill="#1e293b"
                className="font-mono"
              >
                {axis.score}
              </text>
            </g>
          );
        })}

        {/* Axis Labels */}
        {showLabels &&
          axes.map((axis, i) => {
            const { x, y } = getLabelCoordinates(i);
            const isTop = y < center - radius * 0.5;
            const isBottom = y > center + radius * 0.5;
            const isRight = x > center + 10;
            const isLeft = x < center - 10;

            let anchor: 'middle' | 'start' | 'end' = 'middle';
            if (isRight) anchor = 'start';
            else if (isLeft) anchor = 'end';

            return (
              <text
                key={i}
                x={x}
                y={y + (isTop ? -4 : isBottom ? 8 : 4)}
                textAnchor={anchor}
                fontSize="11"
                fontWeight="600"
                fill="#334155"
                className="select-none tracking-tight"
              >
                {axis.label}
              </text>
            );
          })}
      </svg>
    </div>
  );
};
