import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("Ana ekran ve tüm menüler gerçek verilerle açılır", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByText("Merhaba Atakan")).toBeVisible();
  await expect(page.getByText(/388,49 saat tamamlandı/)).toBeVisible();
  for (const [path, title] of [
    ["/dersler", "Derslerim"],
    ["/videolar", "Eğitim Videoları"],
    ["/sorular", "Soru Bankası"],
    ["/testler", "Testler"],
    ["/tekrar", "Tekrar Merkezi"],
    ["/istatistikler", "İstatistikler"],
    ["/ayarlar", "Ayarlar"],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.getByText("İşlem başarısız")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
test("Mobil görselli soru okunur, taşmaz ve büyütülür; menü açılır", async ({
  page,
  request,
}) => {
  const headers = { "X-Requested-With": "KPSS2028" };
  const f = await request.post("/api/files", {
    headers,
    multipart: {
      file: {
        name: "map.png",
        mimeType: "image/png",
        buffer: fs.readFileSync(
          join(tmpdir(), "examcoach-fixtures", "map.png"),
        ),
      },
    },
  });
  const file = await f.json();
  const cat = await (await request.get("/api/catalog")).json();
  const q = await request.post("/api/questions", {
    headers,
    data: {
      topicId: cat.topics[0].id,
      text: "Mobil görsel " + crypto.randomUUID(),
      explanation: "Harita açıklaması",
      type: "Gorsel",
      shuffle: false,
      source: "Test",
      difficulty: "",
      tags: "",
      options: "ABCDE"
        .split("")
        .map((text, i) => ({ text, isCorrect: i === 2 })),
      images: [{ fileId: file.id, explanation: false }],
    },
  });
  expect(q.ok()).toBeTruthy();
  const { id } = await q.json();
  await request.post("/api/questions/bulk", {
    headers,
    data: { ids: [id], action: "status", status: "Bilemedim" },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sorular");
  await page.getByLabel("Soru, kaynak veya etiket ara").fill("Mobil görsel");
  await page
    .getByRole("button", { name: "İncele", exact: true })
    .first()
    .click();
  const img = page.getByAltText("Soru görseli");
  await expect(img).toBeVisible();
  const box = await img.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Görseli büyüt" }).click();
  await expect(page.getByAltText("Büyütülmüş soru görseli")).toBeVisible();
  await page.getByRole("button", { name: "Yakınlaştır +" }).click();
  await page.getByRole("button", { name: "Görseli kapat" }).click();
  await page.getByRole("button", { name: "Kapat", exact: true }).click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  await expect(page.getByText("KİŞİSEL ÇALIŞMA ALANIM").last()).toBeVisible();
});
test("Soru formu kaydeder; Kaydet ve Yeni ders/konuyu korur", async ({
  page,
}) => {
  await page.goto("/soru-ekle");
  await page.getByRole("combobox", { name: /^Ders/ }).click();
  await page.getByRole("option", { name: "Tarih", exact: true }).click();
  await page.getByRole("combobox", { name: /^Konu/ }).click();
  await page.getByRole("option", { name: "Giriş", exact: true }).click();
  await page
    .getByRole("textbox", { name: /^Soru metni/ })
    .fill("Arayüz kaydı " + crypto.randomUUID());
  await page.getByRole("textbox", { name: /^Doğru cevap/ }).fill("Doğru");
  for (let i = 1; i <= 4; i++)
    await page
      .getByRole("textbox", { name: new RegExp("^Yanlış cevap " + i) })
      .fill("Yanlış " + i);
  await page.getByRole("button", { name: "Kaydet ve Yeni Soru Ekle" }).click();
  await expect(page.getByText("Soru kaydedildi.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Soru metni/ })).toHaveValue(
    "",
  );
  await expect(page.getByRole("combobox", { name: /^Ders/ })).toContainText(
    "Tarih",
  );
  await expect(page.getByRole("combobox", { name: /^Konu/ })).toContainText(
    "Giriş",
  );
});
test("Videolar hocaya göre gruplanır; kaldığın yer kartı ve grup aç/kapa çalışır", async ({
  page,
}) => {
  await page.goto("/videolar");
  await expect(page.getByText("Kaldığın yer")).toBeVisible();
  const heads = page.locator(".group-head");
  await expect(heads).toHaveCount(6);
  const closed = page.locator('.group-head[aria-expanded="false"]').first();
  const before = await page.locator(".video-tile").count();
  await closed.click();
  await expect
    .poll(() => page.locator(".video-tile").count())
    .toBeGreaterThan(before);
  await page.getByLabel("Video ara").fill("Giriş");
  await expect(page.getByText("Kaldığın yer")).toHaveCount(0);
});

test("Alt konu kaldırıldı, ders PDF alanı ve kompakt video kartları açılır", async ({
  page,
}) => {
  await page.goto("/soru-ekle");
  await expect(page.getByRole("combobox", { name: /Alt konu/ })).toHaveCount(0);
  await page.goto("/dersler");
  await page
    .getByRole("link", { name: "PDF notları", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: /PDF notları/ }),
  ).toBeVisible();
  const title = "Ders PDF " + crypto.randomUUID() + ".pdf";
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: title,
      mimeType: "application/pdf",
      buffer: fs.readFileSync(
        join(tmpdir(), "examcoach-fixtures", "lesson.pdf"),
      ),
    });
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: title + " adını düzenle", exact: true })
    .click();
  await page.getByLabel("PDF başlığı").fill(title + " yeni");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText(title + " yeni", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(title + " yeni", { exact: true })).toBeVisible();
  await page.goto("/videolar");
  const tiles = page.locator(".video-grid .video-tile");
  await expect(tiles.first()).toBeVisible();
  const a = await tiles.nth(0).boundingBox(),
    b = await tiles.nth(1).boundingBox();
  expect(a && b && Math.abs(a.y - b.y) < 2 && b.x > a.x).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tiles.first()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});
