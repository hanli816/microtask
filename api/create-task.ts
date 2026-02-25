/**
 * OpenClaw 对接：创建任务 API
 * 支持两种用法：方式一（直接调用）、方式二（Webhook 推送）—— 使用同一端点即可。
 *
 * 请求：POST /api/create-task
 * Header: Authorization: Bearer <TASK_API_KEY> 或 X-API-Key: <TASK_API_KEY>
 * Body (JSON):
 *   - userCode: string  必填，专属码（任务归属用户）
 *   - title: string     可选，任务标题（若传 text 则可由服务端解析后覆盖）
 *   - date: string      可选，YYYY-MM-DD，不传则默认今天
 *   - text: string      可选，自然语言如「明天开会」，服务端会解析出 title 和 date
 *
 * 若同时传 text 与 title/date，则优先使用 text 解析结果。
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

// 与前端一致的解析逻辑（避免依赖路径在 Vercel 中的问题，此处内联简化版）
function parseTaskText(userInput: string): { title: string; date: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let targetDate = new Date(today);
  let title = userInput.trim();

  const datePattern = /(\d{4}-\d{2}-\d{2})/;
  const dateMatch = userInput.match(datePattern);
  if (dateMatch) {
    targetDate = new Date(dateMatch[1]);
    title = userInput.replace(datePattern, '').trim();
  } else {
    const lower = userInput.toLowerCase();
    if (lower.includes('今天') || lower.includes('今日')) {
      title = userInput.replace(/今天|今日/g, '').trim();
    } else if (lower.includes('明天') || lower.includes('明日')) {
      targetDate.setDate(today.getDate() + 1);
      title = userInput.replace(/明天|明日/g, '').trim();
    } else if (lower.includes('后天')) {
      targetDate.setDate(today.getDate() + 2);
      title = userInput.replace(/后天/g, '').trim();
    } else if (lower.includes('大后天')) {
      targetDate.setDate(today.getDate() + 3);
      title = userInput.replace(/大后天/g, '').trim();
    } else {
      const weekDayMap: Record<string, number> = {
        一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0,
        '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '0': 0, '7': 0
      };
      const nextWeekMatch = userInput.match(/下周([一二三四五六日天1-7])/);
      if (nextWeekMatch) {
        const dayOfWeek = weekDayMap[nextWeekMatch[1]] ?? 0;
        const currentDayOfWeek = today.getDay();
        let daysToAdd = dayOfWeek - currentDayOfWeek;
        if (daysToAdd <= 0) daysToAdd += 7;
        targetDate = new Date(today);
        targetDate.setDate(today.getDate() + daysToAdd);
        title = userInput.replace(/下周[一二三四五六日天1-7]/g, '').trim();
      }
    }
  }

  const y = targetDate.getFullYear();
  const m = String(targetDate.getMonth() + 1).padStart(2, '0');
  const d = String(targetDate.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  if (!title) title = userInput.trim();
  return { title, date: dateStr };
}

function todayStr(): string {
  const t = new Date();
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, '0');
  const d = String(t.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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
      error: '服务未配置 Supabase，请在环境变量中设置 SUPABASE_URL 和 SUPABASE_ANON_KEY（或 VITE_*）'
    });
  }

  let body: { userCode?: string; title?: string; date?: string; text?: string };
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    return res.status(400).json({ error: '请求体必须是合法 JSON' });
  }

  const userCode = typeof body.userCode === 'string' ? body.userCode.trim() : '';
  if (!userCode) {
    return res.status(400).json({ error: '缺少 userCode（专属码）' });
  }

  let title: string;
  let date: string;
  if (typeof body.text === 'string' && body.text.trim()) {
    const parsed = parseTaskText(body.text.trim());
    title = parsed.title || '未命名任务';
    date = parsed.date;
  } else {
    title = typeof body.title === 'string' && body.title.trim()
      ? body.title.trim()
      : '未命名任务';
    if (typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      date = body.date;
    } else {
      date = todayStr();
    }
  }

  const id = Math.random().toString(36).substring(2, 9);
  const row = {
    id,
    user_id: userCode,
    title,
    date,
    status: 'Todo',
    created_at: Date.now()
  };

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
    const { data, error } = await supabase.from('tasks').insert(row).select().single();
    if (error) {
      console.error('[create-task] Supabase insert error', error);
      return res.status(500).json({ error: '写入失败: ' + (error.message || '未知错误') });
    }
    return res.status(200).json({
      ok: true,
      task: {
        id: data.id,
        title: data.title,
        date: data.date,
        status: data.status
      }
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误';
    console.error('[create-task] exception', e);
    return res.status(500).json({ error: '服务器错误: ' + msg });
  }
}
