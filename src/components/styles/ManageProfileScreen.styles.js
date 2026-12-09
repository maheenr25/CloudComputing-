import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f9f5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    backgroundColor: "#f6faf7",
    borderBottomWidth: 1,
    borderBottomColor: "#e2eee7",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2f3a33",
    includeFontPadding: false,
  },
  backButton: {
    padding: 4,
  },
  keyboardAccessory: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#e2eee7",
    backgroundColor: "#ffffff",
  },
  accessorySpacer: {
    flex: 1,
  },
  accessoryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#eaf5ef",
  },
  accessoryButtonText: {
    fontSize: 12,
    color: "#4f8f80",
    fontWeight: "600",
    includeFontPadding: false,
  },
  content: {
    padding: 16,
  },
  flexGrow: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  card: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#2f3a33",
    marginBottom: 10,
    marginTop: 8,
    includeFontPadding: false,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2f3a33",
    marginTop: 10,
    marginBottom: 6,
    includeFontPadding: false,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e2eee7",
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    backgroundColor: "#ffffff",
  },
  inputDisabled: {
    backgroundColor: "#f2f6f3",
    color: "#8a968f",
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: 11,
    color: "#6b7c73",
    marginBottom: 8,
    includeFontPadding: false,
  },
  saveButton: {
    marginTop: 16,
    borderRadius: 10,
  },
  imageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  imageWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#e8f4ef",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  profileImage: {
    width: 64,
    height: 64,
  },
  uploadButton: {
    borderColor: "#cfe6dd",
    borderRadius: 10,
  },
});
