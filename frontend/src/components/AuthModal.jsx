import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import * as auth from "../auth.js";

export default function AuthModal({ mode, setMode, onClose, onDone }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const first = useRef(null);
  const isReg = mode === "register";

  useEffect(() => { first.current?.focus(); }, [mode]);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setErr(""); setNotice("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Имэйл хаягаа зөв бичнэ үү.");
    if (pw.length < 6) return setErr("Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой.");
    setBusy(true);
    try {
      if (isReg) {
        const r = await auth.signUp(email, pw);
        if (!r.confirmed) { setNotice("Бүртгэл амжилттай. Имэйл рүү ирсэн холбоосыг дарж баталгаажуулаад нэвтэрнэ үү."); setMode("login"); setBusy(false); return; }
      } else {
        await auth.signIn(email, pw);
      }
      onDone?.();
      onClose();
    } catch (ex) {
      setErr(ex.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="x" onClick={onClose} aria-label="Хаах"><Icon name="x" size={20} /></button>
        <div className="modal-mark"><Icon name="heart" size={24} /></div>
        <h2 id="auth-title">{isReg ? "Бүртгэл үүсгэх" : "Тавтай морил"}</h2>
        <p className="muted">{isReg ? "Шалгалтынхаа түүхийг хадгалж, өөрчлөлтөө хянаарай." : "Нэвтэрч, хадгалсан шалгалтуудаа харна уу."}</p>

        <div className="seg tabs2" role="tablist">
          <button role="tab" aria-selected={!isReg} className={!isReg ? "on" : ""} onClick={() => { setMode("login"); setErr(""); }}>Нэвтрэх</button>
          <button role="tab" aria-selected={isReg} className={isReg ? "on" : ""} onClick={() => { setMode("register"); setErr(""); }}>Бүртгүүлэх</button>
        </div>

        <form onSubmit={submit} noValidate>
          <label className="field">
            <span className="f-label">Имэйл</span>
            <input ref={first} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ta@example.com" />
          </label>
          <label className="field">
            <span className="f-label">Нууц үг</span>
            <input className="input" type="password" autoComplete={isReg ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Дор хаяж 6 тэмдэгт" />
          </label>
          {err && <div className="alert-box" role="alert"><Icon name="alert" size={16} /> {err}</div>}
          {notice && <div className="ok-box" role="status"><Icon name="check" size={16} /> {notice}</div>}
          <button className="btn primary lg block" disabled={busy}>{busy ? "Түр хүлээнэ үү…" : isReg ? "Бүртгүүлэх" : "Нэвтрэх"}</button>
        </form>

        <p className="fine center">Нэвтрэхгүйгээр ч эрсдэлээ шалгаж, AI-аас асууж болно. Нэвтэрвэл зөвхөн таны <b>хадгалахаар сонгосон</b> шалгалтууд хадгалагдана.</p>
        {auth.MODE === "local" && <p className="fine center demo-note">Демо горим: бүртгэл зөвхөн энэ хөтөч дээр хадгалагдана.</p>}
      </div>
    </div>
  );
}
