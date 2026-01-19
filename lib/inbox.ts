import { supabaseClient } from "./supabase/client";
import type { DayPlan, DayTask } from "@/types/db";

export async function loadTodayPlan(userId: string, dayNumber: number, isPro: boolean) {
  const [{ data: plan, error: planErr }, { data: tasks, error: taskErr }] = await Promise.all([
    supabaseClient.from("day_plans").select("*").eq("day_number", dayNumber).limit(1),
    supabaseClient.from("day_tasks").select("*").eq("day_number", dayNumber).order("order_index")
  ]);

  if (planErr) throw new Error(planErr.message || "Failed to load plan");
  if (taskErr) throw new Error(taskErr.message || "Failed to load tasks");

  const { data: completions, error: completionErr } = await supabaseClient
    .from("task_completions")
    .select("day_task_id")
    .eq("user_id", userId)
    .eq("day_number", dayNumber);

  if (completionErr) throw completionErr;

  const completionSet = new Set((completions || []).map((row) => row.day_task_id));

  const now = new Date();
  const visibleTasks = (tasks as DayTask[])
    .filter((task) => (task.tier === "basic" ? true : isPro))
    .filter((task) => (task.release_at ? new Date(task.release_at) <= now : true));

  const planRow = Array.isArray(plan) ? plan[0] : null;
  if (!planRow) throw new Error("Plan not found");

  return {
    plan: planRow as DayPlan,
    tasks: visibleTasks.map((task) => ({
      ...task,
      isCompleted: completionSet.has(task.id)
    }))
  };
}

export async function loadPublicPlan(dayNumber: number) {
  const [{ data: plan, error: planErr }, { data: tasks, error: taskErr }] = await Promise.all([
    supabaseClient.from("day_plans").select("*").eq("day_number", dayNumber).limit(1),
    supabaseClient.from("day_tasks").select("*").eq("day_number", dayNumber).order("order_index")
  ]);

  if (planErr) throw new Error(planErr.message || "Failed to load plan");
  if (taskErr) throw new Error(taskErr.message || "Failed to load tasks");

  const planRow = Array.isArray(plan) ? plan[0] : null;
  if (!planRow) throw new Error("Plan not found");

  return {
    plan: planRow as DayPlan,
    tasks: (tasks as DayTask[]).map((task) => ({
      ...task,
      isCompleted: false
    }))
  };
}
