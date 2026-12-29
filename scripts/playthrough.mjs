import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });
mkdirSync("/tmp/farm-shots", { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

const shot = async (name) => {
  await page.screenshot({ path: `${out}/${name}`, fullPage: false });
  await page.screenshot({ path: `/tmp/farm-shots/${name}`, fullPage: false });
};

await page.goto("http://127.0.0.1:4173/kralici-farma/", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Jdeme na to" }).click();
await page.waitForTimeout(400);
await shot("farm_mobile.png");

await page.locator(".bunny-card").filter({ hasText: "Bělka" }).click();
await page.waitForTimeout(300);
await shot("rabbit_detail.png");
await page.getByRole("button", { name: "Geny" }).click();
await page.waitForTimeout(200);
await shot("rabbit_genes.png");
await page.getByRole("button", { name: "Péče" }).click();
await page.getByRole("button", { name: "Nakrmit" }).click();
await page.getByRole("button", { name: "Napojit" }).click();
await page.getByRole("button", { name: "Pohladit" }).click();
await page.getByRole("button", { name: "← Zpět na farmu" }).click();

await page.getByRole("button", { name: "Obchod" }).click();
await page.waitForTimeout(200);
const buy = page.getByRole("button", { name: "Koupit" }).first();
if (await buy.isEnabled()) await buy.click();
await shot("shop_mobile.png");

await page.getByRole("button", { name: "Křížení" }).click();
await page.locator("select[data-act='pick-male']").selectOption({ index: 1 });
await page.waitForTimeout(150);
await page.locator("select[data-act='pick-female']").selectOption({ index: 1 });
await page.waitForTimeout(150);
await shot("breed_pair.png");
await page.getByRole("button", { name: "Spojit pár" }).click();
await page.waitForTimeout(500);

await page.waitForSelector("text=Narodil se vrh!", { timeout: 50000 });
await shot("breeding_result.png");
await page.getByRole("button", { name: "Prohlédnout farmu" }).click({ force: true });
await page.getByRole("button", { name: "Farma" }).click();
await page.waitForTimeout(300);
await shot("farm_after_litter.png");

await page.locator(".bunny-card").filter({ hasText: "Bobík" }).click();
await page.getByRole("button", { name: "Prodat" }).click();
await page.waitForTimeout(300);
await shot("after_sell.png");

const coins = await page.locator(".pill.coins").innerText();
const rabbits = await page.locator(".brand span").innerText();
console.log(JSON.stringify({ coins, rabbits, url: page.url() }));
await browser.close();
