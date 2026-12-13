/* Statistika: o'rtacha, mediana, moda, dispersiya, standart chetlanish, kvartillar, chastotalar */
import { parseNumbers, statistics } from "../../lib/algebra.js";
import { useStored } from "../../lib/storage.js";
import { Card, Stat } from "../../components/Form.jsx";
import M from "../../lib/math-core.js";
import { ErrorNote } from "./parts.jsx";

const f = x => (x === null || !Number.isFinite(x) ? "—" : M.formatFloat(Number(x.toPrecision(12)), 6).replace(/^-/, "−"));

export default function Statistics() {
  const [text, setText] = useStored("hisobla-stats", "12 15 11 18 15 20 14 15 17 13");
  const { values, error } = parseNumbers(text);
  const s = !error && values.length ? statistics(values) : null;
  const maxCount = s ? Math.max(...s.freq.map(([, c]) => c)) : 1;

  return (
    <div className="finance-stack">
      <Card title="Ma'lumotlar" label={s ? `${s.n} ta son` : ""}>
        <div className="field">
          <label htmlFor="st-data">Sonlarni bo'shliq, yangi qator yoki ";" bilan ajrating. O'nli kasr: 2,5</label>
          <textarea id="st-data" rows={4} className="data-area" value={text} onChange={event => setText(event.target.value)} />
        </div>
        <div className="example-chips">
          <button type="button" className="chip-button" onClick={() => setText("2 4 4 4 5 5 7 9")}>Namuna 1</button>
          <button type="button" className="chip-button" onClick={() => setText("4,5; 3,8; 5,0; 4,2; 4,9; 3,6; 4,4")}>Baholar</button>
          <button type="button" className="chip-button" onClick={() => setText("")}>Tozalash</button>
        </div>
        {error && <ErrorNote>"{error}" — son emas.</ErrorNote>}
      </Card>

      {s && <>
        <Card title="Markaziy qiymatlar">
          <div className="stat-row">
            <Stat big label="O'rta arifmetik" value={f(s.mean)} hint={`Yig'indi ${f(s.sum)} / ${s.n}`} />
            <Stat big label="Mediana" value={f(s.median)} hint="O'rtadagi qiymat" />
            <Stat label="Moda" value={s.modes.length ? s.modes.map(f).join("; ") : "Yo'q"} hint={s.modes.length ? `${s.modeCount} martadan uchraydi` : "Hamma qiymat bir martadan"} />
            {s.geo !== null && <Stat label="O'rta geometrik" value={f(s.geo)} />}
          </div>
        </Card>
        <Card title="Tarqoqlik">
          <div className="stat-row">
            <Stat label="Standart chetlanish (tanlanma)" value={f(s.sampleSd)} hint="n − 1 ga bo'lingan, s" />
            <Stat label="Standart chetlanish (bosh to'plam)" value={f(s.popSd)} hint="n ga bo'lingan, σ" />
            <Stat label="Dispersiya (tanlanma)" value={f(s.sampleVar)} />
            <Stat label="Dispersiya (bosh to'plam)" value={f(s.popVar)} />
            <Stat label="Variatsiya koeffitsienti" value={s.cv === null ? "—" : `${f(s.cv)}%`} />
            <Stat label="Qamrov (max − min)" value={f(s.range)} hint={`${f(s.min)} … ${f(s.max)}`} />
            <Stat label="Q1 / Q3" value={`${f(s.q1)} / ${f(s.q3)}`} hint="Kvartillar" />
            <Stat label="Kvartillararo oraliq" value={f(s.iqr)} hint="IQR = Q3 − Q1" />
          </div>
        </Card>
        <Card title="Chastotalar" label="Tartiblangan">
          <div className="freq-list">
            {s.freq.slice(0, 40).map(([v, c]) => (
              <div key={v} className="freq">
                <span>{f(v)}</span>
                <div className="factor-bar"><i style={{ width: `${c / maxCount * 100}%` }} /></div>
                <b>{c}</b>
              </div>
            ))}
          </div>
          {s.freq.length > 40 && <div className="result-note">Birinchi 40 ta qiymat ko'rsatildi.</div>}
        </Card>
      </>}
    </div>
  );
}
