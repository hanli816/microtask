-- MicroTask Master 云端表结构（在 Supabase SQL Editor 中执行）
-- 用于任务数据上云与实时同步

-- 任务表（与前端 Task 类型一致，增加 user_id 用于多设备/多用户隔离）
create table if not exists public.tasks (
  id text primary key,
  user_id text not null,
  title text not null,
  date text not null,
  status text not null default 'Todo',
  created_at bigint not null
);

-- 建议索引：按用户查询与排序
create index if not exists idx_tasks_user_created on public.tasks (user_id, created_at);

-- 允许匿名（前端）读写（生产环境可改为仅允许已登录用户）
alter table public.tasks enable row level security;

create policy "Allow anon read write tasks"
  on public.tasks for all
  to anon
  using (true)
  with check (true);

-- 启用 Realtime：在 Supabase 控制台 → Database → Replication
-- 将表 "tasks" 加入 Publication "supabase_realtime" 即可收到实时变更
-- 或执行（若存在 publication）：
-- alter publication supabase_realtime add table public.tasks;

-- ============================================
-- 收藏功能相关表结构
-- ============================================

-- 收藏分组表
create table if not exists public.bookmark_groups (
  id text primary key,
  user_id text not null,
  name text not null,
  "order" integer not null default 0,
  created_at bigint not null
);

-- 收藏链接表
create table if not exists public.bookmarks (
  id text primary key,
  user_id text not null,
  url text not null,
  title text not null,
  group_id text not null default 'default',
  created_at bigint not null,
  "order" integer not null default 0
);

-- 建议索引：按用户查询
create index if not exists idx_bookmark_groups_user_created on public.bookmark_groups (user_id, created_at);
create index if not exists idx_bookmarks_user_group on public.bookmarks (user_id, group_id);
create index if not exists idx_bookmarks_user_created on public.bookmarks (user_id, created_at);

-- 允许匿名（前端）读写
alter table public.bookmark_groups enable row level security;
alter table public.bookmarks enable row level security;

create policy "Allow anon read write bookmark_groups"
  on public.bookmark_groups for all
  to anon
  using (true)
  with check (true);

create policy "Allow anon read write bookmarks"
  on public.bookmarks for all
  to anon
  using (true)
  with check (true);

-- 启用 Realtime：在 Supabase 控制台 → Database → Replication
-- 将表 "bookmark_groups" 和 "bookmarks" 加入 Publication "supabase_realtime" 即可收到实时变更
-- 或执行（若存在 publication）：
-- alter publication supabase_realtime add table public.bookmark_groups;
-- alter publication supabase_realtime add table public.bookmarks;
