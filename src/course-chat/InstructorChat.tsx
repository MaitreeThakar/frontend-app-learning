import { useCallback, useEffect, useState } from 'react';
import { useCourseId } from './useCourseId';

import {
  ChatThread, errorMessage, fetchThreadMessages, fetchThreads, sendThreadMessage,
} from './api';
import MessageInput from './MessageInput';
import MessageList from './MessageList';
import { useConversation } from './useConversation';

const THREAD_POLL_MS = 5000;

const ThreadConversation = ({ courseId, thread }: { courseId: string; thread: ChatThread }) => {
  const load = useCallback(
    (after?: number) => fetchThreadMessages(courseId, thread.id, after),
    [courseId, thread.id],
  );
  const { messages, error, addMessage } = useConversation(load);

  const send = async (body: string, files: File[]) => {
    addMessage(await sendThreadMessage(courseId, thread.id, body, files));
  };

  return (
    <>
      <div className="chat-header">{thread.student_username}</div>
      {error && <div className="alert alert-danger m-2">{error}</div>}
      <MessageList messages={messages} />
      <MessageInput onSend={send} placeholder={`Reply to ${thread.student_username}...`} />
    </>
  );
};

const InstructorChat = () => {
  const courseId = useCourseId();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [listError, setListError] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const result = await fetchThreads(courseId);
        if (!cancelled) {
          setThreads(result);
          setListError('');
          setLoaded(true);
        }
      } catch (e) {
        if (!cancelled) {
          setListError(errorMessage(e));
          setLoaded(true);
        }
      }
      if (!cancelled) {
        timer = setTimeout(poll, THREAD_POLL_MS);
      }
    };
    poll();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [courseId]);

  const query = search.trim().toLowerCase();
  const filtered = threads.filter((thread) => thread.student_username.toLowerCase().includes(query));
  const selected = threads.find((thread) => thread.id === selectedId);

  return (
    <div className="py-2">
      <h2 className="mb-3">Student chat</h2>
      {listError && <div className="alert alert-danger">{listError}</div>}
      <div className="chat-layout">
        <div className="chat-sidebar">
          <div className="p-2 border-bottom">
            <input
              className="form-control"
              placeholder="Search students"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="chat-thread-list">
            {loaded && filtered.length === 0 && (
              <p className="text-muted text-center mt-4 px-3">
                {threads.length ? 'No matching students.' : 'No student has messaged yet.'}
              </p>
            )}
            {filtered.map((thread) => (
              <div
                key={thread.id}
                role="button"
                tabIndex={0}
                className={`chat-thread ${thread.id === selectedId ? 'active' : ''}`}
                onClick={() => setSelectedId(thread.id)}
                onKeyDown={(event) => event.key === 'Enter' && setSelectedId(thread.id)}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <strong>{thread.student_username}</strong>
                  {thread.id !== selectedId && thread.unread_count > 0 && (
                    <span className="badge badge-pill badge-primary">{thread.unread_count}</span>
                  )}
                </div>
                <div className="small text-muted text-truncate">{thread.last_message}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="chat-main">
          {selected ? (
            <ThreadConversation key={selected.id} courseId={courseId} thread={selected} />
          ) : (
            <div className="d-flex flex-grow-1 align-items-center justify-content-center text-muted">
              Select a student to open the conversation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstructorChat;
