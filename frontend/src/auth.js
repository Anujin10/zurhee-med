// Нэвтрэлт + түүх. Хоёр горим:
//  • "supabase": VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY байвал Supabase Auth (имэйл/нууц үг) + RLS-тэй `assessments` хүснэгт
//  • "local":    түлхүүргүй үед зөвхөн ЭНЭ хөтөч дээр (localStorage) — демо/хөгжүүлэлтийн горим
const SB_URL = (import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const MODE = SB_URL && SB_KEY ? "supabase" : "local";

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const drop = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

let state = { user: null, ready: false };
const subs = new Set();
const emit = () => subs.forEach((f) => f(state));
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getState = () => state;
const setUser = (user) => { state = { user, ready: true }; emit(); };

const MSG = {
  "Invalid login credentials": "Имэйл эсвэл нууц үг буруу байна.",
  "User already registered": "Энэ имэйл аль хэдийн бүртгэлтэй байна. Нэвтэрнэ үү.",
  "Email not confirmed": "Имэйлээ баталгаажуулна уу (ирсэн захидлын холбоосыг дарна).",
};
const friendly = (m = "") => {
  for (const k of Object.keys(MSG)) if (m.includes(k)) return MSG[k];
  if (/at least \d+ char/i.test(m)) return "Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой.";
  if (/valid email|invalid.*email/i.test(m)) return "Имэйл хаяг буруу байна.";
  if (/rate limit/i.test(m)) return "Хэт олон оролдлого. Түр хүлээгээд дахин оролдоно уу.";
  return m || "Алдаа гарлаа. Дахин оролдоно уу.";
};

/* ---------------- Supabase (REST, supabase-js шаардахгүй) ---------------- */
const sbHeaders = (token) => ({ apikey: SB_KEY, "Content-Type": "application/json", Authorization: `Bearer ${token || SB_KEY}` });

async function sbFetch(path, opts = {}, session) {
  let res;
  try { res = await fetch(`${SB_URL}${path}`, opts); } catch { throw new Error("Серверт холбогдож чадсангүй."); }
  if (res.status === 401 && session?.refresh_token && !opts._retried) {
    const s = await sbRefresh(session);
    if (s) return sbFetch(path, { ...opts, headers: { ...opts.headers, Authorization: `Bearer ${s.access_token}` }, _retried: true }, s);
  }
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(friendly(body?.msg || body?.error_description || body?.message || ""));
  return body;
}
async function sbRefresh(session) {
  try {
    const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: sbHeaders(), body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (!r.ok) { drop("zm_sb_session"); setUser(null); return null; }
    const s = await r.json(); write("zm_sb_session", s); return s;
  } catch { return null; }
}
const sbSession = () => read("zm_sb_session");
const userOf = (s) => (s?.user ? { id: s.user.id, email: s.user.email } : null);

/* ---------------- Local ---------------- */
async function hash(pw, salt) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pw));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch { return btoa(unescape(encodeURIComponent(salt + pw))); }
}
const lkey = (email) => `zm_local_assess_${email}`;

/* ---------------- Public API ---------------- */
export async function init() {
  if (MODE === "supabase") {
    const s = sbSession();
    if (s?.access_token) {
      try {
        const u = await sbFetch("/auth/v1/user", { headers: sbHeaders(s.access_token) }, s);
        setUser({ id: u.id, email: u.email });
        return;
      } catch { drop("zm_sb_session"); }
    }
    setUser(null);
  } else {
    const email = read("zm_local_session");
    setUser(email ? { id: email, email } : null);
  }
}

export async function signUp(email, password) {
  email = email.trim().toLowerCase();
  if (MODE === "supabase") {
    const b = await sbFetch("/auth/v1/signup", { method: "POST", headers: sbHeaders(), body: JSON.stringify({ email, password }) });
    if (b?.access_token) { write("zm_sb_session", b); setUser(userOf(b)); return { confirmed: true }; }
    return { confirmed: false }; // имэйл баталгаажуулалт идэвхтэй
  }
  if (password.length < 6) throw new Error("Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой.");
  const users = read("zm_local_users") || {};
  if (users[email]) throw new Error(MSG["User already registered"]);
  const salt = Math.random().toString(36).slice(2);
  users[email] = { salt, h: await hash(password, salt) };
  write("zm_local_users", users); write("zm_local_session", email); setUser({ id: email, email });
  return { confirmed: true };
}

export async function signIn(email, password) {
  email = email.trim().toLowerCase();
  if (MODE === "supabase") {
    const b = await sbFetch("/auth/v1/token?grant_type=password", { method: "POST", headers: sbHeaders(), body: JSON.stringify({ email, password }) });
    write("zm_sb_session", b); setUser(userOf(b)); return;
  }
  const u = (read("zm_local_users") || {})[email];
  if (!u || u.h !== (await hash(password, u.salt))) throw new Error(MSG["Invalid login credentials"]);
  write("zm_local_session", email); setUser({ id: email, email });
}

export function signOut() {
  if (MODE === "supabase") drop("zm_sb_session"); else drop("zm_local_session");
  setUser(null);
}

const rest = (path, opts = {}) => {
  const s = sbSession();
  return sbFetch(`/rest/v1/${path}`, { ...opts, headers: { ...sbHeaders(s?.access_token), Prefer: "return=representation", ...opts.headers } }, s);
};

export async function saveAssessment(result) {
  const row = { input: { ...result.input, _assumed: result.assumed || [] }, indicators: result.data.indicators, ml: result.data.ml };
  if (MODE === "supabase") {
    const r = await rest("assessments", { method: "POST", body: JSON.stringify(row) });
    return r[0];
  }
  const email = state.user.email;
  const list = read(lkey(email)) || [];
  const rec = { id: String(Date.now()), created_at: new Date().toISOString(), ...row };
  write(lkey(email), [rec, ...list]);
  return rec;
}

export async function listAssessments() {
  if (MODE === "supabase") return rest("assessments?select=*&order=created_at.desc&limit=50");
  return read(lkey(state.user.email)) || [];
}

export async function deleteAssessment(id) {
  if (MODE === "supabase") { await rest(`assessments?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }); return; }
  write(lkey(state.user.email), (read(lkey(state.user.email)) || []).filter((r) => r.id !== id));
}
