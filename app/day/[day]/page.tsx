"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import TaskCard from "@/components/TaskCard";
import { loadPublicPlan } from "@/lib/inbox";
import type { DayPlan, DayTask } from "@/types/db";

export default function DayDetailPage() {
  const params = useParams<{ day: string }>();
  const dayNumber = Number(params.day ?? "1");
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [tasks, setTasks] = useState<Array<DayTask & { isCompleted?: boolean }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const data = await loadPublicPlan(dayNumber);
        setPlan(data.plan);
        setTasks(data.tasks);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (!Number.isFinite(dayNumber)) {
      setError("잘못된 날짜입니다.");
      setLoading(false);
      return;
    }

    run();
  }, [dayNumber]);

  if (loading) {
    return (
      <AppShell>
        <div className="rounded-xl bg-paper p-6 shadow-card">
          <p className="text-sm text-ash">데이터를 불러오는 중...</p>
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <div className="rounded-xl bg-paper p-6 shadow-card">
          <h2 className="text-lg font-semibold">불러오기 실패</h2>
          <p className="mt-2 text-sm text-ash">{error}</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="rounded-xl bg-paper p-6 shadow-card">
        <p className="text-xs uppercase tracking-[0.3em] text-ash">Day {dayNumber}</p>
        <h2 className="mt-2 text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          {plan?.title ?? "학습 기록"}
        </h2>
        <p className="mt-3 text-sm text-ash">{plan?.theme ?? "오늘의 목표"}</p>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onComplete={() => {}} disabled showAction={false} />
        ))}
      </section>
    </AppShell>
  );
}
