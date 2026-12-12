import { test } from "node:test";
import assert from "node:assert/strict";
import { incorporarLectura, inicioSeguimiento, prepararRecorrido, proyectar, ritmo, type Lectura } from "./peak/seguimiento";

const recorrido = prepararRecorrido([[[0, 0], [0, 0.01]]], 1.11, false, false);
const lectura = (lon: number, timestamp: number, accuracy = 10, lat = 0): Lectura => ({ lat, lon, timestamp, accuracy });

test("acumula la distancia y calcula ritmo, velocidad, falta y subida del perfil", () => {
  const perfil = [[0, 100], [0.25, 200], [0.5, 120], [1.11, 120]] as const;
  const primero = incorporarLectura(inicioSeguimiento, lectura(0, 1000), recorrido, perfil);
  const segundo = incorporarLectura(primero, lectura(0.005, 301000), recorrido, perfil);
  assert.ok(Math.abs(segundo.metros - 556) < 1);
  assert.ok(Math.abs(segundo.velocidad! - 6.67) < 0.02);
  assert.ok(Math.abs(ritmo(segundo.metros, 300)! - 9) < 0.01);
  assert.equal(ritmo(0, 300), undefined);
  assert.ok(Math.abs(segundo.progreso!.faltaKm - 0.555) < 0.0001);
  assert.equal(segundo.subidaM, 100);
});

test("descarta lecturas imprecisas, cambios menores de cinco metros y lecturas antiguas", () => {
  const inicio = incorporarLectura(inicioSeguimiento, lectura(0, 2000, 50), recorrido);
  assert.equal(incorporarLectura(inicio, lectura(0.001, 3000, 51), recorrido), inicio);
  assert.equal(incorporarLectura(inicio, lectura(0.00003, 3000), recorrido), inicio);
  assert.equal(incorporarLectura(inicio, lectura(0.001, 1000), recorrido), inicio);
});

test("detecta desvíos de más de cien metros y no cuenta la distancia de la pausa", () => {
  const inicio = incorporarLectura(inicioSeguimiento, lectura(0, 1000), recorrido);
  const desvio = incorporarLectura(inicio, lectura(0.003, 4000, 10, 0.001), recorrido);
  assert.ok(desvio.progreso!.separacionM > 100);
  const regreso = incorporarLectura(desvio, lectura(0.006, 9000), recorrido, undefined, true);
  assert.equal(regreso.metros, desvio.metros);
  assert.equal(regreso.velocidad, undefined);
  assert.ok(regreso.progreso!.separacionM < 1);
});

test("proyecta el inicio, el punto de giro y la vuelta en una ida y vuelta", () => {
  const doble = prepararRecorrido([[[0, 0], [0, 0.01]]], 2.22, true, true);
  let estado = inicioSeguimiento;
  for (const [i, lon] of [0, 0.005, 0.01, 0.005, 0].entries()) {
    estado = incorporarLectura(estado, lectura(lon, (i + 1) * 1000), doble);
    assert.ok(Math.abs(estado.progreso!.km - i * 0.555) < 0.001);
  }
  assert.equal(proyectar(prepararRecorrido([], 0, false, false), { lat: 0, lon: 0 }), undefined);
});
