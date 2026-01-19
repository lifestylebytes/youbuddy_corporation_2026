"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pushStatus, setPushStatus] = useState<"idle" | "enabled" | "error">("idle");
  const [resetStatus, setResetStatus] = useState<"idle" | "done" | "error">("idle");
  const [isPro, setIsPro] = useState(false);
  const [proSaving, setProSaving] = useState(false);

  useEffect(() => {
    const run = async () => {
      const { data } = await supabaseClient.auth.getSession();
      const user = data.session?.user;
      if (!user) return;

      setEmail(user.email ?? null);
      const { data: profile } = await supabaseClient
        .from("profiles")
        .select("display_name, is_pro")
        .eq("id", user.id)
        .maybeSingle();

      setDisplayName(profile?.display_name ?? "");
      setIsPro(Boolean(profile?.is_pro));
    };

    run();
  }, []);

  const onSave = async () => {
    const { data } = await supabaseClient.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    setSaving(true);
    setStatus("idle");
    const { error } = await supabaseClient
      .from("profiles")
      .update({ display_name: displayName.trim() })
      .eq("id", user.id);

    setSaving(false);
    setStatus(error ? "error" : "saved");
  };

  const onTogglePro = async () => {
    const { data } = await supabaseClient.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    setProSaving(true);
    const next = !isPro;
    const { error } = await supabaseClient
      .from("profiles")
      .update({ is_pro: next })
      .eq("id", user.id);

    if (!error) setIsPro(next);
    setProSaving(false);
  };

  const onResetDay = async () => {
    const { data } = await supabaseClient.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    setResetStatus("idle");
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabaseClient
      .from("profiles")
      .update({ start_date: today })
      .eq("id", user.id);

    setResetStatus(error ? "error" : "done");
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
  };

  const onEnablePush = async () => {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      setPushStatus("error");
      return;
    }
    const { data } = await supabaseClient.auth.getSession();
    const session = data.session;
    if (!session) {
      setPushStatus("error");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey)
      });

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ subscription })
      });

      setPushStatus("enabled");
    } catch {
      setPushStatus("error");
    }
  };

  const onTestPush = async () => {
    const { data } = await supabaseClient.auth.getSession();
    const session = data.session;
    if (!session) return;

    await fetch("/api/push/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-xl rounded-xl bg-paper p-6 shadow-card">
        <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          내 프로필
        </h2>
        <p className="mt-2 text-sm text-ash">로그인 정보와 이름을 관리합니다.</p>
        <div className="mt-5 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-ash">이메일</p>
            <p className="mt-2 text-sm text-slate">{email ?? "로그인이 필요합니다"}</p>
          </div>
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-ash">이름</label>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
              placeholder="이름 또는 닉네임"
            />
          </div>
        </div>
        <button
          className="mt-6 w-full rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
          onClick={onSave}
          disabled={saving}
        >
          {saving ? "저장 중" : "저장"}
        </button>
        {status === "saved" && <p className="mt-3 text-xs text-moss">저장되었습니다.</p>}
        {status === "error" && <p className="mt-3 text-xs text-ember">저장 실패.</p>}
        <div className="mt-8 border-t border-slate/10 pt-6">
          <h3 className="text-lg font-semibold">Pro 멤버십</h3>
          <p className="mt-1 text-sm text-ash">Pro 룸/캘린더 접근을 토글합니다.</p>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-slate/10 bg-bone/70 px-4 py-3">
            <span className="text-sm text-slate">Pro 멤버</span>
            <button
              className={`h-8 w-14 rounded-full p-1 transition ${isPro ? "bg-moss" : "bg-slate/30"}`}
              onClick={onTogglePro}
              disabled={proSaving}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-paper transition ${
                  isPro ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
        <div className="mt-8 border-t border-slate/10 pt-6">
          <h3 className="text-lg font-semibold">시작 날짜</h3>
          <p className="mt-1 text-sm text-ash">오늘을 Day 1로 다시 설정합니다.</p>
          <button
            className="mt-4 w-full rounded-full border border-slate/20 px-4 py-2 text-sm text-slate"
            onClick={onResetDay}
          >
            오늘을 Day 1로 설정
          </button>
          {resetStatus === "done" && <p className="mt-2 text-xs text-moss">설정 완료.</p>}
          {resetStatus === "error" && <p className="mt-2 text-xs text-ember">설정 실패.</p>}
        </div>
        <div className="mt-8 border-t border-slate/10 pt-6">
          <h3 className="text-lg font-semibold">푸시 알림</h3>
          <p className="mt-1 text-sm text-ash">알림을 켜면 학습 알림을 받을 수 있습니다.</p>
          <button
            className="mt-4 w-full rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
            onClick={onEnablePush}
          >
            푸시 알림 켜기
          </button>
          <button
            className="mt-3 w-full rounded-full border border-slate/20 px-4 py-2 text-sm text-slate"
            onClick={onTestPush}
          >
            테스트 알림 보내기
          </button>
          {pushStatus === "enabled" && <p className="mt-2 text-xs text-moss">알림이 켜졌습니다.</p>}
          {pushStatus === "error" && <p className="mt-2 text-xs text-ember">알림 설정 실패.</p>}
        </div>
      </div>
    </AppShell>
  );
}
