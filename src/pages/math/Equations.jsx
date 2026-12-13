/* Tenglamalar: kvadrat, kub va chiziqli tenglamalar sistemasi — aniq javob va qadamlar bilan */
import { useState } from "react";
import { parseQ, polyText, solveQuadratic, solveCubic, solveSystem, qstr } from "../../lib/algebra.js";
import { useStored } from "../../lib/storage.js";
import { Card, Segmented, Stat, Tabs } from "../../components/Form.jsx";
import M from "../../lib/math-core.js";
import { QField, Steps, ErrorNote } from "./parts.jsx";

const TABS = [["quad", "Kvadrat"], ["cubic", "Kub"], ["system", "Sistema"]];
const approx = x => (x === null ? null : M.formatFloat(Number(x.toPrecision(12)), 8));

function Roots({ result }) {
  if (result.kind === "all") return <div className="verdict-line">Har qanday x tenglamani qanoatlantiradi.</div>;
  if (result.kind === "none") return <div className="verdict-line warn">Tenglama yechimga ega emas.</div>;
  return (
    <div className="stat-row">
      {result.roots.map((r, i) => (
        <Stat key={i} big label={result.roots.length === 1 ? (r.double ? "x (ikki karrali)" : "x") : `x${"₁₂₃"[i]}${r.double ? " (karrali)" : ""}`}
          value={r.text} hint={r.approx !== null && !/^≈/.test(r.text) && r.text !== approx(r.approx) ? `≈ ${approx(r.approx)}` : r.approx === null ? "kompleks son" : undefined} />
      ))}
    </div>
  );
}

function Polynomial({ degree }) {
  const names = degree === 2 ? ["a", "b", "c"] : ["a", "b", "c", "d"];
  const [vals, setVals] = useStored(`hisobla-eq-${degree}`, degree === 2 ? ["1", "-2", "-1"] : ["1", "-6", "11", "-6"]);
  const parsed = vals.map(parseQ);
  const ok = parsed.every(Boolean);
  let result = null, error = null;
  if (ok) {
    try { result = degree === 2 ? solveQuadratic(...parsed) : solveCubic(...parsed); }
    catch (e) { error = e.message; }
  }
  const examples = degree === 2
    ? [["x² − 5x + 6", ["1", "-5", "6"]], ["x² − 2x − 1", ["1", "-2", "-1"]], ["x² + 2x + 5", ["1", "2", "5"]]]
    : [["(x−1)(x−2)(x−3)", ["1", "-6", "11", "-6"]], ["x³ − 2", ["1", "0", "0", "-2"]], ["x³ − 3x + 1", ["1", "0", "-3", "1"]]];
  return (
    <Card title={degree === 2 ? "ax² + bx + c = 0" : "ax³ + bx² + cx + d = 0"} label="Kasr ham yozish mumkin: 1/3, −2,5">
      <div className={`coef-row n${names.length}`}>
        {names.map((n, i) => (
          <QField key={n} id={`eq${degree}-${n}`} label={n} value={vals[i]} invalid={vals[i].trim() !== "" && !parsed[i]}
            onChange={v => setVals(vals.map((x, j) => (j === i ? v : x)))} />
        ))}
      </div>
      <div className="example-chips">
        {examples.map(([label, v]) => <button key={label} type="button" className="chip-button" onClick={() => setVals(v)}>{label}</button>)}
      </div>
      {ok && <div className="equation-preview">{polyText(parsed)} = 0</div>}
      {!ok && <div className="result-note">Barcha koeffitsientlarni son yoki kasr ko'rinishida kiriting.</div>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {result && <>
        <Roots result={result} />
        {result.approximate && <div className="result-note">Ildizlar ratsional emas — taqribiy qiymatlar ko'rsatildi.</div>}
        <Steps steps={result.steps} />
      </>}
    </Card>
  );
}

const VARS = ["x", "y", "z", "t"];
function System() {
  const [n, setN] = useStored("hisobla-eq-sys-n", "2");
  const N = Number(n);
  const [cells, setCells] = useStored("hisobla-eq-sys", [["2", "1", "5"], ["1", "-1", "1"]]);
  const grid = Array.from({ length: N }, (_, i) => Array.from({ length: N + 1 }, (_, j) => cells[i]?.[j] ?? "0"));
  const parsed = grid.map(r => r.map(parseQ));
  const ok = parsed.every(r => r.every(Boolean));
  const result = ok ? solveSystem(parsed.map(r => r.slice(0, N)), parsed.map(r => r[N]), VARS) : null;
  const set = (i, j, v) => setCells(grid.map((r, a) => r.map((x, b) => (a === i && b === j ? v : x))));

  return (
    <Card title="Chiziqli tenglamalar sistemasi" label="Gauss usuli, aniq kasrlar">
      <Segmented value={n} onChange={setN} options={[["2", "2 noma'lum"], ["3", "3 noma'lum"], ["4", "4 noma'lum"]]} />
      <div className="system-grid">
        {grid.map((row, i) => (
          <div key={i} className="system-row">
            {row.map((v, j) => (
              <span key={j} className="system-cell">
                {j === N && <b>=</b>}
                <input type="text" inputMode="text" autoComplete="off" value={v} aria-label={j === N ? `${i + 1}-tenglama o'ng tomoni` : `${i + 1}-tenglama ${VARS[j]} koeffitsienti`}
                  className={v.trim() && !parsed[i][j] ? "invalid" : ""} onFocus={event => event.target.select()} onChange={event => set(i, j, event.target.value)} />
                {j < N && <i>{VARS[j]}{j < N - 1 ? " +" : ""}</i>}
              </span>
            ))}
          </div>
        ))}
      </div>
      {!ok && <div className="result-note">Barcha kataklarga son yozing (yo'q bo'lsa 0).</div>}
      {result?.kind === "unique" && (
        <div className="stat-row">
          {result.values.map((v, i) => <Stat key={i} big label={VARS[i]} value={qstr(v)} hint={v.d !== 1n ? `≈ ${approx(Number(v.n) / Number(v.d))}` : undefined} />)}
        </div>
      )}
      {result?.kind === "none" && <div className="verdict-line warn">Sistema yechimga ega emas (tenglamalar bir-biriga zid).</div>}
      {result?.kind === "infinite" && (
        <div className="verdict-line">
          Cheksiz ko'p yechim. Erkin o'zgaruvchi: <b>{result.free.join(", ")}</b> — istalgan son.
          <div className="general-solution">{result.general.map(g => <div key={g}>{g}</div>)}</div>
        </div>
      )}
    </Card>
  );
}

export default function Equations() {
  const [tab, setTab] = useState("quad");
  return (
    <div className="finance-stack">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Tenglama turi" />
      <div className="page-enter" key={tab}>
        {tab === "quad" && <Polynomial degree={2} />}
        {tab === "cubic" && <Polynomial degree={3} />}
        {tab === "system" && <System />}
      </div>
    </div>
  );
}

