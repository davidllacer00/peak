import assert from "node:assert/strict";
import { test } from "node:test";
import { leerGpx } from "./gpx-importar";
import { interpretar } from "./local";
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

test("leerGpx descarta coordenadas vacías y no cuenta desnivel entre tramos separados", () => {
  const seg = (lat: string, ele: number) => `<trkseg><trkpt lat="${lat}" lon="0"><ele>${ele}</ele></trkpt><trkpt lat="${lat}1" lon="0"><ele>${ele}</ele></trkpt></trkseg>`;
  const r = leerGpx(`<gpx><trk>${seg("39.0", 100)}${seg("39.5", 900)}<trkseg><trkpt lat=" " lon="0"/><trkpt lat="" lon="1"/></trkseg></trk></gpx>`);
  assert.equal(r.track.length, 2);
  assert.equal(r.subidaM, 0);
});

test("leerGpx aguanta un fichero roto sin colgarse", () => {
  const inicio = performance.now();
  assert.throws(() => leerGpx("<trkseg><trkpt ".repeat(100_000)));
  assert.ok(performance.now() - inicio < 2000);
});

test("interpretar descarta tipos que no casan y huecos en listas", () => {
  assert.deepEqual(interpretar('{"zonas":null,"nombre":3,"ok":true}', { zonas: [] as string[], nombre: "", ok: false }), { zonas: [], nombre: "", ok: true });
  assert.deepEqual(interpretar('{"zonas":[null,"a",4]}', { zonas: [] as string[] }), { zonas: ["a"] });
  assert.deepEqual(interpretar("[null,{\"a\":1}]", [] as object[]), [{ a: 1 }]);
});

test("leerGpx toma el nombre del recorrido, no el de un punto suelto, y entiende los signos escapados", () => {
  const puntos = '<trkseg><trkpt lat="39" lon="0"/><trkpt lat="39.01" lon="0"/></trkseg>';
  assert.equal(leerGpx(`<gpx><wpt lat="39" lon="0"><name>Fuente</name></wpt><trk><name>L&apos;Ombria &amp; Cim</name>${puntos}</trk></gpx>`).nombre, "L'Ombria & Cim");
});
