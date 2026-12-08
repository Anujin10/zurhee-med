import { useState } from "react";
import Icon from "../components/Icon.jsx";
import Gauge from "../components/Gauge.jsx";
import Disclaimer from "../components/Disclaimer.jsx";
import * as auth from "../auth.js";

const LEVEL = {
  low: { t: "Нам түвшин", d: "Загварын гаралт доогуур байна." },
  moderate: { t: "Дунд түвшин", d: "Загварын гаралт дунд зэрэг байна." },
  high: { t: "Өндөр түвшин", d: "Загварын гаралт өндөр байна." },
};
const STATUS = { ok: "Хэвийн", watch: "Анхаарах", high: "Өндөр", info: "Мэдээлэл" };
const ASSUMED = { cholesterol: "холестерин", gluc: "глюкоз" };

export function headline(inds) {
  const high = inds.filter((i) => i.status === "high");
  const watch = inds.filter((i) => i.status === "watch");
  if (high.length) return { tone: "high", t: `${high.length + watch.length} зүйлд анхаарах хэрэгтэй байна`, d: `Хамгийн их анхаарах: ${high.map((i) => i.label.toLowerCase()).join(", ")}.` };
  if (watch.length) return { tone: "watch", t: "Ихэнх нь хэвийн, зарим зүйлд анхаарна уу", d: `Анхаарах: ${watch.map((i) => i.label.toLowerCase()).join(", ")}.` };
  return { tone: "ok", t: "Таны үзүүлэлтүүд хэвийн байна", d: "Эрүүл амьдралын хэв маягаа үргэлжлүүлээрэй." };
}

function nextSteps(inds) {
  const m = Object.fromEntries(inds.map((i) => [i.key, i]));
  const s = [];
  if (m.bp?.status === "info") s.push({ t: "Даралтаа эмийн сан эсвэл өрхийн эмнэлэгт хэмжүүлээрэй", q: "Цусны даралтыг хаана хэмжүүлэх вэ?" });
  if (m.bp?.status === "high") s.push({ t: "Даралтаа тайван байдалд давтан хэмжиж, эмчид үзүүлээрэй", q: "Цусны даралт хэдээс дээш бол өндөр гэж үздэг вэ?" });
  else if (m.bp?.status === "watch") s.push({ t: "Даралтаа тогтмол хэмжиж байгаарай", q: "Цусны даралтыг яаж хэмжих вэ?" });
  if (m.smoke?.status === "high") s.push({ t: "Тамхинаас гарах нь зүрхний эрсдэлийг хурдан бууруулдаг", q: "Тамхинаас гарсны дараа зүрхний эрсдэл хэрхэн буурдаг вэ?" });
  if (m.active?.status === "watch") s.push({ t: "Долоо хоногт 150 минут дунд зэргийн хөдөлгөөнийг зорь", q: "Долоо хоногт хэдэн минут хөдөлгөөн хийх хэрэгтэй вэ?" });
  if (m.bmi?.status === "watch" || m.bmi?.status === "high") s.push({ t: "Жингийн хяналт, хооллолтоо анхаараарай", q: "Илүүдэл жинг хэрхэн тодорхойлдог вэ?" });
  if (m.alco?.status === "watch") s.push({ t: "Архины хэрэглээгээ багасгах", q: "Архи зүрх судаст ямар эрсдэлтэй вэ?" });
  if (m.cholesterol?.status !== "ok" || m.gluc?.status !== "ok") s.push({ t: "Холестерин, глюкозын шинжилгээгээ эмчтэй хэлэлцээрэй", q: "Чихрийн шижин зүрхний өвчинтэй хэрхэн холбоотой вэ?" });
  s.push({ t: "Давсны хэрэглээгээ хянаарай", q: "Давсны хэрэглээний талаар тайлбарла" });
  return s.slice(0, 5);
}

