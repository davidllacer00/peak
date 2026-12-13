import assert from "node:assert/strict";
import { test } from "node:test";
import { kmHastaRuta } from "./cercania";

test("ordena por cercanía, con las rutas sin medir junto a su zona y las desconocidas al final", () => {
  const lejos = kmHastaRuta([39.47, -0.37], { a: [40.3, -0.3], b: [39.6, -0.4] }, [{ id: "a", zona: "Norte" }, { id: "b", zona: "Cerca" }]);
  const rutas = [{ id: "x", province: null }, { id: "a", province: "Norte" }, { id: "sin-medir", province: "Cerca" }, { id: "b", province: "Cerca" }];
  assert.deepEqual([...rutas].sort((a, b) => lejos(a) - lejos(b) || 0).map((r) => r.id), ["sin-medir", "b", "a", "x"]);
});
