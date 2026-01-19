"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Sentence = { id: string; content: string; created_at: string };

type Note = { id: string; content: string; created_at: string };

type Unknown = { id: string; content: string; created_at: string };

export default function NotesPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [unknowns, setUnknowns] = useState<Unknown[]>([]);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      const [sentenceRes, noteRes, unknownRes] = await Promise.all([
        supabaseClient
          .from("user_sentences")
          .select("id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabaseClient
          .from("user_notes")
          .select("id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabaseClient
          .from("user_unknowns")
          .select("id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
      ]);

      setSentences(sentenceRes.data || []);
      setNotes(noteRes.data || []);
      setUnknowns(unknownRes.data || []);
    };

    run();
  }, []);

  return (
    <AppShell>
      <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        내 문장과 노트
      </h2>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <section className="rounded-xl bg-paper p-5 shadow-card">
          <h3 className="text-lg font-semibold">내 문장</h3>
          <div className="mt-3 space-y-2 text-sm text-ash">
            {sentences.map((item) => (
              <p key={item.id}>{item.content}</p>
            ))}
            {!sentences.length && <p>저장된 문장이 없습니다.</p>}
          </div>
        </section>
        <section className="rounded-xl bg-paper p-5 shadow-card">
          <h3 className="text-lg font-semibold">메모</h3>
          <div className="mt-3 space-y-2 text-sm text-ash">
            {notes.map((item) => (
              <p key={item.id}>{item.content}</p>
            ))}
            {!notes.length && <p>저장된 메모가 없습니다.</p>}
          </div>
        </section>
        <section className="rounded-xl bg-paper p-5 shadow-card">
          <h3 className="text-lg font-semibold">모르는 표현</h3>
          <div className="mt-3 space-y-2 text-sm text-ash">
            {unknowns.map((item) => (
              <p key={item.id}>{item.content}</p>
            ))}
            {!unknowns.length && <p>저장된 표현이 없습니다.</p>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
