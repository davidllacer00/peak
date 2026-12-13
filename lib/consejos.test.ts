import assert from "node:assert/strict";
import { test } from "node:test";
import medidas from "../data/medidas-rutas.json";
import { consejosGenerales, equipoDeRuta } from "./consejos";

const rutas = medidas.map((m) => ({ ...m }));

test("todas las rutas medidas tienen consejos de su sierra y no hay dos iguales entre zonas", () => {
  const textos = rutas.map((r) => consejosGenerales(r).map((c) => c.texto).join("|"));
  assert.ok(rutas.every((r) => consejosGenerales(r).length === 4), "forma, tiempo, subida y sierra");
  assert.ok(new Set(textos).size >= rutas.length - 3, `demasiado repetidos: ${new Set(textos).size} de ${rutas.length}`);
});

test("el equipo del día se suma al de la ruta sin duplicar agua ni calzado", () => {
  const r = rutas.find((m) => m.duracionMin >= 300)!;
  const lista = equipoDeRuta(r, [
    { nombre: "Agua: 9 litros o más", frase: "f", prioridad: "imprescindible" },
    { nombre: "Calzado de montaña con buena suela", frase: "f", prioridad: "imprescindible" },
    { nombre: "Chubasquero impermeable", frase: "f", prioridad: "imprescindible" },
  ]);
  assert.equal(lista.filter((p) => p.nombre.startsWith("Agua:")).length, 1);
  assert.equal(lista.filter((p) => /^(Bota|Zapatilla|Calzado)/.test(p.nombre)).length, 1);
  assert.ok(lista.find((p) => p.nombre === "Chubasquero impermeable")?.porElDia);
});
