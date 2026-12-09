import { Platform } from "react-native";
import { supabase } from "./supabaseClient";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const localWebApiUrl =
  Platform.OS === "web" &&
  typeof window !== "undefined" &&
  window.location.protocol === "http:" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? `http://${window.location.hostname}:3001`
    : "";
const API_BASE_URL = (configuredApiUrl || localWebApiUrl).replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", body, accessToken } = {}) {
  if (!API_BASE_URL) {
    throw new Error("Missing EXPO_PUBLIC_API_URL configuration.");
  }

  let token = accessToken;
  if (!token) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    token = data?.session?.access_token;
  }
  if (!token) {
    throw new Error("Sign in before using FlexiTask.");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (response.status === 204) return null;

  let result;
  try {
    result = await response.json();
  } catch {
    const message = response.ok ? "The API returned an invalid response." : `API request failed (${response.status}).`;
    throw new Error(message);
  }

  if (!response.ok) {
    throw new Error(result?.error || `API request failed (${response.status}).`);
  }

  return result;
}
