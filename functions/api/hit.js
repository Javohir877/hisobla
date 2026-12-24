import { reply, readBody, dayKey, cleanSource, isPage } from "../_shared.js";

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body || !isPage(body.page)) return reply(request, 400, { ok: false });
  // Sinov (preview) manzillari va botlar statistikani buzmasin
  const host = new URL(request.url).hostname;
  const bot = /bot|crawl|spider|headless|lighthouse/i.test(request.headers.get("User-Agent") || "");
  if (host.endsWith(".hisobla-uz.pages.dev") || bot) return reply(request, 200, { ok: true });
  await env.DB.prepare(
    `INSERT INTO hits (day, page, source, views, visitors) VALUES (?1, ?2, ?3, 1, ?4)
     ON CONFLICT (day, page, source) DO UPDATE SET views = views + 1, visitors = visitors + ?4`
  ).bind(dayKey(), body.page, cleanSource(body.source), body.first === true ? 1 : 0).run();
  return reply(request, 200, { ok: true });
}
