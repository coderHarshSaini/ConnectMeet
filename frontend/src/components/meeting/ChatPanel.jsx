import React, { useState, useRef, useEffect } from 'react';
import { X, Send, MessageSquare } from 'lucide-react';

export default function ChatPanel({
  isOpen = false,
  onClose,
  messages = [],
  onSendMessage,
  currentUserId,
}) {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  return (
    <aside className="w-full sm:w-80 md:w-96 bg-meetDark-surface border-l border-meetDark-border h-full flex flex-col shadow-2xl z-20 animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="h-16 px-5 border-b border-meetDark-border flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <MessageSquare className="w-5 h-5 text-brand-400" />
          <h3 className="font-semibold text-gray-100">In-call messages</h3>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-meetDark-tile transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-2.5 bg-meetDark-tile/40 text-[11px] text-gray-400 border-b border-meetDark-border">
        Messages are visible only to people in the call and are saved for this meeting.
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 py-10">
            <MessageSquare className="w-12 h-12 text-gray-600 mb-2 stroke-1" />
            <p className="text-sm font-medium">No messages yet</p>
            <p className="text-xs text-gray-500 mt-1">Send a message to everyone in the meeting.</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender === currentUserId || msg.sender?._id === currentUserId;
            return (
              <div key={msg._id || index} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className="flex items-baseline space-x-2 mb-1 px-1">
                  <span className="text-xs font-semibold text-gray-300">
                    {isMe ? 'You' : msg.senderName || msg.sender?.name || 'Participant'}
                  </span>
                  <span className="text-[10px] text-gray-500">
                    {msg.timestamp
                      ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm break-words shadow-sm ${
                    isMe
                      ? 'bg-brand-600 text-white rounded-tr-sm'
                      : 'bg-meetDark-tile text-gray-100 border border-meetDark-border rounded-tl-sm'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-3 border-t border-meetDark-border bg-meetDark-surface">
        <div className="flex items-center space-x-2 bg-meetDark-tile rounded-2xl px-3 py-1.5 border border-meetDark-border focus-within:border-brand-500 transition-colors">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Send a message to everyone..."
            className="flex-1 bg-transparent text-sm text-gray-100 placeholder-gray-500 focus:outline-none py-1.5"
            maxLength={1000}
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:hover:bg-brand-600 text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </aside>
  );
}

