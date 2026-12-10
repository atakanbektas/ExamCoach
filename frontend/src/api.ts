export type Subject = {
  id: number;
  name: string;
  active: boolean;
  questionGoal: number;
};
export type Topic = {
  id: number;
  subjectId: number;
  parentTopicId: number | null;
  name: string;
  description: string;
  active: boolean;
};
export type Catalog = {
  subjects: Subject[];
  topics: Topic[];
  teachers: { id: number; name: string }[];
};
export type Option = { id: number; text: string; isCorrect: boolean | null };
export type Question = {
  id: number;
  topicId: number;
  text: string;
  type: string;
  status: string;
  favorite: boolean;
  source: string;
  difficulty: string;
  tags: string;
  explanation: string | null;
  options: Option[];
  images: { fileId: string; explanation: boolean }[];
  rejectionReason: string;
};
export async function api<T = any>(
  path: string,
  body?: unknown,
  method?: string,
): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch("/api" + path, {
    method: method ?? (body !== undefined ? "POST" : "GET"),
    credentials: "same-origin",
    headers: {
      "X-Requested-With": "KPSS2028",
      ...(!form && body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event("unauthorized"));
    let message =
      res.status === 429
        ? "Çok fazla giriş denemesi. Bir dakika sonra tekrar deneyin."
        : `İşlem başarısız (${res.status}).`;
    try {
      message = (await res.json()).error ?? message;
    } catch {}
    throw new Error(message);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
export const n = (x: number | undefined, d = 0) =>
  new Intl.NumberFormat("tr-TR", { maximumFractionDigits: d }).format(x ?? 0);
export const date = (s: string | null | undefined) =>
  s
    ? new Intl.DateTimeFormat("tr-TR", {
        dateStyle: "medium",
        timeZone: "Europe/Istanbul",
      }).format(new Date(s))
    : "—";
export const statusColor = (
  s: string,
): "success" | "error" | "warning" | "default" =>
  s === "Bildim"
    ? "success"
    : s === "Bilemedim"
      ? "error"
      : s === "Saçma soru"
        ? "warning"
        : "default";
