import { useEffect, useRef } from 'react';

import { ChatMessage } from './api';

const MessageList = ({ messages }: { messages: ChatMessage[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages.length]);

  let lastDay = '';
  return (
    <div className="chat-messages" ref={containerRef}>
      {messages.length === 0 && <p className="text-muted text-center mt-4">No messages yet.</p>}
      {messages.map((message) => {
        const date = new Date(message.created_at);
        const day = date.toDateString();
        const showDay = day !== lastDay;
        lastDay = day;
        return (
          <div key={message.id}>
            {showDay && (
              <div className="chat-day">
                {date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            )}
            <div className={`chat-bubble ${message.is_mine ? 'mine' : 'theirs'}`}>
              {message.body}
              <span className="chat-time">
                {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default MessageList;
