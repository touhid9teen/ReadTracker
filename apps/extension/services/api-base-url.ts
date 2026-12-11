const configuredApiBaseUrl = import.meta.env.WXT_API_BASE_URL?.trim() || "http://localhost:3001";
const parsedApiBaseUrl = new URL(configuredApiBaseUrl);

if (parsedApiBaseUrl.pathname !== "/" || parsedApiBaseUrl.search || parsedApiBaseUrl.hash) {
  throw new Error("WXT_API_BASE_URL must contain only the API origin, for example https://api.example.com.");
}

if (parsedApiBaseUrl.protocol !== "http:" && parsedApiBaseUrl.protocol !== "https:") {
  throw new Error("WXT_API_BASE_URL must use HTTP or HTTPS.");
}

export const API_BASE_URL = parsedApiBaseUrl.origin;
