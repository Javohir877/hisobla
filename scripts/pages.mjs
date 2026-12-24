/* Yig'ishdan keyin: har bir vosita uchun alohida sahifa (dist/kredit/index.html), sitemap.xml, robots.txt, 404.html */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PAGES, SITE_DOMAIN, pagePath, seoTitle } from "../src/pages.js";

const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const template = readFileSync("dist/index.html", "utf8");
const visible = Object.keys(PAGES).filter(k => !PAGES[k].hidden);

/* Shablon o'zgarib, almashtirish ishlamay qolsa — yig'ish to'xtaydi */
function swap(html, re, value) {
  if (!re.test(html)) throw new Error(`index.html da topilmadi: ${re}`);
  return html.replace(re, () => value);
}

for (const [key, page] of Object.entries(PAGES)) {
  const url = SITE_DOMAIN + pagePath(key), title = esc(seoTitle(key));
  let html = template;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${title}</title>\n    ${page.hidden ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`}`);
  html = swap(html, /(?<=property="og:url" content=")[^"]*/, url);
  if (page.slug) {
    html = swap(html, /<base href="\.\/"/, '<base href="../"');
    html = swap(html, /(?<=name="description"\s+content=")[^"]*/, esc(page.desc));
    html = swap(html, /(?<=property="og:title" content=")[^"]*/, title);
    html = swap(html, /(?<=property="og:description" content=")[^"]*/, esc(page.desc));
  }
  const links = visible.map(k => `<li><a href="${SITE_DOMAIN + pagePath(k)}">${esc(PAGES[k].title)}</a></li>`).join("");
  html = swap(html, /<noscript>/, `<noscript><h1>${esc(page.title)}</h1><p>${esc(page.desc)}</p><ul>${links}</ul>`);
  if (page.slug) mkdirSync(`dist/${page.slug}`, { recursive: true });
  writeFileSync(`dist/${pagePath(key)}index.html`, html);
}

writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${visible.map(k => `  <url><loc>${SITE_DOMAIN + pagePath(k)}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_DOMAIN}sitemap.xml\n`);
writeFileSync("dist/404.html", `<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Sahifa topilmadi | Hisobla</title>
<body style="font-family:system-ui;display:grid;place-content:center;min-height:90vh;text-align:center;gap:8px"><h1>Sahifa topilmadi</h1><p><a href="${SITE_DOMAIN}">Hisobla bosh sahifasiga o'tish</a></p></body></html>
`);
console.log(`${Object.keys(PAGES).length} ta sahifa, sitemap.xml va robots.txt tayyor`);
