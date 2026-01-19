import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { webPush } from "@/lib/push";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: userData, error: userErr } = await supabaseServer.auth.getUser(token);
  if (userErr || !userData.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: subs, error } = await supabaseServer
    .from("push_subscriptions")
    .select("subscription")
    .eq("user_id", userData.user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const message = { title: "Buddy Business", body: "오늘 미션 시작할 시간입니다." };
  const payload = JSON.stringify(message);

  const results = await Promise.all(
    (subs || []).map((row) =>
      webPush.sendNotification(row.subscription, payload).catch(() => null)
    )
  );

  return NextResponse.json({ ok: true, sent: results.filter(Boolean).length });
}
