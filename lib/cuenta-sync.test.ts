/** La copia a la cuenta, con un navegador y una base de datos de mentira: nada sale a la red. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";

const datos = new Map<string, string>();
const almacen = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) };
const ventana = Object.assign(new EventTarget(), {
  localStorage: new Proxy(almacen, { ownKeys: () => [...datos.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }),
});
Object.assign(globalThis, { window: ventana });

type Fila = Record<string, unknown>;
let tablas: Record<"perfiles" | "favoritas" | "rutas_hechas", Fila[]>;
let quien = "ana";
let sinRed = false;

/** Imita solo lo que usa la copia, incluido que cada cual ve sus filas. */
const db = {
  from(tabla: keyof typeof tablas) {
    const clave = (f: Fila) => tabla === "perfiles" ? f.user_id : tabla === "favoritas" ? `${f.user_id}/${f.route_id}` : f.id;
    const mias = () => tablas[tabla].filter((f) => f.user_id === quien);
    const responder = <T>(data: T) => Promise.resolve(sinRed ? { data: null, error: new Error("sin red") } : { data, error: null });
    return {
      select: () => ({ maybeSingle: () => responder(mias()[0] ?? null), order: () => responder(mias()) }),
      upsert(nuevas: Fila | Fila[], opciones?: { ignoreDuplicates?: boolean }) {
        if (!sinRed) for (const nueva of [nuevas].flat()) {
          assert.equal(nueva.user_id, quien, "no se escribe con la cuenta de otra persona");
          const i = tablas[tabla].findIndex((f) => clave(f) === clave(nueva));
          if (i < 0) tablas[tabla].push({ ...nueva });
          else if (!opciones?.ignoreDuplicates) tablas[tabla][i] = { ...tablas[tabla][i], ...nueva };
        }
        return responder(null);
      },
      delete() {
        const filtros: [string, unknown][] = [];
        const consulta = {
          eq(columna: string, valor: unknown) { filtros.push([columna, valor]); return consulta; },
          then(seguir: (r: unknown) => unknown) {
            if (!sinRed) tablas[tabla] = tablas[tabla].filter((f) => f.user_id !== quien || !filtros.every(([c, v]) => f[c] === v));
            return responder(null).then(seguir);
          },
        };
        return consulta;
      },
    };
  },
} as unknown as SupabaseClient;

beforeEach(() => { datos.clear(); tablas = { perfiles: [], favoritas: [], rutas_hechas: [] }; quien = "ana"; sinRed = false; });

async function cargar() {
  return {
    ...await import("./peak/cuenta"), ...await import("./peak/favoritas"), ...await import("./hechas"),
  };
}
const rutas = () => tablas.favoritas.filter((f) => f.user_id === quien).map((f) => f.route_id).sort();

test("al entrar por primera vez se suma lo del navegador a la cuenta", async () => {
  const { sincronizar, cambiarFavorita, marcarHecha, favoritasGuardadas, leerHechas } = await cargar();
  tablas.favoritas.push({ user_id: "ana", route_id: "de-la-cuenta" });
  cambiarFavorita("del-navegador");
  marcarHecha({ ruta: "r1", nombre: "Ruta", zona: "", km: 5, desnivelM: 100 });
  await sincronizar(db, "ana", true);
  assert.deepEqual(rutas(), ["de-la-cuenta", "del-navegador"]);
  assert.deepEqual([...favoritasGuardadas()].sort(), ["de-la-cuenta", "del-navegador"]);
  assert.equal(tablas.rutas_hechas.length, 1);
  assert.equal(leerHechas().length, 1);
});

test("quitar sin conexión se envía más tarde y no resucita", async () => {
  const { sincronizar, cambiarFavorita, favoritasGuardadas, marcarHecha, quitarHecha, leerHechas } = await cargar();
  cambiarFavorita("a");
  marcarHecha({ ruta: "r1", nombre: "Ruta", zona: "", km: 5, desnivelM: 100 });
  await sincronizar(db, "ana", true);
  cambiarFavorita("a");
  quitarHecha(leerHechas()[0]!.id);
  sinRed = true;
  await assert.rejects(sincronizar(db, "ana", false));
  assert.deepEqual(rutas(), ["a"]);
  sinRed = false;
  await sincronizar(db, "ana", true);
  assert.deepEqual(rutas(), []);
  assert.equal(tablas.rutas_hechas.length, 0);
  assert.equal(favoritasGuardadas().includes("a"), false);
});

test("otra persona en el mismo navegador no hereda nada", async () => {
  const { sincronizar, cambiarFavorita, favoritasGuardadas } = await cargar();
  if (!favoritasGuardadas().includes("de-ana")) cambiarFavorita("de-ana");
  await sincronizar(db, "ana", true);
  quien = "luis";
  await sincronizar(db, "luis", true);
  assert.deepEqual(rutas(), []);
  assert.deepEqual([...favoritasGuardadas()], []);
});
