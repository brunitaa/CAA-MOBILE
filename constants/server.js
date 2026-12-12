// La dirección del servidor no se guarda en el código: se define en .env.local (ver .env.example)
const url = process.env.EXPO_PUBLIC_SERVER_URL;

if (!url) {
  console.warn("Falta EXPO_PUBLIC_SERVER_URL en .env.local; se usa http://localhost:4000");
}

export const SERVER_URL = (url || "http://localhost:4000").replace(/\/+$/, "");
