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
          </>
        )}
      </div>
    </AppShell>
  );
}
