import { test } from "node:test";
import assert from "node:assert/strict";
import { alternarFavorita, leerFavoritas } from "./peak/favoritas";

test("lee favoritas válidas sin duplicados y tolera datos antiguos o dañados", () => {
  for (const valor of [null, "{", "null", "{}"]) assert.deepEqual(leerFavoritas(valor), []);
  assert.deepEqual(leerFavoritas('["osm-5", 1, "", "osm-5", "osm-7"]'), ["osm-5", "osm-7"]);
});

test("añade y quita favoritas sin modificar la lista original", () => {
  const originales = ["osm-5"];
  const nuevas = alternarFavorita(originales, "osm-7");
  assert.deepEqual(nuevas, ["osm-5", "osm-7"]);
  assert.deepEqual(alternarFavorita(nuevas, "osm-5"), ["osm-7"]);
  assert.deepEqual(originales, ["osm-5"]);
});
