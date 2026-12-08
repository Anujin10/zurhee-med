import { useEffect } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";
import ChatPanel from "./ChatPanel.jsx";

export default function ChatFab({ chat, hasContext }) {
  useEffect(() => {
    if (!chat.open) return;
    const k = (e) => e.key === "Escape" && chat.setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [chat.open, chat]);

  return createPortal(
    <div className="chat-layer">
      {chat.open && (
        <div className="chat-popup" role="dialog" aria-label="AI зөвлөх">
          <ChatPanel chat={chat} hasContext={hasContext} variant="widget" onClose={() => chat.setOpen(false)} />
        </div>
      )}
      <button className={`fab ${chat.open ? "open" : ""}`} onClick={() => chat.setOpen(!chat.open)}
        aria-label={chat.open ? "AI зөвлөхийг хаах" : "AI зөвлөхтэй чатлах"} aria-expanded={chat.open}>
        <span className="fab-ic"><Icon name={chat.open ? "x" : "chat"} size={24} /></span>
        {!chat.open && <span className="fab-label">AI-аас асуух</span>}
      </button>
    </div>,
    document.body
  );
}
