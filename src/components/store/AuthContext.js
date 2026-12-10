import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../config/supabaseClient";
import { apiRequest } from "../config/apiClient";

const AuthContext = createContext();
const USER_STORAGE_KEY = "user";
const TOKEN_STORAGE_KEY = "accessToken";
const PUBLIC_ROLES = ["consumer", "provider"];

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState(null);

  const readProfile = async (authUser) => {
    if (!authUser?.id) {
      throw new Error("Authenticated user profile could not be loaded.");
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, name, email, role, postcode")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!profile || !["admin", ...PUBLIC_ROLES].includes(profile.role)) {
      throw new Error("Your account profile is unavailable.");
    }

    return {
      id: profile.id,
      name: profile.name || authUser.user_metadata?.name || "",
      email: profile.email || authUser.email || "",
      role: profile.role,
      postcode: profile.postcode || "",
    };
  };

  const clearStoredSession = async () => {
    await AsyncStorage.multiRemove([USER_STORAGE_KEY, TOKEN_STORAGE_KEY]);
    setUser(null);
    setAccessToken(null);
  };

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        const session = data?.session;
        if (!session) {
          await clearStoredSession();
          return;
        }

        const userData = await readProfile(session.user);
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
        if (mounted) {
          setUser(userData);
          setAccessToken(session.access_token);
        }
      } catch (error) {
        console.error("Error loading user:", error);
        await clearStoredSession();
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadUser();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        if (!session) {
          setUser(null);
          setAccessToken(null);
          return;
        }
        setAccessToken(session.access_token);
        // Defer the profile query until the Supabase auth callback has returned.
        // This avoids holding the auth lock while making another Supabase request.
        setTimeout(() => {
          readProfile(session.user)
            .then((userData) => {
              if (!mounted) return;
              setUser(userData);
              AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
              AsyncStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
            })
            .catch((error) => {
              console.error("Error refreshing user profile:", error);
              if (mounted) {
                setUser(null);
                setAccessToken(null);
              }
            });
        }, 0);
      },
    );

    return () => {
      mounted = false;
      subscription?.subscription?.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    try {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      // Supabase Auth performs password verification and hashing; passwords are
      // never copied into profiles, AsyncStorage, or sent to the Express API.
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) throw new Error(error.message);

      const userData = await readProfile(data.user);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
      await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.session.access_token);
      setUser(userData);
      setAccessToken(data.session.access_token);
      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  };

  const signup = async (name, email, password, postcode, role) => {
    try {
      const normalizedName = String(name || "").trim();
      const normalizedEmail = String(email || "").trim().toLowerCase();
      const normalizedPostcode = String(postcode || "").trim();
      const normalizedRole = String(role || "").trim().toLowerCase();

      if (!PUBLIC_ROLES.includes(normalizedRole)) {
        throw new Error("Choose either consumer or provider.");
      }
      if (!normalizedName || !normalizedEmail || !password || !normalizedPostcode) {
        throw new Error("Please complete all required fields.");
      }

      // Supabase Auth stores the password securely; never persist it in the
      // profile table or local application storage.
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            name: normalizedName,
            postcode: normalizedPostcode,
            role: normalizedRole,
          },
        },
      });

      if (error) throw new Error(error.message);

      if (data?.session && data?.user) {
        const userData = await readProfile(data.user);
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.session.access_token);
        setUser(userData);
        setAccessToken(data.session.access_token);
      }

      return { success: true, requiresEmailConfirmation: !data?.session };
    } catch (error) {
      console.error("Signup error:", error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      await clearStoredSession();
    }
  };

  const updateProfile = async (updates) => {
    try {
      const allowedUpdates = {};
      if (updates.name !== undefined) allowedUpdates.name = updates.name;
      if (updates.postcode !== undefined) {
        allowedUpdates.postcode = updates.postcode;
      }

      if (Object.keys(allowedUpdates).length > 0) {
        await apiRequest(`/api/users/${user.id}`, {
          method: "PATCH",
          body: allowedUpdates,
        });
      }

      const nextUser = { ...user, ...allowedUpdates };
      setUser(nextUser);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      return { success: true, user: nextUser };
    } catch (error) {
      console.error("Update profile error:", error);
      return { success: false, error: error.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login, signup, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};
