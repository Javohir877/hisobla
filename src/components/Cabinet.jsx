/* "Hisobla Biznes" kabineti: Telegram orqali kirish, firmalar va ularning umumiy soliq kalendari */
import { useCallback, useEffect, useMemo, useState } from "react";
import { TAX_GROUPS, firmDeadlines, whenText, dateText } from "../lib/firms.js";
import { daysUntil, monthName } from "../lib/finance.js";
import { useStored, remove } from "../lib/storage.js";
import { post } from "../lib/track.js";
import { useApp } from "../context.js";
import { Card } from "./Form.jsx";
import Payroll, { payrollKey } from "./Payroll.jsx";

/* Botdagi "Kabinetni ochish" havolasi: /biznes/#kod-ABCD2345. Manzil tozalanishidan oldin o'qib olamiz */
const linkCode = (location.hash.match(/^#kod-([a-z0-9]{8})$/i) || [])[1] || "";

const PRESETS = [["QQS to'lovchi", ["payroll", "vat", "profit", "annual"]], ["Aylanmadan soliq", ["payroll", "turnover", "annual"]]];
const EMPTY = { id: 0, name: "", taxes: [] };

export default function Cabinet({ bot }) {
  const { toast, confirm } = useApp();
  const [session, setSession] = useStored("hisobla-kabinet", { token: "" });
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [payFirm, setPayFirm] = useState(null);
  const [code, setCode] = useState(linkCode);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { token } = session;

  /* Muvaffaqiyatli javobni qaytaradi, xatoda null. 401 — seans tugagan */
  const call = useCallback(async body => {
    setBusy(true); setError("");
    try {
      const res = await post("cabinet", { token, ...body });
      const answer = await res.json();
      if (res.ok) return answer;
      if (res.status === 401) { setSession({ token: "" }); setData(null); }
      setError(answer.error || "Xatolik yuz berdi. Qayta urinib ko'ring.");
    } catch {
      setError("Ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
    return null;
  }, [token, setSession]);

  const load = useCallback(() => call({ action: "get" }).then(d => d && setData(d)), [call]);
  useEffect(() => { if (token) load(); }, [token, load]);

  const events = useMemo(() => (data ? firmDeadlines(data.firms, new Date(), 45) : []), [data]);

  const login = async event => {
    event.preventDefault();
    if (!code.trim()) return setError("Bot bergan kodni kiriting.");
    const answer = await call({ action: "login", code });
    if (answer) { setCode(""); setSession({ token: answer.token }); }
  };
  const save = async event => {
    event.preventDefault();
    const answer = await call({ action: "firm-save", ...draft });
    if (answer) { setData(answer); setDraft(null); toast("Saqlandi."); }
  };
  const act = async (body, text) => { const answer = await call(body); if (answer) { setData(answer); toast(text); } return answer; };
  const leave = async action => {
    const answer = await call({ action });
    if (answer) {
      if (action === "delete-account") data.firms.forEach(f => remove(payrollKey(f.id)));
      setSession({ token: "" }); setData(null); setDraft(null); toast(action === "logout" ? "Kabinetdan chiqdingiz." : "Hisobingiz o'chirildi.");
    }
  };
  const toggleTax = key => setDraft(d => ({ ...d, taxes: d.taxes.includes(key) ? d.taxes.filter(t => t !== key) : [...d.taxes, key] }));
  const alert = error && <div className="math-error" role="alert">{error}</div>;

  if (!token) {
    return (
      <Card title="Kabinetga kirish" label="Bepul sinov" intro="Parol kerak emas: Telegram bot sizga kirish kodini beradi.">
        <form className="biz-form" onSubmit={login}>
          {!linkCode && <a className="secondary-button cab-bot" href={`https://t.me/${bot}?start=kirish`} target="_blank" rel="noopener noreferrer">1. Botni ochib, kod olish</a>}
          <div className="field">
            <label htmlFor="cab-code">{linkCode ? "Kirish kodi" : "2. Bot bergan kodni kiriting"}</label>
            <input id="cab-code" type="text" autoComplete="one-time-code" autoCapitalize="characters" spellCheck="false" maxLength={12} value={code}
              onChange={e => { setCode(e.target.value); setError(""); }} />
          </div>
          {alert}
          <button type="submit" className="primary-button" disabled={busy}>{busy ? "Tekshirilmoqda…" : "Kirish"}</button>
        </form>
        <div className="result-note">Telegram'dagi ismingiz, hisob raqamingiz (ID) va qo'shgan firmalaringiz saqlanadi. Istalgan payt o'chirib tashlashingiz mumkin.</div>
      </Card>
    );
  }
  if (!data) {
    return (
      <Card title="Kabinet">
        {alert || <p className="tool-intro">Yuklanmoqda…</p>}
        {error && <button type="button" className="secondary-button" disabled={busy} onClick={load}>Qayta urinish</button>}
      </Card>
    );
  }
  if (payFirm) return <Payroll key={payFirm.id} firm={payFirm} onClose={() => setPayFirm(null)} />;
  return (
    <>
      <Card title="Firmalarim" label={`${data.firms.length} ta`}>
        {!data.firms.length && !draft && <p className="tool-intro">Birinchi firmangizni qo'shing — muddatlari shu yerda va Telegram'da chiqadi.</p>}
        <ul className="cab-firms">
          {data.firms.map(f => (
            <li key={f.id}>
              <div><strong>{f.name}</strong><span>{f.taxes.map(t => TAX_GROUPS[t]?.label).filter(Boolean).join(" · ")}</span></div>
              <button type="button" className="text-button" aria-label={`${f.name}: oylik hisobi`} onClick={() => setPayFirm(f)}>Oylik hisobi</button>
              <button type="button" className="text-button" aria-label={`${f.name}: tahrirlash`} onClick={() => { setDraft(f); setError(""); }}>Tahrirlash</button>
              <button type="button" className="text-button danger" aria-label={`${f.name}: o'chirish`} disabled={busy}
                onClick={() => confirm(`"${f.name}" va uning oylik hisoblari o'chirilsinmi?`, async () => { setDraft(null); if (await act({ action: "firm-delete", id: f.id }, "Firma o'chirildi.")) remove(payrollKey(f.id)); })}>O'chirish</button>
            </li>
          ))}
        </ul>
        {draft ? (
          <form className="biz-form cab-edit" onSubmit={save}>
            <div className="field">
              <label htmlFor="cab-name">Firma nomi</label>
              <input id="cab-name" type="text" maxLength={40} autoFocus placeholder="Masalan: Baraka savdo MChJ" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
            </div>
            <fieldset className="cab-taxes">
              <legend>Nimalarni topshiradi?</legend>
              <div className="cab-presets">
                {PRESETS.map(([label, taxes]) => <button key={label} type="button" className="secondary-button" onClick={() => setDraft(d => ({ ...d, taxes }))}>{label}</button>)}
              </div>
              {Object.entries(TAX_GROUPS).map(([key, g]) => (
                <label key={key} className="inline-check"><input type="checkbox" checked={draft.taxes.includes(key)} onChange={() => toggleTax(key)} />{g.label}</label>
              ))}
            </fieldset>
            {alert}
            <div className="cab-actions">
              <button type="submit" className="primary-button" disabled={busy}>Saqlash</button>
              <button type="button" className="secondary-button" onClick={() => { setDraft(null); setError(""); }}>Bekor qilish</button>
            </div>
          </form>
        ) : (
          <>
            {alert}
            <button type="button" className="primary-button" onClick={() => { setDraft(EMPTY); setError(""); }}>Firma qo'shish</button>
          </>
        )}
      </Card>

      {data.firms.length > 0 && (
        <Card title="Yaqin muddatlar" label="45 kun">
          {!events.length && <p className="tool-intro">Yaqin 45 kunda muddat yo'q.</p>}
          {events.map(e => {
            const d = daysUntil(e.date), [, m, day] = e.date.split("-").map(Number);
            return (
              <div key={e.id} className={`deadline${d <= 3 ? " soon" : ""}`}>
                <div className="deadline-date"><b>{day}</b><small>{monthName(m - 1).slice(0, 3)}</small></div>
                <div className="deadline-body">
                  <strong>{e.title}</strong>
                  <span>{e.firms.join(", ")}</span>
                  <small className="deadline-flag">{e.period} · {dateText(e.date)}</small>
                  {!e.verified && <small className="deadline-flag warn">Muddatni soliq.uz da tekshiring</small>}
                </div>
                <div className="deadline-when">{whenText(d)}</div>
              </div>
            );
          })}
        </Card>
      )}

      <Card title="Eslatmalar va hisob" label={data.name}>
        <label className="inline-check">
          <input type="checkbox" checked={data.reminders} disabled={busy}
            onChange={e => act({ action: "reminders", on: e.target.checked }, e.target.checked ? "Eslatmalar yoqildi." : "Eslatmalar o'chirildi.")} />
          Telegram'da muddatdan 3 kun va 1 kun oldin eslatilsin
        </label>
        <div className="result-note">Bayram kunlari hisobga olinmagan. Muddatlar ma'lumot uchun, rasmiy manba: soliq.uz.</div>
        <div className="cab-actions">
          <button type="button" className="text-button" disabled={busy} onClick={() => leave("logout")}>Chiqish</button>
          <button type="button" className="text-button danger" disabled={busy}
            onClick={() => confirm("Hisobingiz va hamma firmalar o'chirilsinmi?", () => leave("delete-account"))}>Hisobni o'chirish</button>
        </div>
      </Card>
    </>
  );
}
