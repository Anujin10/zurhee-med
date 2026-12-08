import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";

export const LINKS = [
  { to: "/", label: "Нүүр", icon: "home" },
  { to: "/check", label: "Эрсдэл шалгах", short: "Шалгах", icon: "pulse" },
  { to: "/learn", label: "Тайлбар", icon: "help" },
  { to: "/advisor", label: "AI зөвлөх", icon: "chat" },
  { to: "/about", label: "Төслийн тухай", short: "Тухай", icon: "info" },
];
const TABS = [
  { to: "/", label: "Нүүр", icon: "home" },
  { to: "/check", label: "Шалгах", icon: "pulse" },
  { to: "/me", label: "Миний", icon: "user" },
  { to: "/about", label: "Тухай", icon: "info" },
];

const isOn = (route, to) => (to === "/" ? route === "/" : route === to || (to === "/check" && route === "/result"));

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div className="usermenu" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        <span>{user.email[0].toUpperCase()}</span>
        <em>{user.email.split("@")[0]}</em>
      </button>
      {open && (
        <div className="menu" role="menu">
          <small>{user.email}</small>
          <a href="#/me" role="menuitem" onClick={() => setOpen(false)}><Icon name="calendar" size={16} /> Миний түүх</a>
          <button role="menuitem" onClick={() => { setOpen(false); onLogout(); }}><Icon name="logout" size={16} /> Гарах</button>
        </div>
      )}
    </div>
  );
}

export default function Nav({ route, auth, onLogin, onLogout }) {
  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand" aria-label="Зүрхээ мэд — нүүр">
          <span className="brand-mark"><Icon name="heart" size={20} /></span>
          <span className="brand-name">Зүрхээ мэд</span>
        </a>
        <nav className="topnav" aria-label="Үндсэн цэс">
          {LINKS.map((l) => <a key={l.to} href={`#${l.to}`} className={isOn(route, l.to) ? "on" : ""}>{l.label}</a>)}
        </nav>
        <a className="sos" href="tel:103" aria-label="Яаралтай тусламж 103"><Icon name="phone" size={16} /><span>Яаралтай: 103</span></a>
        {auth.ready && (auth.user
          ? <UserMenu user={auth.user} onLogout={onLogout} />
          : <button className="btn dark sm" onClick={() => onLogin("login")}>Нэвтрэх</button>)}
      </header>
      <nav className="tabbar" aria-label="Гар утасны цэс">
        {TABS.map((l) => (
          <a key={l.to} href={`#${l.to}`} className={isOn(route, l.to) || (l.to === "/me" && route === "/me") ? "on" : ""}>
            <Icon name={l.icon} size={21} /><span>{l.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
