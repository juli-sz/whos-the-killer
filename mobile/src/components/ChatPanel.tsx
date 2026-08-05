import React, { useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import type { LobbyChatMessage } from '@wtk/shared';
import { theme } from '../theme';

interface ChatPanelProps {
  messages: LobbyChatMessage[];
  draft: string;
  setDraft: (text: string) => void;
  onSend: () => void;
  userId: string;
}

export function ChatPanel({
  messages,
  draft,
  setDraft,
  onSend,
  userId
}: ChatPanelProps) {
  const flatListRef = useRef<FlatList<LobbyChatMessage>>(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSend = () => {
    if (draft.trim()) {
      onSend();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Text style={styles.title}>💬 Chat</Text>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m, i) => `${m.ts}-${i}`}
        renderItem={({ item }) => {
          const isMe = item.senderId === userId;
          return (
            <View style={[styles.message, isMe && styles.messageMe]}>
              <Text style={styles.senderName}>
                {item.senderName}
                {isMe ? ' (Tú)' : ''}
              </Text>
              <Text style={styles.messageText}>{item.text}</Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aún no hay mensajes</Text>
          </View>
        }
        style={styles.messageList}
        contentContainerStyle={messages.length === 0 && styles.emptyContent}
        scrollEnabled={messages.length > 5}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Escribe un mensaje…"
          placeholderTextColor={theme.muted}
          value={draft}
          onChangeText={setDraft}
          maxLength={500}
          multiline
          numberOfLines={2}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !draft.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!draft.trim()}
        >
          <Text style={styles.sendBtnText}>Enviar</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    paddingVertical: 8,
    paddingHorizontal: 12
  },
  title: {
    color: theme.goldLight,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 8
  },
  messageList: {
    flex: 1,
    marginBottom: 8
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20
  },
  emptyText: {
    color: theme.muted,
    fontSize: 12,
    fontStyle: 'italic'
  },
  message: {
    marginBottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    maxWidth: '85%',
    alignSelf: 'flex-start'
  },
  messageMe: {
    backgroundColor: 'rgba(201,168,76,0.18)',
    alignSelf: 'flex-end'
  },
  senderName: {
    color: theme.muted,
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 2
  },
  messageText: {
    color: theme.cream,
    fontSize: 12,
    lineHeight: 18
  },
  inputContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: theme.border,
    paddingTop: 8
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: theme.cream,
    maxHeight: 80,
    fontSize: 12
  },
  sendBtn: {
    backgroundColor: theme.gold,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center'
  },
  sendBtnDisabled: {
    opacity: 0.4
  },
  sendBtnText: {
    color: '#1a1a1a',
    fontWeight: '800',
    fontSize: 11
  }
});
