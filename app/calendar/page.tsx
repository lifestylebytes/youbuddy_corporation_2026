"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

export default function CalendarPage() {
  const [stamps, setStamps] = useState<number[]>([]);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      const { data: rows } = await supabaseClient
        .from("daily_stamps")
        .select("day_number")
        .eq("user_id", user.id);

      setStamps((rows || []).map((row) => row.day_number));
    };

    run();
  }, []);

  const days = Array.from({ length: 30 }, (_, index) => index + 1);

  return (
    <AppShell>
      <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        완료 캘린더
      </h2>
      <div className="mt-6 grid grid-cols-5 gap-3 sm:grid-cols-6 md:grid-cols-7">
        {days.map((day) => (
          <div
            key={`cal-${day}`}
            className={`rounded-xl border px-2 py-4 text-center text-sm ${
              stamps.includes(day) ? "border-moss bg-moss/10 text-moss" : "border-slate/15 text-ash"
            }`}
          >
            Day {day}
          </div>
        ))}
      </div>
    </AppShell>
  );
}
