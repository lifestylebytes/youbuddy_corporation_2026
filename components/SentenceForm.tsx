"use client";

import { useEffect, useMemo, useState } from "react";
import { saveSentences } from "@/lib/tasks";

export default function SentenceForm({
  userId,
  taskId,
  onSaved,
  className,
  title = "실전 문장 작성",
  description = "모르거나 새로 나온 문장을 3개 적어주세요.",
  prompts
}: {
  userId: string;
  taskId: string;
  onSaved?: () => void;
  className?: string;
  title?: string;
  description?: string;
  prompts?: string[];
}) {
  const inputPrompts = useMemo(
    () => (prompts && prompts.length ? prompts : ["문장 1", "문장 2", "문장 3"]),
    [prompts]
  );
  const [lines, setLines] = useState<string[]>(inputPrompts.map(() => ""));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLines(inputPrompts.map(() => ""));
  }, [inputPrompts]);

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
    <div className={`flex h-full flex-col rounded-xl bg-paper p-5 shadow-card ${className ?? ""}`}>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-ash">{description}</p>
      <div className="mt-4 space-y-3">
        {lines.map((line, index) => (
          <input
            key={`line-${index}`}
            value={line}
            onChange={(event) => onChange(index, event.target.value)}
            className="w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
            placeholder={inputPrompts[index] ?? `문장 ${index + 1}`}
          />
        ))}
      </div>
      <button
        className="mt-auto w-full rounded-full bg-moss px-4 py-2 text-sm font-semibold text-paper"
        onClick={onSubmit}
        disabled={saving}
      >
        {saving ? "저장 중" : "문장 저장"}
      </button>
    </div>
  );
}
