const configuredApiUrl = process.env.REACT_APP_API_URL || "http://localhost:5000";

export const API_URL = configuredApiUrl.replace(/\/$/, "");

export const apiUrl = (path) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${normalizedPath}`;
};
