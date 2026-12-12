import assert from "node:assert/strict";
import { test } from "node:test";
import { segmentos, toLatLon } from "./peak/vivo.ts";

test("convierte las coordenadas en directo a latitud y longitud", () => {
  const p = toLatLon(-31209.49, 4886016.51);
  assert.ok(Math.abs(p.lat - 40.14) < 0.05 && Math.abs(p.lon + 0.28) < 0.01, JSON.stringify(p));
});

test("encuentra los tramos anidados", () => {
  const tramo = { geometry: { coordinates: [[0, 0], [1, 1]] } };
  assert.equal(segmentos([{ ways: [tramo] }, { forward: [{ ways: [tramo] }] }]).length, 2);
});
