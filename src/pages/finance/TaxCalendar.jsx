/* Soliq kalendari: hisobot topshirish muddatlari, yaqinlashayotgan sanalar, shaxsiy eslatmalar */
import { useEffect, useMemo, useState } from "react";
import { upcomingDeadlines, daysUntil, monthName } from "../../lib/finance.js";
import { useStored, read, write } from "../../lib/storage.js";
import { Card, Segmented } from "../../components/Form.jsx";
import { useApp } from "../../context.js";
import { BusinessCta } from "../../components/Layout.jsx";

const when = d => (d === 0 ? "Bugun" : d === 1 ? "Ertaga" : d < 0 ? "O'tdi" : `${d} kundan keyin`);
const dateText = key => {
  const [y, m, d] = key.split("-").map(Number);
  const wd = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"][new Date(y, m - 1, d).getDay()];
  return `${d}-${monthName(m - 1)}, ${wd}`;
};

/* Sayt/ilova ochilganda: 3 kun ichidagi muddatlar haqida brauzer xabari (kuniga bir marta) */
function useReminderNotifications(events, enabled) {
  useEffect(() => {
    if (!enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const today = new Date().toDateString();
    if (read("hisobla-taxcal-notified") === today) return;
    const soon = events.filter(e => { const d = daysUntil(e.date); return d >= 0 && d <= 3; });
    if (!soon.length) return;
    write("hisobla-taxcal-notified", today);
    try {
      new Notification("Hisobla — soliq muddatlari", {
        body: soon.slice(0, 3).map(e => `${when(daysUntil(e.date))}: ${e.title}`).join("\n"),
        icon: "avatar.png"
      });
    } catch { /* ba'zi brauzerlar faqat service worker orqali ruxsat beradi */ }
  }, [events, enabled]);
}

export default function TaxCalendar() {
  const { toast } = useApp();
  const [range, setRange] = useState("60");
  const [custom, setCustom] = useStored("hisobla-taxcal-custom", []);
  const [notify, setNotify] = useStored("hisobla-taxcal-notify", false);
  const [draft, setDraft] = useState({ title: "", date: "" });

  const events = useMemo(() => upcomingDeadlines(new Date(), Number(range), custom), [range, custom]);
  useReminderNotifications(events, notify);
  const next = events.find(e => daysUntil(e.date) >= 0);

  const enableNotify = async () => {
    if (typeof Notification === "undefined") { toast("Bu brauzer bildirishnomalarni qo'llamaydi."); return; }
    const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (p === "granted") { setNotify(true); toast("Eslatmalar yoqildi: muddatga 3 kun qolganda xabar beriladi."); }
    else toast("Ruxsat berilmadi. Brauzer sozlamalaridan yoqishingiz mumkin.");
  };

  const addCustom = event => {
    event.preventDefault();
    if (!draft.title.trim() || !draft.date) return;
    setCustom(list => [...list, { id: `c-${Date.now()}`, title: draft.title.trim(), date: draft.date }]);
    setDraft({ title: "", date: "" });
  };

  // oylar bo'yicha guruhlash
  const groups = events.reduce((acc, e) => {
    const key = e.date.slice(0, 7);
    (acc[key] ||= []).push(e);
    return acc;
  }, {});

  return (
    <div className="finance-stack">
      {next && (
        <Card className="next-deadline">
          <span className="next-label">Eng yaqin muddat</span>
          <strong className="next-title">{next.title}</strong>
          <span className="next-meta">{next.what} · {next.period}</span>
          <span className={`next-when${daysUntil(next.date) <= 3 ? " urgent" : ""}`}>{when(daysUntil(next.date))} — {dateText(next.date)}</span>
        </Card>
      )}

      <BusinessCta />

      <Card title="Muddatlar" label="Yuridik shaxslar uchun">
        <div className="calendar-tools">
          <Segmented value={range} onChange={setRange} options={[["30", "30 kun"], ["60", "60 kun"], ["120", "4 oy"]]} />
          {notify
            ? <button type="button" className="chip-button active" onClick={() => setNotify(false)}>Eslatmalar yoqilgan</button>
            : <button type="button" className="chip-button" onClick={enableNotify}>Eslatmalarni yoqish</button>}
        </div>
        {Object.entries(groups).map(([month, list]) => {
          const [y, m] = month.split("-").map(Number);
          return (
            <div key={month} className="deadline-month">
              <h3>{monthName(m - 1)} {y}</h3>
              {list.map(e => {
                const d = daysUntil(e.date);
                return (
                  <div key={e.id} className={`deadline${d <= 3 && d >= 0 ? " soon" : ""}${d < 0 ? " past" : ""}`}>
                    <div className="deadline-date"><b>{Number(e.date.slice(8))}</b><small>{monthName(m - 1).slice(0, 3)}</small></div>
                    <div className="deadline-body">
                      <strong>{e.title}</strong>
                      <span>{e.what}{e.period && ` · ${e.period}`}</span>
                      {e.moved && <small className="deadline-flag">Dam olish kuniga to'g'ri kelgani uchun keyingi ish kuniga ko'chdi</small>}
                      {!e.verified && <small className="deadline-flag warn">Muddatni soliq.uz da tekshiring</small>}
                    </div>
                    <div className="deadline-when">{when(d)}</div>
                    {e.custom && (
                      <button type="button" className="deadline-remove" aria-label="Eslatmani o'chirish"
                        onClick={() => setCustom(list2 => list2.filter(c => c.id !== e.id))}>×</button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </Card>

      <Card title="Shaxsiy eslatma qo'shish" label="Qurilmada saqlanadi">
        <form className="form-grid custom-reminder" onSubmit={addCustom}>
          <div className="field">
            <label htmlFor="rem-title">Nima</label>
            <input id="rem-title" type="text" placeholder="Masalan: Mol-mulk solig'i hisoboti" value={draft.title}
              onChange={event => setDraft(d => ({ ...d, title: event.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="rem-date">Sana</label>
            <input id="rem-date" type="date" value={draft.date} onChange={event => setDraft(d => ({ ...d, date: event.target.value }))} />
          </div>
          <button type="submit" className="primary-button" disabled={!draft.title.trim() || !draft.date}>Qo'shish</button>
        </form>
      </Card>

      <p className="source-note">
        Muddatlar Soliq kodeksi va soliq organlari kalendarlariga asoslangan, ma'lumot uchun. Bayram kunlari hisobga olinmagan.
        Rasmiy manba: soliq.uz. Eslatmalar faqat sayt yoki ilova ochilganda ko'rsatiladi.
      </p>
    </div>
  );
}
