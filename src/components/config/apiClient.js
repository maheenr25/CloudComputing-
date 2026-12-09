import { Platform } from "react-native";
import { supabase } from "./supabaseClient";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL || "";
const localWebApiUrl =
  Platform.OS === "web" &&
  typeof window !== "undefined" &&
  window.location.protocol === "http:" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? `http://${window.location.hostname}:3001`
    : configuredApiUrl;
const API_BASE_URL = String(localWebApiUrl).replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", body, accessToken } = {}) {
  if (!API_BASE_URL) {
    throw new Error("Missing EXPO_PUBLIC_API_URL configuration.");
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  const token = accessToken || data.session?.access_token;
  if (!token) {
    throw new Error("Sign in before using the messaging service.");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(result?.error || `API request failed (${response.status}).`);
  }

  return result;
}
