"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Stamp = { day_number: number; stamped_at: string };
type Plan = { day_number: number; title: string; theme: string };
type Task = { id: string; day_number: number; title: string; description: string; order_index: number };
type Completion = { day_task_id: string };

export default function HistoryPage() {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [exportStatus, setExportStatus] = useState<"idle" | "done" | "error">("idle");

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      const [{ data: stampRows }, { data: planRows }, { data: taskRows }, { data: completionRows }] =
        await Promise.all([
        supabaseClient
          .from("daily_stamps")
          .select("day_number, stamped_at")
          .eq("user_id", user.id)
          .order("day_number", { ascending: true }),
        supabaseClient.from("day_plans").select("day_number, title, theme").order("day_number"),
        supabaseClient
          .from("day_tasks")
          .select("id, day_number, title, description, order_index")
          .order("day_number")
          .order("order_index"),
        supabaseClient
          .from("task_completions")
          .select("day_task_id")
          .eq("user_id", user.id)
      ]);

      setStamps(stampRows || []);
      setPlans(planRows || []);
      setTasks(taskRows || []);
      setCompletions(completionRows || []);
    };

    run();
  }, []);

  const completionSet = useMemo(
    () => new Set(completions.map((item) => item.day_task_id)),
    [completions]
  );

  const reportDays = useMemo(() => {
    const dayNumbers = new Set<number>();
    plans.forEach((plan) => dayNumbers.add(plan.day_number));
    stamps.forEach((stamp) => dayNumbers.add(stamp.day_number));
    tasks.forEach((task) => dayNumbers.add(task.day_number));
    return Array.from(dayNumbers).sort((a, b) => a - b);
  }, [plans, stamps, tasks]);

  const onExportPdf = () => {
    window.print();
  };

  const onExportNotion = async () => {
    setExportStatus("idle");
    const { data } = await supabaseClient.auth.getSession();
    const session = data.session;
    if (!session) {
      setExportStatus("error");
      return;
    }
    const res = await fetch("/api/notion/export", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });
    setExportStatus(res.ok ? "done" : "error");
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
            학습 리포트
          </h2>
          <p className="mt-1 text-sm text-ash">미션 1부터 순서대로 정리된 보고서입니다.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            className="rounded-full border border-slate/20 px-4 py-2 text-sm text-slate"
            onClick={onExportPdf}
          >
            PDF 내보내기
          </button>
          <button
            className="rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
            onClick={onExportNotion}
          >
            노션으로 내보내기
          </button>
        </div>
      </div>
      {exportStatus === "done" && <p className="mt-3 text-xs text-moss">노션으로 내보냈습니다.</p>}
      {exportStatus === "error" && <p className="mt-3 text-xs text-ember">내보내기 실패.</p>}
      <div className="mt-6 space-y-6">
        {reportDays.map((dayNumber) => {
          const plan = plans.find((item) => item.day_number === dayNumber);
          const stamp = stamps.find((item) => item.day_number === dayNumber);
          const dayTasks = tasks.filter((task) => task.day_number === dayNumber);
          return (
            <section key={`report-${dayNumber}`} className="rounded-xl bg-paper p-6 shadow-card">
              <p className="text-xs uppercase tracking-[0.2em] text-ash">Day {dayNumber}</p>
              <h3 className="mt-2 text-lg font-semibold">{plan?.title ?? "오늘의 미션"}</h3>
              {plan?.theme && <p className="mt-1 text-sm text-ash">{plan.theme}</p>}
              {stamp && (
                <p className="mt-2 text-xs text-slate">
                  완료 시각: {new Date(stamp.stamped_at).toLocaleString()}
                </p>
              )}
              <div className="mt-4 space-y-3">
                {dayTasks.map((task, index) => (
                  <div key={task.id} className="rounded-lg border border-slate/10 p-3">
                    <div className="flex items-center justify-between text-xs text-ash">
                      <span>
                        {index + 1}. {task.title}
                      </span>
                      <span className={completionSet.has(task.id) ? "text-ember" : "text-ash"}>
                        {completionSet.has(task.id) ? "완료" : "진행 전"}
                      </span>
                    </div>
                    {task.description && (
                      <p className="mt-2 text-sm text-ash whitespace-pre-line">
                        {task.description}
                      </p>
                    )}
                  </div>
                ))}
                {!dayTasks.length && <p className="text-sm text-ash">등록된 미션이 없습니다.</p>}
              </div>
            </section>
          );
        })}
        {!reportDays.length && (
          <div className="rounded-xl bg-paper p-6 shadow-card">
            <p className="text-sm text-ash">완료 기록이 아직 없습니다.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
