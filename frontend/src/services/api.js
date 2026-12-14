import axios from "axios";

export const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const getToken = () => localStorage.getItem("token");
export const getRole = () => localStorage.getItem("role");
export const getUserId = () => {
  const id = localStorage.getItem("userId");
  return id ? Number(id) : null;
};
export const getUserName = () => localStorage.getItem("userName") || "";

export const clearAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("profilePic");
  localStorage.removeItem("userName");
  localStorage.removeItem("userId");
  localStorage.removeItem("userEmail");
};

export const notifyAuthChange = () => {
  window.dispatchEvent(new Event("authChange"));
};

export const getUploadUrl = (img) => {
  if (!img) return null;
  if (img.startsWith("http") || img.startsWith("data:")) return img;
  return `${API_ORIGIN}/uploads/${img}`;
};

export const isPastEvent = (dateStr) => {
  if (!dateStr) return false;
  const datePart = String(dateStr).split("T")[0];
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return new Date(dateStr) < new Date();
  const eventDay = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return eventDay < today;
};

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthEndpoint = error.config?.url?.includes("/auth/") && error.config?.url?.includes("login");
    if (status === 401 && !isAuthEndpoint && getToken()) {
      clearAuth();
      notifyAuthChange();
      if (window.location.pathname !== "/login" && window.location.pathname !== "/sign") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
