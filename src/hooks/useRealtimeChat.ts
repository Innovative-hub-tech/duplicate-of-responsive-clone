import { useState, useCallback, useEffect, useRef } from 'react';
import {
  doc,
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  query,
  onSnapshot,
  where,
  limit,
  QuerySnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: number;
  read: boolean;
}

export const useRealtimeChat = (currentUserId: string | undefined) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const unsubRef = useRef<null | (() => void)>(null);
  const sentCacheRef = useRef<ChatMessage[]>([]);
  const receivedCacheRef = useRef<ChatMessage[]>([]);

  useEffect(() => {
    // cleanup previous
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }

    if (!currentUserId) {
      setMessages([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const messagesRef = collection(db, 'chatMessages');

    // Subscribe to 2 queries (sent + received) - no orderBy to avoid composite index requirement
    const qSent = query(
      messagesRef,
      where('senderId', '==', currentUserId),
      limit(1000)
    );

    const qReceived = query(
      messagesRef,
      where('receiverId', '==', currentUserId),
      limit(1000)
    );

    const toMessages = (snapshot: QuerySnapshot<DocumentData>) => {
      const list: ChatMessage[] = [];
      snapshot.forEach((d) => {
        const data: any = d.data();
        const ts = typeof data?.timestamp === 'number' ? data.timestamp : Date.now();
        list.push({
          id: d.id,
          senderId: data.senderId,
          senderName: data.senderName || 'Unknown',
          receiverId: data.receiverId,
          content: data.content || '',
          timestamp: ts,
          read: data.read || false,
        });
      });
      return list;
    };

    const merge = () => {
      const byId = new Map<string, ChatMessage>();
      [...sentCacheRef.current, ...receivedCacheRef.current].forEach((m) => byId.set(m.id, m));
      const merged = Array.from(byId.values()).sort((a, b) => a.timestamp - b.timestamp);
      setMessages(merged);
      setLoading(false);
      setError(null);
    };

    const unsubSent = onSnapshot(
      qSent,
      (snap) => {
        sentCacheRef.current = toMessages(snap);
        merge();
      },
      (err) => {
        console.error('Error fetching sent messages:', err);
        setLoading(false);
        setError('Connection timeout - messages may not be available');
      }
    );

    const unsubReceived = onSnapshot(
      qReceived,
      (snap) => {
        receivedCacheRef.current = toMessages(snap);
        merge();
      },
      (err) => {
        console.error('Error fetching received messages:', err);
        setLoading(false);
        setError('Connection timeout - messages may not be available');
      }
    );

    unsubRef.current = () => {
      unsubSent();
      unsubReceived();
    };

    return () => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
    };
  }, [currentUserId]);

  const sendMessage = useCallback(
    async (receiverId: string, content: string, senderName: string): Promise<boolean> => {
      if (!currentUserId || !receiverId || !content.trim()) return false;

      try {
        const messagesRef = collection(db, 'chatMessages');
        await addDoc(messagesRef, {
          senderId: currentUserId,
          senderName,
          receiverId,
          content: content.trim(),
          timestamp: Date.now(),
          read: false,
        });
        return true;
      } catch (err) {
        console.error('Error sending message:', err);
        return false;
      }
    },
    [currentUserId]
  );

  const markAsRead = useCallback(
    async (otherUserId: string): Promise<void> => {
      if (!currentUserId) return;

      try {
        // Find unread messages sent TO current user FROM otherUserId
        const unreadMessages = messages.filter(
          (msg) =>
            msg.senderId === otherUserId &&
            msg.receiverId === currentUserId &&
            !msg.read
        );

        // Mark each as read
        await Promise.all(
          unreadMessages.map((msg) => {
            const messageRef = doc(db, 'chatMessages', msg.id);
            return updateDoc(messageRef, { read: true });
          })
        );
      } catch (err) {
        console.error('Error marking messages as read:', err);
      }
    },
    [currentUserId, messages]
  );

  const deleteMessage = useCallback(async (messageId: string): Promise<boolean> => {
    try {
      const messageRef = doc(db, 'chatMessages', messageId);
      await deleteDoc(messageRef);
      return true;
    } catch (err) {
      console.error('Error deleting message:', err);
      return false;
    }
  }, []);

  const deleteConversation = useCallback(
    async (otherUserId: string): Promise<boolean> => {
      if (!currentUserId) return false;

      try {
        const conversationMessages = messages.filter(
          (msg) =>
            (msg.senderId === currentUserId && msg.receiverId === otherUserId) ||
            (msg.senderId === otherUserId && msg.receiverId === currentUserId)
        );

        await Promise.all(
          conversationMessages.map((msg) => {
            const messageRef = doc(db, 'chatMessages', msg.id);
            return deleteDoc(messageRef);
          })
        );

        return true;
      } catch (err) {
        console.error('Error deleting conversation:', err);
        return false;
      }
    },
    [currentUserId, messages]
  );

  const getConversationMessages = useCallback(
    (otherUserId: string): ChatMessage[] => {
      if (!currentUserId) return [];
      return messages.filter(
        (msg) =>
          (msg.senderId === currentUserId && msg.receiverId === otherUserId) ||
          (msg.senderId === otherUserId && msg.receiverId === currentUserId)
      );
    },
    [currentUserId, messages]
  );

  return {
    messages,
    loading,
    error,
    sendMessage,
    markAsRead,
    deleteMessage,
    deleteConversation,
    getConversationMessages,
  };
};
