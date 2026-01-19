"use client";

import { useState } from "react";
import { saveSentences } from "@/lib/tasks";

export default function SentenceForm({
  userId,
  taskId,
  onSaved
}: {
  userId: string;
  taskId: string;
  onSaved?: () => void;
}) {
  const [lines, setLines] = useState<string[]>(["", "", ""]);
  const [saving, setSaving] = useState(false);

  const onChange = (index: number, value: string) => {
    setLines((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const onSubmit = async () => {
    setSaving(true);
    try {
      await saveSentences({ userId, taskId, sentences: lines });
      onSaved?.();
      setLines(["", "", ""]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl bg-paper p-5 shadow-card">
      <h3 className="text-lg font-semibold">실전 문장 작성</h3>
      <p className="mt-1 text-sm text-ash">오늘 배운 표현으로 3문장을 적어주세요.</p>
      <div className="mt-4 space-y-3">
        {lines.map((line, index) => (
          <input
            key={`line-${index}`}
            value={line}
            onChange={(event) => onChange(index, event.target.value)}
            className="w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
            placeholder={`문장 ${index + 1}`}
          />
        ))}
      </div>
      <button
        className="mt-4 w-full rounded-full bg-moss px-4 py-2 text-sm font-semibold text-paper"
        onClick={onSubmit}
        disabled={saving}
      >
        {saving ? "저장 중" : "문장 저장"}
      </button>
    </div>
  );
}
