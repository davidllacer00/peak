import assert from "node:assert/strict";
import test from "node:test";
import { ACTIVIDADES } from "./demo/datos";
import { calcularLogros } from "./demo/logros";

test("los logros y récords reflejan las actividades de la demo", () => {
  const progreso = calcularLogros(ACTIVIDADES);

  assert.equal(progreso.total.rutas, ACTIVIDADES.length);
  assert.equal(progreso.racha, 3);
  assert.equal(progreso.rutasSemana, 1);
  assert.equal(progreso.masLarga?.km, Math.max(...ACTIVIDADES.map(({ km }) => km)));
  assert.equal(progreso.mayorSubida?.desnivelM, Math.max(...ACTIVIDADES.map(({ desnivelM }) => desnivelM)));
  assert.equal(progreso.xp, (progreso.nivel - 1) * progreso.xpPorNivel + progreso.xpNivel);
  assert.ok(progreso.insignias.find(({ id }) => id === "subida")?.conseguida);
  assert.equal(progreso.insignias.find(({ id }) => id === "cumbre")?.conseguida, false);
});

test("la racha usa semanas de lunes a domingo y tolera una semana en curso vacía", () => {
  const base = ACTIVIDADES[0];
  assert.ok(base);
  const historial = ["2026-12-13", "2026-12-12", "2026-12-07", "2026-12-06", "2026-12-28"]
    .map((fecha) => ({ ...base, fecha }));

  const enCurso = calcularLogros(historial, "2026-12-14");
  assert.equal(enCurso.rutasSemana, 0);
  assert.equal(enCurso.racha, 2);
  assert.equal(enCurso.total.rutas, 4);
  assert.equal(calcularLogros(historial, "2026-12-21").racha, 0);
});

test("un historial vacío empieza en nivel uno y sin insignias ni récords", () => {
  const progreso = calcularLogros([]);

  assert.equal(progreso.nivel, 1);
  assert.equal(progreso.xpNivel, 0);
  assert.equal(progreso.racha, 0);
  assert.equal(progreso.masLarga, undefined);
  assert.ok(progreso.insignias.every(({ conseguida }) => !conseguida));
});
