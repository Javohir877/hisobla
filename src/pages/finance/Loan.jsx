/* Kredit kalkulyatori: annuitet va differensialni solishtirish, oyma-oy jadval, muddatidan oldin to'lash */
import { useMemo, useState } from "react";
import { compareLoans, loanSchedule } from "../../lib/finance.js";
import { useStored } from "../../lib/storage.js";
import { Card, NumberField, SelectField, Segmented, Stat, PrintButton, parseNum, money } from "../../components/Form.jsx";
import LineChart from "../../components/LineChart.jsx";

const short = x => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1).replace(".", ",")} mln` : money(x));

export default function Loan() {
  const [form, setForm] = useStored("hisobla-loan", { amount: "50 000 000", rate: "24", months: "36" });
  const [extraOn, setExtraOn] = useState(false);
  const [extra, setExtra] = useState({ amount: "5 000 000", month: "6", repeat: "once", effect: "term" });
  const [method, setMethod] = useState("annuity");
  const set = patch => setForm(f => ({ ...f, ...patch }));

  const A = parseNum(form.amount), R = parseNum(form.rate), N = parseNum(form.months);
  const valid = A > 0 && R >= 0 && R <= 200 && Number.isInteger(N) && N >= 1 && N <= 600;

  const cmp = useMemo(() => (valid ? compareLoans(A, R, N) : null), [valid, A, R, N]);

  const E = { amount: parseNum(extra.amount), month: parseNum(extra.month), repeat: extra.repeat, effect: extra.effect };
  const extraValid = extraOn && E.amount > 0 && Number.isInteger(E.month) && E.month >= 1 && E.month <= N;
  const plan = useMemo(() => {
    if (!valid) return null;
    return loanSchedule(A, R, N, method, extraValid ? E : null);
  }, [valid, A, R, N, method, extraValid, E.amount, E.month, E.repeat, E.effect]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = cmp?.[method === "annuity" ? "annuity" : "diff"];
  const saved = plan && base && extraValid ? { interest: base.totalInterest - plan.totalInterest, months: base.months - plan.months } : null;

  return (
    <div className="finance-stack">
      <Card title="Kredit shartlari" label="Annuitet va differensial"
        intro="Kredit summasi, yillik foiz va muddatni kiriting — ikkala usul darhol solishtiriladi.">
        <div className="form-grid three">
          <NumberField id="loan-amount" label="Kredit summasi" unit="so'm" money placeholder="50 000 000" value={form.amount} onChange={v => set({ amount: v })} />
          <NumberField id="loan-rate" label="Yillik foiz stavkasi" unit="%" placeholder="24" value={form.rate} onChange={v => set({ rate: v })} />
          <NumberField id="loan-months" label="Muddat" unit="oy" numeric placeholder="36" value={form.months} onChange={v => set({ months: v })} />
        </div>
        {!valid && <div className="result-note">Summani, foizni (0–200%) va muddatni (1–600 oy) kiriting.</div>}
      </Card>

      {cmp && (
        <Card title="Solishtirish" label={`${N} oy · ${form.rate}%`} className="print-area">
          <div className="compare-grid">
            <div className={`compare-col${method === "annuity" ? " chosen" : ""}`}>
              <h3>Annuitet</h3>
              <p>Har oy bir xil to'lov</p>
              <Stat big label="Oylik to'lov" value={`${money(cmp.annuity.firstPayment)} so'm`} />
              <Stat label="Foiz xarajati" value={`${money(cmp.annuity.totalInterest)} so'm`} />
              <Stat label="Jami to'lov" value={`${money(cmp.annuity.totalPaid)} so'm`} />
            </div>
            <div className={`compare-col${method === "diff" ? " chosen" : ""}`}>
              <h3>Differensial</h3>
              <p>To'lov har oy kamayib boradi</p>
              <Stat big label="Birinchi → oxirgi oy" value={`${short(cmp.diff.firstPayment)} → ${short(cmp.diff.lastPayment)}`} />
              <Stat label="Foiz xarajati" value={`${money(cmp.diff.totalInterest)} so'm`} />
              <Stat label="Jami to'lov" value={`${money(cmp.diff.totalPaid)} so'm`} />
            </div>
          </div>
          <div className="verdict-line">
            Differensial usulda foizga <b>{money(cmp.saving)} so'm kam</b> to'lanadi, lekin birinchi oylarda to'lov
            {" "}<b>{money(cmp.diff.firstPayment - cmp.annuity.firstPayment)} so'm</b> ko'proq.
          </div>
          <LineChart ariaLabel="Oylik to'lovlar grafigi" format={short}
            xLabels={cmp.annuity.rows.map(r => `${r.month}-oy`)}
            series={[
              { name: "Annuitet", values: cmp.annuity.rows.map(r => r.payment) },
              { name: "Differensial", values: cmp.diff.rows.map(r => r.payment), dashed: true }
            ]} />
          <div className="card-actions"><PrintButton label="Mijozga ko'rsatish / chop etish" /></div>
        </Card>
      )}

      {cmp && (
        <Card title="Muddatidan oldin to'lash" label="Qancha tejaysiz?">
          <label className="inline-check">
            <input type="checkbox" checked={extraOn} onChange={event => setExtraOn(event.target.checked)} />
            Qo'shimcha to'lov qilaman
          </label>
          {extraOn && <>
            <div className="form-grid four">
              <NumberField id="extra-amount" label="Qo'shimcha summa" unit="so'm" money value={extra.amount} onChange={v => setExtra(x => ({ ...x, amount: v }))} />
              <NumberField id="extra-month" label="Qaysi oydan" unit="oy" numeric value={extra.month} onChange={v => setExtra(x => ({ ...x, month: v }))} />
              <SelectField id="extra-repeat" label="Qanday" value={extra.repeat} onChange={v => setExtra(x => ({ ...x, repeat: v }))}
                options={[["once", "Bir martalik"], ["monthly", "Har oy"]]} />
              <SelectField id="extra-effect" label="Natija" value={extra.effect} onChange={v => setExtra(x => ({ ...x, effect: v }))}
                options={[["term", "Muddat qisqarsin"], ["payment", "Oylik to'lov kamaysin"]]} />
            </div>
            {saved ? (
              <div className="stat-row">
                <Stat tone="good" big label="Foizdan tejaladi" value={`${money(saved.interest)} so'm`} />
                <Stat label="Muddat" value={saved.months > 0 ? `${plan.months} oy (${saved.months} oy erta)` : `${plan.months} oy`} />
                <Stat label={extra.effect === "payment" ? "Keyingi oylik to'lov" : "Oylik to'lov"}
                  value={`${money(plan.rows[Math.min(E.month, plan.rows.length - 1)]?.payment ?? 0)} so'm`} />
              </div>
            ) : <div className="result-note">Summani va oyni (1–{N}) kiriting.</div>}
          </>}
        </Card>
      )}

      {plan && (
        <Card title="Oyma-oy to'lov jadvali" label={`${plan.months} oy`} className="print-area">
          <Segmented value={method} onChange={setMethod} options={[["annuity", "Annuitet"], ["diff", "Differensial"]]} />
          <div className="stat-row">
            <Stat label="Jami to'lov" value={`${money(plan.totalPaid)} so'm`} />
            <Stat label="Foiz" value={`${money(plan.totalInterest)} so'm`} />
            {plan.totalExtra > 0 && <Stat label="Qo'shimcha to'lovlar" value={`${money(plan.totalExtra)} so'm`} />}
          </div>
          <div className="table-wrap tall"><table>
            <thead><tr><th>Oy</th><th>To'lov</th><th>Asosiy qarz</th><th>Foiz</th>{plan.totalExtra > 0 && <th>Qo'shimcha</th>}<th>Qoldiq</th></tr></thead>
            <tbody>{plan.rows.map(r => (
              <tr key={r.month}>
                <td>{r.month}</td><td>{money(r.payment)}</td><td>{money(r.principal)}</td><td>{money(r.interest)}</td>
                {plan.totalExtra > 0 && <td>{r.extra ? money(r.extra) : "—"}</td>}<td>{money(r.balance)}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="result-note">Bank komissiyasi, sug'urta va boshqa xarajatlar kiritilmagan. Haqiqiy jadval bankdagi shartnomada.</div>
        </Card>
      )}
    </div>
  );
}
