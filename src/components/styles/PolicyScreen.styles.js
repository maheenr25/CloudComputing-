import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f9f5",
    paddingTop: 50,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8e0",
    backgroundColor: "#ffffff",
  },
  backText: {
    color: "#4f8f80",
    fontSize: 16,
    fontWeight: "700",
  },
  title: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    color: "#2f3a33",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  bodyText: {
    fontSize: 14,
    color: "#4f8f80",
    lineHeight: 22,
  },
});
