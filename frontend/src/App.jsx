import { useCallback, useEffect, useRef, useState } from "react";
import Nav from "./components/Nav.jsx";
import AuthModal from "./components/AuthModal.jsx";
import HelpDrawer from "./components/HelpDrawer.jsx";
import ChatFab from "./components/ChatFab.jsx";
import Home from "./pages/Home.jsx";
import Check from "./pages/Check.jsx";
import Result from "./pages/Result.jsx";
import Me from "./pages/Me.jsx";
import Advisor from "./pages/Advisor.jsx";
import About from "./pages/About.jsx";
import Learn from "./pages/Learn.jsx";
import * as auth from "./auth.js";
import { useAuth, useChat } from "./hooks.js";
import { contextFromInput, store } from "./lib.js";

const getRoute = () => {
  const r = location.hash.replace(/^#/, "").split("?")[0] || "/";
  return r === "/assess" ? "/check" : r;
};

export default function App() {
  const [route, setRoute] = useState(getRoute());
  const [result, setResult] = useState(() => store.get("zm_result"));
  const [fromHistory, setFromHistory] = useState(false);
  const [authModal, setAuthModal] = useState(null); // {mode, after}
  const [help, setHelp] = useState(null);
  const a = useAuth();

  const resultRef = useRef(result);
  resultRef.current = result;
  const getCtx = useCallback(() => (resultRef.current ? contextFromInput(resultRef.current.input) : ""), []);
  const chat = useChat(getCtx);

  useEffect(() => { auth.init(); }, []);
  useEffect(() => {
    const on = () => { setRoute(getRoute()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const showResult = (r, hist = false) => { setResult(r); store.set("zm_result", r); setFromHistory(hist); location.hash = "#/result"; };
  const openAuth = (mode = "login", after) => setAuthModal({ mode, after });
  const afterRef = useRef(null);

  let page;
  if (route === "/check") page = <Check onResult={(r) => showResult(r, false)} openHelp={setHelp} />;
  else if (route === "/result") page = <Result result={result} user={a.user} onLogin={openAuth} chat={chat} fromHistory={fromHistory} key={result ? JSON.stringify(result.input) : "x"} />;
  else if (route === "/me") page = <Me user={a.ready ? a.user : undefined} onLogin={openAuth} onOpen={(r) => showResult(r, true)} />;
  else if (route === "/advisor") page = <Advisor chat={chat} hasContext={!!result} />;
  else if (route === "/learn") page = <Learn openHelp={setHelp} />;
  else if (route === "/about") page = <About />;
  else page = <Home chat={chat} />;

  return (
    <div className="app">
      <Nav route={route} auth={a} onLogin={openAuth} onLogout={() => { auth.signOut(); if (route === "/me") location.hash = "#/"; }} />
      <main className="page" key={route}>{page}</main>
      <footer className="foot">© 2026 Зүрхээ мэд · AI Changemakers Capstone · Team 7</footer>

      {route !== "/advisor" && <ChatFab chat={chat} hasContext={!!result} />}
      <HelpDrawer topic={help} onClose={() => setHelp(null)} onAsk={(q) => chat.openWith(q)} onSwitch={setHelp} />
      {authModal && (
        <AuthModal mode={authModal.mode} setMode={(m) => setAuthModal({ ...authModal, mode: m })}
          onClose={() => setAuthModal(null)}
          onDone={() => { const f = authModal.after; afterRef.current = f; if (f) setTimeout(f, 50); }} />
      )}
    </div>
  );
}
