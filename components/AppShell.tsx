import Link from "next/link";

const navItems = [
  { href: "/", label: "오늘" },
  { href: "/history", label: "히스토리" },
  { href: "/notes", label: "내 노트" },
  { href: "/calendar", label: "캘린더" },
  { href: "/community", label: "라운지" },
  { href: "/pro", label: "Pro룸" }
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bone">
      <header className="sticky top-0 z-30 border-b border-slate/10 bg-bone/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-ash">Company Simulation</p>
            <h1 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              Buddy Business HQ
            </h1>
          </div>
          <div className="hidden items-center gap-5 text-sm text-slate md:flex">
            {navItems.slice(0, 4).map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-ink">
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              className="rounded-full border border-slate/20 px-4 py-2 text-sm text-slate hover:border-slate/40"
            >
              로그인
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-6">{children}</main>
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate/10 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-3">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-slate">
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
