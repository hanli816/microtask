---
name: microtask-move-tasks
version: 1.0.0
description: 将 MicroTask Master 中某一天的未完成任务批量移动到另一日期，典型场景是「把今天所有未完成的任务移到明天」。
author: microtask-master
license: MIT

capabilities:
  - id: move-today-unfinished-to-tomorrow
    description: "将当前用户今天（fromDate=today）的所有未完成任务（status=Todo）移动到明天（toDate=tomorrow）。"

permissions:
  network: true
  shell: true
  filesystem: false
  env:
    - MICROTASK_API_URL
    - MICROTASK_USER_CODE
    - MICROTASK_TASK_API_KEY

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

# MicroTask 批量移动任务日期

在 MicroTask Master 任务系统中，将某一天的未完成任务批量移动到另一日期。典型说法：「帮我操作一下任务系统，将今天待完成的任务移到明天」。

## API 端点

- **路径**：`/api/move-tasks`（仅 POST）
- **Base URL**：环境变量 `MICROTASK_API_URL`，如 `https://ktask.kanjian.com`

**POST Body (JSON)：**

- `userCode`（必填）：专属码
- `fromDate`（必填）：源日期，YYYY-MM-DD（如今天）
- `toDate`（必填）：目标日期，YYYY-MM-DD（如明天）
- `onlyIncomplete`（可选）：是否只移动未完成任务，默认 `true`

**返回**：`{ "ok": true, "moved": N, "tasks": [...] }`

## Workflow

1. 识别用户意图：用户希望「把今天待完成/未完成的任务移到明天」。
2. 从环境变量读取 `MICROTASK_API_URL`、`MICROTASK_USER_CODE`，可选 `MICROTASK_TASK_API_KEY`。
3. 计算「今天」和「明天」的日期（YYYY-MM-DD），使用用户本地或系统时区均可。
4. 调用移动接口：
   ```bash
   curl -s -X POST "${MICROTASK_API_URL}/api/move-tasks" \
     -H "Content-Type: application/json" \
     ${MICROTASK_TASK_API_KEY:+-H "Authorization: Bearer ${MICROTASK_TASK_API_KEY}"} \
     -d "{\"userCode\":\"${MICROTASK_USER_CODE}\",\"fromDate\":\"<今天YYYY-MM-DD>\",\"toDate\":\"<明天YYYY-MM-DD>\",\"onlyIncomplete\":true}"
   ```
5. 根据返回：
   - 若 `ok === true` 且 `moved > 0`：回复「已将 N 条今天未完成的任务移到明天」，可简要列出任务标题。
   - 若 `moved === 0`：回复「今天没有未完成的任务需要移动」。
   - 若请求失败：提示检查配置或网络，并附上错误信息。

## Guardrails

- 不要在回复中暴露 `MICROTASK_USER_CODE` 或 `MICROTASK_TASK_API_KEY`。
- 仅当用户明确表达「移动今天（或某天）任务到明天（或某天）」时调用本技能。
