---
name: microtask-query-tasks
version: 1.0.0
description: 查询 MicroTask Master 任务系统中的任务列表，支持查看所有未完成任务、今天的任务（已完成/未完成）以及今天未完成的任务。
author: microtask-master
license: MIT

capabilities:
  - id: list-all-unfinished
    description: "列出当前用户所有未完成的任务（不限日期），用于「帮我查看所有没有完成的任务有哪些」。"
  - id: list-today-with-status
    description: "列出今天的任务并区分已完成/未完成，用于「帮我查看今天的任务有哪些，哪些完成，哪些未完成」。"
  - id: list-today-unfinished
    description: "列出今天尚未完成的任务，用于「帮我查看今天有哪些任务还没完成」。"

permissions:
  network: true
  shell: true
  filesystem: false
  env:
    - MICROTASK_API_URL
    - MICROTASK_USER_CODE
    - MICROTASK_TASK_API_KEY

inputs:
  - name: mode
    type: string
    required: true
    description: "查询模式：all-unfinished / today-all / today-unfinished"

metadata:
  openclaw:
    os: [darwin, linux]
    requires:
      bins: [curl]
      env: [MICROTASK_API_URL, MICROTASK_USER_CODE]

tags:
  - task
  - microtask
  - productivity
  - calendar
---

# MicroTask 查询任务

在 MicroTask Master 任务系统中查询任务列表，支持三类常用问题：

1. **所有未完成任务**：「帮我查看所有没有完成的任务有哪些」
2. **今天的任务（已完成/未完成）**：「帮我查看今天的任务有哪些，哪些完成，哪些未完成」
3. **今天未完成的任务**：「帮我查看今天有哪些任务还没完成」

## What it does

- 调用 MicroTask 的 `POST /api/list-tasks` 接口，获取当前用户（专属码对应）的任务列表；
- 根据不同查询模式过滤：
  - 所有未完成任务（status === 'Todo'）
  - 今天的全部任务（按已完成 / 未完成分组）
  - 今天未完成任务；
- 用自然语言向用户汇总结果（数量 + 列表）。

## Inputs needed

- **mode**（必填）：根据用户问题选择：
  - `all-unfinished`：用户想看「所有没完成的任务」
  - `today-all`：用户想看「今天有哪些任务，哪些完成，哪些未完成」
  - `today-unfinished`：用户想看「今天有哪些任务还没完成」

## 查询任务 API 端点（必读）

- **唯一路径**：`/api/list-tasks`（不是 /api/tasks、/api/list、/api/get-tasks）
- **支持方法**：GET 和 POST
- **Base URL**：环境变量 `MICROTASK_API_URL`，例如 `https://ktask.kanjian.com`（不要末尾斜杠）

**GET 示例（推荐，可直接在浏览器或 curl 用）：**

1. 所有未完成任务：
   ```bash
   curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&onlyIncomplete=true"
   ```
2. 今天所有任务（含完成/未完成）：
   ```bash
   curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&date=2025-02-26"
   ```
   （将 2025-02-26 换成当天日期 YYYY-MM-DD）
3. 今天未完成任务：
   ```bash
   curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&date=2025-02-26&onlyIncomplete=true"
   ```

**POST 示例（Body JSON）：**
- 同上逻辑：`{"userCode":"hanli816","onlyIncomplete":true}` 或 `{"userCode":"hanli816","date":"2025-02-26"}` 等。
- 若配置了 TASK_API_KEY，需加请求头：`Authorization: Bearer <TASK_API_KEY>`。

返回格式：`{"ok":true,"tasks":[{ "id","title","date","status","createdAt" }, ...]}`

## Workflow

1. 识别用户意图并设置 `mode`：
   - 「所有没有完成的任务」→ `mode = all-unfinished`
   - 「今天的任务有哪些，哪些完成，哪些未完成」→ `mode = today-all`
   - 「今天有哪些任务还没完成」→ `mode = today-unfinished`
2. 从环境变量读取 `MICROTASK_API_URL`、`MICROTASK_USER_CODE`、可选 `MICROTASK_TASK_API_KEY`。
3. 计算「今天」的日期，格式 `YYYY-MM-DD`。
4. **必须请求的 URL 路径是 `/api/list-tasks`**（不是 /api/tasks 或 /api/list）。根据 `mode` 调用：

   - **all-unfinished**：GET `{MICROTASK_API_URL}/api/list-tasks?userCode={MICROTASK_USER_CODE}&onlyIncomplete=true`
   - **today-all**：GET `{MICROTASK_API_URL}/api/list-tasks?userCode={MICROTASK_USER_CODE}&date={今天YYYY-MM-DD}`
   - **today-unfinished**：GET `{MICROTASK_API_URL}/api/list-tasks?userCode={MICROTASK_USER_CODE}&date={今天YYYY-MM-DD}&onlyIncomplete=true`

   或使用 POST 到 `{MICROTASK_API_URL}/api/list-tasks`，Body 分别为：
   - `{"userCode":"<USER_CODE>","onlyIncomplete":true}`
   - `{"userCode":"<USER_CODE>","date":"<今天YYYY-MM-DD>"}`
   - `{"userCode":"<USER_CODE>","date":"<今天YYYY-MM-DD>","onlyIncomplete":true}`

5. 根据接口返回：
   - 若 `ok === true` 且 `tasks` 为数组：
     - 对于 **all-unfinished**：按日期排序，列出所有未完成任务（「日期 + 标题」），并给出数量。
     - 对于 **today-all**：将 `tasks` 按 `status` 分成「已完成」和「未完成」，分别列出。
     - 对于 **today-unfinished**：只列出未完成任务；若为空，明确告知「今天没有未完成任务」。
   - 若 `ok === false` 或请求失败：提示用户检查 Supabase/Vercel 配置或网络状态，并附上简短错误信息。

## Guardrails

- 不要在回复中曝光 `MICROTASK_USER_CODE` 或 `MICROTASK_TASK_API_KEY` 的具体值。
- 若环境变量缺失或接口返回 401/503，应提示「任务系统后端配置可能有问题」而非猜测结果。
- 当任务数量很多时，可以只展示前若干条，并在结尾说明「共 N 条，只展示前 M 条」。

