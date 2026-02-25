/**
 * Supabase 客户端（用于云端任务存储与实时同步）
 * 未配置 VITE_SUPABASE_URL 时所有云端方法会安全降级为仅本地
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Task, Bookmark, BookmarkGroup } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** 是否已配置 Supabase（未配置则仅使用 localStorage） */
export const isCloudEnabled = Boolean(url && anonKey);

/** 表内任务行结构（与 Task 一致，增加 user_id 用于多用户隔离） */
export interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  date: string;
  status: string;
  created_at: number;
}

function toRow(task: Task, userId: string): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    date: task.date,
    status: task.status,
    created_at: task.createdAt,
  };
}

function fromRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    status: row.status as Task['status'],
    createdAt: row.created_at,
  };
}

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!isCloudEnabled) return null;
  if (!client) {
    client = createClient(url!, anonKey!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

/** 当前登录用户的专属码（即 user_id） */
export const CURRENT_USER_CODE_KEY = 'micro_current_user_code';
/** 兼容旧版：原同步码键，用于迁移 */
const LEGACY_SYNC_USER_ID_KEY = 'micro_sync_user_id';

/** 获取当前已登录用户的专属码，未登录返回 null */
export function getCurrentUserCode(): string | null {
  let code = localStorage.getItem(CURRENT_USER_CODE_KEY);
  if (!code && localStorage.getItem(LEGACY_SYNC_USER_ID_KEY)) {
    // 迁移：旧版用户自动沿用原同步码作为登录态
    code = localStorage.getItem(LEGACY_SYNC_USER_ID_KEY);
    if (code) {
      localStorage.setItem(CURRENT_USER_CODE_KEY, code);
      localStorage.removeItem(LEGACY_SYNC_USER_ID_KEY);
    }
  }
  return code;
}

/** 登录：保存专属码并刷新页面 */
export function loginWithCode(code: string): void {
  const trimmed = code.trim();
  if (!trimmed) return;
  localStorage.setItem(CURRENT_USER_CODE_KEY, trimmed);
  window.location.reload();
}

/** 退出登录：清除专属码并刷新页面 */
export function logout(): void {
  localStorage.removeItem(CURRENT_USER_CODE_KEY);
  localStorage.removeItem(LEGACY_SYNC_USER_ID_KEY);
  window.location.reload();
}

/** 获取当前用户 ID（即专属码），仅当已登录时调用 */
export function getOrCreateUserId(): string {
  const code = getCurrentUserCode();
  if (code) return code;
  throw new Error('用户未登录');
}

/** 绑定同步码（切换账号，在另一台设备输入专属码等价于登录） */
export function bindSyncCode(syncCode: string): void {
  loginWithCode(syncCode);
}

/** 本地模式：按专属码获取任务的 localStorage 键 */
export function getLocalTasksKey(userCode: string): string {
  return `micro_tasks_${userCode}`;
}

/** 本地模式：按专属码获取收藏的 localStorage 键 */
export function getLocalBookmarksKey(userCode: string): string {
  return `micro_bookmarks_${userCode}`;
}

/** 本地模式：按专属码获取收藏分组的 localStorage 键 */
export function getLocalBookmarkGroupsKey(userCode: string): string {
  return `micro_bookmark_groups_${userCode}`;
}

/** 云端拉取结果：成功带列表，失败带错误信息 */
export type FetchTasksResult = { ok: true; tasks: Task[] } | { ok: false; error: string };

/** 从云端拉取任务列表 */
export async function fetchTasksFromCloud(userId: string): Promise<FetchTasksResult> {
  const supabase = getClient();
  if (!supabase) return { ok: false, error: '云端未配置' };
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('id, user_id, title, date, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) {
      console.error('[taskSync] fetchTasks error', error);
      return { ok: false, error: error.message || '拉取失败' };
    }
    const tasks = (data || []).map((row) => fromRow(row as TaskRow));
    return { ok: true, tasks };
  } catch (e) {
    const msg = e instanceof Error ? e.message : '拉取异常';
    console.error('[taskSync] fetchTasks exception', e);
    return { ok: false, error: msg };
  }
}

/** 云端插入结果：成功带任务，失败带错误信息 */
export type InsertTaskResult = { ok: true; task: Task } | { ok: false; error: string };

/** 云端直连：插入一条任务 */
export async function insertTaskToCloud(userId: string, task: Task): Promise<InsertTaskResult> {
  const supabase = getClient();
  if (!supabase) return { ok: false, error: '云端未配置' };
  try {
    const row = toRow(task, userId);
    const { data, error } = await supabase.from('tasks').insert(row).select().single();
    if (error) {
      console.error('[taskSync] insertTask error', error);
      return { ok: false, error: error.message || '插入失败' };
    }
    return { ok: true, task: fromRow(data as TaskRow) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : '插入异常';
    console.error('[taskSync] insertTask exception', e);
    return { ok: false, error: msg };
  }
}

/** 云端直连：更新一条任务（部分字段），成功返回 true */
export async function updateTaskInCloud(
  userId: string,
  taskId: string,
  updates: { title?: string; date?: string; status?: string }
): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const payload: Record<string, unknown> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.date !== undefined) payload.date = updates.date;
    if (updates.status !== undefined) payload.status = updates.status;
    if (Object.keys(payload).length === 0) return true;
    const { error } = await supabase
      .from('tasks')
      .update(payload)
      .eq('user_id', userId)
      .eq('id', taskId);
    if (error) {
      console.error('[taskSync] updateTask error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[taskSync] updateTask exception', e);
    return false;
  }
}

