"use client";

export const OPEN_AGENT_EVENT = "peak:abrir-agente";

export function TalkButton() {
  return (
    <a href="#demo" className="btn btn-primary" onClick={() => window.dispatchEvent(new Event(OPEN_AGENT_EVENT))}>
      Habla con el agente
    </a>
  );
}
