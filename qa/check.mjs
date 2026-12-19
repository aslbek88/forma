import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer } from "node:http";
import express from "../backend/node_modules/express/index.js";
const origin = "http://127.0.0.1:18943";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const preview = createServer(express.static("frontend/preview"));
await new Promise((resolve) => preview.listen(0, "127.0.0.1", resolve));
fs.mkdirSync("qa/screens", { recursive: true });
try {
  for (const width of [1440, 390, 320, 821]) {
    const mobile = width < 800;
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 940 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name) => p.getByRole("button", { name }).first().click();
    const fill = async () => {
      await p.fill("[name=name]", "Тест FORMA");
      await p.fill("[name=email]", "demo@example.test");
      await p.fill("textarea", "Тест портала");
    };
    await p.goto(origin);
    await p.waitForSelector("h1");
    await p.evaluate(() => document.fonts.ready);
    const fits = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
    await fits();
    if (width === 390)
      assert(
        await p
          .locator(".sheet button")
          .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
      );
    if ([1440, 390].includes(width)) {
      const name = mobile ? "mobile" : "desktop";
      await p.screenshot({ path: "qa/screens/" + name + ".png" });
      await p.screenshot({
        path: "qa/screens/" + name + "-full.png",
        fullPage: true,
      });
    }
    assert(
      await p.evaluate(() =>
        [...document.links].every(
          (a) => !a.hash || document.getElementById(a.hash.slice(1)),
        ),
      ),
    );
    if (mobile) {
      await click("Меню");
      await p.locator("nav a").first().click();
      await p.locator(".logo").first().click();
    }
    if (mobile) await p.locator(".sheet button").tap();
    else await p.locator(".sheet button").press("Enter");
    await fits();
    await p.getByLabel("Коробка S").fill("0");
    assert(await p.getByRole("button", { name: /Сохранить/ }).isDisabled());
    await p.getByLabel("Коробка S").fill("130");
    await click("Сохранить");
    assert.match(
      (await p.innerText(".sheet")).replace(/\s/g, ""),
      /Черновиксохранён.*704000/,
    );
    await p.locator(".factory input").fill("150");
    assert.match(await p.innerText(".factory"), /Докупить 78 шт/);
    assert.match(await p.innerText(".factory"), /Докупить 2100 см/);
    await click("Перенести");
    await click("16:30");
    await click("Подтвердить перенос");
    assert.match(await p.innerText(".phone"), /Суббота, 16:30/);
    await click("Отменить запись");
    await click("Подтвердить отмену");
    assert.match(await p.innerText(".phone"), /Запись отменена/);
    await fits();
    if (width === 390) {
      await fill();
      await click("Отправить заявку");
      await p.getByText("Заявка сохранена. Спасибо!").waitFor();
      const res = await p.request.get(origin + "/api/admin/inquiries/1");
      assert.equal(res.status(), 401);
      assert.equal(
        (
          await p.request.post(origin + "/api/inquiries", {
            data: { email: "invalid" },
          })
        ).status(),
        400,
      );
      if (process.env.QA_KEY) {
        await p.goto(origin + "/admin");
        await p.fill("[name=password]", process.env.QA_KEY);
        await click("Войти");
        await click(/Тест FORMA/);
        await p.getByText("Тест портала").first().waitFor();
        await click("Выйти");
        await p.waitForSelector("[name=password]");
        console.log("authenticated inbox and logout OK");
      }
    }
    await p.goto("http://127.0.0.1:" + preview.address().port);
    await fill();
    const download = p.waitForEvent("download");
    await click("Скачать бриф");
    assert.match(
      fs.readFileSync(await (await download).path(), "utf8"),
      /Тест портала/,
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await p.close();
  }
} finally {
  preview.close();
  await browser.close();
}
