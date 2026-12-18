const base = (import.meta.env.VITE_API_URL || "") + "/api";
export async function api(path, method = "GET", body, stream) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "X-Ascend": "1",
      "Content-Type": "application/json",
      Authorization: "Bearer " + (sessionStorage.token || ""),
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))).detail;
    const err = new Error(
      Array.isArray(detail)
        ? detail[0].msg
        : detail || "Cannot reach Ascend. Check the API server.",
    );
    err.status = res.status;
    throw err;
  }
  if (!stream) return res.json();
  let buffer = "",
    complete = false;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop();
    for (const line of chunks) {
      const event = JSON.parse(line.slice(6));
      if (event.error) throw Error(event.error);
      if (event.text) stream(event.text);
      if (event.done) complete = true;
    }
  }
  if (!complete) throw Error("Connection interrupted. Please retry.");
}
export function shift(date, n) {
  const day = new Date(date + "T12:00:00Z");
  day.setUTCDate(day.getUTCDate() + n);
  return day.toISOString().slice(0, 10);
}
export function fmt(date, options = { day: "numeric", month: "short" }) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", options);
}
export const stages = ["Applied", "OA", "Technical", "HR", "Offer", "Rejected"];
export const categories = [
  "DSA",
  "System Design",
  "DBMS",
  "Interview",
  "Backend",
  "AI/ML",
  "Frontend",
  "Aptitude",
  "Other",
];
export const colors = [
  "purple",
  "blue",
  "amber",
  "pink",
  "mint",
  "blue",
  "pink",
  "amber",
  "mint",
];
export const time = (m) =>
  m >= 60
    ? Math.floor(m / 60) + "h " + (m % 60 ? (m % 60) + "m" : "")
    : m + " min";
export const dates = (end, len) =>
  Array.from({ length: len }, (_, i) => shift(end, i + 1 - len));
