import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f9f5",
  },
  header: {
    backgroundColor: "#ffffff",
    padding: 20,
    paddingTop: 50,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8e0",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2f3a33",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2f3a33",
    marginBottom: 12,
    includeFontPadding: false,
  },
  emptyText: {
    fontSize: 12,
    color: "#9aa29d",
    includeFontPadding: false,
  },
  overviewCard: {
    marginBottom: 16,
    backgroundColor: "#ffffff",
  },
  overviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
    includeFontPadding: false,
  },
  overviewSub: {
    fontSize: 12,
    color: "#6b756f",
    marginTop: 2,
    includeFontPadding: false,
  },
  statusChip: {
    backgroundColor: "#eef5f1",
  },
  overviewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  overviewLabel: {
    fontSize: 12,
    color: "#6b756f",
    includeFontPadding: false,
  },
  overviewValue: {
    fontSize: 12,
    color: "#2f3a33",
    fontWeight: "600",
    includeFontPadding: false,
  },
  bookingCard: {
    marginBottom: 16,
    backgroundColor: "#ffffff",
  },
  bookingTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 4,
  },
  bookingProvider: {
    fontSize: 14,
    color: "#6b756f",
    marginBottom: 8,
  },
  bookingDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailText: {
    fontSize: 12,
    color: "#6b756f",
    marginLeft: 4,
  },
  breakdownCard: {
    marginBottom: 16,
    backgroundColor: "#ffffff",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  breakdownLabel: {
    fontSize: 14,
    color: "#6b756f",
  },
  breakdownValue: {
    fontSize: 14,
    color: "#2f3a33",
    fontWeight: "500",
  },
  totalRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e2e8e0",
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7fbfb0",
  },
  infoBox: {
    backgroundColor: "#d6eef6",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  infoText: {
    fontSize: 12,
    color: "#4a7a8c",
  },
  paymentCard: {
    marginBottom: 16,
    backgroundColor: "#ffffff",
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  radioLabel: {
    fontSize: 14,
    color: "#2f3a33",
    marginLeft: 8,
  },
  cardForm: {
    marginTop: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#fafcf9",
    borderWidth: 1,
    borderColor: "#dbe3db",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  payButton: {
    marginBottom: 32,
  },
  payButtonContent: {
    paddingVertical: 8,
  },
  successContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#7fbfb0",
    marginBottom: 8,
  },
  successText: {
    fontSize: 16,
    color: "#6b756f",
    marginBottom: 32,
  },
  receiptCard: {
    width: "100%",
    backgroundColor: "#ffffff",
    marginBottom: 24,
  },
  receiptTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 16,
  },
  receiptRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  receiptLabel: {
    fontSize: 14,
    color: "#6b756f",
  },
  receiptValue: {
    fontSize: 14,
    color: "#2f3a33",
    fontWeight: "500",
  },
  receiptTotal: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e2e8e0",
    marginTop: 8,
  },
  receiptTotalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
  },
  receiptTotalValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7fbfb0",
  },
  remainingBox: {
    backgroundColor: "#fbe3bd",
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  remainingText: {
    fontSize: 12,
    color: "#9a6b3f",
  },
  doneButton: {
    width: "100%",
  },
});
