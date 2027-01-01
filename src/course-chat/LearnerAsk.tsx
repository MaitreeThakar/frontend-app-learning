import { useCallback } from 'react';
import { useCourseId } from './useCourseId';

import { fetchLearnerMessages, sendLearnerMessage } from './api';
import MessageInput from './MessageInput';
import MessageList from './MessageList';
import { useConversation } from './useConversation';

const LearnerAsk = () => {
  const courseId = useCourseId();
  const load = useCallback((after?: number) => fetchLearnerMessages(courseId, after), [courseId]);
  const { messages, error, addMessage } = useConversation(load);

  const send = async (body: string, files: File[]) => {
    addMessage(await sendLearnerMessage(courseId, body, files));
  };

  return (
    <div className="py-2">
      <h2 className="mb-3">Ask your instructor</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="chat-layout">
        <div className="chat-main">
          <div className="chat-header">Instructor</div>
          <MessageList messages={messages} />
          <MessageInput onSend={send} placeholder="Type your question..." />
        </div>
      </div>
    </div>
  );
};

export default LearnerAsk;
