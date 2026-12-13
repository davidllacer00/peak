// Copias ligeras de las portadas de cada ruta a partir de la carpeta de fotos (que no se toca).
//   node scripts/portadas.mjs ["../PEAK-Fotos-rutas"]
// Las imágenes van a public/portadas/ (fuera de git: no tienen permiso de publicación comprobado)
// y sus fuentes a data/portadas.json. La web las usa salvo con NEXT_PUBLIC_PORTADAS_PROPIAS=0.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ORIGEN = process.argv[2] ?? "../PEAK-Fotos-rutas";
const DESTINO = "public/portadas";
const [cabecera, ...filas] = readFileSync(join(ORIGEN, "Listado-104-rutas.csv"), "utf8").replace(/^﻿/, "").trim().split(/\r?\n/)
  .map((l) => l.split(";").map((c) => c.replace(/^"|"$/g, "")));
const [orden, id] = ["Orden", "ID"].map((n) => cabecera.indexOf(n));
const carpetas = readdirSync(ORIGEN);
mkdirSync(DESTINO, { recursive: true });

const indice = {};
const fallos = [];
for (const fila of filas) {
  const ruta = fila[id];
  try {
    const carpeta = join(ORIGEN, carpetas.find((c) => c.startsWith(`${fila[orden].padStart(3, "0")}_`)));
    const portada = readdirSync(carpeta).find((f) => f.startsWith("00_PORTADA_"));
    const notas = readFileSync(join(carpeta, "Fuentes.txt"), "utf8");
    // La primera dirección web que sigue al nombre del fichero es la página de donde salió.
    const fuente = notas.slice(notas.indexOf(portada)).match(/https?:\/\/\S+/)?.[0];
    if (!fuente) throw new Error("sin fuente");
    for (const [sufijo, ancho, calidad] of [["", 1280, 68], ["-mini", 480, 62]]) {
      await sharp(join(carpeta, portada), { limitInputPixels: false }).rotate()
        .resize({ width: ancho, height: ancho, fit: "inside", withoutEnlargement: true })
        .webp({ quality: calidad }).toFile(join(DESTINO, `${ruta}${sufijo}.webp`));
    }
    indice[ruta] = { fuente, sitio: new URL(fuente).hostname.replace(/^www\./, "") };
  } catch (error) {
    fallos.push(`${fila[orden]} ${ruta}: ${error.message}`);
  }
}
writeFileSync("data/portadas.json", JSON.stringify(indice, null, 1) + "\n");
console.log(`${Object.keys(indice).length} portadas, ${fallos.length} fallos`, fallos.join("\n"));
