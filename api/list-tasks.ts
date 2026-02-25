/**
 * OpenClaw 对接：查询任务 API
 *
 * 支持 GET 和 POST，路径固定为：/api/list-tasks
 *
 * GET 示例：
 *   /api/list-tasks?userCode=hanli816
 *   /api/list-tasks?userCode=hanli816&date=2025-02-26
 *   /api/list-tasks?userCode=hanli816&onlyIncomplete=true
 *
 * POST Body (JSON): userCode（必填）, date（可选 YYYY-MM-DD）, onlyIncomplete（可选 true）
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

function getParams(req: VercelRequest): {
  userCode: string;
  date?: string;
  onlyIncomplete: boolean;
} {
  if (req.method === 'GET') {
    const q = req.query || {};
    const userCode = typeof q.userCode === 'string' ? q.userCode.trim() : '';
    const date =
      typeof q.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.date) ? q.date : undefined;
    const onlyIncomplete =
      q.onlyIncomplete === 'true' || q.onlyIncomplete === '1' || q.onlyIncomplete === 'yes';
    return { userCode, date, onlyIncomplete };
  }
  let body: { userCode?: string; date?: string; onlyIncomplete?: boolean };
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch {
    return { userCode: '', onlyIncomplete: false };
  }
  const userCode = typeof body.userCode === 'string' ? body.userCode.trim() : '';
  const date =
    typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : undefined;
  const onlyIncomplete = Boolean(body.onlyIncomplete);
  return { userCode, date, onlyIncomplete };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: '请使用 GET 或 POST 方法' });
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

  const { userCode, date, onlyIncomplete } = getParams(req);
  if (!userCode) {
    return res.status(400).json({ error: '缺少 userCode（专属码），GET 时用 ?userCode=xxx' });
  }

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

