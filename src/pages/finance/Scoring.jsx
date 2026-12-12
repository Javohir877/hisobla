/* Kredit scoring — o'quv/demo prototipi: daromad, qarz yuki (DTI), kredit tarixi */
import { scoring, annuityPayment, HISTORY } from "../../lib/finance.js";
import { useStored } from "../../lib/storage.js";
import { Card, NumberField, SelectField, Stat, parseNum, money, num } from "../../components/Form.jsx";

const BANDS = {
  A: { text: "Juda yaxshi — tasdiqlanish ehtimoli yuqori", tone: "good" },
  B: { text: "Yaxshi — odatda tasdiqlanadi", tone: "good" },
  C: { text: "O'rtacha — qo'shimcha tekshiruv yoki kafil kerak bo'lishi mumkin", tone: "warn" },
  D: { text: "Past — summa yoki muddatni o'zgartirish tavsiya etiladi", tone: "warn" },
  E: { text: "Rad etish ehtimoli yuqori", tone: "bad" }
};

export default function Scoring() {
  const [f, setF] = useStored("hisobla-scoring", {
    income: "8 000 000", existing: "", amount: "30 000 000", rate: "24", months: "24", history: "none", job: "18", age: "28"
  });
  const set = patch => setF(s => ({ ...s, ...patch }));
  const income = parseNum(f.income), existing = f.existing.trim() ? parseNum(f.existing) : 0;
  const A = parseNum(f.amount), R = parseNum(f.rate), N = parseNum(f.months);
  const job = parseNum(f.job), age = parseNum(f.age);
  const valid = income > 0 && existing >= 0 && A > 0 && R >= 0 && N >= 1 && job >= 0 && age >= 16 && age <= 100;
  const newPayment = valid ? annuityPayment(A, R, N) : 0;
  const s = valid ? scoring({ income, existingPayments: existing, newPayment, history: f.history, jobMonths: job, age }) : null;
  // DTI 50% chegarasida berilishi mumkin bo'lgan maksimal oylik to'lov
  const maxPayment = valid ? Math.max(0, income * 0.5 - existing) : 0;
  const maxLoan = valid && maxPayment > 0 ? maxPayment / annuityPayment(1, R, N) : 0;

  return (
    <div className="finance-stack">
      <div className="demo-banner">O'quv prototipi. Haqiqiy bank qarori kredit byurosi (KATM), daromad hujjatlari va bankning ichki modeliga asoslanadi.</div>
      <Card title="Mijoz ma'lumotlari" label="Demo">
        <div className="form-grid">
          <NumberField id="sc-income" label="Oylik rasmiy daromad (qo'lga)" unit="so'm" money value={f.income} onChange={v => set({ income: v })} />
          <NumberField id="sc-existing" label="Mavjud kreditlar bo'yicha oylik to'lov" unit="so'm" money placeholder="0" value={f.existing} onChange={v => set({ existing: v })} />
        </div>
        <div className="form-grid three">
          <NumberField id="sc-amount" label="So'ralayotgan kredit" unit="so'm" money value={f.amount} onChange={v => set({ amount: v })} />
          <NumberField id="sc-rate" label="Yillik foiz" unit="%" value={f.rate} onChange={v => set({ rate: v })} />
          <NumberField id="sc-months" label="Muddat" unit="oy" numeric value={f.months} onChange={v => set({ months: v })} />
        </div>
        <div className="form-grid three">
          <SelectField id="sc-history" label="Kredit tarixi" value={f.history} onChange={v => set({ history: v })}
            options={Object.entries(HISTORY).map(([k, h]) => [k, h.label])} />
          <NumberField id="sc-job" label="Joriy ish joyidagi staj" unit="oy" numeric value={f.job} onChange={v => set({ job: v })} />
          <NumberField id="sc-age" label="Yosh" numeric value={f.age} onChange={v => set({ age: v })} />
        </div>
      </Card>

      {s ? (
        <Card title="Natija" label={`Ball: ${s.score} / 100`}>
          <div className={`score-head tone-${BANDS[s.band].tone}`}>
            <div className="score-band">{s.band}</div>
            <div>
              <strong>{BANDS[s.band].text}</strong>
              <span>{s.blocked ? (s.dti > 50 ? "Qarz yuki 50% dan oshgan." : "Salbiy kredit tarixi.") : `${s.score} ball`}</span>
            </div>
          </div>
          <div className="stat-row">
            <Stat label="Yangi oylik to'lov" value={`${money(newPayment)} so'm`} />
            <Stat label="Qarz yuki (DTI)" value={`${num(s.dti, 1)}%`} tone={s.dti <= 35 ? "good" : s.dti <= 50 ? "warn" : "bad"}
              hint="Barcha oylik to'lovlar / daromad. 50% — Markaziy bank chegarasi." />
            <Stat label="Taxminiy maksimal kredit" value={`${money(maxLoan)} so'm`} hint={`DTI 50% bo'yicha, ${N} oyga`} />
          </div>
          <div className="factor-list">
            {s.factors.map(factor => (
              <div key={factor.key} className="factor">
                <span>{factor.label}</span>
                <div className="factor-bar" role="meter" aria-valuemin={0} aria-valuemax={factor.max} aria-valuenow={factor.points}
                  aria-label={factor.label}><i style={{ width: `${factor.points / factor.max * 100}%` }} /></div>
                <b>{factor.points}/{factor.max}</b>
              </div>
            ))}
          </div>
          <div className="result-note">
            Model: DTI — 40 ball, kredit tarixi — 30, staj — 15, yosh — 15. DTI 50% dan yuqori yoki 30 kundan ortiq kechikish bo'lsa — avtomatik "E".
          </div>
        </Card>
      ) : <Card><div className="result-note">Barcha maydonlarni to'ldiring.</div></Card>}
    </div>
  );
}
