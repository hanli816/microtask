---
name: microtask-create-task
description: Creates or adds a task to the MicroTask task system by calling the create-task API. Use when the user asks to add a task, create a task, schedule something in the task system (任务系统), or says things like "明天开会" / "下周一例会" to create a task here.
---

# MicroTask 创建任务（Skill 对接）

当用户要求在本项目的**任务系统（MicroTask）**中创建任务、添加任务、或说「什么时候做什么」时，通过调用本项目的创建任务 API 完成写入。

## 何时使用

- 用户说：在任务系统里加一个任务、帮我创建个任务、明天开会记一下、下周一例会、把 xxx 加到任务里
- 用户希望把一条待办写入本仓库对应的 MicroTask 系统（需已部署并配置云端）

## 调用方式

**端点**: `POST {API_BASE}/api/create-task`  
**Headers**: `Content-Type: application/json`；若配置了 API Key，则增加 `Authorization: Bearer <TASK_API_KEY>` 或 `X-API-Key: <TASK_API_KEY>`  
**Body (JSON)**:

- `userCode`（必填）：任务归属用户的专属码
- 二选一：
  - `text`：自然语言一句，如 `"明天开会"`、`"下周一例会"`，服务端会解析出标题和日期
  - 或 `title` + `date`（可选，`date` 为 `YYYY-MM-DD`，不传则默认今天）

示例 Body：`{"userCode":"mypin123","text":"明天开会"}`

## 配置来源（按优先级）

1. **项目内配置**：若存在 `.cursor/microtask-api.env`（可加入 .gitignore），从中读取：
   - `MICROTASK_API_URL`：API 根地址，如 `https://xxx.vercel.app`
   - `MICROTASK_USER_CODE`：你的专属码
   - `MICROTASK_TASK_API_KEY`：（可选）创建任务 API 的 Key
2. **环境变量**：若在 Cursor 或系统环境中已设置上述同名变量，则使用环境变量。
3. **缺失时**：向用户说明需要配置 API 地址和专属码，并提示可创建 `.cursor/microtask-api.env` 或设置环境变量。

## 执行步骤

1. 解析用户意图，得到「什么时候做什么」或明确的 title/date。
2. 确定 `API_BASE`、`userCode`、可选 `TASK_API_KEY`（见上方配置来源）。
3. 使用 `curl` 或 Run 工具发 POST 请求：
   - URL: `{API_BASE}/api/create-task`
   - Body: `{"userCode":"<userCode>","text":"<用户说的自然语言>"}` 或 `{"userCode":"<userCode>","title":"...","date":"YYYY-MM-DD"}`
   - 若需认证：Header `Authorization: Bearer <TASK_API_KEY>`
4. 根据响应告知用户：成功则说明已加入任务；失败则说明原因（如未配置云端、网络错误、认证失败等）。

## 注意事项

- 创建任务 API 依赖项目已部署（如 Vercel）且配置了 Supabase；仅本地未上云时无法从外部写入。
- 不要将 `.cursor/microtask-api.env` 中的密钥提交到仓库；已在本项目 .gitignore 中忽略该文件时可安全使用。
