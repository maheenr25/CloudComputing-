import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../store/AuthContext";
import { useAppData } from "../store/AppDataContext";
import { styles } from "../styles/MessagingScreen.styles";

export default function MessagingScreen({ route, navigation }) {
  const { user } = useAuth();
  const { users, bookings, messages, messageError, createMessage } = useAppData();
  const { receiverId, bookingId } = route.params || {};
  const messagesListRef = useRef(null);
  const [selectedConversation, setSelectedConversation] = useState(
    receiverId || null,
  );
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);

  // Get all unique conversations for current user
  const conversations = users.filter((u) => {
    if (u.id === user?.id) return false;
    if (receiverId && u.id === receiverId) return true;
    return messages.some(
      (m) =>
        (m.senderId === user?.id && m.receiverId === u.id) ||
        (m.senderId === u.id && m.receiverId === user?.id),
    );
  });

  const conversationBookings = bookings.filter(
    (booking) =>
      (booking.consumerId === user?.id &&
        booking.providerId === selectedConversation) ||
      (booking.providerId === user?.id &&
        booking.consumerId === selectedConversation),
  );
  const selectedBooking =
    conversationBookings.find((booking) => booking.id === bookingId) ||
    conversationBookings[0];
  const selectedUser = users.find((u) => u.id === selectedConversation);

  // Get messages for selected conversation
  const selectedMessages = selectedConversation
    ? messages
        .filter(
          (m) =>
            (m.senderId === user?.id &&
              m.receiverId === selectedConversation) ||
            (m.senderId === selectedConversation && m.receiverId === user?.id),
        )
        .filter((message) => !selectedBooking || message.bookingId === selectedBooking.id)
        .sort(
          (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        )
    : [];

  useEffect(() => {
    if (!selectedConversation || !messagesListRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      messagesListRef.current?.scrollToEnd({ animated: true });
    }, 50);

    return () => clearTimeout(timer);
  }, [selectedConversation, selectedMessages.length]);

  useEffect(() => {
    if (messageError) {
      Toast.show({
        type: "error",
        text1: "Messages unavailable",
        text2: messageError,
      });
    }
  }, [messageError]);

  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedConversation || sending) return;

    setSending(true);

    try {
      const data = await createMessage({
        receiverId: selectedConversation,
        bookingId: selectedBooking?.id,
        content: messageText,
        senderId: user?.id,
      });

      if (data.success) {
        Toast.show({
          type: "success",
          text1: "Message sent!",
          text2: "Your message has been delivered.",
        });
        setMessageText("");
      } else {
        throw new Error(data.error || "Failed to send message");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      Toast.show({
        type: "error",
        text1: "Failed to send",
        text2: "Please try again later.",
      });
    } finally {
      setSending(false);
    }
  };

  const renderConversation = ({ item }) => {
    const lastMessage = messages
      .filter(
        (m) =>
          (m.senderId === user?.id && m.receiverId === item.id) ||
          (m.senderId === item.id && m.receiverId === user?.id),
      )
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )[0];

    return (
      <TouchableOpacity
        style={[
          styles.conversationItem,
          selectedConversation === item.id && styles.conversationItemActive,
        ]}
        onPress={() => setSelectedConversation(item.id)}
      >
        <View style={styles.avatar}>
          <Icon name="account" size={24} color="#666" />
        </View>
        <View style={styles.conversationInfo}>
          <Text style={styles.conversationName}>{item.name}</Text>
          <Text style={styles.conversationMessage} numberOfLines={1}>
            {lastMessage?.content || "No messages yet"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderMessage = ({ item }) => {
    const isOwn = item.senderId === user?.id;
    return (
      <View
        style={[
          styles.messageContainer,
          isOwn ? styles.messageOwn : styles.messageOther,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isOwn ? styles.messageBubbleOwn : styles.messageBubbleOther,
          ]}
        >
          <Text style={[styles.messageText, isOwn && styles.messageTextOwn]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isOwn && styles.messageTimeOwn]}>
            {new Date(item.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#2f3a33" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Conversations List */}
        <View style={styles.conversationsList}>
          <Text style={styles.sectionTitle}>Conversations</Text>
          {conversations.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No conversations</Text>
            </View>
          ) : (
            <FlatList
              data={conversations}
              renderItem={renderConversation}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={
                Platform.OS === "ios" ? "interactive" : "on-drag"
              }
            />
          )}
        </View>

        {/* Messages Area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
          style={styles.messagesArea}
        >
          {selectedConversation && selectedUser ? (
            <>
              {/* Chat Header */}
              <View style={styles.chatHeader}>
                <View style={styles.avatar}>
                  <Icon name="account" size={24} color="#666" />
                </View>
                <View>
                  <Text style={styles.chatName}>{selectedUser.name}</Text>
                  <Text style={styles.chatRole}>{selectedUser.role}</Text>
                </View>
              </View>

              {/* Messages */}
              <FlatList
                ref={messagesListRef}
                data={selectedMessages}
                renderItem={renderMessage}
                keyExtractor={(item) => item.id}
                style={styles.messagesList}
                contentContainerStyle={styles.messagesContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={
                  Platform.OS === "ios" ? "interactive" : "on-drag"
                }
                onContentSizeChange={() =>
                  messagesListRef.current?.scrollToEnd({ animated: true })
                }
              />

              {selectedBooking ? (
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    value={messageText}
                    onChangeText={setMessageText}
                    placeholder="Type a message..."
                    multiline
                    editable={!sending}
                  />
                  <TouchableOpacity
                    style={[
                      styles.sendButton,
                      sending && styles.sendButtonDisabled,
                    ]}
                    onPress={handleSendMessage}
                    disabled={sending}
                  >
                    <Icon name="send" size={24} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.emptyText}>
                  Messaging is available through a booking request.
                </Text>
              )}
            </>
          ) : (
            <View style={styles.emptyChat}>
              <Icon name="message-text-outline" size={64} color="#ccc" />
              <Text style={styles.emptyChatText}>
                Select a conversation to start messaging
              </Text>
            </View>
          )}
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}