/** 云端直连：删除一条任务，成功返回 true */
export async function deleteTaskFromCloud(userId: string, taskId: string): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('user_id', userId)
      .eq('id', taskId);
    if (error) {
      console.error('[taskSync] deleteTask error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[taskSync] deleteTask exception', e);
    return false;
  }
}

/** 将任务列表同步到云端（全量替换该 user_id 的数据），用于导入/迁移等 */
export async function saveTasksToCloud(userId: string, tasks: Task[]): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    // 先删除该用户下云端已有、但本地已不存在的 id（可选，避免孤儿行）
    const { data: existing } = await supabase
      .from('tasks')
      .select('id')
      .eq('user_id', userId);
    const existingIds = new Set((existing || []).map((r) => r.id));
    const localIds = new Set(tasks.map((t) => t.id));
    const toDelete = [...existingIds].filter((id) => !localIds.has(id));
    if (toDelete.length > 0) {
      await supabase.from('tasks').delete().eq('user_id', userId).in('id', toDelete);
    }
    // upsert 当前任务
    const rows = tasks.map((t) => toRow(t, userId));
    const { error } = await supabase.from('tasks').upsert(rows, {
      onConflict: 'id',
    });
    if (error) {
      console.error('[taskSync] saveTasks error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[taskSync] saveTasks exception', e);
    return false;
  }
}

/** 订阅该用户任务的实时变更，返回取消订阅函数（防抖：多次事件只拉取一次，避免覆盖未写完的数据） */
export function subscribeTasksRealtime(
  userId: string,
  onTasksChange: (tasks: Task[]) => void
): () => void {
  const supabase = getClient();
  if (!supabase) return () => {};

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const DEBOUNCE_MS = 500;

  const channel = supabase
    .channel('tasks-' + userId)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'tasks',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          debounceTimer = null;
          const next = await fetchTasksFromCloud(userId);
          if (next.ok) onTasksChange(next.tasks);
        }, DEBOUNCE_MS);
      }
    )
    .subscribe();

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    supabase.removeChannel(channel);
  };
}

// ============================================
// 收藏功能云端存储
// ============================================

/** 表内收藏行结构 */
export interface BookmarkRow {
  id: string;
  user_id: string;
  url: string;
  title: string;
  group_id: string;
  created_at: number;
  order: number;
}

/** 表内收藏分组行结构 */
export interface BookmarkGroupRow {
  id: string;
  user_id: string;
  name: string;
  order: number;
  created_at: number;
}

function bookmarkToRow(bookmark: Bookmark, userId: string): BookmarkRow {
  return {
    id: bookmark.id,
    user_id: userId,
    url: bookmark.url,
    title: bookmark.title,
    group_id: bookmark.groupId,
    created_at: bookmark.createdAt,
    order: bookmark.order,
  };
}

function bookmarkFromRow(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    url: row.url,
    title: row.title,
    groupId: row.group_id,
    createdAt: row.created_at,
    order: row.order,
  };
}

function bookmarkGroupToRow(group: BookmarkGroup, userId: string): BookmarkGroupRow {
  return {
    id: group.id,
    user_id: userId,
    name: group.name,
    order: group.order,
    created_at: group.createdAt,
  };
}

function bookmarkGroupFromRow(row: BookmarkGroupRow): BookmarkGroup {
  return {
    id: row.id,
    name: row.name,
    order: row.order,
    createdAt: row.created_at,
  };
}

/** 从云端拉取收藏列表，失败时返回 null */
export async function fetchBookmarksFromCloud(userId: string): Promise<Bookmark[] | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('id, user_id, url, title, group_id, created_at, order')
      .eq('user_id', userId)
      .order('order', { ascending: true });
    if (error) {
      console.error('[bookmarkSync] fetchBookmarks error', error);
      return null;
    }
    return (data || []).map((row) => bookmarkFromRow(row as BookmarkRow));
  } catch (e) {
    console.error('[bookmarkSync] fetchBookmarks exception', e);
    return null;
  }
}

/** 从云端拉取收藏分组列表，失败时返回 null */
export async function fetchBookmarkGroupsFromCloud(userId: string): Promise<BookmarkGroup[] | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('bookmark_groups')
      .select('id, user_id, name, order, created_at')
      .eq('user_id', userId)
      .order('order', { ascending: true });
    if (error) {
      console.error('[bookmarkSync] fetchBookmarkGroups error', error);
      return null;
    }
    return (data || []).map((row) => bookmarkGroupFromRow(row as BookmarkGroupRow));
  } catch (e) {
    console.error('[bookmarkSync] fetchBookmarkGroups exception', e);
    return null;
  }
}

