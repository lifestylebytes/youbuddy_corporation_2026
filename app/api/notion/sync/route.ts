import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

const NOTION_VERSION = "2022-06-28";

type NotionProperty = {
  type: string;
  title?: Array<{ plain_text: string }>;
  rich_text?: Array<{ plain_text: string }>;
  number?: number | null;
  select?: { name: string } | null;
  date?: { start: string } | null;
  relation?: Array<{ id: string }>;
};

type NotionRichText = { plain_text: string; href?: string | null };
type NotionBlock = {
  id: string;
  type: string;
  has_children: boolean;
  [key: string]: any;
};

const getText = (prop?: NotionProperty) => {
  if (!prop) return "";
  if (prop.title?.length) return prop.title.map((item) => item.plain_text).join("");
  if (prop.rich_text?.length) return prop.rich_text.map((item) => item.plain_text).join("");
  return "";
};

const getNumber = (prop?: NotionProperty, fallback = 0) => {
  if (!prop || typeof prop.number !== "number") return fallback;
  return prop.number;
};

const getSelect = (prop?: NotionProperty, fallback = "") => {
  return prop?.select?.name ?? fallback;
};

const getDate = (prop?: NotionProperty) => {
  return prop?.date?.start ?? null;
};

const pickProp = (props: Record<string, NotionProperty>, names: string[]) => {
  for (const name of names) {
    if (props[name]) return props[name];
  }
  return undefined;
};

const parseDayNumber = (title: string) => {
  const match = title.match(/day\\s*(\\d+)/i);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
};

const startOfSunday = (dateText: string) => {
  const date = new Date(dateText);
  const day = date.getUTCDay();
  const diff = day;
  date.setUTCDate(date.getUTCDate() - diff);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString();
};

const getReleaseAt = (dayNumber: number, dateText: string | null) => {
  if (dayNumber <= 6) return null;
  if (!dateText) return null;
  return startOfSunday(dateText);
};

const isWeekend = (dateText?: string | null) => {
  if (!dateText) return false;
  const day = new Date(dateText).getUTCDay();
  return day === 0 || day === 6;
};

const inferTaskType = (text: string) => {
  if (text.includes("영상")) return "upload_video";
  if (text.includes("녹음") || text.includes("음성")) return "record";
  return "write";
};

const estimateEta = (type: string) => {
  if (type === "record") return 8;
  if (type === "upload_video") return 12;
  if (type === "write") return 10;
  return 8;
};

async function fetchAllPages() {
  const notionKey = process.env.NOTION_API_KEY as string;
  const dbId = process.env.NOTION_DB_ID as string;

  let hasMore = true;
  let cursor: string | undefined;
  const pages: any[] = [];

  while (hasMore) {
    const res = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${notionKey}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        page_size: 100,
        start_cursor: cursor
      })
    });

    if (!res.ok) {
      throw new Error(`Notion query failed: ${res.status}`);
    }

    const data = await res.json();
    pages.push(...data.results);
    hasMore = data.has_more;
    cursor = data.next_cursor ?? undefined;
  }

  return pages;
}

