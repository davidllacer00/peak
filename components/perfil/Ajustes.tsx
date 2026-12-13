"use client";

import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { reiniciarDemos } from "@/lib/demo/estado";
import { borrarLocal } from "@/lib/local";
import { supabase } from "@/lib/peak/supabase";
import { Icono, type NombreIcono } from "../iconos";
import { Pantalla } from "../ui/Pantalla";
import { Asistente, Elegir, Interruptor, useCampos } from "./Campos";

function Bloque({ titulo, icono, valor, children }: { titulo: string; icono: NombreIcono; valor?: string; children: React.ReactNode }) {
  return <details className="group rounded-field border border-line bg-card/80">
    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2">
      <Icono nombre={icono} />
      <h2 className="flex-1 text-base">{titulo}</h2>
      {valor && <span className="text-sm text-ink-soft">{valor}</span>}
      <span aria-hidden="true" className="text-ink-soft transition-transform group-open:rotate-90"><Icono nombre="flecha" /></span>
    </summary>
    <div className="space-y-4 border-t border-line p-4">{children}</div>
  </details>;
}

export function Ajustes() {
  const campos = useCampos();
  const [user, setUser] = useState<User | null>(null);
  const [aviso, setAviso] = useState("");
  const v = campos.valor;

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, sesion) => setUser(sesion?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  return <Pantalla area="mipeak" titulo="Ajustes" ancho="max-w-2xl">
    <div className="space-y-2">
      <Bloque titulo="Cuenta" icono="cuenta" valor={user ? "Con sesión" : "Sin entrar"}>
        <p>{user ? <>Dentro como <strong className="[overflow-wrap:anywhere]">{user.email}</strong></> : "No has entrado. Con cuenta se guardan tus viajes, maletas, perfil, favoritas y rutas hechas."}</p>
        <Link href="/perfil" prefetch={false} className="chip">Editar perfil y preferencias</Link>
      </Bloque>
      <Bloque titulo="Notificaciones" icono="campana" valor="No disponibles"><p>PEAK todavía no envía avisos. Cuando lo haga, se activarán aquí.</p></Bloque>
      <Bloque titulo="Unidades" icono="regla" valor={v.unidades === "km" ? "Métrico (km)" : "Millas"}>
        <Elegir titulo="Distancias en" opciones={[["km", "Kilómetros"], ["mi", "Millas"]]} actual={v.unidades} elegir={(u) => u && campos.guardar({ unidades: u })} />
        <p className="text-sm text-ink-soft">Se aplica a fichas, listados, planificador y comparador. Tío Pepe sigue hablando en kilómetros.</p>
      </Bloque>
      <Bloque titulo="Mapa y navegación" icono="mapa">
        <p>Los mapas son de OpenStreetMap y necesitan conexión. La navegación es una demostración; el GPS real está en «Empezar ruta» de cada ficha.</p>
        <Link href="/actividad/navegar" prefetch={false} className="chip">Navegación (demo)</Link>
      </Bloque>
      <Bloque titulo="Mapas sin conexión" icono="descarga" valor="Demo">
        <p>Las descargas sin conexión son una demostración: no se guarda ningún mapa.</p>
        <Link href="/actividad/descargas" prefetch={false} className="chip">Descargas (demo)</Link>
      </Bloque>
      <Bloque titulo="Privacidad y seguridad" icono="escudo">
        <p>Sin cuenta, todo se guarda solo en este navegador. Con cuenta, tu correo, viajes, perfil, favoritas y rutas hechas se guardan en Supabase; las planificaciones y las demos siguen solo aquí. Lo que digas o escribas a Tío Pepe en el chat o por voz se envía a ElevenLabs.</p>
        <button type="button" className="btn btn-outline" onClick={async () => {
          if (!window.confirm("¿Borrar de este navegador tus preferencias, favoritas, rutas hechas, planificaciones y demos? Lo que esté en tu cuenta no se toca.")) return;
          try {
            await reiniciarDemos();
            borrarLocal("peak:preferencias");
            borrarLocal("peak:favoritas");
            borrarLocal("peak:planes");
            borrarLocal("peak:hechas");
            borrarLocal("peak:pendientes");
            borrarLocal("peak:cuenta");
            setAviso("Borrado.");
          } catch {
            setAviso("No se pudieron borrar los archivos de las demos en este navegador.");
          }
        }}>Borrar lo guardado en este navegador</button>
        <p role="status">{aviso}</p>
      </Bloque>
      <Bloque titulo="Tío Pepe" icono="micro"><Asistente valor={v} guardar={campos.guardar} /></Bloque>
      <Bloque titulo="Apariencia" icono="ojo">
        <Interruptor titulo="Menos transparencia" detalle="Paneles blancos opacos en lugar de cristal." activo={v.menosTransparencia} cambiar={(menosTransparencia) => campos.guardar({ menosTransparencia })} />
        <Interruptor titulo="Menos movimiento" detalle="Sin animaciones ni desplazamientos suaves." activo={v.menosMovimiento} cambiar={(menosMovimiento) => campos.guardar({ menosMovimiento })} />
      </Bloque>
      <Bloque titulo="Idioma" icono="mensaje" valor="Español"><p>De momento es el único disponible.</p></Bloque>
      <Bloque titulo="Acerca de PEAK" icono="info">
        <p>Proyecto académico de un máster.</p>
        <div className="flex flex-wrap gap-2"><Link href="/que-es" prefetch={false} className="chip">¿Qué es PEAK?</Link><Link href="/demo" prefetch={false} className="chip">Modo demostración</Link></div>
      </Bloque>
    </div>
    {user ? <button type="button" className="btn btn-outline w-full !text-danger" onClick={() => void supabase?.auth.signOut()}>Cerrar sesión</button>
      : <Link href="/cuenta" prefetch={false} className="btn btn-primary w-full">Entrar o crear cuenta</Link>}
  </Pantalla>;
}
