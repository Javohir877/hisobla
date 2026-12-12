/* Valyuta paneli: Markaziy bank (cbu.uz) rasmiy kurslari, konvertor, kurs tarixi grafigi */
import { useEffect, useMemo, useState } from "react";
import { parseCbuRates, convertCurrency } from "../../lib/finance.js";
import { read, write } from "../../lib/storage.js";
import { Card, NumberField, SelectField, Segmented, parseNum, num } from "../../components/Form.jsx";
import LineChart from "../../components/LineChart.jsx";

const API = "https://cbu.uz/uz/arkhiv-kursov-valyut/json/";
const MAIN = ["USD", "EUR", "RUB", "KZT", "CNY", "GBP", "TRY", "JPY"];
const RANGES = [["30", "1 oy"], ["90", "3 oy"], ["365", "1 yil"]];

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const rateFmt = x => num(x, x >= 100 ? 2 : 4);

/* Bugungi kurslar: tarmoqdan, bo'lmasa oxirgi saqlangan nusxadan */
function useRates() {
  const [state, setState] = useState(() => {
    const cached = JSON.parse(read("hisobla-cbu-today") || "null");
    return { list: cached?.list || [], offline: false, loading: true };
  });
  useEffect(() => {
    let alive = true;
    fetch(API)
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(json => {
        const list = parseCbuRates(json);
        write("hisobla-cbu-today", JSON.stringify({ list, at: Date.now() }));
        if (alive) setState({ list, offline: false, loading: false });
      })
      .catch(() => alive && setState(s => ({ ...s, offline: true, loading: false })));
    return () => { alive = false; };
  }, []);
  return state;
}

/* Tarix: kunma-kun so'rovlar (uzun davrda oraliq bilan), har bir sana keshlanadi */
function useHistory(code, days) {
  const [points, setPoints] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setPoints(null); setFailed(false);
    const step = days <= 30 ? 1 : days <= 90 ? 3 : 12;
    const dates = [];
    const today = new Date();
    for (let i = days; i >= 0; i -= step) { const d = new Date(today); d.setDate(d.getDate() - i); dates.push(ymd(d)); }
    if (dates.at(-1) !== ymd(today)) dates.push(ymd(today));
    const cache = JSON.parse(read("hisobla-cbu-history") || "{}");
    const key = date => `${code}:${date}`;
    const todayKey = ymd(today);

    const load = async date => {
      if (cache[key(date)] && date !== todayKey) return cache[key(date)];
      const res = await fetch(`${API}${code}/${date}/`);
      if (!res.ok) throw new Error(res.status);
      const [item] = parseCbuRates(await res.json());
      if (!item) throw new Error("bo'sh");
      cache[key(date)] = item.rate / item.nominal;
      return cache[key(date)];
    };
    // bir vaqtda 10 tadan so'rov
    (async () => {
      const out = new Array(dates.length);
      let next = 0;
      const worker = async () => { while (next < dates.length) { const i = next++; out[i] = await load(dates[i]).catch(() => null); } };
      await Promise.all(Array.from({ length: 10 }, worker));
      // keshni hajmi cheklangan holda saqlaymiz
      const entries = Object.entries(cache);
      write("hisobla-cbu-history", JSON.stringify(Object.fromEntries(entries.slice(-3000))));
      const ok = dates.map((d, i) => [d, out[i]]).filter(([, v]) => v !== null);
      if (!alive) return;
      if (ok.length < 2) setFailed(true); else setPoints(ok);
    })();
    return () => { alive = false; };
  }, [code, days]);
  return { points, failed };
}

const shortDate = d => `${Number(d.slice(8))}.${d.slice(5, 7)}`;

