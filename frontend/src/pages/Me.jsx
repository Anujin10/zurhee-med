import { useEffect, useState } from "react";
import Icon from "../components/Icon.jsx";
import Sparkline from "../components/Sparkline.jsx";
import * as auth from "../auth.js";
import { bmi } from "../lib.js";

const fmt = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

function Delta({ a, b, unit = "", good = "down" }) {
  const d = Math.round((a - b) * 10) / 10;
  if (!d) return <em className="delta same">өөрчлөлтгүй</em>;
  const better = good === "down" ? d < 0 : d > 0;
  return <em className={`delta ${better ? "good" : "bad"}`}>{d > 0 ? "+" : ""}{d}{unit}</em>;
}

export default function Me({ user, onLogin, onOpen }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");

  const load = () => auth.listAssessments().then(setRows).catch((e) => { setErr(e.message); setRows([]); });
  useEffect(() => { if (user) load(); /* eslint-disable-next-line */ }, [user?.id]);

  if (!user) {
    return (
      <div className="narrow gate">
        <div className="orb"><Icon name="user" size={26} /></div>
        <h1 className="h1">Миний түүх</h1>
        <p className="muted lead-sm">Нэвтэрвэл шалгалтынхаа үр дүнг хадгалж, даралт, жингийн өөрчлөлтөө цаг хугацаагаар хянах боломжтой.</p>
        <ul className="benefits">
          <li><Icon name="check" size={16} /> Шалгалтуудаа хадгалж, дахин нээх</li>
          <li><Icon name="trend" size={16} /> Даралт, жингийн өөрчлөлтийг харах</li>
          <li><Icon name="lock" size={16} /> Зөвхөн таны хадгалахаар сонгосон мэдээлэл</li>
        </ul>
        <div className="cta-row center">
          <button className="btn primary lg" onClick={() => onLogin("login")}>Нэвтрэх</button>
          <button className="btn ghost lg" onClick={() => onLogin("register")}>Бүртгүүлэх</button>
        </div>
        <a className="linkbtn" href="#/check">Нэвтрэхгүйгээр шалгах →</a>
      </div>
    );
  }

  const remove = async (id) => {
    if (!window.confirm("Энэ шалгалтыг устгах уу?")) return;
    try { await auth.deleteAssessment(id); setRows((r) => r.filter((x) => x.id !== id)); } catch (e) { setErr(e.message); }
  };
  const asc = rows ? [...rows].reverse() : [];
  const latest = rows?.[0], prev = rows?.[1];

  return (
    <div className="wide">
      <header className="page-head">
        <span className="eyebrow">Миний хуудас</span>
        <h1 className="h1">Сайн байна уу, {user.email.split("@")[0]}</h1>
        <p className="muted">Хадгалсан шалгалтууд: {rows ? rows.length : "…"}</p>
      </header>
      {err && <div className="alert-box" role="alert"><Icon name="alert" size={16} /> {err}</div>}

      {rows === null && <p className="muted">Ачаалж байна…</p>}
      {rows?.length === 0 && (
        <div className="card empty-card">
          <Icon name="pulse" size={32} />
          <h2>Хадгалсан шалгалт алга</h2>
          <p className="muted">Эрсдэлээ шалгаад дүнгийн хуудсан дээрх «Түүхэнд хадгалах»-ыг дарна уу.</p>
          <a className="btn primary" href="#/check">Эрсдэлээ шалгах</a>
        </div>
      )}

      {rows?.length > 0 && (
        <>
          <div className="trend-grid">
            <article className="card trend">
              <span className="t-label">Дээд даралт</span>
              <b>{latest.input.ap_hi ?? "—"}<small> мм.муб</small></b>
              {prev && latest.input.ap_hi != null && prev.input.ap_hi != null && <Delta a={latest.input.ap_hi} b={prev.input.ap_hi} />}
              <Sparkline values={asc.filter((r) => r.input.ap_hi != null).map((r) => r.input.ap_hi)} color="var(--coral)" />
            </article>
            <article className="card trend">
              <span className="t-label">Доод даралт</span>
              <b>{latest.input.ap_lo ?? "—"}<small> мм.муб</small></b>
              {prev && latest.input.ap_lo != null && prev.input.ap_lo != null && <Delta a={latest.input.ap_lo} b={prev.input.ap_lo} />}
              <Sparkline values={asc.filter((r) => r.input.ap_lo != null).map((r) => r.input.ap_lo)} color="var(--coral)" />
            </article>
            <article className="card trend">
              <span className="t-label">Биеийн жингийн индекс</span>
              <b>{bmi(latest.input.height, latest.input.weight).toFixed(1)}</b>
              {prev && <Delta a={bmi(latest.input.height, latest.input.weight)} b={bmi(prev.input.height, prev.input.weight)} />}
              <Sparkline values={asc.map((r) => bmi(r.input.height, r.input.weight))} />
            </article>
          </div>

          <h2 className="h3 mt"><Icon name="calendar" size={20} /> Шалгалтын түүх</h2>
          <ul className="history">
            {rows.map((r) => {
              const worst = r.indicators.some((i) => i.status === "high") ? "high" : r.indicators.some((i) => i.status === "watch") ? "watch" : "ok";
              return (
                <li key={r.id} className={`h-item ${worst}`}>
                  <button className="h-main" onClick={() => onOpen({ input: r.input, data: { indicators: r.indicators, ml: r.ml }, assumed: r.input._assumed || [] })}>
                    <span className="h-date">{fmt(r.created_at)}</span>
                    <span className="h-vals"><b>{r.input.ap_hi != null ? `${r.input.ap_hi}/${r.input.ap_lo}` : "Даралтгүй"}</b> · БЖИ {bmi(r.input.height, r.input.weight).toFixed(1)} · {r.input.age} нас</span>
                    <span className={`pill ${worst}`}>{worst === "high" ? "Анхаарах" : worst === "watch" ? "Бага анхаарах" : "Хэвийн"}</span>
                    <Icon name="arrow" size={16} />
                  </button>
                  <button className="icon-btn danger" onClick={() => remove(r.id)} aria-label="Устгах"><Icon name="trash" size={17} /></button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="cta-row center"><a className="btn primary lg" href="#/check"><Icon name="plus" size={18} /> Шинэ шалгалт</a></div>
    </div>
  );
}
