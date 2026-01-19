"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Overview = {
  users: number;
  dayCounts: Array<{ day: number; count: number }>;
  recent: Array<{ day: number; stamped_at: string; name: string }>;
};

export default function AdminPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const session = data.session;
      if (!session) {
        setError("로그인이 필요합니다.");
        return;
      }

      const res = await fetch("/api/admin/overview", {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!res.ok) {
        setError(res.status === 403 ? "권한이 없습니다." : "불러오기 실패");
        return;
      }

      const json = await res.json();
      setData(json);
    };

    run();
  }, []);

  return (
    <AppShell>
      <div className="rounded-xl bg-paper p-6 shadow-card">
        <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          관리자 대시보드
        </h2>
        <p className="mt-2 text-sm text-ash">미션 진행 현황을 확인합니다.</p>

        {error && <p className="mt-4 text-sm text-ember">{error}</p>}
        {!error && !data && <p className="mt-4 text-sm text-ash">불러오는 중...</p>}

        {data && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border border-slate/10 bg-bone/70 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ash">전체 사용자</p>
              <p className="mt-2 text-2xl font-semibold text-ink">{data.users}명</p>
            </section>
            <section className="rounded-xl border border-slate/10 bg-bone/70 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ash">Day 완료 수</p>
              <div className="mt-3 space-y-2 text-sm text-ash">
                {data.dayCounts.map((item) => (
                  <div key={`day-${item.day}`} className="flex items-center justify-between">
                    <span>Day {item.day}</span>
                    <span>{item.count}명</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="md:col-span-2 rounded-xl border border-slate/10 bg-bone/70 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ash">최근 완료</p>
              <div className="mt-3 space-y-2 text-sm text-ash">
                {data.recent.map((row, index) => (
                  <div key={`recent-${index}`} className="flex items-center justify-between">
                    <span>
                      {row.name} · Day {row.day}
                    </span>
                    <span>{new Date(row.stamped_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
