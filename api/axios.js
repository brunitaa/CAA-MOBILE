import axios from "axios";

const api = axios.create({
  baseURL: "http://192.168.0.30:4000/api",
  timeout: 15000,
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
