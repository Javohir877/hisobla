/* Depozit kalkulyatori: oddiy va murakkab foiz, kapitalizatsiya, har oy qo'shib borish */
import { useMemo } from "react";
import { deposit } from "../../lib/finance.js";
import { useStored } from "../../lib/storage.js";
import { Card, NumberField, Segmented, Stat, parseNum, money, num } from "../../components/Form.jsx";
import LineChart from "../../components/LineChart.jsx";

const CAP = [["none", "Yo'q (oddiy foiz)"], ["monthly", "Har oy"], ["quarterly", "Har chorak"]];
const short = x => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1).replace(".", ",")} mln` : money(x));

export default function Deposit() {
  const [form, setForm] = useStored("hisobla-deposit", { amount: "10 000 000", rate: "20", months: "12", cap: "monthly", topup: "" });
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const A = parseNum(form.amount), R = parseNum(form.rate), N = parseNum(form.months);
  const T = form.topup.trim() ? parseNum(form.topup) : 0;
  const valid = A >= 0 && R >= 0 && R <= 200 && Number.isInteger(N) && N >= 1 && N <= 360 && T >= 0 && (A > 0 || T > 0);

  const res = useMemo(() => (valid ? deposit(A, R, N, form.cap, T) : null), [valid, A, R, N, form.cap, T]);
  const simple = useMemo(() => (valid ? deposit(A, R, N, "none", T) : null), [valid, A, R, N, T]);

  return (
    <div className="finance-stack">
      <Card title="Depozit shartlari" label="Oddiy va murakkab foiz"
        intro="Kapitalizatsiya — hisoblangan foiz omonatga qo'shilib, keyingi oyda unga ham foiz yoziladi.">
        <div className="form-grid three">
          <NumberField id="dep-amount" label="Boshlang'ich summa" unit="so'm" money value={form.amount} onChange={v => set({ amount: v })} />
          <NumberField id="dep-rate" label="Yillik foiz" unit="%" value={form.rate} onChange={v => set({ rate: v })} />
          <NumberField id="dep-months" label="Muddat" unit="oy" numeric value={form.months} onChange={v => set({ months: v })} />
        </div>
        <div className="form-grid">
          <Segmented label="Kapitalizatsiya" value={form.cap} onChange={v => set({ cap: v })} options={CAP} />
          <NumberField id="dep-topup" label="Har oy qo'shib boraman (ixtiyoriy)" unit="so'm" money placeholder="0" value={form.topup} onChange={v => set({ topup: v })} />
        </div>
      </Card>

      {res ? (
        <Card title="Natija" label={`${N} oydan keyin`}>
          <div className="stat-row">
            <Stat big label="Muddat oxirida" value={`${money(res.final)} so'm`} />
            <Stat tone="good" label="Foiz daromadi" value={`${money(res.interest)} so'm`} />
            {res.topups > 0 && <Stat label="Qo'shilgan summa" value={`${money(res.topups)} so'm`} />}
            {res.effective !== null && <Stat label="Samarali yillik stavka" value={`${num(res.effective)}%`} hint="Kapitalizatsiya hisobga olingan" />}
          </div>
          {form.cap !== "none" && simple && (
            <div className="verdict-line">Kapitalizatsiya foyda qo'shadi: oddiy foizga nisbatan <b>+{money(res.final - simple.final)} so'm</b>.</div>
          )}
          {N >= 2 && (
            <LineChart ariaLabel="Omonat summasining o'sishi" format={short}
              xLabels={res.rows.map(r => `${r.month}-oy`)}
              series={[{ name: "Omonat", values: res.rows.map(r => r.balance) }]} />
          )}
          <details className="loan-schedule">
            <summary>Oyma-oy jadval</summary>
            <div className="table-wrap"><table>
              <thead><tr><th>Oy</th><th>Oy foizi</th><th>Jami foiz</th><th>Omonatda</th></tr></thead>
              <tbody>{res.rows.map(r => <tr key={r.month}><td>{r.month}</td><td>{money(r.interest)}</td><td>{money(r.interestTotal)}</td><td>{money(r.balance)}</td></tr>)}</tbody>
            </table></div>
          </details>
          <div className="result-note">Qo'shimcha summa har oy oxirida qo'shiladi deb olingan. Bankning aniq shartlari (foiz kunlar bo'yicha hisoblanishi, muddatidan oldin yechish) farq qilishi mumkin.</div>
        </Card>
      ) : <Card><div className="result-note">Summani, foizni (0–200%) va muddatni (1–360 oy) kiriting.</div></Card>}
    </div>
  );
}
