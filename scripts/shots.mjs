// Screenshots das páginas para revisão visual. Uso:
//   node scripts/shots.mjs [BASE] [saida] [login:senha] /rota1 /rota2 ...   (THEME=dark para o tema escuro)
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const pwPath = process.env.PW_CORE ?? fs.readdirSync("/root/.npm/_npx").map((d) => `/root/.npm/_npx/${d}/node_modules/playwright-core`).find((p) => fs.existsSync(p));
const { chromium } = require(pwPath);
const [base = "http://localhost:3200", out = "/tmp/shots", cred = "", ...routes] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [w, h, tag] of [[1440, 900, "desk"], [390, 844, "mob"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: process.env.THEME === "dark" ? "dark" : "light" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
  if (cred) {
    const [login, password] = cred.split(":");
    const r = await page.request.post(base + "/api/v1/auth/login", { data: { login, password } });
    if (!r.ok()) console.log("login falhou", r.status(), await r.text());
  }
  for (const r of routes) {
    const res = await page.goto(base + r, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const name = `${out}/${tag}${r.replace(/[^a-z0-9]+/gi, "_") || "_home"}.png`;
    await page.screenshot({ path: name, fullPage: tag === "desk" });
    console.log(res?.status(), name);
  }
  await ctx.close();
}
await browser.close();
