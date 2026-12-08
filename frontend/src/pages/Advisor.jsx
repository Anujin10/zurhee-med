import ChatPanel from "../components/ChatPanel.jsx";
import Disclaimer from "../components/Disclaimer.jsx";

export default function Advisor({ chat, hasContext }) {
  return (
    <div className="chat-wrap">
      <header className="page-head tight">
        <span className="eyebrow">AI зөвлөх · Gemini + RAG</span>
        <h1 className="h1">Зүрх судасны талаар асуугаарай</h1>
      </header>
      <section className="card chatcard"><ChatPanel chat={chat} hasContext={hasContext} variant="page" /></section>
      <Disclaimer compact />
    </div>
  );
}
