import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  PictogramService,
  createPictogramRequest,
} from "../services/pictogramService";
import { SERVER_URL } from "../constants/server";
import { CaregiverContext } from "./caregiverContext";
import { SelectedSpeakerContext } from "./selectedSpeakerContext";

export const PictogramContext = createContext();

const attachImageUrl = (pictogram) => {
  const primaryPos = pictogram.pictogramPos?.find((p) => p.isPrimary);
  return {
    ...pictogram,
    imageUrl: pictogram.image?.url
      ? `${SERVER_URL}${pictogram.image.url}`
      : undefined,
    posName: primaryPos?.pos?.name ?? null,
  };
};

/**
 * Al poner un pictograma general en un tablero, el servidor guarda una copia para la persona, sin categoría.
 * La copia toma la categoría del original y se marca (isBoardCopy) para no mostrarla repetida en la biblioteca.
 */
const normalizeList = (list) => {
  const items = list.map(attachImageUrl);
  const byId = new Map(items.map((p) => [p.id, p]));
  return items.map((p) => {
    const original = p.originalId ? byId.get(p.originalId) : null;
    if (!original || p.posName) return p;
    return {
      ...p,
      posName: original.posName,
      isBoardCopy: p.name === original.name && p.imageId === original.imageId,
    };
  });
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
      setPictograms(normalizeList(all));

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
    () => pictograms.filter((p) => !p.isBoardCopy),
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
