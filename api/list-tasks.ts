/**
 * OpenClaw 对接：查询任务 API
 *
 * 请求：POST /api/list-tasks
 * Body (JSON):
 *   - userCode: string  必填，专属码（任务归属用户）
 *   - date: string      可选，YYYY-MM-DD；若传入，则只查该日期的任务
 *   - onlyIncomplete: boolean 可选，true 时只返回未完成任务（status === 'Todo'）
 *
 * 用于场景：
 * 1. 查看所有未完成任务
 * 2. 查看今天所有任务（已完成 / 未完成）
 * 3. 查看今天未完成任务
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

  let body: { userCode?: string; date?: string; onlyIncomplete?: boolean };
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch {
    return res.status(400).json({ error: '请求体必须是合法 JSON' });
  }

  const userCode = typeof body.userCode === 'string' ? body.userCode.trim() : '';
  if (!userCode) {
    return res.status(400).json({ error: '缺少 userCode（专属码）' });
  }

  const date =
    typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : undefined;
  const onlyIncomplete = Boolean(body.onlyIncomplete);

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
    let query = supabase
      .from('tasks')
      .select('id, title, date, status, created_at')
      .eq('user_id', userCode);

    if (date) {
      query = query.eq('date', date);
    }
    if (onlyIncomplete) {
      query = query.eq('status', 'Todo');
    }

    const { data, error } = await query
      .order('date', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[list-tasks] Supabase query error', error);
      return res.status(500).json({ error: '查询失败: ' + (error.message || '未知错误') });
    }

    const tasks =
      (data || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        date: t.date,
        status: t.status,
        createdAt: t.created_at,
      })) ?? [];

    return res.status(200).json({ ok: true, tasks });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误';
    console.error('[list-tasks] exception', e);
    return res.status(500).json({ error: '服务器错误: ' + msg });
  }
}

