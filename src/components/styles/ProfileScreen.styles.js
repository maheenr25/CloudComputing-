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
  content: {
    padding: 16,
  },
  profileCard: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#e8f4ef",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  profileImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2f3a33",
    includeFontPadding: false,
  },
  role: {
    fontSize: 12,
    color: "#6b7c73",
    marginTop: 4,
    includeFontPadding: false,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f4f1",
  },
  detailLabel: {
    fontSize: 12,
    color: "#7b8d83",
    includeFontPadding: false,
  },
  detailValue: {
    fontSize: 12,
    color: "#2f3a33",
    includeFontPadding: false,
  },
  editButton: {
    marginTop: 16,
    borderRadius: 10,
  },
});
