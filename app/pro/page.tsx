"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

export default function ProPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "allowed">("loading");

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setStatus("denied");
        return;
      }

      const { data: profile } = await supabaseClient
        .from("profiles")
        .select("is_pro")
        .eq("id", user.id)
        .single();

      setStatus(profile?.is_pro ? "allowed" : "denied");
    };

    run();
  }, []);

  return (
    <AppShell>
      <div className="rounded-xl bg-paper p-6 shadow-card">
        {status === "loading" && <p className="text-sm text-ash">Pro 정보를 확인 중...</p>}
        {status === "denied" && (
          <>
            <h2 className="text-xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              Pro 멤버 전용 공간
            </h2>
            <p className="mt-2 text-sm text-ash">이 페이지는 Pro 멤버만 볼 수 있습니다.</p>
          </>
        )}
        {status === "allowed" && (
          <>
            <h2 className="text-xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              Pro 스페셜 미션룸
            </h2>
            <p className="mt-2 text-sm text-ash">추가 미션과 심화 과제가 여기에 노출됩니다.</p>
            <div className="mt-6">
              <h3 className="text-lg font-semibold">회사 캘린더 · 2월</h3>
              <p className="mt-1 text-sm text-ash">매주 회의 + 발표 세션 배정</p>
              <div className="mt-4 overflow-x-auto">
                <div className="grid min-w-[720px] grid-cols-7 gap-2 text-xs text-ash">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
                    <div key={label} className="text-center text-[11px] uppercase tracking-[0.2em]">
                      {label}
                    </div>
                  ))}
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={`pad-${index}`} />
                  ))}
                  {Array.from({ length: 28 }).map((_, index) => {
                    const day = index + 1;
                    const isMeeting = day === 4 || day === 11 || day === 18 || day === 25;
                    const presentation = {
                      7: "Mina",
                      14: "Jay",
                      21: "Sora",
                      28: "Alex"
                    } as Record<number, string>;
                    const presenter = presentation[day];
                    return (
                      <div
                        key={`feb-${day}`}
                        className="min-h-[76px] rounded-lg border border-slate/10 bg-bone/70 p-2 md:min-h-[92px]"
                      >
                        <div className="text-xs font-semibold text-ink">Feb {day}</div>
                        {isMeeting && (
                          <div className="mt-2 rounded-md bg-ember/10 px-2 py-1 text-[11px] text-ember">
                            주간 회의 · 10:00
                          </div>
                        )}
                        {presenter && (
                          <div className="mt-2 rounded-md bg-moss/10 px-2 py-1 text-[11px] text-moss">
                            발표 세션 · {presenter}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
