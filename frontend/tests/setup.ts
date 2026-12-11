import { request } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
export default async () => {
  execFileSync(
    "python3",
    [path.resolve(process.cwd(), "../scripts/test-fixtures.py")],
    { stdio: "inherit" },
  );
  const c = await request.newContext({
    baseURL: process.env.EXAMCOACH_TEST_URL ?? "http://127.0.0.1:5174",
    extraHTTPHeaders: { "X-Requested-With": "KPSS2028" },
  });
  const r = await c.post("/api/auth/login", {
    data: { username: "atakan", password: "1234" },
  });
  if (!r.ok()) throw Error("Test login failed: " + r.status());
  await c.storageState({ path: "/tmp/examcoach-test-auth.json" });
  await c.dispose();
};
