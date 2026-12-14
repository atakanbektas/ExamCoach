import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  test,
  expect,
  request as playwrightRequest,
  APIRequestContext,
} from "@playwright/test";
import fs from "node:fs";
const headers = { "X-Requested-With": "KPSS2028" };
async function post(r: APIRequestContext, path: string, data: unknown) {
  const res = await r.post("/api" + path, { data, headers });
  expect(res.ok(), await res.text()).toBeTruthy();
  return res.json();
}
async function create(
  r: APIRequestContext,
  text = "Test " + crypto.randomUUID(),
  type = "Metin",
  images: any[] = [],
) {
  const cat = await (await r.get("/api/catalog")).json();
  const topic = cat.topics.find((t: any) => t.name === "Giriş");
  const body = {
    topicId: topic.id,
    text,
    explanation: "Açıklama metni",
    type,
    shuffle: true,
    source: "Otomatik test",
    difficulty: "Orta",
    tags: "test",
    options: ["Doğru", "Yanlış1", "Yanlış2", "Yanlış3", "Yanlış4"].map(
      (text, i) => ({ text, isCorrect: i === 0 }),
    ),
    images,
  };
  const result = await post(r, "/questions", body);
  const q = await (await r.get("/api/questions/" + result.id)).json();
  return { q, body };
}
test("Excel 402 video, 6 seri ve süre bazlı ilerleme; idempotent tekrar aktarım", async ({
  request: r,
}) => {
  let report = await (await r.get("/api/workbook/report")).json();
  expect(report.videoCount).toBe(402);
  expect(report.totalMinutes / 60).toBeCloseTo(388.49, 2);
  expect(report.watchedMinutes).toBeCloseTo(222.62, 2);
  expect(report.progress).toBeCloseTo(0.955, 3);
  expect(
    report.byTeacher
      .map((x: any) => x.count)
      .sort((a: number, b: number) => a - b),
  ).toEqual([29, 34, 48, 60, 74, 157]);
  const videos = await (await r.get("/api/videos")).json();
  expect(videos.filter((x: any) => x.linkType === "Arama")).toHaveLength(34);
  expect(
    videos
      .filter((x: any) => x.status === "İzlendi")
      .every((v: any) => v.watchedAt),
  ).toBeTruthy();
  const res = await r.post("/api/workbook/import", {
    headers,
    multipart: {
      file: {
        name: "plan.xlsx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: fs.readFileSync("../data/KPSS_2028_GK_Takip_V5.xlsx"),
      },
    },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  const result = await res.json();
  expect(result.added).toBe(0);
  expect(result.existing).toBe(402);
  expect(result.report.watchedMinutes).toBe(report.watchedMinutes);
});
test("Oturumsuz API, görsel ve materyal erişimi; CSRF koruması", async ({
  request: r,
}) => {
  const f = await r.post("/api/files", {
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
  expect(f.ok()).toBeTruthy();
  const { id } = await f.json();
  const anon = await playwrightRequest.newContext({
    storageState: { cookies: [], origins: [] },
  });
  for (const path of ["/api/statistics", "/api/questions", "/api/files/" + id])
    expect(
      (
        await anon.get(
          (process.env.EXAMCOACH_TEST_URL ?? "http://127.0.0.1:5174") + path,
        )
      ).status(),
    ).toBe(401);
  expect((await r.post("/api/questions", { data: {} })).status()).toBe(403);
  expect((await r.get("/api/files/" + id)).status()).toBe(200);
  await anon.dispose();
});
test("Soru ekleme doğrulaması, mükerrer engeli ve görsel tür kontrolü", async ({
  request: r,
}) => {
  const { body } = await create(r);
  expect(
    (await r.post("/api/questions", { headers, data: body })).status(),
  ).toBe(409);
  expect(
    (
      await r.post("/api/questions", {
        headers,
        data: { ...body, text: "bozuk", options: [] },
      })
    ).status(),
  ).toBe(400);
  const invalid = await r.post("/api/files", {
    headers,
    multipart: {
      file: {
        name: "bad.png",
        mimeType: "image/png",
        buffer: Buffer.from("<script>alert(1)</script>"),
      },
    },
  });
  expect(invalid.status()).toBe(400);
  const image = await r.post("/api/files", {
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
  expect(image.ok()).toBeTruthy();
  const f = await image.json();
  const { q } = await create(
    r,
    "Görsel soru " + crypto.randomUUID(),
    "Gorsel",
    [{ fileId: f.id, explanation: false }],
  );
  expect(q.shuffle).toBe(false);
});
test("Yanlış soru doğru cevaptan sonra Bilemedim kalır; yalnız elle Bildim olur", async ({
  request: r,
}) => {
  const { q } = await create(r);
  const wrong = q.options.find((o: any) => !o.isCorrect).id,
    correct = q.options.find((o: any) => o.isCorrect).id;
  await post(r, "/review/" + q.id + "/answer", { optionId: wrong });
  let history = await (
    await r.get("/api/questions/" + q.id + "/history")
  ).json();
  expect(history.wrong).toBe(1);
  expect(history.streak).toBe(0);
  expect(new Date(history.due).getTime() - Date.now()).toBeGreaterThan(500000);
  expect((await (await r.get("/api/questions/" + q.id)).json()).status).toBe(
    "Bilemedim",
  );
  const review = await (await r.get("/api/review?kind=wrong")).json();
  expect(review.question).toBeTruthy();
  const exclude = await (
    await r.get("/api/review?kind=wrong&exclude=" + review.question.id)
  ).json();
  expect(exclude.question?.id).not.toBe(review.question.id);
  await post(r, "/review/" + q.id + "/answer", { optionId: correct });
  expect((await (await r.get("/api/questions/" + q.id)).json()).status).toBe(
    "Bilemedim",
  );
  await post(r, "/questions/bulk", {
    ids: [q.id],
    action: "status",
    status: "Bildim",
  });
  expect((await (await r.get("/api/questions/" + q.id)).json()).status).toBe(
    "Bildim",
  );
  history = await (await r.get("/api/questions/" + q.id + "/history")).json();
  expect(history.total).toBe(2);
  expect(history.streak).toBe(1);
  await post(r, "/review/" + q.id + "/answer", { optionId: null });
  history = await (await r.get("/api/questions/" + q.id + "/history")).json();
  expect(history.total).toBe(3);
  expect(history.streak).toBe(0);
});
test("Karışık seçenekler kimlikle değerlendirilir, sınav cevap sızdırmaz, yarım test sürer", async ({
  request: r,
}) => {
  const { q } = await create(r);
  const rejected = await create(r);
  await post(r, "/questions/bulk", {
    ids: [rejected.q.id],
    action: "status",
    status: "Saçma soru",
    reason: "Test",
  });
  const t = await post(r, "/tests", {
    subjectId: null,
    topicIds: [q.topicId],
    count: 500,
    filter: "Tümü",
    mode: "Sınav",
  });
  let session = await (await r.get("/api/tests/" + t.id)).json();
  expect(
    session.questions.some((x: any) => x.questionId === rejected.q.id),
  ).toBe(false);
  expect(
    session.questions.every(
      (x: any) =>
        x.question.options.every((o: any) => o.isCorrect === null) &&
        x.question.explanation === null,
    ),
  ).toBeTruthy();
  const item = session.questions.find((x: any) => x.questionId === q.id);
  const order = item.question.options.map((x: any) => x.id);
  const correct = q.options.find((o: any) => o.isCorrect).id;
  await post(r, `/tests/${t.id}/questions/${q.id}/answer`, {
    optionId: correct,
  });
  await r.put(`/api/tests/${t.id}/position/${item.position}`, {
    headers,
    data: {},
  });
  session = await (await r.get("/api/tests/" + t.id)).json();
  expect(session.currentIndex).toBe(item.position);
  expect(session.questions[item.position].selectedOptionId).toBe(correct);
  expect(
    session.questions[item.position].question.options.map((o: any) => o.id),
  ).toEqual(order);
  const result = await post(r, "/tests/" + t.id + "/finish", {});
  expect(result.result.correct).toBeGreaterThanOrEqual(1);
  expect(result.result.net).toBe(
    result.result.correct - result.result.wrong / 4,
  );
  const historyBefore = await (
    await r.get("/api/questions/" + q.id + "/history")
  ).json();
  await post(r, "/tests/" + t.id + "/finish", {});
  const historyAfter = await (
    await r.get("/api/questions/" + q.id + "/history")
  ).json();
  expect(historyAfter.total).toBe(historyBefore.total);
  await post(r, "/questions/bulk", {
    ids: [q.id],
    action: "status",
    status: "Saçma soru",
  });
  const persisted = await (await r.get("/api/tests/" + t.id)).json();
  expect(persisted.result).toEqual(result.result);
});
test("Öğrenme cevabı yalnız bir kez sayılır; sonuç soru düzenlemesinden etkilenmez", async ({
  request: r,
}) => {
  const { q, body } = await create(r);
  const t = await post(r, "/tests", {
    subjectId: null,
    topicIds: [q.topicId],
    count: 500,
    filter: "Yeni",
    mode: "Öğrenme",
  });
  const correct = q.options.find((o: any) => o.isCorrect).id;
  await post(r, `/tests/${t.id}/questions/${q.id}/answer`, {
    optionId: correct,
  });
  await post(r, `/tests/${t.id}/questions/${q.id}/answer`, {
    optionId: correct,
  });
  expect(
    (await (await r.get("/api/questions/" + q.id + "/history")).json()).total,
  ).toBe(1);
  const result = await post(r, "/tests/" + t.id + "/finish", {});
  const update = await r.put("/api/questions/" + q.id, {
    headers,
    data: {
      ...body,
      text: "Değiştirildi " + crypto.randomUUID(),
      options: body.options.map((o, i) => ({ ...o, isCorrect: i === 1 })),
    },
  });
  expect(update.ok(), await update.text()).toBeTruthy();
  const restored = await (await r.get("/api/tests/" + t.id)).json();
  expect(restored.result).toEqual(result.result);
  expect(
    restored.questions.find((x: any) => x.questionId === q.id).question.text,
  ).toBe(q.text);
});
test("Excel/ZIP ön izleme kaydetmez; hatalı ve tekrar satırlar ayrılır; onay idempotent", async ({
  request: r,
}) => {
  const before = await (await r.get("/api/questions")).json();
  const preview = await r.post("/api/questions/import/preview", {
    headers,
    multipart: {
      file: {
        name: "questions.zip",
        mimeType: "application/zip",
        buffer: fs.readFileSync(
          join(tmpdir(), "examcoach-fixtures", "questions.zip"),
        ),
      },
    },
  });
  expect(preview.ok(), await preview.text()).toBeTruthy();
  const p = await preview.json();
  expect(p.total).toBe(4);
  expect(p.invalid).toBe(1);
  expect(p.duplicates).toBeGreaterThanOrEqual(1);
  expect(p.rows.find((x: any) => x.row === 4).error).toContain("Tanınmayan");
  expect((await (await r.get("/api/questions")).json()).length).toBe(
    before.length,
  );
  const result = await post(r, "/questions/import/" + p.token + "/confirm", {});
  expect(result.added).toBe(p.valid);
  const again = await post(r, "/questions/import/" + p.token + "/confirm", {});
  expect(again.added).toBe(0);
  const excel = await r.get("/api/questions/export");
  expect(excel.ok()).toBeTruthy();
  expect(excel.headers()["content-type"]).toContain("spreadsheetml");
  const zip = await r.get("/api/questions/export?zip=true");
  expect(zip.ok()).toBeTruthy();
  expect((await zip.body()).slice(0, 2).toString()).toBe("PK");
});
test("Video kısmi izleme ve ilerleme tüm hocaları kapsar", async ({
  request: r,
}) => {
  const videos = await (await r.get("/api/videos")).json();
  const v = videos.find((x: any) => x.status === "Bekliyor");
  const before = await (await r.get("/api/statistics")).json();
  const res = await r.put("/api/videos/" + v.id, {
    headers,
    data: {
      watchedMinutes: 5,
      status: "İzleniyor",
      note: "Otomatik doğrulama",
      watchedAt: null,
    },
  });
  expect(res.ok()).toBeTruthy();
  const after = await (await r.get("/api/statistics")).json();
  expect(after.watchedMinutes - before.watchedMinutes).toBeCloseTo(5, 5);
  expect(after.progress).toBeCloseTo(
    (after.watchedMinutes / after.totalMinutes) * 100,
    6,
  );
  await r.put("/api/videos/" + v.id, {
    headers,
    data: {
      watchedMinutes: v.watchedMinutes,
      status: v.status,
      note: v.note,
      watchedAt: v.watchedAt,
    },
  });
});
test("Soru bankası sayfalı döner; arama büyük/küçük harf duyarsızdır", async ({
  request: r,
}) => {
  const tag = "Sayfa" + crypto.randomUUID().slice(0, 8);
  for (let i = 0; i < 3; i++) await create(r, `${tag} soru ${i}`);
  const res = await (
    await r.get(
      `/api/questions?search=${encodeURIComponent(tag.toLowerCase())}&page=1&pageSize=2`,
    )
  ).json();
  expect(res.total).toBe(3);
  expect(res.items).toHaveLength(2);
  expect(res.ids).toHaveLength(3);
  const second = await (
    await r.get(
      `/api/questions?search=${encodeURIComponent(tag.toUpperCase())}&page=2&pageSize=2`,
    )
  ).json();
  expect(second.items).toHaveLength(1);
  expect(
    new Set([...res.items, ...second.items].map((x: any) => x.id)).size,
  ).toBe(3);
  const legacy = await (
    await r.get(`/api/questions?search=${encodeURIComponent(tag)}`)
  ).json();
  expect(Array.isArray(legacy)).toBeTruthy();
  expect(legacy).toHaveLength(3);
});
