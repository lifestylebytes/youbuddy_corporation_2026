"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Message = { id: string; content: string; created_at: string; user_id: string };

export default function CommunityPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    const { data } = await supabaseClient
      .from("community_messages")
      .select("id, content, created_at, user_id")
      .order("created_at", { ascending: false })
      .limit(100);
    setMessages(data || []);
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const onSend = async () => {
    if (!content.trim()) return;
    setSending(true);
    const { data } = await supabaseClient.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    await supabaseClient.from("community_messages").insert([
      { user_id: user.id, content: content.trim() }
    ]);

    setContent("");
    setSending(false);
    await loadMessages();
  };

  return (
    <AppShell>
      <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        글로벌 라운지
      </h2>
      <div className="mt-6 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id} className="rounded-xl bg-paper p-4 shadow-card">
            <p className="text-sm text-ink">{msg.content}</p>
            <p className="mt-2 text-xs text-ash">{new Date(msg.created_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="fixed bottom-16 left-0 right-0 border-t border-slate/10 bg-paper/95 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-2">
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="flex-1 rounded-full border border-slate/20 px-4 py-2 text-sm"
            placeholder="오늘 한 줄 공유"
          />
          <button
            className="rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
            onClick={onSend}
            disabled={sending}
          >
            {sending ? "전송 중" : "보내기"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
