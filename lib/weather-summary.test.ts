import assert from "node:assert/strict";
import { test } from "node:test";
import type { DayForecast } from "./open-meteo.ts";
import { summarizeWeather } from "./weather-summary.ts";

type NumericHourly = Exclude<keyof DayForecast["hourly"], "time">;

function fakeDay(overrides: Partial<Record<NumericHourly, (number | null)[]>> = {}): DayForecast {
  const hours = Array.from({ length: 24 }, (_, i) => `2026-12-12T${String(i).padStart(2, "0")}:00`);
  const fill = (v: number) => Array.from({ length: 24 }, () => v);
  return {
    latitude: 40.2,
    longitude: -0.35,
    elevation: 800,
    timezone: "Europe/Madrid",
    hourly: {
      time: hours,
      temperature_2m: fill(10),
      apparent_temperature: fill(8),
      precipitation: fill(0),
      precipitation_probability: fill(5),
      wind_speed_10m: fill(10),
      wind_gusts_10m: fill(20),
      wind_direction_10m: fill(270),
      uv_index: fill(2),
      cloud_cover: fill(20),
      weather_code: fill(1),
      ...overrides,
    },
    daily: {
      time: ["2026-12-12"],
      sunrise: ["2026-12-12T08:10"],
      sunset: ["2026-12-12T17:45"],
      daylight_duration: [34200],
      temperature_2m_max: [12],
      temperature_2m_min: [3],
      precipitation_sum: [0],
      precipitation_probability_max: [5],
      wind_gusts_10m_max: [20],
      uv_index_max: [2],
    },
  };
}

test("detecta ventana de lluvia a las 14 y la agrupa", () => {
  const prob = Array.from({ length: 24 }, (_, i) => (i === 14 || i === 15 ? 70 : 5));
  const mm = Array.from({ length: 24 }, (_, i) => (i === 14 || i === 15 ? 1.2 : 0));
  const s = summarizeWeather({
    forecast: fakeDay({ precipitation_probability: prob, precipitation: mm }),
    horaInicio: "10:00",
    duracionH: 6,
  });
  assert.equal(s.horas.length, 6);
  assert.deepEqual(s.resumen.lluvia.ventanas, [{ desde: "14:00", hasta: "16:00", prob_max_pct: 70, mm: 2.4 }]);
  assert.equal(s.resumen.banderas.riesgo_lluvia, true);
  assert.equal(s.resumen.viento.direccion_dominante, "O");
});

test("poca luz si se acaba cerca del atardecer y frío arriba", () => {
  const s = summarizeWeather({ forecast: fakeDay(), horaInicio: "13:00", duracionH: 4.5, altitudMaxM: 1813 });
  assert.equal(s.resumen.luz.margen_atardecer_min, 15);
  assert.equal(s.resumen.banderas.poca_luz, true);
  // 8 °C − (1013 m · 0,65/100) ≈ 1,4 °C
  assert.equal(s.resumen.temperatura.cumbre_min_estimada_c, 1.4);
  assert.equal(s.resumen.banderas.frio, true);
});

test("franja con media hora incluye la hora parcial", () => {
  const s = summarizeWeather({ forecast: fakeDay(), horaInicio: "09:30", duracionH: 3 });
  assert.deepEqual(
    s.horas.map((h) => h.hora),
    ["09:00", "10:00", "11:00", "12:00"],
  );
  assert.equal(s.franja.fin, "12:30");
});
