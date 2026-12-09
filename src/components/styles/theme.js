import { MD3LightTheme } from "react-native-paper";

export const flexiTaskTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#7fbfb0",
    primaryDark: "#4f8f80",
    background: "#f6f9f5",
    surface: "#ffffff",
    surfaceSoft: "#e9f3ef",
    text: "#2f3a33",
    textMuted: "#6b756f",
    border: "#dbe3db",
    accent: "#f7f2dc",
  },
  roundness: 12,
  fonts: {
    ...MD3LightTheme.fonts,
    regular: { fontFamily: "System", fontWeight: "400" },
    medium: { fontFamily: "System", fontWeight: "500" },
    light: { fontFamily: "System", fontWeight: "300" },
    thin: { fontFamily: "System", fontWeight: "100" },
    bodyLarge: { fontFamily: "System", fontSize: 16, lineHeight: 24, fontWeight: "400", letterSpacing: 0.5 },
    bodyMedium: { fontFamily: "System", fontSize: 14, lineHeight: 20, fontWeight: "400", letterSpacing: 0.25 },
    bodySmall: { fontFamily: "System", fontSize: 12, lineHeight: 16, fontWeight: "400", letterSpacing: 0.4 },
    labelLarge: { fontFamily: "System", fontSize: 14, lineHeight: 20, fontWeight: "500", letterSpacing: 0.1 },
    titleMedium: { fontFamily: "System", fontSize: 16, lineHeight: 24, fontWeight: "500", letterSpacing: 0.15 },
    headlineSmall: { fontFamily: "System", fontSize: 24, lineHeight: 32, fontWeight: "400", letterSpacing: 0 },
  },
};
