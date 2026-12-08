import Icon from "../components/Icon.jsx";
import Ecg from "../components/Ecg.jsx";
import Disclaimer from "../components/Disclaimer.jsx";

const STATS = [
  { n: "19.8 сая", t: "хүн 2022 онд зүрх судасны өвчнөөр нас барсан", s: "ДЭМБ · CVD fact sheet" },
  { n: "44%", t: "даралт ихсэлттэй хүн өөрийгөө даралттай гэдгээ мэддэггүй", s: "ДЭМБ · Hypertension" },
  { n: "150 мин", t: "дунд зэргийн хөдөлгөөнийг долоо хоногт насанд хүрэгчдэд зөвлөдөг", s: "ДЭМБ · Physical activity" },
];

const STEPS = [
  { i: "user", t: "Үзүүлэлтээ оруул", d: "Нас, даралт, жин, амьдралын хэв маяг — 4 богино алхам, тайлбартай." },
  { i: "pulse", t: "Дүнгээ хар", d: "Юунд анхаарах вэ гэдгийг энгийн хэлээр, дараагийн алхмуудтай нь." },
  { i: "chat", t: "AI-аас асуу", d: "ДЭМБ-ын эх сурвалжид тулгуурласан Монгол хэлний хариулт, эшлэлтэй." },
];

export default function Home({ chat }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><Icon name="sparkle" size={14} /> Зүрх судасны эрүүл мэндийн танин мэдэхүйн туслах</span>
          <h1>Зүрхээ мэд.<br /><em>Эрсдэлээ эртхэн</em> ойлго.</h1>
          <p className="lead">
            Даралт, жин зэрэг үзүүлэлтээ оруулаад ойлгомжтой тайлбар аваарай. Зүрх судасны талаарх асуултад
            ДЭМБ-ын эх сурвалжид тулгуурласан, эшлэлтэй хариулт өгнө.
          </p>
          <div className="cta-row">
            <a className="btn primary lg" href="#/check">Эрсдэлээ шалгах <Icon name="arrow" size={18} /></a>
            <button className="btn ghost lg" onClick={() => chat.setOpen(true)}><Icon name="chat" size={18} /> AI-аас асуух</button>
          </div>
          <ul className="trust">
            <li><Icon name="check" size={15} /> Бүртгэл шаардлагагүй · 2 минут</li>
            <li><Icon name="book" size={15} /> 20 эх сурвалжтай</li>
            <li><Icon name="shield" size={15} /> Онош тавихгүй</li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="pulse-card">
            <div className="pulse-top">
              <span className="dot" /> Зүрхний цохилт
              <b>72 <small>удаа/мин</small></b>
            </div>
            <Ecg />
            <div className="pulse-foot">Жишээ дүрслэл — таны өгөгдөл биш</div>
          </div>
          <div className="float f1"><Icon name="check" size={16} /> Эх сурвалжтай хариулт</div>
          <div className="float f2"><Icon name="shield" size={16} /> Аюулгүй байдлын шүүлтүүр</div>
        </div>
      </section>

      <section className="stats" aria-label="ДЭМБ-ын тоон мэдээлэл">
        {STATS.map((s) => (
          <article key={s.n} className="stat">
            <b>{s.n}</b>
            <p>{s.t}</p>
            <span>{s.s}</span>
          </article>
        ))}
      </section>

      <section className="section">
        <h2 className="h2">Хэрхэн ажилладаг вэ?</h2>
        <div className="steps3">
          {STEPS.map((s, idx) => (
            <article key={s.t} className="step3">
              <span className="num">{idx + 1}</span>
              <Icon name={s.i} size={26} />
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section two">
        <article className="feature teal">
          <Icon name="flask" size={28} />
          <h3>Эрсдэл шалгах</h3>
          <p>Машин сургалтын загвар таны үзүүлэлтийг ангилж, аль хүчин зүйл нөлөөлж байгааг тайлбарлана.</p>
          <a className="btn light" href="#/check">Шалгаж эхлэх <Icon name="arrow" size={16} /></a>
        </article>
        <article className="feature coral">
          <Icon name="database" size={28} />
          <h3>AI зөвлөх</h3>
          <p>Gemini + RAG: хариулт бүр мэдлэгийн сангийн эх сурвалжтай. Мэдээлэл олдохгүй бол шууд хэлнэ.</p>
          <button className="btn light" onClick={() => chat.setOpen(true)}>Асуулт асуух <Icon name="arrow" size={16} /></button>
        </article>
      </section>

      <section className="section">
        <a className="helpcard" href="#/learn">
          <span className="hc-ic"><Icon name="help" size={22} /></span>
          <span><b>Цусны даралт, холестерин, глюкозыг яаж хэмжих вэ?</b><small>Хэмжих багаж байхгүй бол юу хийхийг ч тайлбарласан</small></span>
          <Icon name="arrow" size={18} />
        </a>
      </section>

      <section className="sos-strip">
        <Icon name="alert" size={22} />
        <div>
          <b>Цээжээр хүчтэй өвдөх, амьсгал давчдах, нэг талаараа сулрах, хэл бүдгэрэх шинж тэмдэг илэрвэл</b>
          <span>апп-д хүлээлгүй шууд <a href="tel:103">103</a> руу залгана уу.</span>
        </div>
      </section>
      <Disclaimer />
    </>
  );
}
