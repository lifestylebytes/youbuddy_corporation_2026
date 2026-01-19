"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import TaskCard from "@/components/TaskCard";
import SentenceForm from "@/components/SentenceForm";
import MemoForm from "@/components/MemoForm";
import UnknownForm from "@/components/UnknownForm";
import VideoUpload from "@/components/VideoUpload";
import AudioUpload from "@/components/AudioUpload";
import { supabaseClient } from "@/lib/supabase/client";
import { calculateDayNumber } from "@/lib/day";
import { loadPublicPlan, loadTodayPlan } from "@/lib/inbox";
import { completeTask, stampDay } from "@/lib/tasks";
import type { DayPlan, DayTask } from "@/types/db";

export default function HomePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [dayNumber, setDayNumber] = useState<number>(1);
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [tasks, setTasks] = useState<Array<DayTask & { isCompleted?: boolean }>>([]);
  const [isPro, setIsPro] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const cardSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await supabaseClient.auth.getSession();
        const user = data.session?.user;
        if (!user) {
          const publicDay = 1;
          const inbox = await loadPublicPlan(publicDay);
          setDayNumber(publicDay);
          setPlan(inbox.plan);
          setTasks(inbox.tasks);
          setLoading(false);
          return;
        }

        setUserId(user.id);

        const { data: profileRows, error: profileErr } = await supabaseClient
          .from("profiles")
          .select("start_date, is_pro")
          .eq("id", user.id)
          .limit(1);

        if (profileErr) throw new Error(profileErr.message || "Failed to load profile");

        let profile = Array.isArray(profileRows) ? profileRows[0] : null;
        if (!profile) {
          const today = new Date().toISOString().slice(0, 10);
          const { data: inserted, error: insertErr } = await supabaseClient
            .from("profiles")
            .insert([{ id: user.id, email: user.email ?? "", start_date: today }])
            .select("start_date, is_pro")
            .limit(1);
          if (insertErr) throw new Error(insertErr.message || "Failed to create profile");
          profile = inserted?.[0] ?? null;
        }

        if (!profile) {
          throw new Error("Failed to load profile");
        }

        const computedDay = calculateDayNumber(profile.start_date);
        setDayNumber(computedDay);
        setIsPro(Boolean(profile.is_pro));

        const inbox = await loadTodayPlan(user.id, computedDay, Boolean(profile.is_pro));
        setPlan(inbox.plan);
        setTasks(inbox.tasks);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  useEffect(() => {
    if (!tasks.length) return;
    if (started) return;
    const firstIncomplete = tasks.findIndex((task) => !task.isCompleted);
    setActiveIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
  }, [tasks, started]);

  const requiredTasks = useMemo(
    () => tasks.filter((task) => (task.payload as { required?: boolean } | null)?.required !== false),
    [tasks]
  );

  const onComplete = async (taskId: string) => {
    if (!userId) return;
    await completeTask({ userId, dayNumber, taskId });
    setTasks((prev) => {
      const updated = prev.map((task) =>
        task.id === taskId ? { ...task, isCompleted: true } : task
      );
      setActiveIndex((prevIndex) => Math.min(prevIndex + 1, updated.length - 1));
      return updated;
    });

    const allDone = requiredTasks.every((task) => task.id === taskId || task.isCompleted);
    if (allDone) {
      await stampDay({ userId, dayNumber });
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="rounded-xl bg-paper p-6 shadow-card">
          <p className="text-sm text-ash">오늘 미션을 불러오는 중...</p>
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
      {!userId && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          로그인 없이 미리보기 중입니다. 완료/저장은 로그인 후 가능합니다.
        </div>
      )}
      <section className="rounded-xl bg-paper p-6 shadow-card">
        <p className="text-xs uppercase tracking-[0.3em] text-ash">Day {dayNumber}</p>
        <h2 className="mt-2 text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          {plan?.title ?? "오늘의 회사 미션"}
        </h2>
        <p className="mt-3 text-sm text-ash">
          {plan?.theme ?? "업무 상황에서 바로 쓰는 비즈니스 영어 루틴"}
        </p>
        {isPro && (
          <span className="mt-3 inline-flex rounded-full bg-slate/10 px-3 py-1 text-xs text-slate">
            Pro 멤버 전용 미션 포함
          </span>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            className="inline-flex items-center rounded-full bg-ember px-5 py-2 text-sm font-semibold text-paper"
            onClick={() => {
              setStarted(true);
              const firstIncomplete = tasks.findIndex((task) => !task.isCompleted);
              setActiveIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
              cardSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            오늘 시작하기
          </button>
          {!userId && (
            <span className="text-xs text-ash">로그인하면 완료 체크가 가능합니다.</span>
          )}
        </div>
      </section>

      {!started && (
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {tasks.slice(0, 3).map((task) => {
            const intensity = (task.payload as { intensity?: string } | null)?.intensity;
            const badge =
              intensity === "light" ? "라이트 데이" : intensity === "heavy" ? "집중 데이" : null;

            return (
              <div key={`summary-${task.id}`} className="rounded-xl bg-paper p-5 shadow-card">
                <p className="text-xs uppercase tracking-[0.2em] text-ash">오늘의 업무</p>
                <h3
                  className="mt-2 text-lg font-semibold text-ink"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {task.title}
                </h3>
                <p className="mt-2 text-sm text-ash">{task.description}</p>
                <span className="mt-3 inline-flex rounded-full bg-ember/10 px-3 py-1 text-xs text-ember">
                  {task.eta_minutes}분 예상
                </span>
                {badge && (
                  <span className="mt-2 inline-flex rounded-full bg-slate/10 px-3 py-1 text-xs text-slate">
                    {badge}
                  </span>
                )}
              </div>
            );
          })}
        </section>
      )}

      {started && (
        <section className="mt-8" ref={cardSectionRef}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">오늘 업무 카드</h3>
          <span className="text-xs text-ash">
            {tasks.length ? `${activeIndex + 1} / ${tasks.length}` : "0 / 0"}
          </span>
        </div>
        <div className="mt-4 rounded-full bg-slate/10">
          <div
            className="h-2 rounded-full bg-ember transition-all"
            style={{
              width: tasks.length ? `${((activeIndex + 1) / tasks.length) * 100}%` : "0%"
            }}
          />
        </div>
        <div className="mt-4 rounded-xl bg-paper p-5 shadow-card">
          <p className="text-xs uppercase tracking-[0.2em] text-ash">오늘의 목표</p>
          <h4 className="mt-2 text-lg font-semibold" style={{ fontFamily: "var(--font-display)" }}>
            오늘 해야 할 일
          </h4>
          <div className="mt-3 space-y-2 text-sm text-ash">
            {tasks.map((task, index) => (
              <div key={`todo-${task.id}`} className="flex items-center justify-between">
                <span className={index === activeIndex ? "text-ink" : ""}>
                  {index + 1}. {task.title}
                </span>
                <span className="text-xs text-ash">{task.eta_minutes}분</span>
              </div>
            ))}
            {!tasks.length && <p>오늘 카드가 아직 없습니다.</p>}
          </div>
        </div>
        <div className="mt-5">
          {tasks[activeIndex] ? (
            <TaskCard task={tasks[activeIndex]} onComplete={onComplete} disabled={!userId} />
          ) : (
            <div className="rounded-xl bg-paper p-6 shadow-card">
              <p className="text-sm text-ash">오늘 카드가 아직 없습니다.</p>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button
            className="rounded-full border border-slate/20 px-4 py-2 text-sm text-slate disabled:opacity-50"
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
            disabled={activeIndex === 0}
          >
            이전 카드
          </button>
          {!userId && <span className="text-xs text-ash">로그인 후 완료 가능합니다.</span>}
          <button
            className="rounded-full bg-ember px-5 py-2 text-sm font-semibold text-paper disabled:opacity-50"
            onClick={() =>
              setActiveIndex((prev) => Math.min(tasks.length - 1, prev + 1))
            }
            disabled={
              activeIndex >= tasks.length - 1 ||
              !userId ||
              !(tasks[activeIndex] && tasks[activeIndex].isCompleted)
            }
          >
            다음 카드
          </button>
        </div>
        </section>
      )}

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {userId &&
          tasks
            .filter((task) => task.type === "write")
            .map((task) => <SentenceForm key={task.id} userId={userId} taskId={task.id} />)}
        {userId &&
          tasks
            .filter((task) => task.type === "memo")
            .map((task) => <MemoForm key={task.id} userId={userId} taskId={task.id} />)}
        {userId &&
          tasks
            .filter((task) => task.type === "unknowns")
            .map((task) => <UnknownForm key={task.id} userId={userId} taskId={task.id} />)}
        {userId &&
          tasks
            .filter((task) => task.type === "upload_video")
            .map((task) => <VideoUpload key={task.id} userId={userId} taskId={task.id} />)}
        {userId &&
          tasks
            .filter((task) => task.type === "record")
            .map((task) => <AudioUpload key={task.id} userId={userId} taskId={task.id} />)}
      </section>
    </AppShell>
  );
}
