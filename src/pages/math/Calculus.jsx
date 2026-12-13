/* Hosila va integral: simvolik hosila, nuqtadagi qiymat, aniq integral, nollar, ekstremumlar va grafik */
import { useDeferredValue, useMemo } from "react";
import { parseFx, derivative, toText, evalFx, integrate, findZeros, simplify } from "../../lib/symbolic.js";
import { useStored } from "../../lib/storage.js";
import { Card, Stat } from "../../components/Form.jsx";
import M from "../../lib/math-core.js";
import LineChart from "../../components/LineChart.jsx";
import { QField, ErrorNote } from "./parts.jsx";

const EXAMPLES = ["x^3 - 3x", "x^2·sin(x)", "e^(-x^2)", "ln(x^2+1)", "sin(x)/x", "(x+1)/(x-2)", "sqrt(x)", "x^x"];
const f8 = x => (Number.isFinite(x) ? M.formatFloat(Number(x.toPrecision(10)), 8).replace(/^-/, "−") : "aniqlanmagan");
const short = x => (Number.isFinite(x) ? M.formatFloat(Number(x.toPrecision(4)), 3) : "—");
/* "pi", "2pi", "-1,5", "e" kabi chegaralar */
function parseBound(text) {
  try {
    const t = parseFx(text);
    const v = evalFx(t, 0);
    return /x/i.test(text) ? NaN : v;
  } catch { return NaN; }
}

export default function Calculus() {
  const [form, setForm] = useStored("hisobla-calc", { f: "x^3 - 3x", x0: "1", a: "-2", b: "2" });
  const set = patch => setForm(s => ({ ...s, ...patch }));
  const src = useDeferredValue(form.f);

  const parsed = useMemo(() => {
    try {
      const tree = parseFx(src);
      const d1 = derivative(tree), d2 = derivative(d1);
      return { tree: simplify(tree), d1, d2 };
    } catch (e) { return { error: e.message }; }
  }, [src]);

  const x0 = parseBound(form.x0), a = parseBound(form.a), b = parseBound(form.b);
  const rangeOk = Number.isFinite(a) && Number.isFinite(b) && a < b && b - a <= 1e6;

  const analysis = useMemo(() => {
    if (parsed.error || !rangeOk) return null;
    const f = x => evalFx(parsed.tree, x), df = x => evalFx(parsed.d1, x), d2f = x => evalFx(parsed.d2, x);
    const integral = integrate(f, a, b);
    const zeros = findZeros(f, a, b);
    const extrema = findZeros(df, a, b).map(x => {
      const c = d2f(x);
      return { x, y: f(x), kind: c > 1e-9 ? "min" : c < -1e-9 ? "max" : "flat" };
    }).filter(e => Number.isFinite(e.y));
    const N = 241;
    const xs = Array.from({ length: N }, (_, i) => a + (b - a) * i / (N - 1));
    return { integral, zeros, extrema, xs, ys: xs.map(f), dys: xs.map(df) };
  }, [parsed, a, b, rangeOk]);

  return (
    <div className="finance-stack">
      <Card title="Funksiya" label="f(x)">
        <QField id="fx" label="f(x) =" wide placeholder="x^2·sin(x)" value={form.f} onChange={v => set({ f: v })} invalid={!!parsed.error && form.f.trim() !== ""} />
        <div className="example-chips">
          {EXAMPLES.map(e => <button key={e} type="button" className="chip-button" onClick={() => set({ f: e })}>{e}</button>)}
        </div>
        <p className="result-note">Daraja: ^ (x^2), ko'paytirish: * yoki yonma-yon (2x). Funksiyalar: sin, cos, tg, ctg, arcsin, arctg, ln, lg, sqrt, e^x, abs. Burchaklar radianda.</p>
        {parsed.error && <ErrorNote>{parsed.error}</ErrorNote>}
      </Card>

      {!parsed.error && (
        <Card title="Hosila" label="Simvolik">
          <div className="formula-list">
            <div className="formula"><span>f(x) =</span><strong>{toText(parsed.tree)}</strong></div>
            <div className="formula accent"><span>f′(x) =</span><strong>{toText(parsed.d1)}</strong></div>
            <div className="formula"><span>f″(x) =</span><strong>{toText(parsed.d2)}</strong></div>
          </div>
          <div className="form-grid">
            <QField id="x0" label="Nuqtadagi qiymat: x₀ =" value={form.x0} onChange={v => set({ x0: v })} invalid={!Number.isFinite(x0)} />
          </div>
          {Number.isFinite(x0) && (
            <div className="stat-row">
              <Stat label={`f(${form.x0})`} value={f8(evalFx(parsed.tree, x0))} />
              <Stat label={`f′(${form.x0})`} value={f8(evalFx(parsed.d1, x0))} hint="Urinma burchak koeffitsienti" />
              <Stat label={`f″(${form.x0})`} value={f8(evalFx(parsed.d2, x0))} />
            </div>
          )}
        </Card>
      )}

      {!parsed.error && (
        <Card title="Oraliqda tahlil" label="Integral, nollar, ekstremumlar">
          <div className="form-grid">
            <QField id="ia" label="a (quyi chegara)" value={form.a} onChange={v => set({ a: v })} invalid={!Number.isFinite(a)} placeholder="0" />
            <QField id="ib" label="b (yuqori chegara)" value={form.b} onChange={v => set({ b: v })} invalid={!Number.isFinite(b)} placeholder="pi" />
          </div>
          {!rangeOk && <div className="result-note">a &lt; b bo'lsin. "pi", "2pi", "e" ham yozish mumkin.</div>}
          {analysis && <>
            <div className="stat-row">
              <Stat big label={`∫ f(x)dx, [${form.a}; ${form.b}]`} value={analysis.integral.ok ? f8(analysis.integral.value) : "Uzoqlashadi"}
                hint={analysis.integral.ok ? "Adaptiv Simpson usuli (taqribiy)" : "Oraliqda funksiya aniqlanmagan nuqta bor"} />
            </div>
            <div className="point-lists">
              <div>
                <h3>Nollari: f(x) = 0</h3>
                {analysis.zeros.length ? analysis.zeros.map(z => <span key={z} className="point">x ≈ {f8(z)}</span>) : <span className="muted">Oraliqda yo'q</span>}
              </div>
              <div>
                <h3>Ekstremumlari: f′(x) = 0</h3>
                {analysis.extrema.length ? analysis.extrema.map(e => (
                  <span key={e.x} className={`point ${e.kind}`}>
                    {e.kind === "min" ? "min" : e.kind === "max" ? "max" : "statsionar"}: x ≈ {f8(e.x)}, y ≈ {f8(e.y)}
                  </span>
                )) : <span className="muted">Oraliqda yo'q</span>}
              </div>
            </div>
            <LineChart ariaLabel="Funksiya va hosila grafigi" clip zeroLine format={short} height={250}
              xLabels={analysis.xs.map(short)}
              series={[{ name: "f(x)", values: analysis.ys }, { name: "f′(x)", values: analysis.dys, dashed: true }]} />
          </>}
        </Card>
      )}
    </div>
  );
}
