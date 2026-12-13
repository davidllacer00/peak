const BASE = "peak:publicaciones";
const ALMACEN = "medios";

async function abrir() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const solicitud = indexedDB.open(BASE, 1);
    solicitud.onupgradeneeded = () => solicitud.result.createObjectStore(ALMACEN);
    solicitud.onerror = () => reject(solicitud.error);
    solicitud.onsuccess = () => resolve(solicitud.result);
  });
}

async function operar<T>(modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T>) {
  const base = await abrir();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaccion = base.transaction(ALMACEN, modo);
      const solicitud = accion(transaccion.objectStore(ALMACEN));
      transaccion.oncomplete = () => resolve(solicitud.result);
      transaccion.onabort = () => reject(transaccion.error ?? solicitud.error);
    });
  } finally {
    base.close();
  }
}

export const leerMedio = (id: string) => operar<Blob | undefined>("readonly", (almacen) => almacen.get(id));
export const guardarMedio = (id: string, archivo: Blob) => operar("readwrite", (almacen) => almacen.add(archivo, id));

export async function borrarMedios(ids: string[]) {
  const [primero, ...resto] = ids;
  if (!primero) return;
  await operar("readwrite", (almacen) => {
    for (const id of resto) almacen.delete(id);
    return almacen.delete(primero);
  });
}

export async function limpiarMedios() {
  if (typeof indexedDB !== "undefined") await operar("readwrite", (almacen) => almacen.clear());
}

export async function reducirImagen(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const escala = Math.min(1, 1600 / Math.max(imagen.naturalWidth, imagen.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
    lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
    const dibujo = lienzo.getContext("2d");
    if (!dibujo) throw new Error("No se pudo preparar la imagen.");
    dibujo.fillStyle = "#fff";
    dibujo.fillRect(0, 0, lienzo.width, lienzo.height);
    dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    return await new Promise<Blob>((resolve, reject) => {
      lienzo.toBlob((blob) => blob?.type === "image/jpeg" ? resolve(blob) : reject(new Error("No se pudo crear el JPEG.")),
        "image/jpeg", 0.85);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
