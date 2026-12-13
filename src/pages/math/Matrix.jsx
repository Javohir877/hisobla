/* Matritsalar: determinant (qadamlar bilan), teskari, ko'paytma, yig'indi, transponirlash, rang, daraja */
import { useState } from "react";
import { parseQ, det, inverse, multiply, addM, transpose, rank, power, qstr } from "../../lib/algebra.js";
import { useStored } from "../../lib/storage.js";
import { Card, Segmented, Stat } from "../../components/Form.jsx";
import { MatrixInput, MatrixView, Steps, ErrorNote } from "./parts.jsx";

const OPS = [
  ["det", "det A"], ["inv", "A⁻¹"], ["mul", "A · B"], ["add", "A + B"], ["sub", "A − B"],
  ["tr", "Aᵀ"], ["rank", "Rang"], ["pow", "Aⁿ"]
];
const NEEDS_B = ["mul", "add", "sub"];

function parseMatrix(cells) {
  const m = cells.map(r => r.map(parseQ));
  return m.every(r => r.every(Boolean)) ? m : null;
}

export default function Matrix() {
  const [a, setA] = useStored("hisobla-mx-a", [["2", "1", "0"], ["1", "3", "1"], ["0", "1", "4"]]);
  const [b, setB] = useStored("hisobla-mx-b", [["1", "0", "0"], ["0", "1", "0"], ["0", "0", "1"]]);
  const [op, setOp] = useState("det");
  const [n, setN] = useState("2");
  const A = parseMatrix(a), B = parseMatrix(b);
  const needB = NEEDS_B.includes(op);

  let result = null, error = null;
  if (!A || (needB && !B)) error = "Barcha kataklarga son yoki kasr yozing (masalan 3, −1/2, 0,5).";
  else {
    try {
      if (op === "det") { const d = det(A); result = { scalar: qstr(d.value), steps: d.steps, label: "det A" }; }
      if (op === "inv") result = { matrix: inverse(A), label: "A⁻¹" };
      if (op === "mul") result = { matrix: multiply(A, B), label: "A · B" };
      if (op === "add") result = { matrix: addM(A, B, 1), label: "A + B" };
      if (op === "sub") result = { matrix: addM(A, B, -1), label: "A − B" };
      if (op === "tr") result = { matrix: transpose(A), label: "Aᵀ" };
      if (op === "rank") result = { scalar: String(rank(A)), label: "rang A" };
      if (op === "pow") result = { matrix: power(A, Number(n)), label: `A^${n}` };
    } catch (e) { error = e.message; }
  }

  return (
    <div className="finance-stack">
      <Card title="Matritsalar" label="Aniq kasrlar bilan">
        <div className="op-grid" role="radiogroup" aria-label="Amal">
          {OPS.map(([key, text]) => (
            <button key={key} type="button" role="radio" aria-checked={op === key}
              className={`segmented-option op-chip${op === key ? " active" : ""}`} onClick={() => setOp(key)}>{text}</button>
          ))}
        </div>
        <div className={`matrix-pair${needB ? " two" : ""}`}>
          <MatrixInput name="A" cells={a} setCells={setA} />
          {needB && <MatrixInput name="B" cells={b} setCells={setB} />}
        </div>
        {op === "pow" && (
          <div className="form-grid">
            <Segmented label="Daraja n" value={n} onChange={setN} options={[["-1", "−1"], ["2", "2"], ["3", "3"], ["5", "5"], ["10", "10"]]} />
          </div>
        )}
      </Card>

      <Card title="Natija" label={result?.label}>
        {error && <ErrorNote>{error}</ErrorNote>}
        {result?.scalar !== undefined && <div className="stat-row"><Stat big label={result.label} value={result.scalar} /></div>}
        {result?.matrix && <div className="matrix-result"><span className="matrix-eq">{result.label} =</span><MatrixView matrix={result.matrix} /></div>}
        {result?.steps && <Steps steps={result.steps} title="Gauss usuli bilan uchburchak ko'rinishga keltirish" />}
        {op === "det" && result && <div className="result-note">Q1, Q2… — satrlar. Satrga boshqa satrning karralisini qo'shish determinantni o'zgartirmaydi.</div>}
      </Card>
    </div>
  );
}
