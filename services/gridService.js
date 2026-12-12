import api from "@/api/axios";
import { getCaregiverToken } from "../utils/secureStorage";

// Al entrar como una persona, la cookie pasa a ser la suya: los tableros del cuidador necesitan su token
export const caregiverAuth = async () => {
  const token = await getCaregiverToken();
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

export const createGridRequest = async (formData) =>
  api.post("/grids/create", formData, await caregiverAuth());

export const updateGridRequest = async (id, formData) =>
  api.put(`/grids/edit/${id}`, formData, await caregiverAuth());

export const deleteGridRequest = async (id) =>
  api.delete(`/grids/delete/${id}`, await caregiverAuth());

export const getAllGrids = async (selectedSpeaker) => {
  const { data } = await api.get("/grids", {
    params: selectedSpeaker ? { speakerId: selectedSpeaker.id } : {},
    ...(await caregiverAuth()),
  });
  return data;
};

// Tableros que ve la propia persona: los suyos y los generales
export const getSpeakerGrids = async (speakerToken) => {
  const { data } = await api.get("/grids", {
    headers: { Authorization: `Bearer ${speakerToken}` },
  });
  return data;
};

export const getGridByIdRequest = async (id) =>
  api.get(`/grids/${id}`, await caregiverAuth());

export const getArchivedGridsRequest = async (selectedSpeaker) => {
  const { data } = await api.get("/grids/archived/all", {
    params: selectedSpeaker ? { speakerId: selectedSpeaker.id } : {},
    ...(await caregiverAuth()),
  });
  return data;
};

export const restoreGridRequest = async (id) =>
  api.patch(`/grids/restore/${id}`, null, await caregiverAuth());