export default function Result({ result, user, onLogin, chat, fromHistory }) {
  const [saved, setSaved] = useState(!!fromHistory);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");

  if (!result) {
    return (
      <div className="narrow empty">
        <Icon name="pulse" size={36} />
        <h1 className="h1">Шалгалт хийгдээгүй байна</h1>
        <p className="muted">Эхлээд үзүүлэлтээ оруулна уу.</p>
        <a className="btn primary lg" href="#/check">Эрсдэлээ шалгах</a>
      </div>
    );
  }
  const { data } = result;
  const ml = data.ml;
  const head = headline(data.indicators);
  const steps = nextSteps(data.indicators);

  async function save() {
    setSaving(true); setSaveErr("");
    try { await auth.saveAssessment(result); setSaved(true); } catch (e) { setSaveErr(e.message); } finally { setSaving(false); }
  }

  return (
    <div className="wide">
      <section className={`summary ${head.tone}`}>
        <div className="sum-ic"><Icon name={head.tone === "ok" ? "check" : "alert"} size={26} /></div>
        <div>
          <span className="eyebrow light">Таны шалгалтын дүн</span>
          <h1>{head.t}</h1>
          <p>{head.d}</p>
        </div>
        <div className="sum-actions">
          {saved ? (
            <a className="btn light-ghost" href="#/me"><Icon name="check" size={16} /> Хадгалагдсан · Түүх харах</a>
          ) : user ? (
            <button className="btn white" onClick={save} disabled={saving}><Icon name="save" size={16} /> {saving ? "Хадгалж байна…" : "Түүхэнд хадгалах"}</button>
          ) : (
            <button className="btn white" onClick={() => onLogin("register", save)}><Icon name="user" size={16} /> Нэвтэрч хадгалах</button>
          )}
          {saveErr && <small className="sum-err">{saveErr}</small>}
        </div>
      </section>

      {result.assumed?.length > 0 && (
        <div className="notice"><Icon name="info" size={18} />
          <span>Та {result.assumed.map((k) => ASSUMED[k]).join(", ")}-ийг мэдэхгүй гэсэн тул «хэвийн» гэж тооцлоо. Шинжилгээ хийлгэвэл дүн илүү нарийвчлалтай болно.</span>
        </div>
      )}

      <div className="result-grid">
        <section className="card ind-card">
          <div className="card-tag"><Icon name="pulse" size={15} /> Таны үзүүлэлтүүд</div>
          <ul className="ind-list">
            {data.indicators.map((i) => (
              <li key={i.key} className={`ind ${i.status}`}>
                <div className="ind-top"><span>{i.label}</span><em>{STATUS[i.status]}</em></div>
                <b>{i.value}</b>
                <p>{i.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`card ml-card ${ml.available ? ml.risk_level : "off"}`}>
          <div className="card-tag"><Icon name="flask" size={15} /> Машин сургалтын загвар</div>
          {ml.available ? (
            <>
              <Gauge value={ml.probability} level={ml.risk_level} />
              <h2 className="ml-level">{LEVEL[ml.risk_level].t}</h2>
              <p className="muted">{LEVEL[ml.risk_level].d}</p>
              {ml.top_factors?.length > 0 && (
                <ul className="factors">{ml.top_factors.map((f) => <li key={f.name}><b>{f.label || f.name}</b><span>{f.effect}</span></li>)}</ul>
              )}
              <p className="fine">Энэ нь клиникийн онош биш. Загвар нь нийтэд нээлттэй өгөгдөл дээр сурсан бөгөөд Монголын хүн амыг бүрэн төлөөлөхгүй; ирээдүйн өвчний магадлал гэж ойлгож болохгүй.</p>
            </>
          ) : (
            <div className="ml-off">
              <div className="ring"><Icon name="flask" size={26} /></div>
              <h2>ML загвар удахгүй</h2>
              <p>{ml.message}</p>
              <span className="fine">Зүүн талын үзүүлэлтүүд загвараас үл хамаарсан, ДЭМБ-ын нийтлэг босгод суурилсан.</span>
            </div>
          )}
        </section>
      </div>

      <section className="card next">
        <div className="card-tag"><Icon name="check" size={15} /> Одоо юу хийх вэ?</div>
        <ul className="next-list">
          {steps.map((s, i) => (
            <li key={s.t}>
              <span className="n">{i + 1}</span>
              <span className="t">{s.t}</span>
              <button className="chip" onClick={() => chat.openWith(s.q)}>Дэлгэрэнгүй <Icon name="arrow" size={14} /></button>
            </li>
          ))}
        </ul>
      </section>

      <div className="cta-row center">
        {data.indicators.some((i) => i.key === "bp" && i.status === "info") && (
          <a className="btn accent" href="#/check" onClick={() => { try { const d = JSON.parse(sessionStorage.getItem("zm_draft")) || {}; const i = result.input; sessionStorage.setItem("zm_draft", JSON.stringify({ step: 1, f: { age: String(i.age), gender: i.gender, height: String(i.height), weight: String(i.weight), ap_hi: "", ap_lo: "", cholesterol: i.cholesterol, gluc: i.gluc, smoke: i.smoke, alco: i.alco, active: i.active, bp_skip: false } })); } catch { /* ignore */ } }}><Icon name="plus" size={16} /> Даралтаа нэмэх</a>
        )}
        <a className="btn ghost" href="#/check"><Icon name="refresh" size={16} /> Дахин шалгах</a>
        <button className="btn primary" onClick={() => chat.setOpen(true)}><Icon name="chat" size={16} /> AI-аас асуух</button>
      </div>
      <Disclaimer />
    </div>
  );
}
