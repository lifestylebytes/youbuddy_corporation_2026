import { supabaseClient } from "./supabase/client";

export async function completeTask(params: {
  userId: string;
  dayNumber: number;
  taskId: string;
}) {
  const { userId, dayNumber, taskId } = params;
  const { error } = await supabaseClient.from("task_completions").insert([
    { user_id: userId, day_number: dayNumber, day_task_id: taskId }
  ]);

  if (error && error.code !== "23505") throw error;
}

export async function saveSentences(params: {
  userId: string;
  taskId: string;
  sentences: string[];
}) {
  const rows = params.sentences
    .map((content) => content.trim())
    .filter(Boolean)
    .map((content) => ({
      user_id: params.userId,
      day_task_id: params.taskId,
      content
    }));

  if (!rows.length) return;

  const { error } = await supabaseClient.from("user_sentences").insert(rows);
  if (error) throw error;
}

export async function saveMemo(params: {
  userId: string;
  taskId: string;
  content: string;
}) {
  const content = params.content.trim();
  if (!content) return;

  const { error } = await supabaseClient.from("user_notes").insert([
    { user_id: params.userId, day_task_id: params.taskId, content }
  ]);
  if (error) throw error;
}

export async function saveUnknownExpressions(params: {
  userId: string;
  taskId: string;
  expressions: string[];
}) {
  const rows = params.expressions
    .map((content) => content.trim())
    .filter(Boolean)
    .map((content) => ({
      user_id: params.userId,
      day_task_id: params.taskId,
      content
    }));

  if (!rows.length) return;

  const { error } = await supabaseClient.from("user_unknowns").insert(rows);
  if (error) throw error;
}

export async function saveVideo(params: {
  userId: string;
  taskId: string;
  storagePath: string;
}) {
  const { error } = await supabaseClient.from("user_videos").insert([
    { user_id: params.userId, day_task_id: params.taskId, storage_path: params.storagePath }
  ]);
  if (error) throw error;
}

export async function saveRecording(params: {
  userId: string;
  taskId: string;
  storagePath: string;
}) {
  const { error } = await supabaseClient.from("user_recordings").insert([
    { user_id: params.userId, day_task_id: params.taskId, storage_path: params.storagePath }
  ]);
  if (error) throw error;
}

export async function stampDay(params: {
  userId: string;
  dayNumber: number;
}) {
  const { error } = await supabaseClient.from("daily_stamps").insert([
    { user_id: params.userId, day_number: params.dayNumber }
  ]);
  if (error && error.code !== "23505") throw error;
}
