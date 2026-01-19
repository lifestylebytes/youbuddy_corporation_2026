export type TaskType =
  | "watch_video"
  | "practice_expressions"
  | "write"
  | "record"
  | "memo"
  | "recommended"
  | "unknowns"
  | "upload_video"
  | "bonus";

export type DayPlan = {
  id: string;
  notion_id: string | null;
  day_number: number;
  title: string;
  theme: string;
  created_at: string;
};

export type DayTask = {
  id: string;
  notion_id: string | null;
  day_number: number;
  type: TaskType;
  title: string;
  description: string;
  eta_minutes: number;
  order_index: number;
  tier: "basic" | "pro";
  release_at: string | null;
  payload: Record<string, unknown> | null;
};

export type TaskCompletion = {
  id: string;
  user_id: string;
  day_task_id: string;
  day_number: number;
  completed_at: string;
};

export type Sentence = {
  id: string;
  user_id: string;
  day_task_id: string;
  content: string;
  created_at: string;
};

export type UserNote = {
  id: string;
  user_id: string;
  day_task_id: string;
  content: string;
  created_at: string;
};

export type UserVideo = {
  id: string;
  user_id: string;
  day_task_id: string;
  storage_path: string;
  created_at: string;
};

export type UserRecording = {
  id: string;
  user_id: string;
  day_task_id: string;
  storage_path: string;
  created_at: string;
};
