"use client";

import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { reiniciarDemos } from "@/lib/demo/estado";
import { borrarLocal } from "@/lib/local";
import { supabase } from "@/lib/peak/supabase";
import { Pantalla } from "../ui/Pantalla";
import { Asistente, Elegir, Interruptor, useCampos } from "./Campos";

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <section className="ticket space-y-4 p-5 sm:p-6"><h2 className="text-xl">{titulo}</h2>{children}</section>;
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

  return <Pantalla area="mipeak" titulo="Ajustes" ancho="max-w-3xl">
    <Bloque titulo="Cuenta">
      <p>{user ? <>Dentro como <strong className="[overflow-wrap:anywhere]">{user.email}</strong></> : "No has entrado. Con cuenta se guardan tus viajes y maletas."}</p>
      <div className="flex flex-wrap gap-2">
        {user ? <button type="button" className="btn btn-outline" onClick={() => void supabase?.auth.signOut()}>Cerrar sesión</button>
          : <Link href="/cuenta" className="btn btn-primary">Entrar o crear cuenta</Link>}
        <Link href="/perfil" className="chip">Editar perfil y preferencias</Link>
      </div>
    </Bloque>
    <Bloque titulo="Tío Pepe"><Asistente valor={v} guardar={campos.guardar} /></Bloque>
    <Bloque titulo="Unidades">
      <Elegir titulo="Distancias en" opciones={[["km", "Kilómetros"], ["mi", "Millas"]]} actual={v.unidades} elegir={(u) => u && campos.guardar({ unidades: u })} />
      <p className="text-sm text-ink-soft">Se aplica a fichas, listados, planificador y comparador. Tío Pepe sigue hablando en kilómetros.</p>
    </Bloque>
    <Bloque titulo="Apariencia">
      <Interruptor titulo="Menos transparencia" detalle="Paneles blancos opacos en lugar de cristal." activo={v.menosTransparencia} cambiar={(menosTransparencia) => campos.guardar({ menosTransparencia })} />
      <Interruptor titulo="Menos movimiento" detalle="Sin animaciones ni desplazamientos suaves." activo={v.menosMovimiento} cambiar={(menosMovimiento) => campos.guardar({ menosMovimiento })} />
    </Bloque>
    <Bloque titulo="Idioma"><p>Español. De momento es el único disponible.</p></Bloque>
    <Bloque titulo="Notificaciones"><p>PEAK todavía no envía avisos. Cuando lo haga, se activarán aquí.</p></Bloque>
    <Bloque titulo="Mapas, navegación y sin conexión">
      <p>Los mapas son de OpenStreetMap y necesitan conexión. La navegación y las descargas sin conexión son demostraciones.</p>
      <div className="flex flex-wrap gap-2"><Link href="/actividad/descargas" className="chip">Descargas (demo)</Link><Link href="/demo" className="chip">Modo demostración</Link></div>
    </Bloque>
    <Bloque titulo="Privacidad">
      <p>Preferencias, favoritas, planificaciones y demos se guardan solo en este navegador. Tu correo y tus viajes, en Supabase. Lo que digas o escribas a Tío Pepe en el chat o por voz se envía a ElevenLabs.</p>
      <button type="button" className="btn btn-outline" onClick={() => {
        if (!window.confirm("¿Borrar de este navegador tus preferencias, favoritas, planificaciones y demos? Tu cuenta y tus viajes no se tocan.")) return;
        borrarLocal("peak:preferencias"); borrarLocal("peak:favoritas"); borrarLocal("peak:planes"); reiniciarDemos();
        setAviso("Borrado.");
      }}>Borrar lo guardado en este navegador</button>
      <p role="status">{aviso}</p>
    </Bloque>
    <Bloque titulo="Sobre PEAK"><p>Proyecto académico de un máster.</p><Link href="/que-es" className="chip">¿Qué es PEAK?</Link></Bloque>
  </Pantalla>;
}
