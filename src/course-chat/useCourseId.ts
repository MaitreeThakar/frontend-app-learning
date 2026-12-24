import { useSelector } from 'react-redux';

export const useCourseId = (): string => useSelector(
  (state: { courseHome: { courseId: string } }) => state.courseHome.courseId,
);

export default useCourseId;
