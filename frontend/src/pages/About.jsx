import { useEffect, useState } from "react";
import Icon from "../components/Icon.jsx";
import { getHealth, getSources } from "../api.js";

const LIMITS = [
  "ML загвар нь нийтэд нээлттэй өгөгдөл дээр сурсан бөгөөд Монголын хүн амыг бүрэн төлөөлөхгүй.",
  "Үр дүн нь клиникийн онош биш — зөвхөн танин мэдэхүйн мэдээлэл.",
  "AI зөвлөх нь эмчийн зөвлөгөөг орлохгүй; эмийн тун, эмчилгээний зөвлөгөө өгөхгүй.",
  "AI алдаж болзошгүй тул хариулт бүрт эх сурвалжийг заасан. Эргэлзэхэд эмчид хандана уу.",
  "Мэдлэгийн сангийн баримтууд нь ДЭМБ-ын хуудсуудын монгол хураангуй бөгөөд эмч мэргэжилтнээр хянуулах шаардлагатай.",
];
const TECH = ["React + Vite", "FastAPI", "Gemini API", "Supabase pgvector", "scikit-learn", "Vercel · Render"];
const TEAM = ["Ууганбаяр Анужин", "Даваасамбуу Анужин", "Ганболд Сарангоо", "Дорждэрэм Наранжаргал", "Эрдэнэбат Эгшиглэн"];

export default function About() {
  const [sources, setSources] = useState(null);
  const [health, setHealth] = useState(null);
  useEffect(() => {
    getSources().then(setSources).catch(() => setSources([]));
    getHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  return (
    <div className="wide">
      <header className="page-head">
        <span className="eyebrow">Төслийн тухай</span>
        <h1 className="h1">Зүрхээ мэд — Team 7</h1>
        <p className="muted lead">AI Changemakers Capstone төсөл. Машин сургалт (эрсдэлийн үнэлгээ) болон Generative AI (эх сурвалжтай зөвлөх)-ийг нэг веб апп дотор хослуулсан.</p>
      </header>

      <div className="about-grid">
        <section className="card">
          <h2 className="h3"><Icon name="database" size={20} /> Хэрхэн ажилладаг вэ?</h2>
          <ol className="flow">
            <li><b>Асуулт</b><span>Хэрэглэгч асуулт бичнэ.</span></li>
            <li><b>Аюулгүй байдлын шүүлтүүр</b><span>Яаралтай шинж, эмийн тун, онош гэх асуултыг тусад нь зохицуулна.</span></li>
            <li><b>Хайлт</b><span>Мэдлэгийн сангаас (Supabase pgvector) хамгийн төстэй хэсгийг олно.</span></li>
            <li><b>Хариулт</b><span>Gemini зөвхөн олдсон эх сурвалжид тулгуурлан Монголоор хариулна, эх сурвалжийг буцаана.</span></li>
          </ol>
          {health && (
            <p className="fine sys">
              Системийн төлөв: ML загвар — <b>{health.ml_model === "connected" ? "холбогдсон" : "холбогдоогүй"}</b> ·
              хайлт — <b>{health.retrieval === "supabase_pgvector" ? "pgvector" : "локал"}</b> ·
              хариулт — <b>{health.generation === "gemini" ? "Gemini" : "эшлэл"}</b>
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="h3"><Icon name="shield" size={20} /> Хязгаарлалт ба ёс зүй</h2>
          <ul className="ticks">{LIMITS.map((l) => <li key={l}><Icon name="check" size={16} />{l}</li>)}</ul>
          <h3 className="h4"><Icon name="lock" size={16} /> Нууцлал</h3>
          <p className="muted">Эрсдэл шалгахдаа оруулсан үзүүлэлтийг сервер хадгалахгүй. Нэвтэрсэн хэрэглэгч «Түүхэнд хадгалах»-ыг дарсан тохиолдолд л тухайн шалгалт таны бүртгэлд (Supabase, зөвхөн таны эрхээр — RLS) хадгалагдана; хүссэн үедээ устгана. Асуулт нь хариулт үүсгэхэд Gemini API руу илгээгдэнэ — нэр, утас зэрэг хувийн мэдээллээ бүү бичээрэй.</p>
        </section>
      </div>

      <section className="card">
        <h2 className="h3"><Icon name="book" size={20} /> Мэдлэгийн сангийн эх сурвалж {sources?.length ? `(${sources.length})` : ""}</h2>
        {sources === null && <p className="muted">Ачаалж байна…</p>}
        {sources?.length === 0 && <p className="muted">Эх сурвалжийн жагсаалтыг одоогоор авч чадсангүй (backend ажиллаж байгаа эсэхийг шалгана уу).</p>}
        <ul className="src-list">
          {sources?.map((s) => (
            <li key={s.id}>
              <span className="n">{s.id}</span>
              <div><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a><small>{s.author} · {s.date} · {s.topic}</small></div>
            </li>
          ))}
        </ul>
      </section>

      <div className="about-grid">
        <section className="card">
          <h2 className="h3"><Icon name="flask" size={20} /> Технологи</h2>
          <div className="tags">{TECH.map((t) => <span key={t} className="tag">{t}</span>)}</div>
        </section>
        <section className="card">
          <h2 className="h3"><Icon name="user" size={20} /> Баг</h2>
          <div className="tags">{TEAM.map((t) => <span key={t} className="tag soft">{t}</span>)}</div>
        </section>
      </div>
    </div>
  );
}
