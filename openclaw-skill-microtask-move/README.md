# MicroTask 批量移动任务 - OpenClaw Skill

将「某一天的未完成任务」批量移动到另一天，典型用法：「帮我操作一下任务系统，将今天待完成的任务移到明天」。

## 安装

1. 复制到 OpenClaw 技能目录：
   ```bash
   mkdir -p ~/.openclaw/skills
   cp -r openclaw-skill-microtask-move ~/.openclaw/skills/microtask-move-tasks
   ```

2. 在 `~/.openclaw/openclaw.json` 的 `skills.entries` 中增加（与创建/查询技能共用同一套 env 即可）：
   ```json
   "microtask-move-tasks": {
     "enabled": true,
     "env": {
       "MICROTASK_API_URL": "https://ktask.kanjian.com",
       "MICROTASK_USER_CODE": "hanli816",
       "MICROTASK_TASK_API_KEY": ""
     }
   }
   ```

3. 重启或重新加载 OpenClaw Skills。

## 使用示例

- 「帮我操作一下任务系统，将今天待完成的任务移到明天」
- 「把今天没完成的任务都移到明天」

依赖后端已部署并包含 `POST /api/move-tasks` 接口（见项目主 README）。
