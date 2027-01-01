import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import EmojiPicker from 'emoji-picker-react';

import { errorMessage } from './api';

const MAX_LENGTH = 2000;
const MAX_IMAGE_SIZE = 3 * 1024 * 1024;
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 5;

const ACCEPTED_IMAGE_TYPES = [
  'image/gif',
  'image/png',
  'image/jpeg',
  'image/webp',
];

const ACCEPTED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
];

interface MessageInputProps {
  onSend: (body: string, files: File[]) => Promise<void>;
  placeholder: string;
}

const MessageInput = ({ onSend, placeholder }: MessageInputProps) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  // Close the emoji picker when clicking outside it.
  useEffect(() => {
    if (!showEmojiPicker) return;

    const handleClickOutside = (event: PointerEvent) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target as Node)
      ) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // Create preview URLs only for selected images.
  useEffect(() => {
    const urls = files.map((file) => (
      ACCEPTED_IMAGE_TYPES.includes(file.type)
        ? URL.createObjectURL(file)
        : ''
    ));

    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [files]);

  // Insert the selected emoji at the current cursor position.
  const handleEmojiClick = (emoji: string) => {
    const textarea = textareaRef.current;

    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const updatedText =
      text.slice(0, start) + emoji + text.slice(end);

    if (updatedText.length > MAX_LENGTH) {
      setError(`Message cannot exceed ${MAX_LENGTH} characters.`);
      return;
    }

    setText(updatedText);
    setError('');

    requestAnimationFrame(() => {
      textarea.focus();

      const newCursorPosition = start + emoji.length;
      textarea.setSelectionRange(newCursorPosition, newCursorPosition);
    });
  };

  // Validate and store selected attachments.
  const handleFileChange = (selectedFiles: FileList | null) => {
    setError('');

    const newFiles = Array.from(selectedFiles || []);

    if (newFiles.length === 0) return;

    if (newFiles.length > MAX_FILES) {
      setError('You can attach a maximum of 5 files per message.');

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      return;
    }

    for (const file of newFiles) {
      if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        if (file.size > MAX_IMAGE_SIZE) {
          setError('Each image must be 3 MB or smaller.');

          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }

          return;
        }
      } else if (ACCEPTED_DOCUMENT_TYPES.includes(file.type)) {
        if (file.size > MAX_DOCUMENT_SIZE) {
          setError('Each document must be 5 MB or smaller.');

          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }

          return;
        }
      } else {
        setError('This file type is not supported.');

        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }

        return;
      }
    }

    setFiles(newFiles);
  };

  // Remove an individual selected attachment.
  const removeFile = (index: number) => {
    setFiles((currentFiles) =>
      currentFiles.filter((_, fileIndex) => fileIndex !== index),
    );

    setError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const submit = async () => {
    const body = text.trim();

    if ((!body && files.length === 0) || sending) return;

    setSending(true);
    setError('');

    try {
      await onSend(body, files);

      setText('');
      setFiles([]);
      setShowEmojiPicker(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div>
      {error && (
        <div className="text-danger small px-3 pt-2">
          {error}
        </div>
      )}

      {/* Preview selected images and display selected documents. */}
      {files.length > 0 && (
        <div className="chat-file-previews">
          {files.map((file, index) => {
            const isImage = ACCEPTED_IMAGE_TYPES.includes(file.type);

            return (
              <div
                className="chat-file-preview"
                key={`${file.name} -${index} `}
              >
                {isImage ? (
                  <img
                    src={previewUrls[index]}
                    alt={`Selected image ${index + 1} `}
                    className="chat-file-preview-image"
                  />
                ) : (
                  <div className="chat-document-preview">
                    <span className="chat-document-icon">
                      📄
                    </span>
                  </div>
                )}

                <span className="chat-file-name" title={file.name}>
                  {file.name}
                </span>

                <button
                  type="button"
                  className="chat-file-remove"
                  onClick={() => removeFile(index)}
                  disabled={sending}
                  aria-label={`Remove ${file.name} `}
                >
                  &times;
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="chat-input">
        <div className="chat-emoji-picker-wrapper" ref={emojiPickerRef}>
          <button
            type="button"
            className="btn btn-light chat-emoji-button"
            onClick={() => setShowEmojiPicker((current) => !current)}
            disabled={sending}
            aria-label="Choose emoji"
            title="Choose emoji"
          >
            😊
          </button>

          {showEmojiPicker && (
            <div className="chat-emoji-picker">
              <EmojiPicker
                onEmojiClick={(emojiData) => handleEmojiClick(emojiData.emoji)}
                width={320}
                height={400}
              />
            </div>
          )}
        </div>

        <textarea
          ref={textareaRef}
          className="form-control"
          rows={2}
          maxLength={MAX_LENGTH}
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={sending}
        />

        <input
          type="file"
          accept="image/gif,image/png,image/jpeg,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
          multiple
          ref={fileInputRef}
          onChange={(event) => handleFileChange(event.target.files)}
          disabled={sending}
        />

        <button
          type="button"
          className="btn btn-brand"
          disabled={sending || (!text.trim() && files.length === 0)}
          onClick={submit}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default MessageInput;