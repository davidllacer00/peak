"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AGENT_ID } from "@/lib/peak/site";
import { LogoMark } from "./Logo";
import { OPEN_AGENT_EVENT } from "./TalkButton";

const CHIPS = [
  "¿Qué ruta fácil me recomiendas para este sábado?",
  "¿A qué hora salgo para no mojarme?",
  "Voy en transporte público, ¿qué meto en la mochila?",
  "¿Bota alta o zapatilla para 12 km?",
];

type Status = "idle" | "connecting" | "connected";
type Message = { id: number; me: boolean; text: string };
type Session = { sendUserMessage: (text: string) => void; endSession: () => Promise<void> };

type ClientTools = Record<string, (params: Record<string, unknown>) => Promise<string>>;

export function AgentPanel({ clientTools }: { clientTools?: ClientTools }) {
  const [status, setStatus] = useState<Status>("idle");
  const [textOnly, setTextOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const session = useRef<Session | null>(null);
  const attempt = useRef(0);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLUListElement>(null);

  const add = useCallback((me: boolean, text: string) => {
    const id = nextId.current++;
    setMessages((all) => [...all, { id, me, text }]);
  }, []);

  const stop = useCallback(async () => {
    attempt.current++;
    const active = session.current;
    session.current = null;
    setStatus("idle");
    await active?.endSession().catch(() => undefined);
  }, []);

  /** "text" abre una sesión solo escrita; "voice" pide micrófono. */
  const start = useCallback(async (mode: "voice" | "text", firstMessage?: string) => {
    const mine = ++attempt.current;
    setNotice("");
    setStatus("connecting");
    if (mode === "voice") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        if (mine !== attempt.current) return;
        setStatus("idle");
        setNotice("No tengo acceso al micrófono. No pasa nada: escríbeme aquí abajo.");
        input.current?.focus();
        return;
      }
    }
    try {
      // El SDK se descarga solo cuando alguien quiere hablar: no bloquea la página.
      const { Conversation } = await import("@elevenlabs/client");
      const created = await Conversation.startSession({
        agentId: AGENT_ID,
        textOnly: mode === "text",
        clientTools,
        onMessage: ({ message, source }) => {
          if (mine !== attempt.current) return;
          // Lo escrito ya se pinta al enviarlo; de quien usa la web solo añadimos lo hablado.
          // El agente intercala marcas de entonación para la voz, tipo [warmly]: no se enseñan.
          if (source === "ai") add(false, message.replace(/\[[a-z ]{2,30}\]\s*/gi, ""));
          else if (mode === "voice") add(true, message);
        },
        onDisconnect: () => {
          if (mine !== attempt.current) return;
          session.current = null;
          setStatus("idle");
        },
        onError: () => {
          if (mine === attempt.current) setNotice("Se ha cortado algo. Vuelve a intentarlo.");
        },
      });
      if (mine !== attempt.current) { await created.endSession(); return; }
      session.current = created;
      setTextOnly(mode === "text");
      setStatus("connected");
      if (firstMessage) created.sendUserMessage(firstMessage);
    } catch {
      if (mine !== attempt.current) return;
      setStatus("idle");
      setNotice("No he podido conectar con el agente. Revisa la cobertura e inténtalo otra vez.");
    }
  }, [add, clientTools]);

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || !AGENT_ID || status === "connecting") return;
    add(true, clean);
    setDraft("");
    if (session.current) session.current.sendUserMessage(clean);
    else void start("text", clean);
  };

  useEffect(() => {
    const focus = () => input.current?.focus({ preventScroll: true });
    window.addEventListener(OPEN_AGENT_EVENT, focus);
    return () => window.removeEventListener(OPEN_AGENT_EVENT, focus);
  }, []);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages]);
  useEffect(() => () => { void stop(); }, [stop]);

  const ready = AGENT_ID !== "";
  const statusText = !ready
    ? "Todavía no está conectado"
    : status === "connecting" ? "Conectando…"
    : status === "connected" ? (textOnly ? "Conectado por escrito" : "Te escucho")
    : "Listo cuando quieras";

  return (
    <div className="ticket min-w-0 p-4 text-ink sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <LogoMark className="size-12" />
        <div className="mr-auto">
          <p className="font-title text-xl">Tío Pepe</p>
          <p role="status" className="text-sm text-ink-soft">{statusText}</p>
        </div>
        {status === "idle" ? (
          <button type="button" className="btn bg-tomato text-on-dark" disabled={!ready} onClick={() => void start("voice")}>Hablar con voz</button>
        ) : (
          <button type="button" className="btn bg-card" onClick={() => void stop()}>Colgar</button>
        )}
      </div>

      {!ready && (
        <p className="mt-4 rounded-lg border-2 border-dashed border-ink p-4">
          Tío Pepe está en camino: estamos terminando de prepararlo. En cuanto esté, podrás hablarle o escribirle aquí mismo.
        </p>
      )}
      {notice && <p role="alert" className="mt-4 rounded-lg border-2 border-ink bg-paper-2 p-3">{notice}</p>}

      <ul ref={log} aria-live="polite" aria-label="Conversación" tabIndex={0} className="mt-4 h-56 space-y-3 overflow-y-auto rounded-lg border-2 border-ink/30 p-3">
        {messages.length === 0 && <li className="text-ink-soft">Aquí saldrá la conversación.</li>}
        {messages.map((m) => (
          <li key={m.id} className={`flex ${m.me ? "justify-end" : ""}`}>
            <p className={`max-w-[85%] rounded-2xl px-4 py-2 ${m.me ? "bg-petrol text-on-dark" : "bg-paper-2"}`}>
              <span className="sr-only">{m.me ? "Tú: " : "PEAK: "}</span>{m.text}
            </p>
          </li>
        ))}
      </ul>

      <ul aria-label="Preguntas sugeridas" className="mt-4 flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <li key={chip}>
            <button type="button" disabled={!ready || status === "connecting"} onClick={() => send(chip)}
              className="min-h-11 cursor-pointer rounded-full border-2 border-ink bg-paper px-3 py-1 text-left text-sm hover:bg-mustard hover:text-[#2b2118] disabled:cursor-not-allowed disabled:opacity-60">
              {chip}
            </button>
          </li>
        ))}
      </ul>

      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <label htmlFor="pregunta" className="sr-only">Escribe tu pregunta</label>
        <input id="pregunta" ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe tu pregunta" autoComplete="off"
          className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-ink bg-paper px-4" />
        <button type="submit" className="btn bg-mustard text-[#2b2118]" disabled={!ready || status === "connecting" || !draft.trim()}>Enviar</button>
      </form>
    </div>
  );
}
