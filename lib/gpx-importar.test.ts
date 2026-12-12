import assert from "node:assert/strict";
import { test } from "node:test";
import { leerGpx } from "./gpx-importar";
import { recomendar, type RutaCatalogo } from "./para-ti";

test("leerGpx saca puntos, distancia y desnivel", () => {
  const gpx = `<gpx><trk><name>Prueba</name><trkseg>
    <trkpt lat="39.70" lon="-0.40"><ele>100</ele></trkpt><trkpt lat="39.71" lon="-0.40"><ele>150</ele></trkpt>
    <trkpt lat="39.72" lon="-0.40"><ele>200</ele></trkpt></trkseg></trk></gpx>`;
  const r = leerGpx(gpx);
  assert.equal(r.nombre, "Prueba");
  assert.equal(r.track[0]!.length, 3);
  assert.ok(r.km > 2 && r.km < 2.4);
  assert.ok(r.subidaM! > 0);
});

test("leerGpx sin altitud no inventa desnivel y rechaza ficheros sin recorrido", () => {
  assert.equal(leerGpx('<gpx><rte><rtept lat="39" lon="0"/><rtept lat="39.01" lon="0"/></rte></gpx>').subidaM, undefined);
  assert.throws(() => leerGpx("<gpx></gpx>"));
});

test("recomendar: sin preferencias es general; con preferencias prioriza zona y ritmo", () => {
  const ruta = (id: string, zona: string, km: number): RutaCatalogo => ({ id, nombre: id, zona, km, desnivelM: 300, duracionMin: 120, circular: true });
  const rutas = [ruta("a", "Montgó", 25), ruta("b", "Serra Calderona", 7), ruta("c", "Serra Calderona", 6)];
  assert.equal(recomendar(rutas, { nivel: "", zonas: [], tipos: [] }).personal, false);
  const mia = recomendar(rutas, { nivel: "tranquilo", zonas: ["Serra Calderona"], tipos: [] });
  assert.equal(mia.personal, true);
  assert.equal(mia.lista[0]!.ruta.zona, "Serra Calderona");
});
