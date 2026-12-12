import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGO } from "./catalogo";
import { asequible, filtrar, recomendar, SIN_FILTROS } from "./para-ti";

const nada = { nivel: "" as const, zonas: [], tipos: [] };

test("sin preferencias: rutas asequibles, cada una de una sierra", () => {
  const { personal, lista } = recomendar(CATALOGO, nada);
  assert.equal(personal, false);
  assert.equal(lista.length, 4);
  assert.ok(lista.every(({ ruta }) => asequible(ruta)));
  assert.equal(new Set(lista.map(({ ruta }) => ruta.zona)).size, 4);
});

test("con ritmo: encajan, no son las más cortas y se reparten por sierras", () => {
  const { lista } = recomendar(CATALOGO, { ...nada, nivel: "normal" });
  assert.ok(lista.every(({ ruta, motivos }) => ruta.km >= 8 && ruta.km <= 16 && motivos.includes("Encaja en tu ritmo normal")));
  assert.ok(Math.abs(lista[0]!.ruta.km - 12) < 2);
  const porZona = lista.map(({ ruta }) => ruta.zona);
  assert.ok(porZona.every((z) => porZona.filter((x) => x === z).length <= 2));
});

test("si una ruta no encaja, se dice por qué", () => {
  const { lista } = recomendar(CATALOGO.filter((r) => r.zona === "Alto Palancia"), { ...nada, nivel: "tranquilo", zonas: ["Alto Palancia"] });
  const palancia = lista.find(({ ruta }) => ruta.zona === "Alto Palancia")!;
  assert.ok(palancia.motivos.includes("Zona que te tira"));
  assert.ok(palancia.motivos.includes("Más larga de lo que sueles"));
});

test("los filtros de la portada acotan y no dejan fuera rutas largas si se piden", () => {
  const largas = filtrar(CATALOGO, { ...SIN_FILTROS, distancia: "larga", tipo: "circular" });
  assert.ok(largas.length > 0 && largas.every((r) => r.km > 15 && r.circular));
  assert.ok(recomendar(largas, nada, 6, true).lista.length > 0);
  assert.ok(filtrar(CATALOGO, { ...SIN_FILTROS, ritmo: "tranquilo", desnivel: "poco" }).every((r) => r.km <= 10 && r.desnivelM <= 300));
  assert.equal(filtrar(CATALOGO, SIN_FILTROS).length, CATALOGO.length);
});
