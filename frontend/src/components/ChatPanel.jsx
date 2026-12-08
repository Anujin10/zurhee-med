import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { renderInline } from "../lib.js";

export const SUGGEST = [
  "Давсны хэрэглээний талаар тайлбарла",
  "Цусны даралт хэдээс дээш бол өндөр гэж үздэг вэ?",
  "Харвалтын анхааруулах шинж тэмдэг юу вэ?",
  "Долоо хоногт хэдэн минут хөдөлгөөн хийх хэрэгтэй вэ?",
];
const MODE = { safety_rule: "Аюулгүй байдлын дүрэм", no_info: "Мэдээлэл олдсонгүй", gemini_rag: "Gemini + RAG", extractive_rag: "Эх сурвалжаас эшлэл" };

function Answer({ text }) {
  return (
    <div className="ans-text">
      {text.split("\n").filter(Boolean).map((line, i) => (
        <p key={i}>{renderInline(line).map((p) => (p.b ? <strong key={p.k}>{p.t}</strong> : <span key={p.k}>{p.t}</span>))}</p>
      ))}
    </div>
  );
}

export default function ChatPanel({ chat, hasContext, variant = "page", onClose }) {
  const [q, setQ] = useState("");
  const bodyRef = useRef(null);
  // Зөвхөн чатын өөрийн жагсаалтыг гүйлгэнэ (scrollIntoView нь цонх/хуудсыг хамт гүйлгэдэг байсан)
  useEffect(() => {
    const el = bodyRef.current;
    if (el && chat.msgs.length) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [chat.msgs, chat.busy]);

  const send = () => { const t = q.trim(); if (t.length < 2 || chat.busy) return; setQ(""); chat.ask(t); };

  return (
    <div className={`chatpanel ${variant}`}>
      {variant === "widget" && (
        <header className="cp-head">
          <div className="avatar big"><Icon name="heart" size={18} /></div>
          <div><b>AI зөвлөх</b><small>ДЭМБ-ын эх сурвалжтай · онош тавихгүй</small></div>
          <a className="icon-btn" href="#/advisor" onClick={onClose} aria-label="Бүтэн дэлгэцээр нээх" title="Бүтэн дэлгэцээр"><Icon name="expand" size={18} /></a>
          <button className="icon-btn" onClick={onClose} aria-label="Хаах"><Icon name="x" size={20} /></button>
        </header>
      )}

      <div className="chat-body" aria-live="polite" ref={bodyRef}>
        {chat.msgs.length === 0 && (
          <div className="chat-empty">
            <div className="orb"><Icon name="heart" size={26} /></div>
            <h2>Сайн байна уу!</h2>
            <p>Зүрх судасны талаар асуугаарай. Хариулт бүрийн доор эх сурвалжийг харуулна.</p>
            <div className="suggest">
              {SUGGEST.map((s) => <button key={s} className="chip big" onClick={() => chat.ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {chat.msgs.map((m, i) => m.role === "user" ? (
          <div key={i} className="msg user"><p>{m.text}</p></div>
        ) : (
          <div key={i} className={`msg ai ${m.emergency ? "emergency" : ""} ${m.error ? "err" : ""}`}>
            <div className="avatar"><Icon name={m.emergency ? "alert" : "heart"} size={16} /></div>
            <div className="bubble">
              {m.emergency && <div className="em-banner"><Icon name="phone" size={16} /> Яаралтай: <a href="tel:103">103</a></div>}
              <Answer text={m.answer} />
              {m.sources?.length > 0 && (
                <div className="sources">
                  <span className="s-title"><Icon name="book" size={14} /> Ашигласан эх сурвалж</span>
                  {m.sources.map((s) => (
                    <a key={s.url || s.title} href={s.url} target="_blank" rel="noreferrer" className="src"><Icon name="link" size={14} /><span>{s.title}</span></a>
                  ))}
                </div>
              )}
              {!m.error && <span className="mode">{MODE[m.mode]}</span>}
            </div>
          </div>
        ))}
        {chat.busy && (
          <div className="msg ai"><div className="avatar"><Icon name="heart" size={16} /></div>
            <div className="bubble typing" aria-label="Хариулт боловсруулж байна"><i /><i /><i /></div></div>
        )}

      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        {hasContext && (
          <label className="ctx">
            <input type="checkbox" checked={chat.useCtx} onChange={(e) => chat.setUseCtx(e.target.checked)} />
            <span>Миний сүүлийн шалгалтын үзүүлэлтийг харгалзах</span>
          </label>
        )}
        <div className="row">
          <textarea value={q} rows={1} maxLength={2000} placeholder="Асуултаа энд бичнэ үү…" aria-label="Асуулт"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <button className="send" type="submit" disabled={chat.busy || q.trim().length < 2} aria-label="Илгээх"><Icon name="send" size={18} /></button>
        </div>
        {variant === "widget" && <p className="fine center">Онош биш · Яаралтай үед <a href="tel:103">103</a></p>}
      </form>
    </div>
  );
}
