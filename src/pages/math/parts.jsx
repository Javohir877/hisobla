/* Matematika sahifalari uchun umumiy qismlar */
import { qstr } from "../../lib/algebra.js";

/* Kasr ham yozsa bo'ladigan maydon: 3, -2,5, 1/3 */
export function QField({ id, label, value, onChange, placeholder = "0", invalid, wide }) {
  return (
    <div className={`field q-field${wide ? " wide" : ""}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} type="text" inputMode="text" autoComplete="off" spellCheck="false" placeholder={placeholder}
        className={invalid ? "invalid" : ""} value={value} onChange={event => onChange(event.target.value)} />
    </div>
  );
}

export function Steps({ steps, title = "Yechim qadamlari", open = true }) {
  if (!steps?.length) return null;
  return (
    <details className="math-steps" open={open}>
      <summary>{title}</summary>
      <ol>{(() => {
        let n = 0;
        return steps.map((s, i) => {
          const sub = s.startsWith("   ");
          if (!sub) n++;
          return <li key={i} className={sub ? "sub" : ""} value={sub ? undefined : n}>{s.trim()}</li>;
        });
      })()}</ol>
    </details>
  );
}

export function ErrorNote({ children }) {
  return <div className="math-error" role="alert">{children}</div>;
}

/* Matritsa kiritish: o'lchamni o'zgartirish tugmalari bilan */
export function MatrixInput({ name, cells, setCells, maxSize = 5 }) {
  const rows = cells.length, cols = cells[0].length;
  const resize = (r, c) => {
    if (r < 1 || c < 1 || r > maxSize || c > maxSize) return;
    setCells(Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => cells[i]?.[j] ?? "0")));
  };
  return (
    <div className="matrix-input">
      <div className="matrix-head">
        <strong>{name}</strong>
        <span className="matrix-size">
          <button type="button" aria-label="Satrni kamaytirish" onClick={() => resize(rows - 1, cols)}>−</button>
          {rows}
          <button type="button" aria-label="Satr qo'shish" onClick={() => resize(rows + 1, cols)}>+</button>
          <span>×</span>
          <button type="button" aria-label="Ustunni kamaytirish" onClick={() => resize(rows, cols - 1)}>−</button>
          {cols}
          <button type="button" aria-label="Ustun qo'shish" onClick={() => resize(rows, cols + 1)}>+</button>
        </span>
      </div>
      <div className="matrix-grid bracket" style={{ "--cols": cols }}>
        {cells.map((row, i) => row.map((v, j) => (
          <input key={`${i}-${j}`} type="text" inputMode="text" autoComplete="off" aria-label={`${name} ${i + 1}-satr ${j + 1}-ustun`}
            value={v} onFocus={event => event.target.select()}
            onChange={event => setCells(cells.map((r, a) => r.map((x, b) => (a === i && b === j ? event.target.value : x))))} />
        )))}
      </div>
    </div>
  );
}

export function MatrixView({ matrix }) {
  return (
    <div className="matrix-view bracket" style={{ "--cols": matrix[0].length }}>
      {matrix.map((row, i) => row.map((v, j) => <span key={`${i}-${j}`}>{qstr(v)}</span>))}
    </div>
  );
}
