import assert from "node:assert/strict";
import { test } from "node:test";
import { toRoute, toRoutes } from "./peak/api.ts";

test("la web entiende el listado de la API", () => {
  const rutas = toRoutes({ ok: true, rutas: [{ id: "a", nombre: "Ruta", distancia_km: 8.2, desnivel_pos_m: 300, dificultad: "muy_dificil", provincia: "Valencia" }] });
  assert.deepEqual(rutas, [{ id: "a", name: "Ruta", km: 8.2, elevationGain: 300, difficulty: "muy_dificil", province: "Valencia" }]);
});

test("la web entiende la ficha y da la vuelta a las coordenadas", () => {
  const ruta = toRoute({
    ok: true,
    ruta: { id: "a", nombre: "Ruta", metricas: { distancia_km: 8.2 }, dificultad: { nivel: "facil" }, ubicacion: {} },
    consejos: [{ texto: "Lleva agua" }],
    track: { type: "LineString", coordinates: [[-0.3, 40.1], [-0.31, 40.2]] },
  });
  assert.deepEqual(ruta.track, [[[40.1, -0.3], [40.2, -0.31]]]);
  assert.deepEqual(ruta.tips, ["Lleva agua"]);
});
