import Icon from "../components/Icon.jsx";
import { HELP } from "../components/HelpDrawer.jsx";

const ICON = { bp: "pulse", nobp: "help", body: "user", bmi: "pulse", chol: "flask", gluc: "flask", smoke: "alert", alco: "alert", active: "pulse" };

export default function Learn({ openHelp }) {
  return (
    <div className="wide">
      <header className="page-head">
        <span className="eyebrow">Тайлбар · хэмжих заавар</span>
        <h1 className="h1">Үзүүлэлт бүр юу гэсэн үг вэ?</h1>
        <p className="muted">Мэдэхгүй зүйл байвал эндээс уншаарай: юу вэ, яаж хэмжих вэ, хэмжих багаж байхгүй бол яах вэ.</p>
      </header>
      <div className="learn-grid">
        {Object.entries(HELP).map(([k, v]) => (
          <button key={k} type="button" className="learn-card" onClick={() => openHelp(k)}>
            <span className="hc-ic"><Icon name={ICON[k] || "help"} size={22} /></span>
            <b>{v.title}</b>
            <small>{v.intro.slice(0, 95)}{v.intro.length > 95 ? "…" : ""}</small>
            <span className="more">Унших <Icon name="arrow" size={14} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}
