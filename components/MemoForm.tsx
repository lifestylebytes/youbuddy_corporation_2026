"use client";

import { useState } from "react";
import { saveMemo } from "@/lib/tasks";

export default function MemoForm({
  userId,
  taskId,
  onSaved
}: {
  userId: string;
  taskId: string;
  onSaved?: () => void;
}) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const onSubmit = async () => {
    setSaving(true);
    try {
      await saveMemo({ userId, taskId, content });
      onSaved?.();
      setContent("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl bg-paper p-5 shadow-card">
      <h3 className="text-lg font-semibold">메모</h3>
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        className="mt-3 min-h-[120px] w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
        placeholder="오늘의 핵심 포인트를 적어두세요"
      />
      <button
        className="mt-4 w-full rounded-full bg-moss px-4 py-2 text-sm font-semibold text-paper"
        onClick={onSubmit}
        disabled={saving}
      >
        {saving ? "저장 중" : "메모 저장"}
      </button>
    </div>
  );
}
