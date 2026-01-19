import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

const NOTION_VERSION = "2022-06-28";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const {
    data: { user },
    error: authError
  } = await supabaseServer.auth.getUser(token);
  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const notionKey = process.env.NOTION_API_KEY as string;
  const dbId = (process.env.NOTION_EXPORT_DB_ID || process.env.NOTION_DB_ID) as string;
  if (!notionKey || !dbId) {
    return NextResponse.json({ error: "notion config missing" }, { status: 400 });
  }

  const [{ data: plans }, { data: tasks }, { data: stamps }, { data: completions }] =
    await Promise.all([
      supabaseServer.from("day_plans").select("day_number, title, theme").order("day_number"),
      supabaseServer
        .from("day_tasks")
        .select("id, day_number, title, description, order_index")
        .order("day_number")
        .order("order_index"),
      supabaseServer
        .from("daily_stamps")
        .select("day_number, stamped_at")
        .eq("user_id", user.id),
      supabaseServer
        .from("task_completions")
        .select("day_task_id")
        .eq("user_id", user.id)
    ]);

  const completionSet = new Set((completions ?? []).map((item) => item.day_task_id));
  const dayNumbers = new Set<number>();
  (plans ?? []).forEach((plan) => dayNumbers.add(plan.day_number));
  (tasks ?? []).forEach((task) => dayNumbers.add(task.day_number));
  (stamps ?? []).forEach((stamp) => dayNumbers.add(stamp.day_number));

  const sortedDays = Array.from(dayNumbers).sort((a, b) => a - b);
  const blocks: any[] = [];

  sortedDays.forEach((dayNumber) => {
    const plan = (plans ?? []).find((item) => item.day_number === dayNumber);
    const dayTasks = (tasks ?? []).filter((item) => item.day_number === dayNumber);
    const stamp = (stamps ?? []).find((item) => item.day_number === dayNumber);

    blocks.push({
      object: "block",
      type: "heading_2",
      heading_2: {
        rich_text: [
          { type: "text", text: { content: `Day ${dayNumber} · ${plan?.title ?? "오늘의 미션"}` } }
        ]
      }
    });

    if (plan?.theme) {
      blocks.push({
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [{ type: "text", text: { content: plan.theme } }]
        }
      });
    }

    if (stamp?.stamped_at) {
      blocks.push({
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [
            {
              type: "text",
              text: { content: `완료 시각: ${new Date(stamp.stamped_at).toLocaleString()}` }
            }
          ]
        }
      });
    }

    dayTasks.forEach((task, index) => {
      const status = completionSet.has(task.id) ? "완료" : "진행 전";
      blocks.push({
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `${index + 1}. ${task.title} (${status})`
              }
            }
          ]
        }
      });
      if (task.description) {
        blocks.push({
          object: "block",
          type: "paragraph",
          paragraph: {
            rich_text: [{ type: "text", text: { content: task.description } }]
          }
        });
      }
    });
  });

  const title = `학습 리포트 ${new Date().toISOString().slice(0, 10)}`;
  const body = {
    parent: { database_id: dbId },
    properties: {
      Name: {
        title: [{ type: "text", text: { content: title } }]
      }
    },
    children: blocks.slice(0, 100)
  };

  const res = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${notionKey}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errorText = await res.text();
    return NextResponse.json({ error: errorText }, { status: 500 });
  }

  const data = await res.json();
  return NextResponse.json({ ok: true, pageId: data.id });
}
