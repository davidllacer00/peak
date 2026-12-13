import assert from "node:assert/strict";
import { test } from "node:test";
import {
  camposDe, datosCatalogo, moverMedio, nuevoBorrador, numeroDeCampo, pasosDe, prepararPublicacion,
  validarExperiencia, validarRuta, type MedioPublicacion,
} from "./demo/publicar";
import { leerGpx } from "./gpx-importar";

test("el asistente abre solo el paso que corresponde al origen", () => {
  const comunes = ["datos", "experiencia", "media", "vista", "creada"];
  assert.deepEqual(pasosDe("manual"), ["origen", ...comunes]);
  for (const origen of ["gpx", "catalogo", "actividades"] as const) {
    assert.deepEqual(pasosDe(origen), ["origen", origen, ...comunes]);
  }
});

test("los campos admiten decimales con coma y no convierten un vacío en cero", () => {
  assert.equal(numeroDeCampo(" ,5 "), 0.5);
  assert.equal(numeroDeCampo("0"), 0);
  assert.equal(numeroDeCampo("   "), undefined);
  for (const invalido of ["-1", "1e2", "Infinity", "1,5.3"]) assert.ok(Number.isNaN(numeroDeCampo(invalido)));
  const ruta = validarRuta({ ...camposDe(), nombre: " Cumbre ", km: "10,25", horas: "1", minutos: "15,5" });
  assert.equal(typeof ruta, "object");
  if (typeof ruta === "string") throw new Error(ruta);
  assert.equal(ruta.nombre, "Cumbre");
  assert.equal(ruta.km, 10.25);
  assert.equal(ruta.minutos, 75.5);
  assert.equal(ruta.altitudM, undefined);
  assert.equal(typeof validarRuta({ ...camposDe(), nombre: "Cumbre", km: "" }), "string");
  assert.equal(typeof validarRuta({ ...camposDe(), nombre: "Cumbre", km: "0", subidaM: "-4" }), "string");
});

test("la publicación valida la experiencia y conserva solo la referencia de catálogo elegida", () => {
  const borrador = nuevoBorrador();
  assert.ok(validarExperiencia(borrador.experiencia));
  borrador.experiencia = { titulo: " Una cumbre ", texto: " Buenas vistas ", valoracion: 5, dificultad: "Media" };
  assert.ok(validarExperiencia({ ...borrador.experiencia, valoracion: 2.5 }));
  assert.ok(validarExperiencia({ ...borrador.experiencia, titulo: "x".repeat(81) }));
  assert.ok(validarExperiencia({ ...borrador.experiencia, texto: "x".repeat(1001) }));
  borrador.ruta = camposDe(datosCatalogo({ id: "cumbre", nombre: "Cumbre", zona: "Sierra", km: 5,
    desnivelM: 0, duracionMin: 63, circular: false, altitudMaxM: 620 }));
  borrador.visibilidad = "Privada";
  const post = prepararPublicacion(borrador, "local", "2026-12-13");
  if (typeof post === "string") throw new Error(post);
  assert.equal(post.titulo, "Una cumbre");
  assert.equal(post.texto, "Buenas vistas");
  assert.equal(post.ruta, undefined);
  assert.equal(post.recorrido?.catalogoId, "cumbre");
  assert.equal(post.recorrido?.tipo, undefined);
  assert.equal(post.recorrido?.minutos, 63);
  assert.equal(post.recorrido?.altitudM, 620);
  assert.equal(post.visibilidad, "Privada");
});

test("mover a portada respeta el orden de los otros medios sin tocar el original", () => {
  const medios: MedioPublicacion[] = ["a", "b", "c"].map((id) => ({ id, tipo: "imagen", nombre: id }));
  assert.deepEqual(moverMedio(medios, 2, 0).map(({ id }) => id), ["c", "a", "b"]);
  assert.deepEqual(medios.map(({ id }) => id), ["a", "b", "c"]);
  assert.equal(moverMedio(medios, 0, -1), medios);
});

test("GPX calcula el perfil y el tiempo a partir de puntos que los incluyen", () => {
  const gpx = `<gpx><trk><trkseg>
    <trkpt lat="39" lon="0"><ele>100</ele><time>2026-12-13T10:00:00Z</time></trkpt>
    <trkpt lat="39.01" lon="0"><ele>300</ele><time>2026-12-13T11:30:00Z</time></trkpt>
    </trkseg></trk></gpx>`;
  const recorrido = leerGpx(gpx);
  assert.equal(recorrido.minutos, 90);
  assert.equal(recorrido.fecha, "2026-12-13");
  assert.equal(recorrido.altitudM, 300);
  assert.deepEqual(recorrido.perfiles?.[0]?.map(([, altura]) => altura), [100, 300]);
  const sinDatos = leerGpx(gpx.replace(/<(ele|time)>[^<]+<\/\1>/g, ""));
  assert.equal(sinDatos.minutos, undefined);
  assert.equal(sinDatos.altitudM, undefined);
  assert.equal(sinDatos.perfiles, undefined);
  assert.equal(camposDe(sinDatos).minutos, "");
});
