import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: userData, error: userErr } = await supabaseServer.auth.getUser(token);
  if (userErr || !userData.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: adminRows, error: adminErr } = await supabaseServer
    .from("profiles")
    .select("is_admin")
    .eq("id", userData.user.id)
    .limit(1);

  if (adminErr || !adminRows?.[0]?.is_admin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const [{ count: userCount }, { data: stamps }, { data: recent }] = await Promise.all([
    supabaseServer.from("profiles").select("id", { count: "exact", head: true }),
    supabaseServer.from("daily_stamps").select("day_number"),
    supabaseServer
      .from("daily_stamps")
      .select("day_number, stamped_at, profiles(email, display_name)")
      .order("stamped_at", { ascending: false })
      .limit(10)
  ]);

  const dayCounts = new Map<number, number>();
  (stamps || []).forEach((row) => {
    dayCounts.set(row.day_number, (dayCounts.get(row.day_number) ?? 0) + 1);
  });

  const dayCountList = Array.from(dayCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([day, count]) => ({ day, count }));

  return NextResponse.json({
    users: userCount ?? 0,
    dayCounts: dayCountList,
    recent: (recent || []).map((row) => ({
      day: row.day_number,
      stamped_at: row.stamped_at,
      name: row.profiles?.display_name ?? row.profiles?.email ?? "Unknown"
    }))
  });
}
