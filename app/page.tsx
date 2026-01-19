"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import AppShell from "@/components/AppShell";
import TaskCard from "@/components/TaskCard";
import SentenceForm from "@/components/SentenceForm";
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
  const [phase, setPhase] = useState<"hero" | "goals" | "cards">("hero");
  const [showGoals, setShowGoals] = useState(false);
  const [completionCount, setCompletionCount] = useState<number | null>(null);
  const cardSectionRef = useRef<HTMLElement | null>(null);
  const goalsSectionRef = useRef<HTMLElement | null>(null);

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

        const { data: profileRow, error: profileErr } = await supabaseClient
          .from("profiles")
          .select("start_date, is_pro")
          .eq("id", user.id)
          .maybeSingle();

        if (profileErr) throw new Error(profileErr.message || "Failed to load profile");

        let profile = profileRow ?? null;
        if (!profile) {
          const today = new Date().toISOString().slice(0, 10);
          const { data: inserted, error: insertErr } = await supabaseClient
            .from("profiles")
            .insert([{ id: user.id, email: user.email ?? "", start_date: today }])
            .select("start_date, is_pro")
            .maybeSingle();
          if (insertErr) throw new Error(insertErr.message || "Failed to create profile");
          profile = inserted ?? null;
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
    if (phase === "cards") return;
    const firstIncomplete = tasks.findIndex((task) => !task.isCompleted);
    setActiveIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
  }, [tasks, phase]);

  useEffect(() => {
    const run = async () => {
      if (!dayNumber) return;
      const { data, error: countErr } = await supabaseClient.rpc("day_completion_count", {
        target_day: dayNumber
      });
      if (countErr) return;
      setCompletionCount(typeof data === "number" ? data : null);
    };

    run();
  }, [dayNumber]);

  useEffect(() => {
    if (phase === "cards") {
      const id = window.setTimeout(() => {
        cardSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return () => window.clearTimeout(id);
    }
    if (phase === "goals") {
      const id = window.setTimeout(() => {
        goalsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return () => window.clearTimeout(id);
    }
    return;
  }, [phase]);

  const requiredTasks = useMemo(
    () => tasks.filter((task) => (task.payload as { required?: boolean } | null)?.required !== false),
    [tasks]
  );
  const activeTask = tasks[activeIndex];
  const noteConfig = useMemo(() => {
    if (!activeTask) {
      return {
        title: "실전 문장 작성",
        description: "모르거나 새로 나온 문장을 3개 적어주세요.",
        prompts: ["문장 1", "문장 2", "문장 3"],
        tip: null as string | null
      };
    }

    if (activeTask.title.includes("직무 30초 소개")) {
      return {
        title: "직무 30초 소개 대본",
        description: "왼쪽 안내에 맞춰 핵심만 간단히 적어주세요.",
        prompts: ["한국어로 요약", "영어로 작성"],
        tip: "팁: 누구를 위한 소개인지 먼저 정한 뒤, 역할/가치/상황을 1문장씩 적어주세요."
      };
    }

    return {
      title: "실전 문장 작성",
      description: "모르거나 새로 나온 문장을 3개 적어주세요.",
      prompts: ["문장 1", "문장 2", "문장 3"],
      tip: "팁: 오늘 나온 표현을 1개 이상 포함해 짧게 써보세요."
    };
  }, [activeTask]);
  const started = phase === "cards";
  const allRequiredDone = requiredTasks.length
    ? requiredTasks.every((task) => task.isCompleted)
    : false;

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
      <section className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center rounded-[32px] bg-paper px-6 py-10 text-center shadow-card md:min-h-[70vh] md:px-10 md:py-12">
        <p className="text-xs uppercase tracking-[0.3em] text-ash">Day {dayNumber}</p>
        <h2
          className="mt-3 text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {plan?.title ?? "오늘의 회사 미션"}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-ash md:text-base">
          {plan?.theme ?? "업무 상황에서 바로 쓰는 비즈니스 영어 루틴"}
        </p>
        {isPro && (
          <span className="mt-3 inline-flex rounded-full bg-slate/10 px-3 py-1 text-xs text-slate">
            Pro 멤버 전용 미션 포함
          </span>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            className="mx-auto inline-flex items-center rounded-full bg-ember px-6 py-3 text-sm font-semibold text-paper"
            onClick={() => {
              setPhase("goals");
              const firstIncomplete = tasks.findIndex((task) => !task.isCompleted);
              setActiveIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
            }}
          >
            오늘 시작하기
          </button>
          {!userId && (
            <span className="text-xs text-ash">로그인하면 완료 체크가 가능합니다.</span>
          )}
        </div>
        {typeof completionCount === "number" && completionCount > 0 && (
          <div className="mt-5 flex items-center justify-center gap-3 text-xs text-ash">
            <div className="flex items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate/10 text-sm text-slate">
                👤
              </span>
              {completionCount > 1 && (
                <span className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate/20 text-sm text-slate">
                  👤
                </span>
              )}
            </div>
            <span>{completionCount}명 완료</span>
          </div>
        )}
      </section>

      {phase === "hero" && (
        <div className="mt-2 text-center text-xs text-ash">
          시작 버튼을 누르면 오늘의 카드가 하나씩 열립니다.
        </div>
      )}

      {phase === "goals" && (
        <section
          ref={goalsSectionRef}
          className="mt-6 animate-fade-in-up rounded-2xl bg-paper p-6 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">목표 확인</h3>
            <span className="text-xs text-ash">
              {tasks.length ? `${activeIndex + 1} / ${tasks.length}` : "0 / 0"}
            </span>
          </div>
          <p className="mt-2 text-sm text-ash">오늘 해야 할 일을 먼저 확인하고 시작하세요.</p>
          <div className="mt-4 space-y-3 text-sm text-ash">
            {tasks.map((task, index) => (
              <div key={`goal-${task.id}`} className="rounded-lg border border-slate/10 p-3">
                <div className="flex items-center justify-between text-xs text-ash">
                  <span className={index === activeIndex ? "text-ink" : ""}>
                    {index + 1}. {task.title}
                  </span>
                  <span>{task.eta_minutes}분</span>
                </div>
              </div>
            ))}
            {!tasks.length && <p>오늘 카드가 아직 없습니다.</p>}
          </div>
          <button
            className="mt-5 w-full rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
            onClick={() => setPhase("cards")}
          >
            시작하기
          </button>
        </section>
      )}

      {phase === "cards" && (
        <section className="mt-8" ref={cardSectionRef}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold">오늘 해야 할 일</h3>
              <button
                className={clsx(
                  "rounded-full border px-3 py-1 text-xs transition",
                  showGoals
                    ? "border-ember/40 bg-ember/10 text-ember"
                    : "border-slate/20 text-slate hover:border-slate/40"
                )}
                onClick={() => setShowGoals((prev) => !prev)}
              >
                목표 보기
              </button>
            </div>
            <span className="text-xs text-ash">
              {tasks.length ? `${activeIndex + 1} / ${tasks.length}` : "0 / 0"}
            </span>
          </div>
          <p className="mt-2 text-xs text-ash">
            확인 완료를 누르면 다음 미션이 열립니다.
          </p>
          <div className="mt-3 rounded-full bg-slate/10">
            <div
              className="h-2 rounded-full bg-ember transition-all"
              style={{
                width: tasks.length ? `${((activeIndex + 1) / tasks.length) * 100}%` : "0%"
              }}
            />
          </div>
          <div
            className={clsx(
              "overflow-hidden transition-all duration-300",
              showGoals ? "mt-3 max-h-72 opacity-100" : "max-h-0 opacity-0"
            )}
          >
            <div className="rounded-xl border border-slate/10 bg-bone/60 p-4 text-xs text-ash">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ash">오늘의 목표</p>
              <div className="mt-3 space-y-2">
                {tasks.map((task, index) => (
                  <div key={`todo-${task.id}`} className="flex items-center justify-between">
                    <span
                      className={
                        task.isCompleted
                          ? "font-semibold text-ember"
                          : index === activeIndex
                            ? "text-ink"
                            : ""
                      }
                    >
                      {index + 1}. {task.title}
                    </span>
                    <span className={task.isCompleted ? "text-ember" : ""}>{task.eta_minutes}분</span>
                  </div>
                ))}
                {!tasks.length && <p>오늘 카드가 아직 없습니다.</p>}
              </div>
            </div>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-[1.45fr_0.85fr] md:items-stretch">
            <div className="flex h-full flex-col gap-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-ash">
                <span>학습</span>
                <span>{tasks.length ? `${activeIndex + 1}/${tasks.length}` : "0/0"}</span>
              </div>
              {activeTask ? (
                <TaskCard
                  task={activeTask}
                  onComplete={onComplete}
                  disabled={!userId}
                  className="h-full min-h-[520px]"
                />
              ) : (
                <div className="rounded-xl bg-paper p-6 shadow-card">
                  <p className="text-sm text-ash">오늘 카드가 아직 없습니다.</p>
                </div>
              )}
              <div className="rounded-xl border border-slate/10 bg-bone/60 p-4 text-xs text-ash">
                방법: 카드 내용을 읽고, 핵심만 1~2줄로 적은 다음 확인 완료를 눌러주세요.
                {noteConfig.tip ? ` ${noteConfig.tip}` : ""}
              </div>
              {userId && activeTask?.type === "upload_video" && (
                <VideoUpload userId={userId} taskId={activeTask.id} />
              )}
              {userId && activeTask?.type === "record" && (
                <AudioUpload userId={userId} taskId={activeTask.id} />
              )}
              <div className="mt-auto flex items-center justify-between">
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
                    !(activeTask && activeTask.isCompleted)
                  }
                >
                  다음 카드
                </button>
              </div>
            </div>
            <div className="flex h-full flex-col gap-4">
              <div className="text-xs uppercase tracking-[0.2em] text-ash">노트테이킹</div>
              {userId ? (
                <SentenceForm
                  userId={userId}
                  taskId={tasks.find((task) => task.type === "write")?.id ?? activeTask?.id ?? ""}
                  className="h-full min-h-[520px]"
                  title={noteConfig.title}
                  description={noteConfig.description}
                  prompts={noteConfig.prompts}
                />
              ) : (
                <div className="rounded-xl bg-paper p-6 text-sm text-ash shadow-card">
                  로그인 후 실전 문장을 작성할 수 있습니다.
                </div>
              )}
            </div>
          </div>
          {allRequiredDone && (
            <div className="mt-6 rounded-xl bg-moss/10 p-5 text-sm text-moss">
              오늘 미션 완료. 히스토리에서 기록을 확인할 수 있습니다.
            </div>
          )}
        </section>
      )}

    </AppShell>
  );
}