export default function Currency() {
  const { list, offline, loading } = useRates();
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("UZS");
  const [chartCode, setChartCode] = useState("USD");
  const [range, setRange] = useState("30");
  const { points, failed } = useHistory(chartCode, Number(range));

  const rates = useMemo(() => Object.fromEntries(list.map(r => [r.code, r])), [list]);
  const options = useMemo(() => [["UZS", "UZS — O'zbek so'mi"], ...list.map(r => [r.code, `${r.code} — ${r.name}`])], [list]);
  const main = MAIN.map(c => rates[c]).filter(Boolean);
  const A = parseNum(amount);
  const result = list.length && A >= 0 ? convertCurrency(A, from, to, rates) : NaN;
  const date = list[0]?.date;

  const change = points ? (points.at(-1)[1] - points[0][1]) / points[0][1] * 100 : null;

  return (
    <div className="finance-stack">
      <Card title="Markaziy bank kurslari" label={date ? `${date} holatiga` : loading ? "Yuklanmoqda…" : ""}>
        {offline && <div className="result-note warn-note">Internet yo'q — {list.length ? "oxirgi saqlangan kurslar ko'rsatilmoqda." : "kurslarni yuklab bo'lmadi."}</div>}
        {!list.length && loading && <div className="rate-grid">{MAIN.map(c => <div key={c} className="rate-tile skeleton" />)}</div>}
        <div className="rate-grid">
          {main.map(r => (
            <button key={r.code} type="button" className={`rate-tile${chartCode === r.code ? " active" : ""}`} onClick={() => setChartCode(r.code)}>
              <span className="rate-code">{r.nominal > 1 ? `${r.nominal} ` : ""}{r.code}</span>
              <strong>{rateFmt(r.rate)}</strong>
              <small className={r.diff > 0 ? "up" : r.diff < 0 ? "down" : ""}>{r.diff > 0 ? "▲" : r.diff < 0 ? "▼" : "•"} {rateFmt(Math.abs(r.diff))}</small>
            </button>
          ))}
        </div>
      </Card>

      {list.length > 0 && (
        <Card title="Konvertor" label="Rasmiy kurs bo'yicha">
          <div className="form-grid three convert-row">
            <NumberField id="cur-amount" label="Summa" value={amount} onChange={setAmount} />
            <SelectField id="cur-from" label="Qaysi valyutadan" value={from} onChange={setFrom} options={options} />
            <SelectField id="cur-to" label="Qaysi valyutaga" value={to} onChange={setTo} options={options} />
          </div>
          <button type="button" className="chip-button cur-swap" onClick={() => { setFrom(to); setTo(from); }}>⇄ Almashtirish</button>
          <div className="result-panel" aria-live="polite">
            <div className="result-label">{amount || 0} {from} =</div>
            <div className="result-value">{Number.isFinite(result) ? `${num(result, result >= 100 ? 2 : 4)} ${to}` : "—"}</div>
            <div className="result-note">Banklardagi sotib olish/sotish kursi rasmiy kursdan farq qiladi.</div>
          </div>
        </Card>
      )}

      <Card title={`${chartCode} kursi tarixi`} label="1 birlik, so'mda">
        <div className="calendar-tools">
          <Segmented value={range} onChange={setRange} options={RANGES} />
          {change !== null && <span className={`trend-badge ${change >= 0 ? "up" : "down"}`}>{change >= 0 ? "▲" : "▼"} {num(Math.abs(change))}%</span>}
        </div>
        {points ? (
          <LineChart ariaLabel={`${chartCode} kursi grafigi`} format={rateFmt}
            xLabels={points.map(([d]) => shortDate(d))}
            series={[{ name: chartCode, values: points.map(([, v]) => v) }]} />
        ) : failed ? <div className="result-note">Tarixni yuklab bo'lmadi. Internetni tekshiring.</div>
          : <div className="chart-loading">Kurslar yuklanmoqda…</div>}
        {points && (
          <details className="loan-schedule">
            <summary>Jadval ko'rinishida</summary>
            <div className="table-wrap"><table>
              <thead><tr><th>Sana</th><th>Kurs</th></tr></thead>
              <tbody>{[...points].reverse().map(([d, v]) => <tr key={d}><td>{d}</td><td>{rateFmt(v)}</td></tr>)}</tbody>
            </table></div>
          </details>
        )}
      </Card>
      <p className="source-note">Manba: O'zbekiston Respublikasi Markaziy banki, cbu.uz ochiq API.</p>
    </div>
  );
}
