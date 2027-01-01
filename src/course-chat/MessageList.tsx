import { useEffect, useRef, useState } from 'react';

import { getConfig } from '@edx/frontend-platform';

import { ChatMessage } from './api';

interface SelectedImage {
  src: string;
  filename: string;
}

const MessageList = ({ messages }: { messages: ChatMessage[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedImage(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  let lastDay = '';

  return (
    <>
      <div className="chat-messages" ref={containerRef}>
        {messages.length === 0 && (
          <p className="text-muted text-center mt-4">No messages yet.</p>
        )}

        {messages.map((message) => {
          const date = new Date(message.created_at);
          const day = date.toDateString();
          const showDay = day !== lastDay;
          lastDay = day;

          return (
            <div key={message.id}>
              {showDay && (
                <div className="chat-day">
                  {date.toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              )}

              <div className={`chat-bubble ${message.is_mine ? 'mine' : 'theirs'}`}>
                {message.body}

                {message.attachments?.map((attachment, index) => {
                  const imageUrl = new URL(
                    attachment.url,
                    getConfig().LMS_BASE_URL,
                  ).toString();

                  return (
                    <div key={index} className="chat-attachment">
                      <button
                        type="button"
                        className="chat-image-button"
                        onClick={() => setSelectedImage({
                          src: imageUrl,
                          filename: attachment.filename,
                        })}
                        aria-label={`View ${attachment.filename} in full size`}
                      >
                        <img
                          src={imageUrl}
                          alt={attachment.filename}
                          className="chat-image"
                        />
                      </button>
                    </div>
                  );
                })}

                <span className="chat-time">
                  {date.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {selectedImage && (
        <div
          className="chat-image-overlay"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button
            type="button"
            className="chat-image-close"
            onClick={() => setSelectedImage(null)}
            aria-label="Close image preview"
          >
            &times;
          </button>

          <img
            src={selectedImage.src}
            alt={selectedImage.filename}
            className="chat-image-full"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};

export default MessageList;