insert into day_plans (notion_id, day_number, title, theme)
values (
  'c26fe652-f317-42d3-9cd2-1fa8a2fa5c1d',
  1,
  'Day 1: 나는 왜 비즈니스 영어가 필요한가?',
  '비즈니스 영어의 첫 발을 내딛고 실전 표현 익히기'
)
on conflict (day_number) do update set
  notion_id = excluded.notion_id,
  title = excluded.title,
  theme = excluded.theme;

insert into day_tasks (notion_id, day_number, type, title, description, eta_minutes, order_index, tier, release_at, payload)
values
  (
    'day1-goal',
    1,
    'recommended',
    '오늘의 목표',
    '비즈니스 영어의 첫 발을 내딛고 실전 표현 익히기',
    5,
    1,
    'basic',
    null,
    '{"intensity":"standard"}'
  ),
  (
    'day1-watch',
    1,
    'watch_video',
    '귀 열기',
    'TED Talks - Business 또는 Oxford Online English 영상 하나 보기',
    15,
    2,
    'basic',
    null,
    '{"intensity":"standard","youtubeUrl":"https://www.youtube.com/playlist?list=PLD6t6ckHsruZjc3Zm_XOz59FsOTuU1wPd"}'
  ),
  (
    'day1-writing',
    1,
    'write',
    '손 움직이기',
    '오늘부터 30일 영어 도전 시작! 영어를 배우고 싶은 이유와 30일 후 목표 3문장으로 적기',
    10,
    3,
    'basic',
    null,
    '{"intensity":"standard"}'
  ),
  (
    'day1-bonus',
    1,
    'bonus',
    '추가 미션',
    '내 직무 30초 소개 대본 만들기 (선택, 10분)',
    10,
    4,
    'basic',
    null,
    '{"intensity":"standard","optional":true}'
  )
on conflict (notion_id) do update set
  day_number = excluded.day_number,
  type = excluded.type,
  title = excluded.title,
  description = excluded.description,
  eta_minutes = excluded.eta_minutes,
  order_index = excluded.order_index,
  tier = excluded.tier,
  release_at = excluded.release_at,
  payload = excluded.payload;
