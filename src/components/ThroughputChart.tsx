type Point = { block: number; txCount: number; volumeEth: number };

type ThroughputChartProps = {
  series: Point[];
  className?: string;
};

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Detailed dual-series chart: volume bars + smoothed tx/volume curves */
export function ThroughputChart({ series, className = "" }: ThroughputChartProps) {
  if (!series.length) {
    return (
      <div className={`grid h-72 place-items-center text-sm text-hive-muted ${className}`}>
        No analytics yet
      </div>
    );
  }

  const w = 720;
  const h = 280;
  const pad = { t: 20, r: 44, b: 36, l: 40 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;

  const maxTx = Math.max(...series.map((s) => s.txCount), 1);
  const maxVol = Math.max(...series.map((s) => s.volumeEth), 0.01);
  const avgTx = series.reduce((a, s) => a + s.txCount, 0) / series.length;
  const n = series.length;
  const barW = Math.max(3, (innerW / n) * 0.55);

  const xAt = (i: number) => pad.l + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const yTx = (v: number) => pad.t + innerH - (v / maxTx) * innerH;
  const yVol = (v: number) => pad.t + innerH - (v / maxVol) * innerH;

  const txPts = series.map((s, i) => ({ x: xAt(i), y: yTx(s.txCount) }));
  const volPts = series.map((s, i) => ({ x: xAt(i), y: yVol(s.volumeEth) }));
  const txLine = smoothPath(txPts);
  const volLine = smoothPath(volPts);
  const volArea = `${volLine} L ${xAt(n - 1)} ${pad.t + innerH} L ${xAt(0)} ${pad.t + innerH} Z`;

  const gridYs = [0, 0.25, 0.5, 0.75, 1];
  const last = series[n - 1];

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-72 w-full"
        role="img"
        aria-label="Network throughput: transaction count and ETH volume by block"
      >
        <defs>
          <linearGradient id="hiveVolFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2B705" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F2B705" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hiveBarFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2B705" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F2B705" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="hiveTxStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="55%" stopColor="#5EEAD4" />
            <stop offset="100%" stopColor="#F7C948" />
          </linearGradient>
          <filter id="hiveGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* plot frame */}
        <rect
          x={pad.l}
          y={pad.t}
          width={innerW}
          height={innerH}
          fill="rgba(255,255,255,0.015)"
          rx="4"
        />

        {gridYs.map((g) => {
          const y = pad.t + innerH * (1 - g);
          return (
            <g key={g}>
              <line
                x1={pad.l}
                x2={w - pad.r}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray={g === 0 ? undefined : "3 4"}
              />
              <text
                x={pad.l - 8}
                y={y + 3}
                textAnchor="end"
                fill="rgb(139 147 167)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(maxTx * g)}
              </text>
              <text
                x={w - pad.r + 8}
                y={y + 3}
                textAnchor="start"
                fill="rgb(139 147 167)"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                {(maxVol * g).toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* volume bars */}
        {series.map((s, i) => {
          const bh = (s.volumeEth / maxVol) * innerH;
          return (
            <rect
              key={`bar-${s.block}`}
              x={xAt(i) - barW / 2}
              y={pad.t + innerH - bh}
              width={barW}
              height={Math.max(1, bh)}
              fill="url(#hiveBarFill)"
              rx="1.5"
            />
          );
        })}

        <path d={volArea} fill="url(#hiveVolFill)" />
        <path
          d={volLine}
          fill="none"
          stroke="#F2B705"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d={txLine}
          fill="none"
          stroke="url(#hiveTxStroke)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          filter="url(#hiveGlow)"
        />

        {/* avg reference */}
        <line
          x1={pad.l}
          x2={w - pad.r}
          y1={yTx(avgTx)}
          y2={yTx(avgTx)}
          stroke="rgba(45,212,191,0.35)"
          strokeDasharray="4 4"
        />
        <text
          x={pad.l + 4}
          y={yTx(avgTx) - 4}
          fill="rgb(45 212 191)"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          avg {avgTx.toFixed(1)}
        </text>

        {/* endpoint markers */}
        <circle cx={txPts[n - 1].x} cy={txPts[n - 1].y} r="3.5" fill="#F7C948" stroke="#111318" strokeWidth="1.5" />
        <circle cx={volPts[n - 1].x} cy={volPts[n - 1].y} r="3" fill="#F2B705" stroke="#111318" strokeWidth="1.25" />

        {series.map((s, i) =>
          i % 6 === 0 || i === n - 1 ? (
            <text
              key={`x-${s.block}`}
              x={xAt(i)}
              y={h - 10}
              textAnchor="middle"
              fill="rgb(139 147 167)"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              #{String(s.block).slice(-4)}
            </text>
          ) : null
        )}

        <text
          x={pad.l}
          y={12}
          fill="rgb(139 147 167)"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          tx
        </text>
        <text
          x={w - pad.r}
          y={12}
          textAnchor="end"
          fill="rgb(139 147 167)"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          eth
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-hive-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full bg-hive-signal" />
          Tx count
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[2px] bg-hive-yellow/60" />
          Volume bars
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 border-t border-dashed border-hive-signal/60" />
          Average
        </span>
        <span className="ml-auto font-mono text-[10px] tabular-nums">
          last #{String(last.block).slice(-4)} · {last.txCount} tx · {last.volumeEth.toFixed(2)} ETH
          <span className="text-hive-muted/70"> · peak {maxTx} / {maxVol.toFixed(2)}</span>
        </span>
      </div>
    </div>
  );
}
