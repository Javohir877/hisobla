/* Tengsizliklar: chiziqli/kvadrat (aniq), ixtiyoriy f(x) ⋚ g(x) — intervallar usuli va ishoralar o'qi */
import { useDeferredValue, useMemo, useState } from "react";
import { parseQ, polyText } from "../../lib/algebra.js";
import { solveQuadraticIneq, solveGeneralIneq, intervalsText, OP_TEXT } from "../../lib/inequality.js";
import { useStored } from "../../lib/storage.js";
import { Card, Tabs } from "../../components/Form.jsx";
import { QField, Steps, ErrorNote } from "./parts.jsx";

const TABS = [["quad", "Chiziqli va kvadrat"], ["general", "Intervallar usuli"]];
const OP_LIST = [">", ">=", "<", "<="];

function OpPicker({ value, onChange }) {
  return (
    <div className="ineq-ops" role="radiogroup" aria-label="Tengsizlik belgisi">
      {OP_LIST.map(op => (
        <button key={op} type="button" role="radio" aria-checked={value === op}
          className={`segmented-option${value === op ? " active" : ""}`} onClick={() => onChange(op)}>{OP_TEXT[op]}</button>
      ))}
    </div>
  );
}

/* Son o'qi: nuqtalar va ular orasidagi ishoralar; javobga kirgan oraliqlar bo'yalgan */
function SignLine({ result }) {
  const { bounds, signs, intervals } = result;
  if (!bounds || bounds.length > 14) return null;
  const inside = i => intervals.some(s => !s.point && s.from.v <= bounds[i].v && bounds[i + 1].v <= s.to.v);
  const pointIn = p => intervals.some(s => (s.point && s.from === p) || (s.from === p && s.fromIn) || (s.to === p && s.toIn));
  return (
    <div className="sign-line" aria-label="Ishoralar o'qi">
      {signs.map((s, i) => (
        <div key={i} className="sign-part">
          <div className={`sign-seg${inside(i) ? " on" : ""}`}>
            <span className={Number.isNaN(s) ? "nan" : s > 0 ? "plus" : s < 0 ? "minus" : ""}>{Number.isNaN(s) ? "∄" : s > 0 ? "+" : s < 0 ? "−" : "0"}</span>
          </div>
          {i < signs.length - 1 && (
            <div className="sign-point">
              <i className={`${pointIn(bounds[i + 1]) ? "filled" : "hollow"}${bounds[i + 1].kind === "pole" ? " pole" : ""}`} />
              <small>{bounds[i + 1].text}</small>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Answer({ result, variable = "x" }) {
  return (
    <>
      <div className="ineq-answer">
        <span>Javob: {variable} ∈</span>
        <strong>{intervalsText(result.intervals)}</strong>
      </div>
      <SignLine result={result} />
    </>
  );
}

function Quadratic() {
  const [f, setF] = useStored("hisobla-ineq-q", { a: "1", b: "-5", c: "6", op: "<" });
  const vals = [f.a, f.b, f.c].map(parseQ);
  const ok = vals.every(Boolean);
  let result = null, error = null;
  if (ok) { try { result = solveQuadraticIneq(...vals, f.op); } catch (e) { error = e.message; } }
  const examples = [["x² − 5x + 6 < 0", ["1", "-5", "6", "<"]], ["x² − 2 ≥ 0", ["1", "0", "-2", ">="]], ["−x² + 4 > 0", ["-1", "0", "4", ">"]], ["3x − 6 ≤ 0", ["0", "3", "-6", "<="]]];
  return (
    <Card title="ax² + bx + c ⋚ 0" label="a = 0 bo'lsa — chiziqli">
      <div className="coef-row n3">
        {["a", "b", "c"].map((n, i) => (
          <QField key={n} id={`iq-${n}`} label={n} value={f[n]} invalid={f[n].trim() !== "" && !vals[i]} onChange={v => setF(s => ({ ...s, [n]: v }))} />
        ))}
      </div>
      <OpPicker value={f.op} onChange={op => setF(s => ({ ...s, op }))} />
      <div className="example-chips">
        {examples.map(([label, [a, b, c, op]]) => <button key={label} type="button" className="chip-button" onClick={() => setF({ a, b, c, op })}>{label}</button>)}
      </div>
      {ok && <div className="equation-preview">{polyText(vals)} {OP_TEXT[f.op]} 0</div>}
      {!ok && <div className="result-note">Koeffitsientlarni son yoki kasr ko'rinishida kiriting.</div>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {result && <>
        <Answer result={result} />
        <Steps steps={result.steps} />
      </>}
    </Card>
  );
}

function General() {
  const [f, setF] = useStored("hisobla-ineq-g", { left: "(x-1)/(x+2)", op: ">=", right: "0" });
  const left = useDeferredValue(f.left), right = useDeferredValue(f.right);
  const { result, error } = useMemo(() => {
    try { return { result: solveGeneralIneq(left, right, f.op) }; }
    catch (e) { return { error: e.message }; }
  }, [left, right, f.op]);
  const examples = [
    ["(x−1)/(x+2) ≥ 0", "(x-1)/(x+2)", ">=", "0"],
    ["(x−1)(x+2)²(x−3) ≤ 0", "(x-1)(x+2)^2(x-3)", "<=", "0"],
    ["|x − 1| ≤ 3", "abs(x-1)", "<=", "3"],
    ["√x < 2", "sqrt(x)", "<", "2"],
    ["x³ > 4x", "x^3", ">", "4x"],
    ["2ˣ > 8", "2^x", ">", "8"]
  ];
  return (
    <Card title="f(x) ⋚ g(x)" label="Kasr-ratsional, modulli, ildizli…">
      <div className="ineq-general">
        <QField id="ig-left" label="Chap tomon" wide value={f.left} onChange={v => setF(s => ({ ...s, left: v }))} invalid={!!error} />
        <OpPicker value={f.op} onChange={op => setF(s => ({ ...s, op }))} />
        <QField id="ig-right" label="O'ng tomon" wide value={f.right} onChange={v => setF(s => ({ ...s, right: v }))} />
      </div>
      <div className="example-chips">
        {examples.map(([label, l, op, r]) => <button key={label} type="button" className="chip-button" onClick={() => setF({ left: l, op, right: r })}>{label}</button>)}
      </div>
      <p className="result-note">Modul: abs(x−1), ildiz: sqrt(x), daraja: x^2. Ko'paytuvchilar ko'rinishida yozsangiz ham bo'ladi: (x−1)(x+2).</p>
      {error && <ErrorNote>{error}</ErrorNote>}
      {result && <>
        <Answer result={result} />
        <Steps open={false} title="Intervallar usuli qanday ishladi" steps={[
          `Hammasini bir tomonga o'tkazamiz: h(x) = (${f.left}) − (${f.right || 0})`,
          `Kritik nuqtalar (h = 0 yoki h aniqlanmagan): ${result.points.length ? result.points.map(p => `${p.text}${p.kind === "pole" ? " (aniqlanmagan)" : p.kind === "edge" ? " (soha chegarasi)" : ""}`).join(", ") : "yo'q"}`,
          "Ular son o'qini oraliqlarga bo'ladi; har bir oraliqdan bitta son olib, h ning ishorasini aniqlaymiz",
          `Belgi "${OP_TEXT[f.op]}" — mos ishorali oraliqlarni olamiz${f.op.length > 1 ? ", h = 0 bo'lgan nuqtalar ham kiradi" : ""}; maxraj nolga aylanadigan nuqtalar hech qachon kirmaydi`
        ]} />
        {result.approximate && <div className="result-note">Ba'zi nuqtalar taqribiy (≈) — ular oddiy kasr yoki √ ko'rinishiga keltirilmadi.</div>}
        <div className="result-note">Kritik nuqtalar −1500…1500 oralig'ida sonli usul bilan qidiriladi.</div>
      </>}
    </Card>
  );
}

export default function Inequalities() {
  const [tab, setTab] = useState("quad");
  return (
    <div className="finance-stack">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Tengsizlik turi" />
      <div className="page-enter" key={tab}>{tab === "quad" ? <Quadratic /> : <General />}</div>
    </div>
  );
}
