import api from "@/api/axios";
import { caregiverAuth } from "./gridService";

export const addPictogramsToGridRequest = async (payload) => {
  const response = await api.post(
    `/gridPictogram/assign-pictogram/${payload.gridId}`,
    payload,
    await caregiverAuth()
  );
  return response.data;
};

export const deletePictogramFromGridRequest = async (payload) => {
  return await api.delete("/gridPictogram/delete", {
    data: payload,
    ...(await caregiverAuth()),
  });
};

export const getPictogramsFromGridRequest = async (gridId) => {
  const response = await api.get(
    `/gridPictogram/${gridId}`,
    await caregiverAuth()
  );
  return response.data;
};

/** Deja el tablero con las altas y bajas indicadas. */
export const changeGridPictograms = async (gridId, speakerId, { add, remove }) => {
  for (const pictogramId of remove) {
    await deletePictogramFromGridRequest({ gridId, pictogramId });
  }
  if (add.length) {
    await addPictogramsToGridRequest({ gridId, speakerId, pictogramIds: add });
  }
};
