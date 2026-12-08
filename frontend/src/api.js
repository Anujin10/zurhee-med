const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path, options) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error("Серверт холбогдож чадсангүй. Backend ажиллаж байгаа эсэхийг шалгана уу.");
  }
  if (!res.ok) {
    let detail = "";
    try {
      const j = await res.json();
      detail = Array.isArray(j.detail) ? j.detail.map((d) => d.msg).join("; ") : j.detail;
    } catch { /* ignore */ }
    throw new Error(detail || `Алдаа гарлаа (${res.status})`);
  }
  return res.json();
}

const json = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const predict = (data) => request("/predict", json(data));
export const advice = (question, context) => request("/advice", json({ question, context: context || undefined }));
export const getSources = () => request("/sources");
export const getHealth = () => request("/health");