async function fetchPageBlocks(pageId: string) {
  const notionKey = process.env.NOTION_API_KEY as string;
  let hasMore = true;
  let cursor: string | undefined;
  const blocks: NotionBlock[] = [];

  while (hasMore) {
    const res = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`, {
      headers: {
        Authorization: `Bearer ${notionKey}`,
        "Notion-Version": NOTION_VERSION
      }
    });

    if (!res.ok) throw new Error(`Notion blocks failed: ${res.status}`);

    const data = await res.json();
    blocks.push(...data.results);
    hasMore = data.has_more;
    cursor = data.next_cursor ?? undefined;
  }

  return blocks;
}

export async function POST(request: NextRequest) {
  const token = request.headers.get("x-sync-token");
  if (!token || token !== process.env.NOTION_SYNC_TOKEN) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const targetDayParam = new URL(request.url).searchParams.get("day");
    const targetDay = targetDayParam ? Number(targetDayParam) : null;
    const pages = await fetchAllPages();

    const plans = new Map<number, {
      notion_id: string;
      day_number: number;
      title: string;
      theme: string;
    }>();

    const dateList = pages
      .map((page) => (page.properties?.["날짜"] as NotionProperty | undefined)?.date?.start)
      .filter(Boolean) as string[];
    const earliestDate = dateList.length ? dateList.sort()[0] : null;

    const tasks = await Promise.all(
      pages.map(async (page) => {
      const props = page.properties as Record<string, NotionProperty>;
      const titleProp = pickProp(props, ["이름", "Title", "Name"]);
      const themeProp = pickProp(props, ["오늘의 목표", "Theme"]);
      const writingProp = pickProp(props, ["✍️ 손 움직이기", "Writing"]);
      const dateProp = pickProp(props, ["날짜", "Date"]);

      const title = getText(titleProp);
      const theme = getText(themeProp);
      const dateText = getDate(dateProp);
      const parsedDay = parseDayNumber(title);
      const dayNumber = parsedDay ?? (dateText && earliestDate
        ? Math.max(1, Math.floor((new Date(dateText).getTime() - new Date(earliestDate).getTime()) / 86400000) + 1)
        : 1);

      if (targetDay && dayNumber !== targetDay) {
        return [];
      }

      if (!plans.has(dayNumber)) {
        plans.set(dayNumber, {
          notion_id: page.id,
          day_number: dayNumber,
          title: title || `Day ${dayNumber} 미션`,
          theme: theme || "회사 미션을 수행합니다"
        });
      }

      const tasksForPage = [];
      const blocks = await fetchPageBlocks(page.id);
      const linkUrls = blocks.flatMap((block) => {
        const payload = block[block.type];
        return extractLinks(payload?.rich_text);
      });
      const youtubeUrl = pickYoutube(linkUrls);
      const bonusBlock = blocks.find((block) => block.type === "toggle");
      const bonusText = bonusBlock ? joinRichText(bonusBlock.toggle?.rich_text) : "";

      const releaseAt = getReleaseAt(dayNumber, dateText);
      const intensity = isWeekend(dateText) ? "light" : "standard";

      if (theme) {
        tasksForPage.push({
          notion_id: `${page.id}-goal`,
          day_number: dayNumber,
          type: "recommended",
          title: "오늘의 목표",
          description: theme,
          eta_minutes: 5,
          order_index: 1,
          tier: "basic",
          release_at: releaseAt,
          payload: { intensity }
        });
      }

      if (youtubeUrl) {
        tasksForPage.push({
          notion_id: `${page.id}-watch`,
          day_number: dayNumber,
          type: "watch_video",
          title: "귀 열기",
          description: "영상 1개를 보고 핵심 표현을 메모하세요.",
          eta_minutes: 15,
          order_index: 2,
          tier: "basic",
          release_at: releaseAt,
          payload: { intensity, youtubeUrl }
        });
      }

      const writingText = getText(writingProp);
      if (writingText) {
        const inferredType = inferTaskType(writingText);
        tasksForPage.push({
          notion_id: `${page.id}-writing`,
          day_number: dayNumber,
          type: inferredType,
          title: "손 움직이기",
          description: writingText,
          eta_minutes: estimateEta(inferredType),
          order_index: youtubeUrl ? 3 : 2,
          tier: "basic",
          release_at: releaseAt,
          payload: { intensity }
        });
      }

      if (bonusText) {
        tasksForPage.push({
          notion_id: `${page.id}-bonus`,
          day_number: dayNumber,
          type: "bonus",
          title: "추가 미션",
          description: bonusText,
          eta_minutes: 10,
          order_index: youtubeUrl ? 4 : 3,
          tier: "basic",
          release_at: releaseAt,
          payload: { intensity, optional: true }
        });
      }

      return tasksForPage;
    })
    );
    const flattenedTasks = tasks.flat();

    const planRows = Array.from(plans.values());

    const { error: planError } = await supabaseServer
      .from("day_plans")
      .upsert(planRows, { onConflict: "day_number" });
    if (planError) throw planError;

    const { error: taskError } = await supabaseServer
      .from("day_tasks")
      .upsert(flattenedTasks, { onConflict: "notion_id" });
    if (taskError) throw taskError;

    return NextResponse.json({
      ok: true,
      plans: planRows.length,
      tasks: tasks.length,
      filteredDay: targetDay ?? null
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
const joinRichText = (items?: NotionRichText[]) => {
  if (!items?.length) return "";
  return items.map((item) => item.plain_text).join("");
};

const extractLinks = (items?: NotionRichText[]) => {
  if (!items?.length) return [];
  return items.map((item) => item.href).filter(Boolean) as string[];
};

const pickYoutube = (urls: string[]) => {
  return urls.find((url) => url.includes("youtube.com") || url.includes("youtu.be")) || null;
};
