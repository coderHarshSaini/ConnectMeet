import { useState, useEffect, useCallback, useRef } from 'react';
import messageService from '../services/messageService';

/**
 * useChat — real-time in-meeting chat via Socket.io
 *
 * @param {object}  params
 * @param {string}  params.roomId       - Meeting ID / Socket.io room name
 * @param {object}  params.user         - Authenticated user ({ _id, name })
 * @param {object}  params.socket       - Socket.io client instance from SocketContext
 * @param {boolean} params.isChatOpen   - Whether the ChatPanel is currently visible
 *
 * @returns {{ messages, unreadCount, sendMessage, isLoadingHistory }}
 */
export const useChat = ({ roomId, user, socket, isChatOpen }) => {
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const isChatOpenRef = useRef(isChatOpen);

  // Keep ref in sync so the socket handler always reads the current value
  // without being recreated every time isChatOpen changes
  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
  }, [isChatOpen]);

  // Reset unread count when the panel is opened
  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
    }
  }, [isChatOpen]);

  // Load chat history from REST endpoint on mount
  useEffect(() => {
    if (!roomId) return;

    let mounted = true;

    async function loadHistory() {
      try {
        setIsLoadingHistory(true);
        const data = await messageService.getMeetingMessages(roomId);
        // data is { messages: [...] }  (see messageController)
        if (mounted) {
          setMessages(data.messages || []);
        }
      } catch (err) {
        // History fetch failure should not block live chat
        console.warn('[useChat] Could not load chat history:', err.message);
        if (mounted) setMessages([]);
      } finally {
        if (mounted) setIsLoadingHistory(false);
      }
    }

    loadHistory();
    return () => { mounted = false; };
  }, [roomId]);

  // Register Socket.io listener for incoming messages
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (msg) => {
      // msg: { _id, meetingId, sender, senderName, message, timestamp }
      setMessages((prev) => {
        // De-duplicate: if we already have this _id, skip (can happen on
        // optimistic adds or reconnects)
        if (msg._id && prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });

      // Bump unread count only when the chat panel is closed
      if (!isChatOpenRef.current) {
        setUnreadCount((n) => n + 1);
      }
    };

    socket.on('receive-message', handleReceiveMessage);

    return () => {
      socket.off('receive-message', handleReceiveMessage);
    };
  }, [socket]);

  /**
   * Send a message over Socket.io.
   * The server will persist it and broadcast `receive-message` back to ALL
   * sockets in the room (including sender), so we do NOT append locally —
   * we let the echo come back through `handleReceiveMessage` to keep state
   * in sync with the DB-generated _id and timestamp.
   */
  const sendMessage = useCallback(
    (text) => {
      if (!socket || !text?.trim() || !roomId) return;

      socket.emit('send-message', {
        roomId,
        message: text.trim(),
        senderId: user?._id,
        senderName: user?.name || 'Participant',
      });
    },
    [socket, roomId, user]
  );

  return { messages, unreadCount, sendMessage, isLoadingHistory };
};

export default useChat;

