import api from "../api/axios";

// Registro de caregiver
export const registerCaregiverRequest = async (user) =>
  api.post("/auth/register-caregiver", user);

// Login caregiver
export const loginCaregiverRequest = async (userCaregiver) =>
  api.post("/auth/caregiver/login", userCaregiver);

// Verificar OTP
export const verifyOTPRequest = async (user) =>
  api.post("/auth/verify-otp-caregiver", user);

// Reenviar OTP
export const resendOTPRequest = async (user) => api.post("/auth/resend-otp", user);

// Solicitar token para reset de contraseña
export const requestPasswordTokenRequest = async (user) =>
  api.post("/auth/request-password-token", user);

// Reset de contraseña
export const changePasswordRequest = async (user) =>
  api.post("/auth/reset-password-token", user);

// Obtener perfil
export const getProfileRequest = async (token) =>
  api.get("/auth/profile", {
    headers: { Authorization: `Bearer ${token}` },
  });

// Validar token
export const validateTokenRequest = async (token) => {
  try {
    const res = await api.get("/auth/validate", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error validando token:", error.response?.data || error);
    return { valid: false };
  }
};

// Logout
export const logoutRequest = async (token) =>
  api.post("/auth/logout", null, {
    headers: { Authorization: `Bearer ${token}` },
  });

export const getSpeakersRequest = (token) => {
  return api.get("/speaker/my-speakers", {
    headers: { Authorization: `Bearer ${token}` },
  });
};
