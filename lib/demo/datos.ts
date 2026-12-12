/**
 * DATOS DE EJEMPLO para las demos. Personas, actividades y mensajes son inventados.
 * Las rutas son reales (nombre y medidas de data/medidas-rutas.json). Nada de esto se guarda en la base de datos.
 * Para pasar a real: sustituir estas funciones por un servicio con la misma forma.
 */
import medidas from "../../data/medidas-rutas.json";

export interface RutaDemo { id: string; nombre: string; zona: string; km: number; desnivelM: number; duracionMin: number; }

export const RUTAS_DEMO: RutaDemo[] = medidas
  .filter((m) => m.km >= 5 && m.km <= 20)
  .slice(0, 12)
  .map(({ id, nombre, zona, km, desnivelM, duracionMin }) => ({ id, nombre, zona, km, desnivelM, duracionMin }));

export interface Actividad { id: string; fecha: string; ruta: RutaDemo; km: number; desnivelM: number; minutos: number; }

/** Día de referencia fijo: la demo se ve igual siempre. */
export const HOY_DEMO = "2026-12-12";
const haceDias = (n: number) => new Date(Date.parse(`${HOY_DEMO}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const DIAS = [3, 9, 16, 30, 44, 58, 73, 95, 121, 150, 186, 214, 250, 291, 330];

export const ACTIVIDADES: Actividad[] = DIAS.map((dias, i) => {
  const ruta = RUTAS_DEMO[i % RUTAS_DEMO.length]!;
  return { id: `act-${i + 1}`, fecha: haceDias(dias), ruta, km: ruta.km, desnivelM: ruta.desnivelM, minutos: Math.round(ruta.duracionMin * (0.95 + (i % 4) * 0.05)) };
});

export const totales = (lista: Actividad[]) => lista.reduce(
  (t, a) => ({ rutas: t.rutas + 1, km: t.km + a.km, desnivelM: t.desnivelM + a.desnivelM, minutos: t.minutos + a.minutos }),
  { rutas: 0, km: 0, desnivelM: 0, minutos: 0 },
);

export interface Persona { id: string; nombre: string; lema: string; color: string; rutas: number; km: number; zona: string; }
export const PERSONAS: Persona[] = [
  { id: "marta", nombre: "Marta Ferrer", lema: "Cumbres al amanecer", color: "#006241", rutas: 42, km: 512, zona: "Penyagolosa" },
  { id: "jordi", nombre: "Jordi Pla", lema: "Despacio y con bocadillo", color: "#4a5aa8", rutas: 27, km: 298, zona: "Serra Calderona" },
  { id: "lucia", nombre: "Lucía Soler", lema: "Si hay poza, paro", color: "#8a6d2f", rutas: 35, km: 341, zona: "Alto Palancia" },
  { id: "andreu", nombre: "Andreu Vidal", lema: "Con perro a todas partes", color: "#10261e", rutas: 19, km: 204, zona: "Serra d'Espadà" },
  { id: "nuria", nombre: "Nuria Campos", lema: "Fotos antes que ritmo", color: "#7a3f6b", rutas: 23, km: 230, zona: "Serra de Mariola" },
];
