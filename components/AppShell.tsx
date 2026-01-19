 "use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabaseClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/", label: "오늘" },
  { href: "/history", label: "히스토리" },
  { href: "/notes", label: "내 노트" },
  { href: "/calendar", label: "캘린더" },
  { href: "/community", label: "라운지" },
  { href: "/pro", label: "Pro룸" }
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const initial = useMemo(() => {
    const source = displayName || email || "U";
    return source.trim().charAt(0).toUpperCase();
  }, [displayName, email]);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;
      setEmail(user.email ?? null);

      const { data: profile } = await supabaseClient
        .from("profiles")
        .select("display_name, is_admin")
        .eq("id", user.id)
        .maybeSingle();
      setDisplayName(profile?.display_name ?? null);
      setIsAdmin(Boolean(profile?.is_admin));
    };

    run();
  }, []);

  return (
    <div className="min-h-screen bg-bone">
      <header className="sticky top-0 z-30 border-b border-slate/10 bg-bone/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-ash">Company Simulation</p>
            <h1 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              Buddy Business
            </h1>
          </div>
          <div className="flex items-center gap-3 md:hidden">
            {email ? (
              <Link
                href="/settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate/20 text-sm text-slate"
              >
                {initial}
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-full border border-slate/20 px-3 py-1 text-xs text-slate"
              >
                로그인
              </Link>
            )}
          </div>
          <div className="hidden items-center gap-5 text-sm text-slate md:flex">
            {navItems.slice(0, 4).map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-ink">
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <Link href="/admin" className="hover:text-ink">
                관리자
              </Link>
            )}
            {email ? (
              <Link
                href="/settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate/20 text-sm text-slate"
              >
                {initial}
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-full border border-slate/20 px-4 py-2 text-sm text-slate hover:border-slate/40"
              >
                로그인
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-6">{children}</main>
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate/10 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-5 overflow-x-auto px-5 py-3 text-sm text-slate">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="shrink-0">
              {item.label}
            </Link>
          ))}
          <Link href="/settings" className="shrink-0">
            프로필
          </Link>
        </div>
      </nav>
    </div>
  );
}
