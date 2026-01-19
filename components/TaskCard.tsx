import clsx from "clsx";
import type { DayTask } from "@/types/db";

export default function TaskCard({
  task,
  onComplete,
  disabled
}: {
  task: DayTask & { isCompleted?: boolean };
  onComplete: (taskId: string) => void;
  disabled?: boolean;
}) {
  const youtubeUrl = (task.payload as { youtubeUrl?: string } | null)?.youtubeUrl;
  let embedUrl: string | null = null;
  if (youtubeUrl) {
    if (youtubeUrl.includes("list=")) {
      try {
        const listId = new URL(youtubeUrl).searchParams.get("list");
        embedUrl = listId ? `https://www.youtube.com/embed/videoseries?list=${listId}` : null;
      } catch {
        embedUrl = null;
      }
    } else {
      embedUrl = youtubeUrl
        .replace("watch?v=", "embed/")
        .replace("youtu.be/", "www.youtube.com/embed/")
        .replace("www.youtube.com/", "www.youtube-nocookie.com/");
    }
  }

  return (
    <div
      className={clsx(
        "scroll-snap-start rounded-xl bg-paper p-5 shadow-card",
        task.isCompleted ? "opacity-70" : "opacity-100",
        disabled ? "border border-amber-200" : "border border-transparent"
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.2em] text-ash">미션</p>
        <span className="rounded-full bg-ember/10 px-3 py-1 text-xs text-ember">
          {task.eta_minutes}분
        </span>
      </div>
      <h3
        className="text-lg font-semibold text-ink"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {task.title}
      </h3>
      <p className="mt-2 text-sm text-ash">{task.description}</p>
      {embedUrl && (
        <div className="mt-4 overflow-hidden rounded-lg border border-slate/10">
          <iframe
            className="aspect-video w-full"
            src={embedUrl}
            title="YouTube embed"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
      {youtubeUrl && (
        <a
          className="mt-3 inline-flex items-center text-xs text-ember underline"
          href={youtubeUrl}
          target="_blank"
          rel="noreferrer"
        >
          유튜브로 열기
        </a>
      )}
      {youtubeUrl && (
        <p className="mt-2 text-xs text-ash">임베드 제한 시 링크로 열어주세요.</p>
      )}
      <button
        className={clsx(
          "mt-4 w-full rounded-full px-4 py-2 text-sm font-semibold",
          task.isCompleted || disabled
            ? "bg-slate/10 text-slate"
            : "bg-ember text-paper"
        )}
        onClick={() => onComplete(task.id)}
        disabled={task.isCompleted || disabled}
      >
        {task.isCompleted ? "완료됨" : disabled ? "로그인 필요" : "완료 체크"}
      </button>
    </div>
  );
}
