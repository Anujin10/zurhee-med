import { useCallback, useEffect, useRef, useState } from "react";
import * as auth from "./auth.js";
import { advice } from "./api.js";

export function useAuth() {
  const [s, setS] = useState(auth.getState());
  useEffect(() => auth.subscribe(setS), []);
  return s;
}

// Нэг чат: цонхны жижиг хувилбар болон бүтэн хуудас хоёрт ижил харагдана
export function useChat(getContext) {
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [useCtx, setUseCtx] = useState(false);
  const ref = useRef({ busy: false, useCtx: false });
  ref.current.useCtx = useCtx;

  const ask = useCallback(async (text) => {
    const question = (text || "").trim();
    if (!question || ref.current.busy) return;
    ref.current.busy = true;
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setBusy(true);
    try {
      const ctx = ref.current.useCtx ? getContext() : undefined;
      const r = await advice(question, ctx);
      setMsgs((m) => [...m, { role: "ai", ...r }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "ai", error: true, answer: e.message, sources: [], mode: "no_info" }]);
    } finally {
      ref.current.busy = false;
      setBusy(false);
    }
  }, [getContext]);

  const openWith = useCallback((q) => { setOpen(true); if (q) ask(q); }, [ask]);
  return { msgs, busy, open, setOpen, ask, openWith, useCtx, setUseCtx, clear: () => setMsgs([]) };
}
