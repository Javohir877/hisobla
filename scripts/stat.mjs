/* npm run stat — tashriflar va "Hisobla Biznes" ro'yxati (oxirgi 30 kun). Wrangler'ga kirilgan bo'lishi kerak.
   npm run stat -- --local  — sinov bazasi */
import { spawnSync } from "node:child_process";

const where = process.argv.includes("--local") ? "--local" : "--remote";
const since = "WHERE day >= date('now', '+5 hours', '-29 days')";
const queries = {
  "Kunlar bo'yicha": `SELECT day AS kun, SUM(visitors) AS odam, SUM(views) AS korish FROM hits ${since} GROUP BY day ORDER BY day DESC`,
  "Sahifalar": `SELECT page AS sahifa, SUM(views) AS korish FROM hits ${since} GROUP BY page ORDER BY korish DESC`,
  "Qayerdan kelgan": `SELECT source AS manba, SUM(visitors) AS odam, SUM(views) AS korish FROM hits ${since} GROUP BY source ORDER BY korish DESC`,
  "Hisobla Biznes ro'yxati": "SELECT substr(created_at, 1, 10) AS sana, contact AS aloqa, name AS ism, role AS kim, firms AS firmalar, pay AS tolaydi, source AS manba FROM leads ORDER BY created_at DESC"
};
const run = spawnSync(`npx --yes wrangler@4 d1 execute hisobla ${where} --json --command "${Object.values(queries).join("; ")}"`,
  { shell: true, encoding: "utf8" });
if (run.status !== 0) { console.error(run.stderr || run.stdout); process.exit(1); }
const results = JSON.parse(run.stdout.slice(run.stdout.indexOf("[")));
Object.keys(queries).forEach((title, i) => {
  console.log(`\n${title}`);
  if (results[i].results.length) console.table(results[i].results); else console.log("  hali yo'q");
});
