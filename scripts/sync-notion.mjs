import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { createClient } from "@supabase/supabase-js";

const NOTION_VERSION = "2022-06-28";

const notionKey = process.env.NOTION_API_KEY;
const dbId = process.env.NOTION_DB_ID;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!notionKey || !dbId) {
  throw new Error("NOTION_API_KEY/NOTION_DB_ID is required.");
}
if (!supabaseUrl || !serviceRole) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY is required.");
}

const targetDay = Number(process.env.SYNC_DAY ?? "1");
if (!Number.isFinite(targetDay) || targetDay < 1) {
  throw new Error("SYNC_DAY must be a positive number.");
}

const supabase = createClient(supabaseUrl, serviceRole);

const getText = (prop) => {
  if (!prop) return "";
  if (prop.title?.length) return prop.title.map((item) => item.plain_text).join("");
  if (prop.rich_text?.length) return prop.rich_text.map((item) => item.plain_text).join("");
  return "";
};

const getDate = (prop) => prop?.date?.start ?? null;

const pickProp = (props, names) => {
  for (const name of names) {
    if (props[name]) return props[name];
  }
  return undefined;
};

const parseDayNumber = (title) => {
  const match = title.match(/day\\s*(\\d+)/i);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
};

const startOfSunday = (dateText) => {
  const date = new Date(dateText);
  const day = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - day);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString();
};

const getReleaseAt = (dayNumber, dateText) => {
  if (dayNumber <= 6) return null;
  if (!dateText) return null;
  return startOfSunday(dateText);
};

const isWeekend = (dateText) => {
  if (!dateText) return false;
  const day = new Date(dateText).getUTCDay();
  return day === 0 || day === 6;
};

const inferTaskType = (text) => {
  if (text.includes("영상")) return "upload_video";
  if (text.includes("녹음") || text.includes("음성")) return "record";
  return "write";
};

const estimateEta = (type) => {
  if (type === "record") return 8;
  if (type === "upload_video") return 12;
  if (type === "write") return 10;
  return 8;
};

const joinRichText = (items) => {
  if (!items?.length) return "";
  return items.map((item) => item.plain_text).join("");
};

const extractLinks = (items) => {
  if (!items?.length) return [];
  return items.map((item) => item.href).filter(Boolean);
};

const pickYoutube = (urls) => {
  return urls.find((url) => url.includes("youtube.com") || url.includes("youtu.be")) || null;
};

async function fetchAllPages() {
  let hasMore = true;
  let cursor;
  const pages = [];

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

async function fetchPageBlocks(pageId) {
  let hasMore = true;
  let cursor;
  const blocks = [];

  while (hasMore) {
    const res = await fetch(
      `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100${
        cursor ? `&start_cursor=${cursor}` : ""
      }`,
      {
        headers: {
          Authorization: `Bearer ${notionKey}`,
          "Notion-Version": NOTION_VERSION
        }
      }
    );

    if (!res.ok) throw new Error(`Notion blocks failed: ${res.status}`);

    const data = await res.json();
    blocks.push(...data.results);
    hasMore = data.has_more;
    cursor = data.next_cursor ?? undefined;
  }

  return blocks;
}

async function main() {
  const pages = await fetchAllPages();

  const dateList = pages
    .map((page) => page.properties?.["날짜"]?.date?.start)
    .filter(Boolean);
  const earliestDate = dateList.length ? dateList.sort()[0] : null;

  const planRows = [];
  const taskRows = [];

  for (const page of pages) {
    const props = page.properties ?? {};
    const titleProp = pickProp(props, ["이름", "Title", "Name"]);
    const themeProp = pickProp(props, ["오늘의 목표", "Theme"]);
    const writingProp = pickProp(props, ["✍️ 손 움직이기", "Writing"]);
    const dateProp = pickProp(props, ["날짜", "Date"]);

    const title = getText(titleProp);
    const theme = getText(themeProp);
    const dateText = getDate(dateProp);
    const parsedDay = parseDayNumber(title);
    const computedDay = parsedDay ?? (dateText && earliestDate
      ? Math.max(
          1,
          Math.floor(
            (new Date(dateText).getTime() - new Date(earliestDate).getTime()) / 86400000
          ) + 1
        )
      : 1);

    if (computedDay !== targetDay) continue;

    planRows.push({
      notion_id: page.id,
      day_number: computedDay,
      title: title || `Day ${computedDay} 미션`,
      theme: theme || "회사 미션을 수행합니다"
    });

    const blocks = await fetchPageBlocks(page.id);
    const linkUrls = blocks.flatMap((block) => {
      const payload = block[block.type];
      return extractLinks(payload?.rich_text);
    });
    const youtubeUrl = pickYoutube(linkUrls);
    const bonusBlock = blocks.find((block) => block.type === "toggle");
    const bonusText = bonusBlock ? joinRichText(bonusBlock.toggle?.rich_text) : "";

    const releaseAt = getReleaseAt(computedDay, dateText);
    const intensity = isWeekend(dateText) ? "light" : "standard";

    if (theme) {
      taskRows.push({
        notion_id: `${page.id}-goal`,
        day_number: computedDay,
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
      taskRows.push({
        notion_id: `${page.id}-watch`,
        day_number: computedDay,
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
      taskRows.push({
        notion_id: `${page.id}-writing`,
        day_number: computedDay,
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
      taskRows.push({
        notion_id: `${page.id}-bonus`,
        day_number: computedDay,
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
  }

  if (!planRows.length) {
    throw new Error(`Day ${targetDay} not found in Notion DB.`);
  }

  const outDir = path.join(process.cwd(), "data");
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, `notion-day${targetDay}.json`);
  await fs.writeFile(outPath, JSON.stringify({ plans: planRows, tasks: taskRows }, null, 2));

  const { error: planError } = await supabase
    .from("day_plans")
    .upsert(planRows, { onConflict: "day_number" });
  if (planError) throw planError;

  const { error: taskError } = await supabase
    .from("day_tasks")
    .upsert(taskRows, { onConflict: "notion_id" });
  if (taskError) throw taskError;

  console.log(
    JSON.stringify(
      { ok: true, day: targetDay, plans: planRows.length, tasks: taskRows.length, file: outPath },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
