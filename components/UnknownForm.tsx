"use client";

import { useState } from "react";
import { saveUnknownExpressions } from "@/lib/tasks";

export default function UnknownForm({
  userId,
  taskId,
  onSaved
}: {
  userId: string;
  taskId: string;
  onSaved?: () => void;
}) {
  const [items, setItems] = useState<string[]>(["", "", ""]);
  const [saving, setSaving] = useState(false);

  const onChange = (index: number, value: string) => {
    setItems((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const onSubmit = async () => {
    setSaving(true);
    try {
      await saveUnknownExpressions({ userId, taskId, expressions: items });
      onSaved?.();
      setItems(["", "", ""]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl bg-paper p-5 shadow-card">
      <h3 className="text-lg font-semibold">모르는 표현 저장</h3>
      <p className="mt-1 text-sm text-ash">오늘 막힌 표현을 기록해두세요.</p>
      <div className="mt-4 space-y-3">
        {items.map((item, index) => (
          <input
            key={`unknown-${index}`}
            value={item}
            onChange={(event) => onChange(index, event.target.value)}
            className="w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
            placeholder={`표현 ${index + 1}`}
          />
        ))}
      </div>
      <button
        className="mt-4 w-full rounded-full bg-moss px-4 py-2 text-sm font-semibold text-paper"
        onClick={onSubmit}
        disabled={saving}
      >
        {saving ? "저장 중" : "표현 저장"}
      </button>
    </div>
  );
}
