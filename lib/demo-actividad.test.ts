import assert from "node:assert/strict";
import test from "node:test";
import { agruparDistancia, filtrarActividades, proximoGiro, puntoEn, subidaHasta } from "./demo/actividad";
import { ACTIVIDADES, HOY_DEMO, totales } from "./demo/datos";
import { prepararRecorrido } from "./peak/seguimiento";

test("los periodos de calendario y sus barras suman las mismas distancias", () => {
  const ejemplo = ACTIVIDADES[0]!;
  const lista = [
    { ...ejemplo, fecha: "2025-12-31", km: 1 },
    { ...ejemplo, fecha: "2026-11-30", km: 2 },
    { ...ejemplo, fecha: "2026-12-01", km: 3 },
    { ...ejemplo, fecha: "2026-12-06", km: 4 },
    { ...ejemplo, fecha: HOY_DEMO, km: 5 },
    { ...ejemplo, fecha: "2026-12-13", km: 6 },
  ];

  for (const [periodo, esperado, barras] of [
    ["Semana", 5, 6], ["Mes", 12, 2], ["Año", 14, 12], ["Todo", 15, 2],
  ] as const) {
    const filtrada = filtrarActividades(lista, periodo);
    const grupos = agruparDistancia(filtrada, periodo);
    assert.equal(filtrada[0]?.fecha, HOY_DEMO);
    assert.equal(totales(filtrada).km, esperado);
    assert.equal(grupos.length, barras);
    assert.equal(grupos.reduce((total, grupo) => total + grupo.valor, 0), esperado);
  }
  assert.deepEqual(agruparDistancia(filtrarActividades(lista, "Mes"), "Mes"), [
    { etiqueta: "1", valor: 7 }, { etiqueta: "7", valor: 5 },
  ]);
});

test("la posición se interpola por distancia y vuelve al inicio en una ida y vuelta", () => {
  const ruta = prepararRecorrido([[[0, 0], [0, 0.002]]], 0, true, false);
  assert.deepEqual(puntoEn(ruta, -1), { lat: 0, lon: 0 });
  assert.deepEqual(puntoEn(ruta, ruta.metros / 4), { lat: 0, lon: 0.001 });
  assert.deepEqual(puntoEn(ruta, ruta.metros / 2), { lat: 0, lon: 0.002 });
  assert.deepEqual(puntoEn(ruta, ruta.metros + 1), { lat: 0, lon: 0 });
});

test("la indicación detecta un giro a la derecha y desaparece al pasarlo", () => {
  const ruta = prepararRecorrido([[[0, 0], [0.001, 0], [0.001, 0.002]]], 0, false, false);
  assert.equal(proximoGiro(ruta, 0)?.lado, "derecha");
  assert.equal(proximoGiro(ruta, 150), undefined);
});

test("la subida acumulada interpola y suma únicamente las rampas ascendentes", () => {
  const perfil = [[0, 600], [1, 650], [2, 550], [3, 750]] as const;
  assert.equal(subidaHasta(perfil, 0), 0);
  assert.equal(subidaHasta(perfil, 2.5), 150);
  assert.equal(subidaHasta(perfil, 10), 250);
});
