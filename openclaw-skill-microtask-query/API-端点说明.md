# MicroTask 查询任务 API 端点说明（给 OpenClaw 用）

## 正确端点

- **路径**：`/api/list-tasks`（不是 /api/tasks、/api/list、/api/get-tasks）
- **方法**：GET 或 POST 均可
- **Base URL**：例如 `https://ktask.kanjian.com`（以用户配置的 MICROTASK_API_URL 为准，不要末尾斜杠）

## curl 命令格式

将 `https://ktask.kanjian.com` 换成你的 MICROTASK_API_URL，`hanli816` 换成 MICROTASK_USER_CODE，`2025-02-26` 换成当天日期（YYYY-MM-DD）。

**1. 查看所有未完成的任务**
```bash
curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&onlyIncomplete=true"
```

**2. 查看今天的任务（含已完成/未完成）**
```bash
curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&date=2025-02-26"
```

**3. 查看今天未完成的任务**
```bash
curl -s "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&date=2025-02-26&onlyIncomplete=true"
```

## 返回格式

成功：`{"ok":true,"tasks":[{"id":"xxx","title":"任务标题","date":"2025-02-26","status":"Todo"|"Done","createdAt":1234567890}, ...]}`

失败：`{"error":"错误信息"}`

## 若部署时配置了 TASK_API_KEY

在请求头加上：`Authorization: Bearer <你的TASK_API_KEY>`

示例：
```bash
curl -s -H "Authorization: Bearer 你的密钥" "https://ktask.kanjian.com/api/list-tasks?userCode=hanli816&onlyIncomplete=true"
```
