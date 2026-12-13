import assert from "node:assert/strict";
import { test } from "node:test";
import { hoy, sumar } from "./hechas";
import { aFila, aHecha, aPreferencias, filaHecha } from "./peak/filas";
import { SIN_PREFERENCIAS } from "./preferencias";

test("el perfil va y vuelve de la base de datos sin cambiar", () => {
  const perfil = { ...SIN_PREFERENCIAS, completado: true, nombre: "Ana", avatar: 2, nivel: "normal" as const, zonas: ["Calderona"], unidades: "mi" as const };
  assert.deepEqual(aPreferencias(aFila(perfil)), perfil);
});

test("los valores que la base de datos rechazaría se filtran", () => {
  const fila = aFila({ ...SIN_PREFERENCIAS, nombre: "a".repeat(60), avatar: 99, nivel: "turbo" as never });
  assert.equal(fila.nombre.length, 40);
  assert.equal(fila.avatar, 0);
  assert.equal(fila.nivel, "");
});

test("una ruta hecha va y vuelve, redondeada", () => {
  const hecha = { id: "a", ruta: "osm-1", fecha: "2026-12-13", nombre: "Ruta", zona: "", km: 7.456, desnivelM: 320.4 };
  assert.deepEqual(aHecha(filaHecha(hecha)), { ...hecha, km: 7.46, desnivelM: 320 });
  assert.deepEqual(sumar([hecha, hecha]), { rutas: 2, km: 14.912, desnivelM: 640.8 });
  assert.match(hoy(), /^\d{4}-\d{2}-\d{2}$/);
});
