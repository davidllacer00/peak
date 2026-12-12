import { AgentPanel } from "./AgentPanel";

export function DemoSection() {
  return (
    <section id="demo" aria-labelledby="demo-titulo" className="on-dark bg-pine text-on-dark">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="font-hand text-3xl text-mustard">Demo en vivo</p>
          <h2 id="demo-titulo" className="mt-1 text-4xl sm:text-5xl">Pregúntale lo que quieras</h2>
          <p className="mt-4 text-lg">Con la voz o escribiendo. Pulsa una pregunta de ejemplo si no sabes por dónde empezar.</p>
          <p className="mt-6 rounded-lg border-2 border-dashed border-on-dark/70 p-4 text-sm">
            <strong>Aviso de privacidad:</strong> lo que digas o escribas se envía a ElevenLabs, que lo procesa para responderte y puede guardar la conversación. No compartas datos personales. El micrófono solo se activa si pulsas «Hablar con voz».
          </p>
        </div>
        <AgentPanel />
      </div>
    </section>
  );
}
