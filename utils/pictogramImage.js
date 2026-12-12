import { SERVER_URL } from "../constants/server";

// Los pictogramas generales son de ARASAAC y su ruta en el servidor es /uploads/images/<id>.png.
// Se descargan de ARASAAC (y quedan guardados en el dispositivo) para no tener que subirlos al servidor.
// Las fotos de las personas tienen nombres de 13 cifras y siguen viniendo del servidor.
const ARASAAC_PATH = /^\/uploads\/images\/(\d{1,6})\.png$/;

/** Dirección completa de una imagen a partir de la ruta guardada en el servidor. */
export function imageUrlFor(path) {
  if (!path) return undefined;
  const id = ARASAAC_PATH.exec(path)?.[1];
  return id
    ? `https://static.arasaac.org/pictograms/${id}/${id}_300.png`
    : `${SERVER_URL}${path}`;
}

/** Origen para <Image>. /uploads exige sesión; el token nunca se envía fuera de nuestro servidor. */
export function imageSource(url, token) {
  return token && url.startsWith(`${SERVER_URL}/`)
    ? { uri: url, headers: { Authorization: `Bearer ${token}` } }
    : { uri: url };
}

/**
 * Los nombres se guardan en minúscula y se muestran con la primera letra en mayúscula.
 * @param {string | null | undefined} name
 * @returns {string}
 */
export const displayName = (name) =>
  name ? name[0].toLocaleUpperCase("es") + name.slice(1) : "";
