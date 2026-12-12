import { Image } from "expo-image";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  PictogramService,
  createPictogramRequest,
} from "../services/pictogramService";
import { imageUrlFor } from "../utils/pictogramImage";
import { CaregiverContext } from "./caregiverContext";
import { SelectedSpeakerContext } from "./selectedSpeakerContext";

export const PictogramContext = createContext();

const attachImageUrl = (pictogram) => {
  const primaryPos = pictogram.pictogramPos?.find((p) => p.isPrimary);
  return {
    ...pictogram,
    imageUrl: imageUrlFor(pictogram.image?.url),
    posName: primaryPos?.pos?.name ?? null,
  };
};

/**
 * Al poner un pictograma general en un tablero, el servidor guarda una copia para la persona, normalmente sin categoría.
 * La copia toma la categoría del original y, si es igual que él, se marca (isBoardCopy) para no mostrarla repetida en la biblioteca.
 * Entre los generales hay nombres repetidos: se muestra el más antiguo y el resto se marca (isDuplicate).
 */
const normalizeList = (list) => {
  const items = list.map(attachImageUrl);
  const byId = new Map(items.map((p) => [p.id, p]));
  const firstByName = new Map();
  for (const p of items) {
    if (p.userId) continue;
    const name = p.name.trim().toLowerCase();
    const first = firstByName.get(name);
    if (!first || p.id < first.id) firstByName.set(name, p);
  }
  return items.map((p) => {
    if (!p.userId && firstByName.get(p.name.trim().toLowerCase()) !== p)
      return { ...p, isDuplicate: true };
    const original = p.originalId ? byId.get(p.originalId) : null;
    if (!original) return p;
    const posName = p.posName ?? original.posName;
    return {
      ...p,
      posName,
      // Si cambió el nombre, el dibujo o la categoría, ya es un pictograma propio
      isBoardCopy:
        p.name === original.name &&
        p.imageId === original.imageId &&
        posName === original.posName,
    };
  });
};

const savedImages = new Set(); // dibujos ya guardados desde que se abrió la app
let savingImages = false;

/**
 * Guarda en el dispositivo los dibujos generales (unos 3 MB) para que luego se vean sin conexión.
 * Espera a que el tablero esté abierto y va por tandas: pedirlos todos a la vez retrasa la pantalla.
 */
const saveGeneralImages = async (list) => {
  if (savingImages) return;
  savingImages = true;
  try {
    const pending = [...new Set(list.map((p) => p.imageUrl))].filter(
      (url) =>
        url?.startsWith("https://static.arasaac.org/") && !savedImages.has(url)
    );
    await new Promise((resolve) => setTimeout(resolve, 4000));
    for (let i = 0; i < pending.length; i += 10) {
      const batch = pending.slice(i, i + 10);
      if (!(await Image.prefetch(batch, "disk"))) return; // sin conexión: se reintenta en la próxima carga
      batch.forEach((url) => savedImages.add(url));
    }
  } catch {
    // se descargarán al mostrarse
  } finally {
    savingImages = false;
  }
};

export const PictogramProvider = ({ children }) => {
  const { token } = useContext(CaregiverContext);
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);

  const [pictograms, setPictograms] = useState([]);
  const [archivedPictograms, setArchivedPictograms] = useState([]);
  const [posList, setPosList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const pictogramService = new PictogramService(token);

  const loadPictograms = async () => {
    if (!token || !selectedSpeaker) return;

    try {
      setLoading(true);

      // Pictogramas activos
      const all = await pictogramService.getAllPictogramsRequest(
        selectedSpeaker
      );
      const list = normalizeList(all);
      setPictograms(list);
      saveGeneralImages(list);

      // Pictogramas archivados
      const archived = await pictogramService.getArchivedPictogramsRequest(
        selectedSpeaker
      );
      setArchivedPictograms(archived.map(attachImageUrl));
    } catch (err) {
      console.error("Error cargando pictogramas:", err.message || err);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = async () => {
    if (!token) {
      return;
    }

    try {
      const pos = await pictogramService.getAllPosRequest();
      setPosList(pos);
    } catch (err) {
      console.error("Error cargando POS:", err.message || err);
    }
  };

  const buildForm = ({ name, posId, imageFile }) => {
    const form = new FormData();
    form.append("name", name.trim());
    form.append("posId", String(posId));
    if (imageFile) {
      const extension = /\.(\w+)$/.exec(imageFile.uri)?.[1]?.toLowerCase();
      const type =
        imageFile.mimeType ?? (extension === "png" ? "image/png" : "image/jpeg");
      form.append("imageFile", {
        uri: imageFile.uri,
        type,
        // El servidor toma la extensión de este nombre
        name: `pictograma.${extension ?? type.split("/")[1]}`,
      });
    }
    return form;
  };

  const createPictogram = async (data) => {
    try {
      const form = buildForm(data);
      // El servidor espera targetUserId; sin él, el pictograma queda visible para todas las personas
      form.append("targetUserId", String(data.speakerId));
      const res = await createPictogramRequest(form, token);
      await loadPictograms();
      return res.data.pictogram;
    } catch (err) {
      setErrors([err.message || "Error al crear pictograma"]);
      throw err;
    }
  };

  const updatePictogramCaregiver = async (id, data) => {
    try {
      const form = buildForm(data);
      form.append("speakerId", String(data.speakerId));
      const res = await pictogramService.updatePictogramCaregiverRequest(
        id,
        form
      );
      await loadPictograms();
      return res.pictogram;
    } catch (err) {
      setErrors([err.message || "Error al editar pictograma"]);
      throw err;
    }
  };

  const deletePictogram = async (id) => {
    try {
      await pictogramService.deletePictogramRequest(id);
      setPictograms((prev) => prev.filter((p) => p.id !== id));
      return { success: true };
    } catch (err) {
      const message = err?.message || "Error al eliminar pictograma";
      setErrors([message]);
      throw new Error(message);
    }
  };

  const restorePictogram = async (id) => {
    try {
      const restored = await pictogramService.restorePictogramRequest(id);
      const serialized = attachImageUrl(restored);
      setArchivedPictograms((prev) => prev.filter((p) => p.id !== id));
      setPictograms((prev) => [serialized, ...prev]);
      return { success: true, pictogram: serialized };
    } catch (err) {
      const message = err?.message || "Error al restaurar pictograma";
      setErrors([message]);
      throw new Error(message);
    }
  };

  useEffect(() => {
    setPictograms([]); // no mostrar los de la persona anterior mientras cargan los nuevos
    if (token && selectedSpeaker) {
      loadPictograms();
      loadDropdowns();
    }
  }, [token, selectedSpeaker]);

  const libraryPictograms = useMemo(
    () => pictograms.filter((p) => !p.isBoardCopy && !p.isDuplicate),
    [pictograms]
  );

  return (
    <PictogramContext.Provider
      value={{
        pictograms, // todos, incluidas las copias de los tableros
        libraryPictograms, // sin repetidos, para mostrar y elegir
        archivedPictograms,
        posList,
        loading,
        errors,
        loadPictograms,
        loadDropdowns,
        createPictogram,
        updatePictogramCaregiver,
        deletePictogram,
        restorePictogram,
      }}
    >
      {children}
    </PictogramContext.Provider>
  );
};
