"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import Link from "next/link";
import { supabaseClient } from "@/lib/supabase/client";

type Stamp = { day_number: number; stamped_at: string };

type Plan = { day_number: number; title: string; theme: string };

export default function HistoryPage() {
  const [items, setItems] = useState<Array<Stamp & { title?: string; theme?: string }>>([]);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      const [{ data: stamps }, { data: plans }] = await Promise.all([
        supabaseClient
          .from("daily_stamps")
          .select("day_number, stamped_at")
          .eq("user_id", user.id)
          .order("day_number", { ascending: false }),
        supabaseClient.from("day_plans").select("day_number, title, theme")
      ]);

      const planMap = new Map<number, Plan>();
      (plans || []).forEach((plan) => planMap.set(plan.day_number, plan));

      const merged = (stamps || []).map((stamp) => ({
        ...stamp,
        title: planMap.get(stamp.day_number)?.title,
        theme: planMap.get(stamp.day_number)?.theme
      }));

      setItems(merged);
    };

    run();
  }, []);

  return (
    <AppShell>
      <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        완료 히스토리
      </h2>
      <div className="mt-5 space-y-4">
        {items.map((item) => (
          <Link
            key={`day-${item.day_number}`}
            href={`/day/${item.day_number}`}
            className="block rounded-xl bg-paper p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-ash">Day {item.day_number}</p>
            <h3 className="mt-2 text-lg font-semibold">{item.title ?? "완료한 날"}</h3>
            <p className="mt-1 text-sm text-ash">{item.theme ?? "챌린지 완료"}</p>
            <p className="mt-3 text-xs text-slate">{new Date(item.stamped_at).toLocaleString()}</p>
            <span className="mt-3 inline-flex text-xs text-ember">상세 보기</span>
          </Link>
        ))}
        {!items.length && (
          <div className="rounded-xl bg-paper p-6 shadow-card">
            <p className="text-sm text-ash">완료 기록이 아직 없습니다.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
