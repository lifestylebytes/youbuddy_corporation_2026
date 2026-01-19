"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { supabaseClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const onSubmit = async () => {
    setStatus("sending");
    setErrorMessage(null);
    setSuccessMessage(null);
    if (mode === "signin") {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
      if (error) {
        setErrorMessage(error.message);
        setStatus("error");
        return;
      }
      setStatus("success");
      setSuccessMessage("로그인 완료. 이동 중...");
      if (data.session) {
        window.location.href = "/";
      }
      return;
    }

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password
    });

    if (error || !data.user) {
      setErrorMessage(error?.message ?? "회원가입에 실패했습니다.");
      setStatus("error");
      return;
    }
    setStatus("success");
    setSuccessMessage(
      data.session ? "가입 완료. 바로 로그인됩니다." : "가입 완료. 이메일을 확인해 로그인하세요."
    );
    if (data.session) {
      window.location.href = "/";
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-lg rounded-xl bg-paper p-8 shadow-card">
        <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          회사 입장 로그인
        </h2>
        <p className="mt-2 text-sm text-ash">아이디(이메일)와 비밀번호로 입장합니다.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-full bg-bone p-1 text-xs">
          <button
            className={`rounded-full px-3 py-2 ${mode === "signin" ? "bg-paper shadow-card" : ""}`}
            onClick={() => setMode("signin")}
          >
            로그인
          </button>
          <button
            className={`rounded-full px-3 py-2 ${mode === "signup" ? "bg-paper shadow-card" : ""}`}
            onClick={() => setMode("signup")}
          >
            참가 등록
          </button>
        </div>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-4 w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
          placeholder="아이디(이메일)"
        />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-3 w-full rounded-lg border border-slate/20 px-3 py-2 text-sm"
          placeholder="비밀번호 (6자 이상)"
        />
        <button
          className="mt-4 w-full rounded-full bg-ember px-4 py-2 text-sm font-semibold text-paper"
          onClick={onSubmit}
          disabled={status === "sending"}
        >
          {status === "sending" ? "처리 중" : mode === "signin" ? "로그인" : "등록 완료"}
        </button>
        {status === "success" && (
          <p className="mt-3 text-xs text-moss">{successMessage ?? "성공적으로 처리되었습니다."}</p>
        )}
        {status === "error" && (
          <p className="mt-3 text-xs text-ember">
            처리 실패. {errorMessage ?? "정보를 확인하세요."}
          </p>
        )}
      </div>
    </AppShell>
  );
}
