import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f9f5",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#7fbfb0",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b756f",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    elevation: 4,
  },
  cardContent: {
    padding: 16,
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#e9f3ef",
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  toggleButtonActive: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    color: "#7b857f",
    fontWeight: "600",
  },
  toggleTextActive: {
    color: "#4f8f80",
  },
  modeToggle: {
    marginBottom: 20,
  },
  roleButtons: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#fafcf9",
    borderWidth: 1,
    borderColor: "#dbe3db",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  uploadRow: {
    marginTop: 4,
  },
  uploadButton: {
    backgroundColor: "#eef5f1",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#dbe3db",
  },
  uploadButtonText: {
    fontSize: 12,
    color: "#4f8f80",
    fontWeight: "600",
  },
  uploadName: {
    fontSize: 12,
    color: "#6b756f",
    marginTop: 6,
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginBottom: 8,
  },
  forgotText: {
    fontSize: 12,
    color: "#4f8f80",
    fontWeight: "600",
  },
  forgotCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#f6faf7",
    borderWidth: 1,
    borderColor: "#e2eee7",
  },
  forgotTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#2f3a33",
    marginBottom: 8,
  },
  forgotButton: {
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#7fbfb0",
  },
  forgotButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  agreementRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#7fbfb0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    marginTop: 4,
  },
  checkboxChecked: {
    backgroundColor: "#7fbfb0",
  },
  checkmark: {
    color: "#ffffff",
    fontWeight: "700",
  },
  agreementText: {
    flex: 1,
    color: "#4f8f80",
    fontSize: 13,
    lineHeight: 20,
  },
  linkText: {
    color: "#2f3a33",
    fontWeight: "700",
  },
  submitButton: {
    marginTop: 20,
    paddingVertical: 12,
    backgroundColor: "#7fbfb0",
    borderRadius: 8,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#bfe3d6",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  demoBox: {
    marginTop: 24,
    padding: 16,
    backgroundColor: "#f7f2dc",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#7fbfb0",
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4f8f80",
    marginBottom: 8,
  },
  demoText: {
    fontSize: 12,
    color: "#4f8f80",
    marginBottom: 4,
  },
});
