import axios from "axios";
import { SERVER_URL } from "../constants/server";
import { getCaregiverToken, getSpeakerToken } from "../utils/tokenStorage";

const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
  timeout: 15000,
});

// Rutas del tablero: se piden como la persona que entró, no como su cuidador
const SPEAKER_ROUTES = /^\/(predict|sentences|interactions)(\/|$)/;

// La cookie del backend caduca a las 24 h; el token guardado dura 30 días, así que se envía siempre
api.interceptors.request.use(async (config) => {
  if (!config.headers.Authorization) {
    const token = SPEAKER_ROUTES.test(config.url)
      ? await getSpeakerToken()
      : await getCaregiverToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      return Promise.reject(error.response.data);
    } else if (error.request) {
      return Promise.reject({ message: "No hay respuesta del servidor" });
    } else {
      return Promise.reject({ message: error.message });
    }
  }
);

export default api;
