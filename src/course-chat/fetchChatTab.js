import { fetchTab } from '../course-home/data/thunks';

// Loads only the course metadata (header, tab bar, access check), like the Discussion tab.
export const fetchChatTab = (courseId) => fetchTab(courseId, 'course_chat');

export default fetchChatTab;
