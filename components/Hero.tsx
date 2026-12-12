import Link from "next/link";
import { PosterScene, Topo } from "./art";

export function Hero() {
  return (
    <section id="inicio" className="relative overflow-hidden">
      <Topo className="pointer-events-none absolute -right-24 -top-24 size-[34rem] text-accent opacity-10" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.15fr_.85fr] md:py-20">
        <div>
          <p className="badge mb-5 inline-block px-4 py-1 text-sm font-bold text-accent">Senderismo en la Comunitat Valenciana</p>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl">
            El monte, con alguien que <span className="text-brand">ya ha estado allí</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-soft">
            Cuéntale tu plan por la Comunitat Valenciana. PEAK mira la ruta, el tiempo y cómo vas, y te dice cuándo salir y qué meter en la mochila.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/" className="btn btn-primary">Que me recomiende una ruta</Link>
            <Link href="/rutas" className="btn btn-outline">Ver rutas</Link>
          </div>
          <figure className="mt-10 max-w-md">
            <blockquote className="ticket rounded-bl-md p-4">
              «Ojo, que hacia las 2 se pone feo por esa zona. Echa el chubasquero, que luego bajas mojado, te enfrías en el coche y te comes tres días de resfriado.»
            </blockquote>
            <figcaption className="mt-3 font-semibold text-accent">— Tío Pepe, el que se las sabe todas (ejemplo)</figcaption>
          </figure>
        </div>
        <div className="ticket mx-auto w-full max-w-sm overflow-hidden p-3 [&_svg]:rounded-field">
          <PosterScene />
          <p className="pt-3 pb-1 text-center text-lg font-bold tracking-tight">Llega a tu PEAK</p>
        </div>
      </div>
    </section>
  );
}
