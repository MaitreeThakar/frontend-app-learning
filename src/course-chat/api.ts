import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';

export interface ChatAttachment {
  filename: string;
  url: string;
}
export interface ChatMessage {
  id: number;
  body: string;
  attachments: ChatAttachment[];
  created_at: string;
  from_student: boolean;
  sender: string;
  is_mine: boolean;
}

export interface ChatThread {
  id: number;
  student_username: string;
  last_message: string | null;
  last_message_at: string;
  unread_count: number;
}

const baseUrl = (courseId: string) => `${getConfig().LMS_BASE_URL}/api/course_chat/v1/courses/${courseId}`;

const afterQuery = (after?: number) => (after ? `?after=${after}` : '');



export async function fetchLearnerMessages(courseId: string, after?: number): Promise<ChatMessage[]> {
  const { data } = await getAuthenticatedHttpClient().get(`${baseUrl(courseId)}/my-thread/messages/${afterQuery(after)}`);
  return data.messages;
}

export async function sendLearnerMessage(courseId: string, body: string, files: File[]): Promise<ChatMessage> {
  // Step 1: Create FormData
  const formData = new FormData();

  // Step 2: Add message text
  formData.append('body', body);

  // Step 3: Add file if one was selected
  files.forEach((file) => {
    formData.append('files', file);
  });

  // Step 4: Send request to backend
  const { data } = await getAuthenticatedHttpClient().post(
    `${baseUrl(courseId)}/my-thread/messages/`,
    formData,
  );

  return data;
}

export async function fetchThreads(courseId: string): Promise<ChatThread[]> {
  const { data } = await getAuthenticatedHttpClient().get(
    `${baseUrl(courseId)}/threads/`,
  );
  return data.threads;
}


export async function fetchThreadMessages(courseId: string, threadId: number, after?: number): Promise<ChatMessage[]> {
  const { data } = await getAuthenticatedHttpClient().get(
    `${baseUrl(courseId)}/threads/${threadId}/messages/${afterQuery(after)}`,
  );
  return data.messages;
}

export async function sendThreadMessage(courseId: string, threadId: number, body: string, files: File[]): Promise<ChatMessage> {
  const formData = new FormData();

  formData.append('body', body);


  files.forEach((file) => {
    formData.append('files', file);
  });


  const { data } = await getAuthenticatedHttpClient().post(
    `${baseUrl(courseId)}/threads/${threadId}/messages/`,
    formData,
  );

  return data;
}

export function errorMessage(error: unknown): string {
  const response = (error as { response?: { status?: number; data?: { error?: string } } })?.response;
  if (response?.status === 403) {
    return 'You do not have access to this chat.';
  }
  if (response?.status === 404) {
    return 'Course not found.';
  }
  if (response?.data?.error === 'message-too-long') {
    return 'That message is too long.';
  }
  if (response?.data?.error === 'empty-message') {
    return 'Type a message first.';
  }
  return 'Something went wrong. Please try again.';
}
