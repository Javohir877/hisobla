import { reply, readBody, parseLead } from "../_shared.js";

const DAILY_LIMIT = 300;

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body) return reply(request, 400, { error: "So'rov noto'g'ri." });

  // Ro'yxatdan chiqish: yozilganda berilgan maxfiy belgi bilan
  if (body.action === "remove") {
    const { meta } = await env.DB.prepare("DELETE FROM leads WHERE token = ?1").bind(String(body.token ?? "")).run();
    // Topilmasa "o'chirildi" demaymiz: kontakt keyinroq boshqa qurilmadan qayta yozilgan bo'lishi mumkin
    return meta.changes ? reply(request, 200, { ok: true })
      : reply(request, 404, { error: "Yozuv topilmadi: u o'chirilgan yoki boshqa qurilmadan yangilangan. Shu kontakt bilan qayta yozilib, so'ng o'chirishingiz mumkin.", gone: true });
  }
  // Odamga ko'rinmaydigan maydon to'ldirilgan bo'lsa — bot
  if (body.website) return reply(request, 200, { ok: true, token: "" });

  const { lead, error } = parseLead(body);
  if (error) return reply(request, 400, { error });

  const now = new Date();
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE created_at > ?1")
    .bind(new Date(now - 864e5).toISOString()).first();
  if (recent.n >= DAILY_LIMIT) return reply(request, 429, { error: "Hozir juda ko'p so'rov keldi. Ertaga qayta urinib ko'ring." });

  const token = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO leads (contact, name, role, firms, pay, source, token, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
     ON CONFLICT (contact) DO UPDATE SET name = ?2, role = ?3, firms = ?4, pay = ?5, token = ?7`
  ).bind(lead.contact, lead.name, lead.role, lead.firms, lead.pay, lead.source, token, now.toISOString()).run();
  return reply(request, 200, { ok: true, token });
}
