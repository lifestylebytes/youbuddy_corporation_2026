"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Sentence = {
  id: string;
  content: string;
  created_at: string;
  day_tasks?: { day_number: number | null } | null;
};

type SentenceEdit = {
  korean: string;
  english: string;
  saving: boolean;
  dirty: boolean;
};

const splitSentence = (content: string) => {
  if (content.includes("|")) {
    const [left, ...rest] = content.split("|");
    return { korean: left.trim(), english: rest.join("|").trim() };
  }
  if (content.includes("\n")) {
    const [left, ...rest] = content.split("\n");
    return { korean: left.trim(), english: rest.join("\n").trim() };
  }
  return { korean: content.trim(), english: "" };
};

export default function NotesPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [edits, setEdits] = useState<Record<string, SentenceEdit>>({});

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      const { data: rows } = await supabaseClient
        .from("user_sentences")
        .select("id, content, created_at, day_tasks(day_number)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const items = rows || [];
      setSentences(items);
      setEdits((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          if (!next[item.id]) {
            const parsed = splitSentence(item.content);
            next[item.id] = { ...parsed, saving: false, dirty: false };
          }
        });
        return next;
      });
    };

    run();
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<number, Sentence[]>();
    sentences.forEach((item) => {
      const day = item.day_tasks?.day_number ?? 0;
      if (!map.has(day)) map.set(day, []);
      map.get(day)?.push(item);
    });
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [sentences]);

  const onExport = () => {
    const rows = [
      ["day_number", "korean", "english", "created_at"],
      ...sentences.map((item) => {
        const parsed = splitSentence(item.content);
        return [
          String(item.day_tasks?.day_number ?? ""),
          parsed.korean.replaceAll("\"", "\"\""),
          parsed.english.replaceAll("\"", "\"\""),
          item.created_at
        ];
      })
    ];
    const csv = rows.map((row) => row.map((col) => `"${col}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sentences.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const onUpdateField = (id: string, field: "korean" | "english", value: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value, dirty: true }
    }));
  };

  const onSaveRow = async (id: string) => {
    const current = edits[id];
    if (!current) return;

    setEdits((prev) => ({
      ...prev,
      [id]: { ...current, saving: true }
    }));

    const content = `${current.korean.trim()} | ${current.english.trim()}`.trim();
    const { error } = await supabaseClient.from("user_sentences").update({ content }).eq("id", id);

    if (!error) {
      setSentences((prev) =>
        prev.map((item) => (item.id === id ? { ...item, content } : item))
      );
      setEdits((prev) => ({
        ...prev,
        [id]: { ...prev[id], saving: false, dirty: false }
      }));
      return;
    }

    setEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], saving: false }
    }));
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          내 문장
        </h2>
        <button
          className="rounded-full border border-slate/20 px-4 py-2 text-sm text-slate"
          onClick={onExport}
        >
          내보내기
        </button>
      </div>
      <div className="mt-6 space-y-6">
        {grouped.map(([dayNumber, items]) => (
          <section key={`day-${dayNumber}`} className="rounded-xl bg-paper p-5 shadow-card">
            <p className="text-xs uppercase tracking-[0.2em] text-ash">Day {dayNumber}</p>
            <h3 className="mt-2 text-lg font-semibold">실전 문장</h3>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate/10">
              <div className="grid grid-cols-[1fr_1fr_110px] bg-bone/60 px-4 py-2 text-xs text-ash">
                <span>한국어</span>
                <span>영어</span>
                <span className="text-right">저장</span>
              </div>
              <div className="divide-y divide-slate/10">
                {items.map((item) => {
                  const edit = edits[item.id] ?? {
                    ...splitSentence(item.content),
                    saving: false,
                    dirty: false
                  };
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-[1fr_1fr_110px] items-center gap-3 px-4 py-3 text-sm"
                    >
                      <input
                        value={edit.korean}
                        onChange={(event) => onUpdateField(item.id, "korean", event.target.value)}
                        className="rounded-md border border-slate/20 px-2 py-1 text-sm"
                        placeholder="한국어 문장"
                      />
                      <input
                        value={edit.english}
                        onChange={(event) => onUpdateField(item.id, "english", event.target.value)}
                        className="rounded-md border border-slate/20 px-2 py-1 text-sm"
                        placeholder="영어 문장"
                      />
                      <div className="text-right">
                        <button
                          className="rounded-full border border-slate/20 px-3 py-1 text-xs text-slate disabled:opacity-50"
                          onClick={() => onSaveRow(item.id)}
                          disabled={!edit.dirty || edit.saving}
                        >
                          {edit.saving ? "저장 중" : "저장"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ))}
        {!sentences.length && (
          <div className="rounded-xl bg-paper p-6 shadow-card">
            <p className="text-sm text-ash">저장된 문장이 없습니다.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
