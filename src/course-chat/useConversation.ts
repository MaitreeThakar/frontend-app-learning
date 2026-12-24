import { useCallback, useEffect, useRef, useState } from 'react';

import { ChatMessage, errorMessage } from './api';

const POLL_MS = 4000;

export function useConversation(load: (after?: number) => Promise<ChatMessage[]>) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState('');
  const lastId = useRef<number | undefined>(undefined);

  const merge = useCallback((incoming: ChatMessage[], advance: boolean) => {
    if (!incoming.length) {
      return;
    }
    setMessages((previous) => {
      const known = new Set(previous.map((message) => message.id));
      const added = incoming.filter((message) => !known.has(message.id));
      return [...previous, ...added].sort((a, b) => a.id - b.id);
    });
    if (advance) {
      lastId.current = Math.max(lastId.current ?? 0, ...incoming.map((message) => message.id));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    lastId.current = undefined;
    setMessages([]);
    setError('');

    const poll = async () => {
      try {
        const incoming = await load(lastId.current);
        if (!cancelled) {
          merge(incoming, true);
          setError('');
        }
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e));
        }
      }
      if (!cancelled) {
        timer = setTimeout(poll, POLL_MS);
      }
    };
    poll();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [load, merge]);

  // A message we just sent is shown at once, but it must not move the polling
  // position, or a reply that arrived at the same moment could be skipped.
  const addMessage = useCallback((message: ChatMessage) => merge([message], false), [merge]);

  return { messages, error, addMessage };
}
