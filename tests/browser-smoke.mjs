import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
let state = { enquiries: [], quotes: [], jobs: [] };
let revision = 1;
let saves = 0;
const server = createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
});
await new Promise(resolve => server.listen(4173, "127.0.0.1", resolve));

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
    state = { enquiries: [], quotes: [], jobs: [] };
    revision = 1;
    saves = 0;
    const page = await browser.newPage({ viewport });
    await page.route("**/api/v1/session", route => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ authenticated: true, role: "owner", subject: "test-sub" })
    }));
    await page.route("**/api/v1/state", async route => {
      if (route.request().method() === "GET") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ revision, state, updatedAt: "2026-12-07 00:00:00" }) });
      }
      const body = route.request().postDataJSON();
      state = body.state;
      revision += 1;
      saves += 1;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ saved: true, revision, updatedAt: "2026-12-07 00:00:01" }) });
    });
    await page.goto("http://127.0.0.1:4173");
    await page.getByText("Connected to Revenue Hub", { exact: false }).waitFor();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) throw new Error("Horizontal overflow at viewport " + viewport.width);
    await page.locator('nav button[data-tab="enquiries"]').click();
    await page.locator("#customer").fill("Synthetic QA Customer");
    await page.locator("#details").fill("Synthetic browser smoke test record.");
    await page.locator("#enquiryForm button[type=submit]").click();
    await page.waitForFunction(() => document.querySelector("#systemNotice")?.textContent.includes("all changes saved"));\n    await page.waitForFunction(() => document.querySelector("#enquiryList")?.textContent.includes("Synthetic QA Customer"));
    if (state.enquiries.length !== 1 || state.enquiries[0].customer !== "Synthetic QA Customer" || saves < 1) {
      throw new Error("Enquiry did not persist through the Revenue Hub API mock.");
    }
    console.log("PASS viewport " + viewport.width + "x" + viewport.height + ": responsive layout and authenticated API persistence");
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
