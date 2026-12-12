/* Oddiy chiziqli grafik: 1–2 qator, kursor/barmoq bilan vertikal chiziq va tooltip.
   series: [{ name, values: number[], dashed? }] — hammasi bir xil uzunlikda; xLabels: string[] */
import { useEffect, useRef, useState } from "react";

export default function LineChart({ series, xLabels, format = String, height = 220, ariaLabel }) {
  const boxRef = useRef(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setWidth(Math.max(260, el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = xLabels.length;
  if (n < 2) return null;
  const all = series.flatMap(s => s.values).filter(Number.isFinite);
  let min = Math.min(...all), max = Math.max(...all);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.08;
  min -= pad; max += pad;

  const labelRoom = series.length > 1 ? 86 : 12;
  const m = { top: 14, right: labelRoom, bottom: 26, left: 58 };
  const w = width - m.left - m.right, h = height - m.top - m.bottom;
  const x = i => m.left + (i / (n - 1)) * w;
  const y = v => m.top + (1 - (v - min) / (max - min)) * h;
  const ticks = Array.from({ length: 4 }, (_, i) => min + ((max - min) * (i + 0.5)) / 4);
  const xTicks = [0, Math.round((n - 1) / 2), n - 1];

  const path = values => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  const onMove = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - m.left) / w) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  return (
    <div className="chart" ref={boxRef}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line className="chart-grid" x1={m.left} x2={m.left + w} y1={y(t)} y2={y(t)} />
            <text className="chart-axis" x={m.left - 8} y={y(t)} dy="0.35em" textAnchor="end">{format(t)}</text>
          </g>
        ))}
        {xTicks.map(i => (
          <text key={i} className="chart-axis" x={x(i)} y={height - 6}
            textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{xLabels[i]}</text>
        ))}
        {series.map((s, si) => (
          <g key={s.name} className={`chart-series s${si}`}>
            <path d={path(s.values)} className={`chart-line${s.dashed ? " dashed" : ""}`} />
            {series.length > 1 && (
              <text className="chart-end-label" x={x(n - 1) + 8} y={y(s.values[n - 1])} dy="0.35em">{s.name}</text>
            )}
          </g>
        ))}
        {hover !== null && (
          <g>
            <line className="chart-cross" x1={x(hover)} x2={x(hover)} y1={m.top} y2={m.top + h} />
            {series.map((s, si) => (
              <circle key={si} className={`chart-dot s${si}`} cx={x(hover)} cy={y(s.values[hover])} r="5" />
            ))}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(x(hover), 80), width - 80) }}>
          <strong>{xLabels[hover]}</strong>
          {series.map((s, si) => (
            <span key={si}><i className={`chart-key s${si}${s.dashed ? " dashed" : ""}`} />{series.length > 1 && `${s.name}: `}{format(s.values[hover])}</span>
          ))}
        </div>
      )}
    </div>
  );
}
