import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRole) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY is required.");
}

const filePath = process.env.LOCAL_DAY_FILE || path.join(process.cwd(), "data", "day1.json");
const raw = await fs.readFile(filePath, "utf-8");
const payload = JSON.parse(raw);

const plans = Array.isArray(payload.plans) ? payload.plans : [];
const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];

if (!plans.length) {
  throw new Error("plans is empty.");
}
if (!tasks.length) {
  throw new Error("tasks is empty.");
}

const normalizedPlans = plans.map((plan) => ({
  notion_id: plan.notion_id || `local-day${plan.day_number}`,
  day_number: plan.day_number,
  title: plan.title,
  theme: plan.theme
}));

const normalizedTasks = tasks.map((task, index) => ({
  notion_id: task.notion_id || `local-day${task.day_number}-task-${index + 1}`,
  day_number: task.day_number,
  type: task.type,
  title: task.title,
  description: task.description,
  eta_minutes: task.eta_minutes ?? 10,
  order_index: task.order_index ?? index + 1,
  tier: task.tier ?? "basic",
  release_at: task.release_at ?? null,
  payload: task.payload ?? null
}));

const supabase = createClient(supabaseUrl, serviceRole);

const { error: planError } = await supabase
  .from("day_plans")
  .upsert(normalizedPlans, { onConflict: "day_number" });
if (planError) throw planError;

const { error: taskError } = await supabase
  .from("day_tasks")
  .upsert(normalizedTasks, { onConflict: "notion_id" });
if (taskError) throw taskError;

console.log(
  JSON.stringify(
    { ok: true, plans: normalizedPlans.length, tasks: normalizedTasks.length, file: filePath },
    null,
    2
  )
);