/** 云端直连：插入一条收藏，成功返回该收藏，失败返回 null */
export async function insertBookmarkToCloud(userId: string, bookmark: Bookmark): Promise<Bookmark | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const row = bookmarkToRow(bookmark, userId);
    const { data, error } = await supabase.from('bookmarks').insert(row).select().single();
    if (error) {
      console.error('[bookmarkSync] insertBookmark error', error);
      return null;
    }
    return bookmarkFromRow(data as BookmarkRow);
  } catch (e) {
    console.error('[bookmarkSync] insertBookmark exception', e);
    return null;
  }
}

/** 云端直连：更新一条收藏（部分字段），成功返回 true */
export async function updateBookmarkInCloud(
  userId: string,
  bookmarkId: string,
  updates: { url?: string; title?: string; groupId?: string; order?: number }
): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const payload: Record<string, unknown> = {};
    if (updates.url !== undefined) payload.url = updates.url;
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.groupId !== undefined) payload.group_id = updates.groupId;
    if (updates.order !== undefined) payload.order = updates.order;
    if (Object.keys(payload).length === 0) return true;
    const { error } = await supabase
      .from('bookmarks')
      .update(payload)
      .eq('user_id', userId)
      .eq('id', bookmarkId);
    if (error) {
      console.error('[bookmarkSync] updateBookmark error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[bookmarkSync] updateBookmark exception', e);
    return false;
  }
}

/** 云端直连：删除一条收藏，成功返回 true */
export async function deleteBookmarkFromCloud(userId: string, bookmarkId: string): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('id', bookmarkId);
    if (error) {
      console.error('[bookmarkSync] deleteBookmark error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[bookmarkSync] deleteBookmark exception', e);
    return false;
  }
}

/** 云端直连：插入一个收藏分组，成功返回该分组，失败返回 null */
export async function insertBookmarkGroupToCloud(userId: string, group: BookmarkGroup): Promise<BookmarkGroup | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const row = bookmarkGroupToRow(group, userId);
    const { data, error } = await supabase.from('bookmark_groups').insert(row).select().single();
    if (error) {
      console.error('[bookmarkSync] insertBookmarkGroup error', error);
      return null;
    }
    return bookmarkGroupFromRow(data as BookmarkGroupRow);
  } catch (e) {
    console.error('[bookmarkSync] insertBookmarkGroup exception', e);
    return null;
  }
}

/** 云端直连：更新一个收藏分组（部分字段），成功返回 true */
export async function updateBookmarkGroupInCloud(
  userId: string,
  groupId: string,
  updates: { name?: string; order?: number }
): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.order !== undefined) payload.order = updates.order;
    if (Object.keys(payload).length === 0) return true;
    const { error } = await supabase
      .from('bookmark_groups')
      .update(payload)
      .eq('user_id', userId)
      .eq('id', groupId);
    if (error) {
      console.error('[bookmarkSync] updateBookmarkGroup error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[bookmarkSync] updateBookmarkGroup exception', e);
    return false;
  }
}

/** 云端直连：删除一个收藏分组，成功返回 true */
export async function deleteBookmarkGroupFromCloud(userId: string, groupId: string): Promise<boolean> {
  const supabase = getClient();
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('bookmark_groups')
      .delete()
      .eq('user_id', userId)
      .eq('id', groupId);
    if (error) {
      console.error('[bookmarkSync] deleteBookmarkGroup error', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[bookmarkSync] deleteBookmarkGroup exception', e);
    return false;
  }
}

/** 订阅该用户收藏的实时变更，返回取消订阅函数 */
export function subscribeBookmarksRealtime(
  userId: string,
  onBookmarksChange: (bookmarks: Bookmark[]) => void
): () => void {
  const supabase = getClient();
  if (!supabase) return () => {};

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const DEBOUNCE_MS = 500;

  const channel = supabase
    .channel('bookmarks-' + userId)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bookmarks',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          debounceTimer = null;
          const next = await fetchBookmarksFromCloud(userId);
          if (next) onBookmarksChange(next);
        }, DEBOUNCE_MS);
      }
    )
    .subscribe();

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    supabase.removeChannel(channel);
  };
}

/** 订阅该用户收藏分组的实时变更，返回取消订阅函数 */
export function subscribeBookmarkGroupsRealtime(
  userId: string,
  onGroupsChange: (groups: BookmarkGroup[]) => void
): () => void {
  const supabase = getClient();
  if (!supabase) return () => {};

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const DEBOUNCE_MS = 500;

  const channel = supabase
    .channel('bookmark-groups-' + userId)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bookmark_groups',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          debounceTimer = null;
          const next = await fetchBookmarkGroupsFromCloud(userId);
          if (next) onGroupsChange(next);
        }, DEBOUNCE_MS);
      }
    )
    .subscribe();

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    supabase.removeChannel(channel);
  };
}
