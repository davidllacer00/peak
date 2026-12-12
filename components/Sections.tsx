/** Secciones estáticas de la landing. */

const ROAD_SIGN = [
  ["Qué ponerte", "ni idea"],
  ["A qué hora salir", "tú verás"],
  ["Qué vas a encontrar", "sorpresa"],
] as const;

export function Problem() {
  return (
    <section aria-labelledby="problema" className="on-dark bg-petrol text-on-dark">
      <div className="reveal mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div>
          <p className="font-hand text-3xl text-mustard">El problema</p>
          <h2 id="problema" className="mt-1 text-4xl sm:text-5xl">El track te dice por dónde. Lo demás, te apañas.</h2>
          <p className="mt-5 text-lg">
            Wikiloc te da la línea en el mapa. Pero nadie te avisa de que arriba sopla como en enero, de que el bus de vuelta pasa pronto o de que esas zapatillas blancas no van a volver blancas.
          </p>
        </div>
        <div className="rotate-1">
          <dl className="rounded-xl border-4 border-[#2b2118] bg-mustard p-5 font-bold text-[#2b2118] shadow-[6px_6px_0_#2b2118]">
            {ROAD_SIGN.map(([what, answer]) => (
              <div key={what} className="flex justify-between gap-4 border-b-2 border-[#2b2118]/30 py-3 text-lg last:border-0">
                <dt>{what}</dt>
                <dd className="text-right">{answer}</dd>
              </div>
            ))}
          </dl>
          <div aria-hidden="true" className="mx-auto flex w-2/3 justify-between">
            <span className="h-12 w-3 bg-[#2b2118]" /><span className="h-12 w-3 bg-[#2b2118]" />
          </div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Cuéntale tu plan", "Una ruta concreta o un «quiero algo de 10 km que no me mate». Hablando o escribiendo."],
  ["Mira todo por ti", "La ruta, el tiempo, las horas de luz y tu situación: cómo vas y qué mochila llevas."],
  ["Te aconseja claro", "Como alguien que ya la ha hecho: qué día, a qué hora, qué llevar y por qué."],
] as const;

export function HowItWorks() {
  return (
    <section id="como" aria-labelledby="como-titulo" className="mx-auto max-w-6xl px-4 py-16">
      <p className="font-hand text-3xl text-clay">Cómo funciona</p>
      <h2 id="como-titulo" className="mb-10 mt-1 text-4xl sm:text-5xl">Tres pasos y para arriba</h2>
      <ol className="grid gap-6 md:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="ticket reveal p-6">
            <span aria-hidden="true" className="font-poster text-6xl text-tomato">{i + 1}</span>
            <h3 className="mt-2 text-2xl">{title}</h3>
            <p className="mt-2 text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const CHAT = [
  { me: true, text: "El sábado quiero hacer una de 12 km. ¿Cómo lo ves?" },
  { me: false, text: "Verlo lo veo, pero madruga. Por la tarde se tuerce el cielo, así que sal a las 8 y a mediodía estás abajo con el bocadillo. Chubasquero a la mochila igual, que si te pilla bajas calado y el resfriado no te lo quita nadie." },
  { me: true, text: "Voy en coche y tengo una mochila de 20 litros." },
  { me: false, text: "De sobra. Agua, algo de comer, cortavientos y crema. Y deja en el maletero una camiseta seca y calcetines: volver sudado con la ventanilla bajada es de novatos." },
  { me: true, text: "¿Y si al final voy en tren?" },
  { me: false, text: "Entonces la muda va contigo, así que aprieta bien la mochila. Y mira el horario del último tren antes de salir, que correr cuesta abajo con prisas es como se tuercen los tobillos." },
];

export function ChatExample() {
  return (
    <section aria-labelledby="ejemplo" className="bg-paper-2">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="font-hand text-3xl text-clay">Así habla</p>
        <h2 id="ejemplo" className="mt-1 text-4xl sm:text-5xl">Consejos, no porcentajes</h2>
        <p className="mb-8 mt-3 text-sm text-ink-soft">Conversación de ejemplo, escrita para enseñar el tono. No es un parte del tiempo real.</p>
        <ul className="space-y-4">
          {CHAT.map((m) => (
            <li key={m.text} className={`reveal flex ${m.me ? "justify-end" : "justify-start"}`}>
              <p className={`max-w-[85%] rounded-2xl border-2 border-ink p-4 ${m.me ? "rounded-br-none bg-petrol text-on-dark" : "rounded-bl-none bg-card"}`}>
                <span className="sr-only">{m.me ? "Tú: " : "PEAK: "}</span>
                {m.text}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const FEATURES = [
  ["Tiempo hora a hora", "Lluvia, viento, sol, temperatura y luz, traducidos a «sal a esta hora».", "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"],
  ["Qué llevar", "Calzado alto o bajo, capas y crema, según la ruta, el clima, el transporte y tus litros.", "M8 7V6a4 4 0 0 1 8 0v1M6 11a6 6 0 0 1 12 0v10H6V11Zm3 3h6v4H9v-4Z"],
  ["Consejos de la comunidad", "Los trucos de quien ha pisado el terreno, guardados para el siguiente.", "M4 5h16v11H10l-5 4v-4H4V5Zm4 4h8m-8 3h5"],
  ["Rutas a tu medida", "Kilómetros, dificultad, desnivel y terreno: tú pides y él propone.", "M3 20 10 7l4 7 2-3 5 9H3Zm7-13V3l4 1.500-4 1.500"],
] as const;

export function Features() {
  return (
    <section aria-labelledby="incluye" className="mx-auto max-w-6xl px-4 py-16">
      <p className="font-hand text-3xl text-clay">Qué incluye</p>
      <h2 id="incluye" className="mb-10 mt-1 text-4xl sm:text-5xl">Todo lo que te diría antes de salir</h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([title, text, d]) => (
          <li key={title} className="ticket reveal p-6">
            <svg viewBox="0 0 24 24" className="size-12 text-petrol" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
            <h3 className="mt-4 text-xl">{title}</h3>
            <p className="mt-2 text-ink-soft">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Roadmap() {
  return (
    <section aria-labelledby="pronto" className="bg-mustard text-[#2b2118]">
      <div className="reveal mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="stamp inline-block px-4 py-1 text-sm font-bold">Próximamente · en la hoja de ruta</p>
          <h2 id="pronto" className="mt-4 text-3xl sm:text-4xl">«Este sábado podéis salir todos»</h2>
          <p className="mt-3 text-lg">Disponibilidad del grupo y alertas, para que quedar deje de costar tres semanas de mensajes. Todavía no está hecho.</p>
        </div>
        <p aria-hidden="true" className="font-poster text-7xl">SÁB</p>
      </div>
    </section>
  );
}
