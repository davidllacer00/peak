import { test } from "node:test";
import assert from "node:assert/strict";
import { ZONAS, entender, lugarEn, zonaMasCercana } from "./peak/entender";

const HOY = "2026-12-12"; // sábado

test("una frase puede contestar varias preguntas", () => {
  assert.deepEqual(entender("Mañana por la Calderona, tranquilito y en coche", "zona", HOY), {
    zona: "Serra Calderona", fecha: "2026-12-13", nivel: "tranquilo", transporte: "coche",
  });
});

test("me da igual solo contesta lo preguntado", () => {
  assert.deepEqual(entender("me da igual", "zona", HOY), { zona: "" });
  assert.deepEqual(entender("lo que sea", "hora", HOY), { hora: "09:00" });
});

test("días y horas", () => {
  assert.equal(entender("el domingo", "fecha", HOY).fecha, "2026-12-13");
  assert.equal(entender("el sábado", "fecha", HOY).fecha, "2026-12-12");
  assert.equal(entender("el sábado que viene", "fecha", HOY).fecha, "2026-12-19");
  assert.equal(entender("el próximo finde", "fecha", HOY).fecha, "2026-12-19");
  assert.equal(entender("el 20", "fecha", HOY).fecha, "2026-12-20");
  assert.equal(entender("3 de enero", "fecha", HOY).fecha, "2027-01-03");
  assert.equal(entender("a las 9 y media", "hora", HOY).hora, "09:30");
  assert.deepEqual(entender("por la mañana", "hora", HOY), { hora: "09:00" });
  assert.equal(entender("3", "hora", HOY).hora, "15:00");
});

test("distancia, bus y pueblos", () => {
  assert.equal(entender("unos 14 km", "nivel", HOY).nivel, "normal");
  assert.equal(entender("no tengo coche", "transporte", HOY).transporte, "transporte_publico");
  assert.equal(lugarEn("quiero ir cerca de Xàtiva"), "Xàtiva");
  assert.equal(zonaMasCercana(40.62, -0.1), "Penyagolosa");
});

test("cada zona se reconoce por su nombre", () => {
  for (const { zona } of ZONAS) assert.equal(entender(zona, "zona", HOY).zona, zona);
});

test("palabras que se parecen no confunden", () => {
  assert.equal(entender("normal", "nivel", HOY).nivel, "normal");
  assert.equal(entender("unos 12 kilometros", "nivel", HOY).transporte, undefined);
  assert.equal(entender("estoy entrenado", "nivel", HOY).transporte, undefined);
  assert.equal(entender("a mediodía", "hora", HOY).nivel, undefined);
  for (const [frase, nivel] of [["fuerte", "fuerte"], ["tranquilo", "tranquilo"], ["regular", "normal"], ["voy mal", "tranquilo"]] as const)
    assert.equal(entender(frase, "nivel", HOY).nivel, nivel, frase);
});
