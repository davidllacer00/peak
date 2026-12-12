import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chainSegments,
  elevationGain,
  haversine,
  isCircular,
  mideDurationMin,
  movingAverage,
  resample,
  simplify,
  totalDistance,
} from "./geo.ts";

test("haversine: 1° de latitud ≈ 111,2 km", () => {
  const d = haversine({ lat: 39, lon: -0.5 }, { lat: 40, lon: -0.5 });
  assert.ok(Math.abs(d - 111_195) < 100, `d=${d}`);
});

test("elevationGain con histéresis ignora el ruido pequeño", () => {
  const noisy = [100, 102, 99, 101, 100, 103, 100]; // serrucho de ±3 m
  assert.deepEqual(elevationGain(noisy, 5), { up: 0, down: 0 });
  const climb = [100, 110, 120, 115, 130];
  const g = elevationGain(climb, 5);
  assert.equal(g.up, 35);
  assert.equal(g.down, 5);
});

test("movingAverage conserva longitud y suaviza", () => {
  const s = movingAverage([0, 10, 0, 10, 0], 3);
  assert.equal(s.length, 5);
  assert.ok(Math.max(...s) < 10);
});

test("chainSegments encadena segmentos invertidos sin saltos", () => {
  const a = [
    { lat: 39, lon: -0.5 },
    { lat: 39.001, lon: -0.5 },
  ];
  const b = [
    { lat: 39.002, lon: -0.5 },
    { lat: 39.001, lon: -0.5 },
  ]; // invertido respecto a "a"
  const { points, gapsM } = chainSegments([a, b]);
  assert.equal(points.length, 4);
  assert.deepEqual(gapsM, []);
  assert.ok(Math.abs(totalDistance(points) - 222) < 2);
});

test("isCircular", () => {
  const loop = [
    { lat: 39, lon: -0.5 },
    { lat: 39.01, lon: -0.5 },
    { lat: 39.01, lon: -0.49 },
    { lat: 39.0005, lon: -0.5 },
  ];
  assert.equal(isCircular(loop, totalDistance(loop)), true);
  const line = loop.slice(0, 3);
  assert.equal(isCircular(line, totalDistance(line)), false);
});

test("resample mantiene extremos y paso", () => {
  const pts = [
    { lat: 39, lon: -0.5, ele: 100 },
    { lat: 39.009, lon: -0.5, ele: 200 },
  ]; // ~1000 m
  const r = resample(pts, 100);
  assert.ok(r.length >= 11);
  assert.equal(r[0]?.ele, 100);
  assert.ok(Math.abs((r[r.length - 1]?.ele ?? 0) - 200) < 0.01);
});

test("simplify elimina puntos colineales", () => {
  const pts = Array.from({ length: 50 }, (_, i) => ({ lat: 39 + i * 0.0001, lon: -0.5 }));
  assert.equal(simplify(pts, 1).length, 2);
});

test("MIDE: 12 km y 800 m+ / 800 m−", () => {
  // tH = 3 h, tV = 2 + 1,33 = 3,33 h → 3,33 + 1,5 = 4,83 h ≈ 290 min
  assert.equal(mideDurationMin(12, 800, 800), 290);
});
