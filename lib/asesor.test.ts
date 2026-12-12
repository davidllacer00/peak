import { test } from "node:test";
import assert from "node:assert/strict";
import { ajuste, avisoHoraPasada, decidir, elegir, equipamiento, medir, ordenar, porQue } from "./asesor";
import { ZONAS } from "./peak/entender";
import type { WeatherSummary } from "./weather-summary";

const clima = (cambios: Record<string, unknown> = {}) =>
  ({
    cielo_dominante: "despejado",
    lluvia: { prob_max_pct: 0, mm_total: 0, ventanas: [] },
    viento: { max_kmh: 10, rachas_max_kmh: 20, hora_rachas_max: null, direccion_dominante: null },
    temperatura: { min_c: 12, max_c: 18, sensacion_min_c: 12, sensacion_max_c: 18, cumbre_min_estimada_c: null },
    uv: { max: 2, hora_max: null, nivel: "bajo" },
    luz: {},
    banderas: { riesgo_lluvia: false, viento_fuerte: false, calor: false, frio: false, poca_luz: false, uv_alto: false },
    avisos: [],
    ...cambios,
  }) as unknown as WeatherSummary["resumen"];

const linea = [{ lat: 40, lon: -0.3 }, { lat: 40.045, lon: -0.3 }];

test("una ruta lineal se calcula ida y vuelta", () => {
  const m = medir(linea, [100, 300]);
  assert.equal(m.circular, false);
  assert.ok(m.km > 9.9 && m.km < 10.1);
  assert.ok(ajuste(m, "tranquilo") < ajuste(m, "fuerte"));
});

test("veredicto: buen día, día dudoso y tormenta", () => {
  assert.equal(decidir(clima(), ["despejado"]).veredicto, "ve");
  const viento = clima({ banderas: { viento_fuerte: true } });
  assert.equal(decidir(viento, ["cubierto"]).veredicto, "cuidado");
  assert.equal(decidir(clima(), ["tormenta"]).veredicto, "no_vayas");
});

test("el equipo sigue las reglas y no inventa datos del terreno", () => {
  const lluvia = clima({ banderas: { riesgo_lluvia: true } });
  const nombres = equipamiento(lluvia, medir(linea, [100, 300]), "coche").map((p) => p.nombre);
  assert.ok(nombres.includes("Chubasquero impermeable"));
  assert.ok(!nombres.includes("Zapatilla de montaña / trail"));
});

test("todas las zonas y ritmos dan alguna ruta, y se avisa si no es lo pedido", () => {
  for (const zona of ["", ...ZONAS.map((z) => z.zona)]) {
    for (const nivel of ["tranquilo", "normal", "fuerte"] as const) {
      const { rutas, aviso } = elegir(zona, nivel);
      assert.ok(rutas.length > 0, `${zona} ${nivel}`);
      if (zona && rutas.some((r) => r.zona !== zona)) assert.ok(aviso.includes(zona), aviso);
    }
  }
});

test("el perfil de ida y vuelta respeta el límite, las alturas y la distancia medida", () => {
  const linea = [{ lat: 39, lon: -0.5 }, { lat: 39.05, lon: -0.5 }];
  const altitudes = Array.from({ length: 50 }, (_, i) => 500 + i * 2.4);
  const medida = medir(linea, altitudes);
  const perfil = medida.perfil!;
  assert.equal(perfil.length, 99);
  assert.deepEqual(perfil[0], [0, 500]);
  assert.deepEqual(perfil.at(-1), [medida.km, 500]);
  assert.equal(perfil[49]![1], medida.altitudMaxM);
  assert.ok(Math.abs(perfil[49]![0] - medida.km / 2) < 0.011);
  assert.ok(perfil.every(([, altura], i) => Number.isInteger(altura) && (i === 0 || perfil[i]![0] >= perfil[i - 1]![0])));
});

test("cada propuesta explica por qué sale y en qué puesto", () => {
  const opciones = ordenar([
    { veredicto: "cuidado" as const, zona: "Montgó", medidas: { km: 12, desnivelM: 500 } },
    { veredicto: "ve" as const, zona: "Serra Calderona", medidas: { km: 20, desnivelM: 900 } },
  ], "normal");
  assert.equal(opciones[0]!.veredicto, "ve");
  const [primera, segunda] = porQue(opciones, "Serra Calderona", "normal");
  const texto = primera!.join(" ");
  assert.match(texto, /la sierra que buscábamos/);
  assert.match(texto, /se pasa de larga/);
  assert.match(texto, /100 m más de los 800/);
  assert.match(texto, /el tiempo la trata mejor/);
  assert.match(segunda!.join(" "), /No está en Serra Calderona.*entran en tu ritmo normal.*pinta peor/);
  assert.doesNotMatch(texto, /transporte público/);
  assert.match(porQue(opciones, "", "normal", "transporte_publico")[0]!.join(" "), /no sé si llega hasta la salida/);
});

test("avisa solo si la hora de hoy ya ha pasado", () => {
  const ahora = new Date("2026-12-12T11:00:00Z"); // las 12:00 en València
  assert.match(avisoHoraPasada("2026-12-12", "09:00", ahora), /ya han pasado/);
  assert.equal(avisoHoraPasada("2026-12-12", "15:00", ahora), "");
  assert.equal(avisoHoraPasada("2026-12-13", "09:00", ahora), "");
});
