/* "Hisobla Biznes" kabineti. Kirish belgisi (token) so'rov ichida keladi: ilova boshqa domendan ishlaydi. */
import { reply, readBody, sha256, newToken, cleanCode, later } from "../_shared.js";
import { parseFirm, MAX_FIRMS } from "../../src/lib/firms.js";

const SESSION_MS = 90 * 864e5;

async function login(db, code) {
  // Kod bir marta ishlaydi: o'qish va o'chirish bitta amalda
  const row = await db.prepare("DELETE FROM login_codes WHERE hash = ?1 AND expires_at > ?2 RETURNING user_id")
    .bind(await sha256(cleanCode(code)), new Date().toISOString()).first();
  if (!row) return null;
  const token = newToken();
  await db.prepare("INSERT INTO sessions (hash, user_id, expires_at) VALUES (?1, ?2, ?3)")
    .bind(await sha256(token), row.user_id, later(SESSION_MS)).run();
  return token;
}

async function cabinet(db, user) {
  const { results } = await db.prepare("SELECT id, name, taxes FROM firms WHERE user_id = ?1 ORDER BY name, id").bind(user.id).all();
  return { name: user.name, reminders: user.reminders === 1, firms: results.map(f => ({ ...f, taxes: f.taxes.split(",") })) };
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request), db = env.DB;
  const send = (status, data) => reply(request, status, data);
  if (!body) return send(400, { error: "So'rov noto'g'ri." });

  if (body.action === "status") {
    const row = await db.prepare("SELECT value FROM meta WHERE key = 'bot_username'").first();
    return send(200, { bot: row?.value || null });
  }
  if (body.action === "login") {
    const token = await login(db, body.code);
    return token ? send(200, { token }) : send(400, { error: "Kod noto'g'ri yoki eskirgan. Botdan yangi kod oling." });
  }

  const hash = await sha256(String(body.token ?? ""));
  const user = await db.prepare(
    "SELECT u.id, u.name, u.reminders FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ?1 AND s.expires_at > ?2"
  ).bind(hash, new Date().toISOString()).first();
  if (!user) return send(401, { error: "Qaytadan kiring." });

  switch (body.action) {
    case "get": break;
    case "firm-save": {
      const { firm, error } = parseFirm(body);
      if (error) return send(400, { error });
      // Har bir so'rovda user_id tekshiriladi: birovning firmasini o'zgartirib bo'lmaydi
      const { meta } = body.id
        ? await db.prepare("UPDATE firms SET name = ?1, taxes = ?2 WHERE id = ?3 AND user_id = ?4")
            .bind(firm.name, firm.taxes.join(","), Number(body.id) || 0, user.id).run()
        : await db.prepare(`INSERT INTO firms (user_id, name, taxes, created_at)
            SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM firms WHERE user_id = ?1) < ${MAX_FIRMS}`)
            .bind(user.id, firm.name, firm.taxes.join(","), new Date().toISOString()).run();
      if (!meta.changes) return send(400, { error: body.id ? "Firma topilmadi." : `Ko'pi bilan ${MAX_FIRMS} ta firma qo'shish mumkin.` });
      break;
    }
    case "firm-delete":
      await db.prepare("DELETE FROM firms WHERE id = ?1 AND user_id = ?2").bind(Number(body.id) || 0, user.id).run();
      break;
    case "reminders":
      user.reminders = body.on === true ? 1 : 0;
      await db.prepare("UPDATE users SET reminders = ?1 WHERE id = ?2").bind(user.reminders, user.id).run();
      break;
    case "logout":
      await db.prepare("DELETE FROM sessions WHERE hash = ?1").bind(hash).run();
      return send(200, { ok: true });
    case "delete-account":
      await db.prepare("DELETE FROM users WHERE id = ?1").bind(user.id).run();
      return send(200, { ok: true });
    default:
      return send(400, { error: "Noma'lum amal." });
  }
  return send(200, await cabinet(db, user));
}
