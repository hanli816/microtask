/**
 * OpenClaw 对接：批量移动任务日期 API
 *
 * 典型场景：
 * - 「把今天所有未完成的任务移到明天」
 *
 * 请求：POST /api/move-tasks
 * Body (JSON):
 *   - userCode: string  必填，专属码（任务归属用户）
 *   - fromDate: string  必填，源日期，格式 YYYY-MM-DD（例如今天）
 *   - toDate: string    必填，目标日期，格式 YYYY-MM-DD（例如明天）
 *   - onlyIncomplete: boolean 可选，true 时只移动未完成任务（status === 'Todo'），默认 true
 *
 * 返回：
 *   { ok: true, moved: number, tasks: [{ id, title, date, status, createdAt }] }
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: '请使用 POST 方法' });
  }

  const apiKey = process.env.TASK_API_KEY;
  if (apiKey) {
    const auth = req.headers.authorization?.replace(/^Bearer\s+/i, '') || req.headers['x-api-key'];
    if (auth !== apiKey) {
      return res.status(401).json({ error: '认证失败，请提供正确的 API Key' });
    }
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return res.status(503).json({
      error: '服务未配置 Supabase，请在环境变量中设置 SUPABASE_URL 和 SUPABASE_ANON_KEY（或 VITE_*）',
    });
  }

  let body: { userCode?: string; fromDate?: string; toDate?: string; onlyIncomplete?: boolean };
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch {
    return res.status(400).json({ error: '请求体必须是合法 JSON' });
  }

  const userCode = typeof body.userCode === 'string' ? body.userCode.trim() : '';
  const fromDate =
    typeof body.fromDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.fromDate)
      ? body.fromDate
      : undefined;
  const toDate =
    typeof body.toDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.toDate)
      ? body.toDate
      : undefined;
  const onlyIncomplete = body.onlyIncomplete !== false; // 默认 true

  if (!userCode) {
    return res.status(400).json({ error: '缺少 userCode（专属码）' });
  }
  if (!fromDate || !toDate) {
    return res.status(400).json({ error: '缺少 fromDate 或 toDate（YYYY-MM-DD）' });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });

    // 先查出将要移动的任务
    let selectQuery = supabase
      .from('tasks')
      .select('id, title, date, status, created_at')
      .eq('user_id', userCode)
      .eq('date', fromDate);
    if (onlyIncomplete) {
      selectQuery = selectQuery.eq('status', 'Todo');
    }
    const { data: existing, error: selectError } = await selectQuery;
    if (selectError) {
      console.error('[move-tasks] select error', selectError);
      return res.status(500).json({ error: '查询失败: ' + (selectError.message || '未知错误') });
    }

    const tasks =
      (existing || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        date: toDate,
        status: t.status,
        createdAt: t.created_at,
      })) ?? [];

    if (tasks.length === 0) {
      return res.status(200).json({ ok: true, moved: 0, tasks: [] });
    }

    // 执行更新
    let updateQuery = supabase
      .from('tasks')
      .update({ date: toDate })
      .eq('user_id', userCode)
      .eq('date', fromDate);
    if (onlyIncomplete) {
      updateQuery = updateQuery.eq('status', 'Todo');
    }
    const { error: updateError } = await updateQuery;
    if (updateError) {
      console.error('[move-tasks] update error', updateError);
      return res.status(500).json({ error: '更新失败: ' + (updateError.message || '未知错误') });
    }

    return res.status(200).json({ ok: true, moved: tasks.length, tasks });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误';
    console.error('[move-tasks] exception', e);
    return res.status(500).json({ error: '服务器错误: ' + msg });
  }
}

