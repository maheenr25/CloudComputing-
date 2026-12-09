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
    flexDirection: "row",
  },
  conversationsList: {
    width: "35%",
    backgroundColor: "#ffffff",
    borderRightWidth: 1,
    borderRightColor: "#e2e8e0",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8e0",
  },
  latestMessageCard: {
    margin: 12,
    padding: 12,
    backgroundColor: "#f2f6f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#dff1ea",
  },
  latestMessageLabel: {
    fontSize: 11,
    color: "#6b756f",
    marginBottom: 4,
  },
  latestMessageName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2f3a33",
  },
  latestMessageText: {
    fontSize: 12,
    color: "#6b756f",
    marginTop: 6,
  },
  conversationItem: {
    flexDirection: "row",
    padding: 12,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#eef2ed",
  },
  conversationItemActive: {
    backgroundColor: "#dff1ea",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e6f4ef",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  conversationInfo: {
    flex: 1,
  },
  conversationName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2f3a33",
    marginBottom: 4,
  },
  conversationMessage: {
    fontSize: 12,
    color: "#6b756f",
  },
  messagesArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8e0",
  },
  chatName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2f3a33",
  },
  chatRole: {
    fontSize: 12,
    color: "#6b756f",
    marginTop: 2,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  messageContainer: {
    marginBottom: 12,
  },
  messageOwn: {
    alignItems: "flex-end",
  },
  messageOther: {
    alignItems: "flex-start",
  },
  messageBubble: {
    maxWidth: "70%",
    borderRadius: 16,
    padding: 12,
  },
  messageBubbleOwn: {
    backgroundColor: "#7fbfb0",
  },
  messageBubbleOther: {
    backgroundColor: "#f2f6f2",
  },
  messageText: {
    fontSize: 14,
    color: "#2f3a33",
  },
  messageTextOwn: {
    color: "#fff",
  },
  messageTime: {
    fontSize: 10,
    color: "#6b756f",
    marginTop: 4,
  },
  messageTimeOwn: {
    color: "#dff1ea",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#e2e8e0",
    backgroundColor: "#ffffff",
    alignItems: "center",
  },
  input: {
    flex: 1,
    backgroundColor: "#fafcf9",
    borderWidth: 1,
    borderColor: "#dbe3db",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 100,
    marginRight: 8,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#7fbfb0",
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  emptyState: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#9aa29d",
  },
  emptyChat: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyChatText: {
    fontSize: 14,
    color: "#9aa29d",
    marginTop: 16,
  },
});
