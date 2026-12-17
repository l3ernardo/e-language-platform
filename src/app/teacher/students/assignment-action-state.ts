export type TeacherAssignmentActionState = {
  success: boolean;
  code?: string;
  message: string;
};

export const assignmentActionInitialState: TeacherAssignmentActionState = {
  success: false,
  message: "",
};
