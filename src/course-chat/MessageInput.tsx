import { useState } from 'react';
import type { KeyboardEvent } from 'react';

import { errorMessage } from './api';

const MAX_LENGTH = 2000;

interface MessageInputProps {
  onSend: (body: string) => Promise<void>;
  placeholder: string;
}

const MessageInput = ({ onSend, placeholder }: MessageInputProps) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const body = text.trim();
    if (!body || sending) {
      return;
    }
    setSending(true);
    setError('');
    try {
      await onSend(body);
      setText('');
    } catch (e) {
      setError(errorMessage(e));
    }
    setSending(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div>
      {error && <div className="text-danger small px-3 pt-2">{error}</div>}
      <div className="chat-input">
        <textarea
          className="form-control"
          rows={2}
          maxLength={MAX_LENGTH}
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="btn btn-brand" disabled={sending || !text.trim()} onClick={submit}>
          Send
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
