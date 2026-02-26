
# MicroTask Master - 本地部署指南

如果你想在自己的电脑上运行这个漂亮的系统，请按照以下三个简单步骤操作：

## 第一步：准备“引擎” (Node.js)
你的电脑需要安装一个名为 **Node.js** 的软件。
- 前往 [nodejs.org](https://nodejs.org/) 下载并安装那个写着 **LTS** 的版本。

## 第二步：准备代码
1. 在你的电脑上新建一个文件夹，比如叫 `my-tasks`。
2. 将这里所有的代码文件（App.tsx, index.html, package.json, vite.config.ts 等）下载到这个文件夹里。

## 第三步：一键启动

### 🎯 方法一：后台运行（推荐！可以关闭终端）

1. 在项目文件夹中找到 **`启动服务器-后台运行.command`** 文件
2. **双击**这个文件
3. 如果 macOS 提示"无法打开"，请右键点击文件 → 选择"打开" → 点击"打开"
4. 服务器会在后台启动，**你可以关闭终端窗口**，服务器会继续运行
5. 要停止服务器时，双击 **`停止服务器.command`** 文件

### 📝 方法二：前台运行（需要保持终端打开）

1. 在项目文件夹中找到 **`启动服务器.command`** 文件
2. **双击**这个文件
3. 服务器启动后，**不要关闭终端窗口**，否则服务器会停止

### 💻 方法三：使用终端启动
1. 打开你电脑的“终端” (Terminal) 或“命令行” (CMD)。
2. 输入以下命令并按回车（每行按一次）：

```bash
# 1. 进入你的文件夹
cd my-tasks

# 2. 安装所有需要的零件（仅首次需要）
npm install

# 3. 启动本地链接
npm run dev
```

## 第四步：打开你的专属链接
当终端显示 `Local: http://localhost:5173` 时，说明你成功了！

**直接点击这个链接，或者在浏览器地址栏输入：**
👉 **http://localhost:5173**

---

## 🚀 生产部署与数据上云（最低成本方案）

希望**部署到生产环境**、**数据上云**、**实时同步**、**不怕数据丢失**，可以用下面这一套**零成本**方案。

### 方案概览

| 项目       | 选择              | 成本   |
|------------|-------------------|--------|
| 前端托管   | Vercel / Netlify  | **免费** |
| 数据库+实时 | Supabase 免费层   | **免费** |
| **合计**   | —                 | **0 元** |

- **数据上云**：任务存在 Supabase（PostgreSQL），自动备份。
- **实时同步**：同一浏览器多标签、或同一“同步账号”多设备，修改后即时同步。
- **不配云端也可用**：不配置 Supabase 时，系统仍只使用本地 localStorage，和之前一样。

### 一、配置 Supabase（数据上云 + 实时）

1. **注册并创建项目**
   - 打开 [supabase.com](https://supabase.com) 注册（可用 GitHub 登录）。
   - 新建项目，选一个区域（如 Singapore），记下项目 URL 和 API 密钥。

2. **建表**
   - 在 Supabase 控制台 → **SQL Editor** 中新建查询。
   - 复制并执行项目里 **`supabase/schema.sql`** 中的全部 SQL（创建 `tasks`、`bookmarks`、`bookmark_groups` 表与权限）。

3. **开启 Realtime**
   - 在 Supabase 控制台 → **Database** → **Replication**。
   - 找到表 **`tasks`**、**`bookmarks`**、**`bookmark_groups`**，打开 **Realtime** 开关（或把这些表加入 `supabase_realtime` publication）。

4. **拿到 API 信息**
   - 在 **Settings** → **API** 中复制：
     - **Project URL**（如 `https://xxxx.supabase.co`）
     - **anon public** 密钥（用于前端，不要用 service_role）。

5. **在项目里配置环境变量**
   - 在项目根目录复制 `.env.example` 为 `.env`。
   - 填写：
     - `VITE_SUPABASE_URL` = 上面的 Project URL
     - `VITE_SUPABASE_ANON_KEY` = 上面的 anon public key  
   保存后重启本地开发（`npm run dev`），即可在本地体验云端同步。

### 二、部署到生产环境（前端）

1. **构建**
   ```bash
   npm run build
   ```
   产物在 `dist/` 目录。

2. **部署到 Vercel（推荐）**  
   详细步骤见下方 **[Vercel 部署具体操作步骤](#vercel-部署具体操作步骤)**。

#### 先把项目导入到 GitHub {#先把项目导入到-github}

若代码还没推到 GitHub，按下面做一遍即可。

**1. 在 GitHub 上新建一个仓库**

1. 打开 [github.com](https://github.com) 并登录（没有账号就先注册）。
2. 右上角点击 **+** → **New repository**。
3. **Repository name** 填：`microtask-master`（或你喜欢的名字）。
4. 选 **Public**，下面的 **Add a README**、**.gitignore** 等都不用勾选（本地已有代码）。
5. 点击 **Create repository**。
6. 创建好后，页面上会有一个地址，形如：`https://github.com/你的用户名/仓库名.git`，先记住或复制。

**2. 在电脑上把本项目的代码推上去**

1. 打开**终端**（Terminal），进入本项目所在文件夹，例如：
   ```bash
   cd /Users/kei/Documents/kanjian/cursor/microtask-master
   ```
2. 依次执行下面命令（**把仓库地址换成你在 GitHub 上建好的地址**，例如 `https://github.com/hanli816/microtask.git`）：

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/你的用户名/仓库名.git
   git branch -M main
   git push -u origin main
   ```

3. 若提示要登录 GitHub：
   - 浏览器可能会弹出登录页，按提示登录即可；
   - 或使用 **Personal Access Token**：在 GitHub → Settings → Developer settings → Personal access tokens 里生成一个 token，在终端提示输入密码时粘贴这个 token。
4. 执行完 `git push` 后，刷新你在 GitHub 上刚建的那个仓库页面，能看到项目里的文件就说明已经导入成功。

完成以上步骤后，再继续下面的「用 GitHub 登录 Vercel」即可。

---

#### Vercel 部署具体操作步骤 {#vercel-部署具体操作步骤}

按下面顺序操作即可完成在 Vercel 上的部署。

**前置准备**

- 已完成「一、配置 Supabase」：在 [supabase.com](https://supabase.com) 建好项目、执行过 `supabase/schema.sql`、已拿到 **Project URL** 和 **anon public** 密钥。
- 代码已推到 **GitHub**：若还没推，按上面 **[先把项目导入到 GitHub](#先把项目导入到-github)** 做完后再继续。

**步骤 1：用 GitHub 登录 Vercel**

1. 打开 [vercel.com](https://vercel.com)，点击 **Sign Up** 或 **Log in**。
2. 选择 **Continue with GitHub**，按提示授权 Vercel 访问你的 GitHub。

**步骤 2：导入项目**

1. 登录后点击 **Add New…** → **Project**。
2. 在 **Import Git Repository** 里找到你的 **microtask-master**（或你命名的仓库），点击 **Import**。
3. **Configure Project** 页面一般不用改：
   - **Framework Preset**：选 **Vite**（若未自动识别则手动选）。
   - **Build Command**：留空或 `npm run build`。
   - **Output Directory**：留空或 `dist`。
   - **Install Command**：留空或 `npm install`。
4. 先不要点 Deploy，先配置环境变量（下一步）。

**步骤 3：配置环境变量**

1. 在 **Configure Project** 页面找到 **Environment Variables** 区域。
2. 添加以下变量（Name 和 Value 按你实际情况填）：

   | Name | Value | 说明 |
   |------|--------|------|
   | `VITE_SUPABASE_URL` | 你的 Supabase Project URL（如 `https://xxxx.supabase.co`） | 前端连接 Supabase 的地址 |
   | `VITE_SUPABASE_ANON_KEY` | 你的 Supabase **anon public** 密钥 | 前端用，不要填 service_role |
   | `SUPABASE_URL` | 与上面 URL 相同 | 供 `/api/create-task` 使用 |
   | `SUPABASE_ANON_KEY` | 与上面 anon key 相同 | 供 `/api/create-task` 使用 |
   | `TASK_API_KEY` | 自定义一串密钥（如随机字符串） | 可选；用于保护创建任务 API，不填则接口不校验 |

3. 每个变量可勾选 **Production**、**Preview**、**Development**，一般至少勾选 **Production**。
4. 点击 **Deploy** 开始部署。

**步骤 4：等待部署完成**

1. 部署过程中会执行 `npm install` 和 `npm run build`，并自动部署 `api/` 下的接口。
2. 看到 **Congratulations** 或 **Ready** 即表示成功。
3. 页面上会显示你的访问地址，形如：`https://microtask-master-xxx.vercel.app`。

**步骤 5：验证**

1. 点击 **Visit** 或打开上述地址，应能打开任务系统页面。
2. 用你的专属码登录，新建一条任务，刷新后仍在，说明云端写入正常。
3. 若要用 OpenClaw / Skill 创建任务，请用 **你的 Vercel 域名** 作为 API 地址，例如：
   - 创建任务接口：`https://microtask-master-xxx.vercel.app/api/create-task`
   - 在 `.cursor/microtask-api.env` 里把 `MICROTASK_API_URL` 设为 `https://microtask-master-xxx.vercel.app`（不要带末尾斜杠）。

**之后修改代码如何更新？**

- 把代码推送到 GitHub 的同一分支（如 `main`），Vercel 会自动重新部署。
- 若修改了环境变量：在 Vercel 项目 **Settings** → **Environment Variables** 里改完后，在 **Deployments** 里对最新一次部署点 **Redeploy**。

3. **或部署到 Netlify**
   - 打开 [netlify.com](https://netlify.com)，导入仓库。
   - Build 命令：`npm run build`，发布目录：`dist`。
   - 在 **Site settings** → **Environment variables** 中同样添加上述两个变量，然后重新部署。

### 三、使用说明

- **仅本地**：不创建 `.env` 或不填 Supabase 变量时，数据只存在浏览器本地（localStorage），和原来一致。
- **开启云端后（云端直连）**：以云端为唯一数据源。**展示**：进入页面时从云端查询任务列表和收藏数据；**增删改**：新建、完成/取消完成、编辑、移动、删除任务和收藏都直接调用云端接口，不再走本地同步。多标签或多设备（同一专属码）通过 Realtime 自动刷新列表。
- **多浏览器/多设备同步**：在**已有任务的浏览器**里点击顶部「同步」→ 复制「当前专属码」；在**另一台浏览器**打开同一地址 → 在登录页输入该专属码 → 点击「进入」。页面会加载该账号的云端任务，之后两边会实时同步。

### 四、成本与限制（免费层）

- **Supabase**：免费层约 500MB 数据库、2 个项目，Realtime 包含在内，个人使用足够。
- **Vercel/Netlify**：静态站点免费额度充足，足够个人与小团队使用。

---

## 专属码登录（用户数据隔离）

系统采用**专属码**实现简易登录与用户数据隔离：

- **注册**：首次打开页面，输入你自定义的专属码（如 `mypin123` 或 `我的密码`），点击「进入」即可
- **登录**：再次打开时输入同一专属码即可进入你的任务空间
- **规则**：专属码 4～24 个字符，支持字母、数字、下划线、横线或中文
- **多设备**：在其它设备或浏览器输入相同专属码，即可看到并同步相同任务（需配置云端）
- **切换账号**：点击顶部「同步」→ 输入其它专属码 → 点击「切换」，或点击「退出登录」后重新输入专属码
- **本地模式**：未配置 Supabase 时，每个专属码的任务数据独立存储在浏览器本地，互不影响

## 核心功能清单
- 🔐 **专属码登录**: 简易注册/登录，用户数据隔离。
- 🌙 **暗黑模式**: 自由切换，持久保存。
- 📊 **月视图/周看板/日看板**: 月视图与周看板一览无余；日看板专注当天任务，左侧任务列表、右侧看见大盘。
- 💾 **自动保存**: 所有任务自动保存到浏览器本地，刷新页面不丢失。
- ☁️ **可选云端直连**: 配置 Supabase 后增删改查直接操作云端数据库，展示从云端查询；多浏览器/多设备需使用同一「同步码」（顶部「同步」里复制/绑定），详见上方「生产部署与数据上云」。
- 📤 **备份与恢复**: 导出 JSON 文件，数据永不丢失。
- ⚡ **快速任务录入**: 支持自然语言识别，响应速度极快（无需AI，本地解析）。
- ✏️ **编辑任务**: 在月视图和周视图中，鼠标悬停在任务上即可看到编辑按钮，点击即可修改任务标题和日期。
- 🗑️ **删除任务**: 在月视图和周视图中，鼠标悬停在任务上即可看到删除按钮，点击即可删除任务。
- 📈 **看见大盘**: 点击顶部"看见大盘"按钮，以弹窗形式查看Metabase仪表盘，可随时关闭继续使用任务模块；**日看板**下右侧直接嵌入大盘，无需弹窗即可边看任务边看数据。
- ⭐ **我的收藏**: 点击顶部"我的收藏"按钮，管理常用链接收藏，支持分组管理和拖拽排序。
- 🤖 **OpenClaw 对接**: 通过 HTTP API 或 Webhook 接收外部创建的任务（如「明天开会」），写入当前任务系统，详见下方「OpenClaw 对接」。

### 🤖 OpenClaw 对接（方式一 vs 方式二）

当你在 OpenClaw 里说「什么时候，创建一个什么任务」时，可以通过以下两种方式把任务写进本系统。**两种方式使用同一个接收端点**，区别只在于谁发起、怎么配置。

| 对比项 | 方式一：直接调用 API | 方式二：Webhook 推送 |
|--------|----------------------|------------------------|
| **含义** | OpenClaw 主动向你的任务系统发 HTTP 请求创建任务 | OpenClaw 在「发生某事件时」把数据推送到你给的 URL |
| **你需要提供** | API 地址 + 认证信息（API Key） | 接收端点 URL（即同一个 API 地址）+ 认证信息 |
| **优点** | 语义清晰、可立即拿到成功/失败和任务 ID，便于重试和用户提示 | 适合 OpenClaw 侧以「事件驱动」配置（例如：识别到创建任务意图 → 推送到 URL） |
| **推荐** | ✅ **更推荐**：便于错误处理和给用户反馈（如「已帮你加入明天开会」） | 若 OpenClaw 只支持配置 Webhook URL，用同一端点即可 |

**结论**：  
- 若 OpenClaw 支持「调用外部 HTTP 接口」：优先用 **方式一（直接调用 API）**。  
- 若 OpenClaw 只有「Webhook 推送」：把本系统提供的 **同一接收地址** 配成 Webhook URL 即可（方式二）。

**接收端点（两种方式共用）**  
- 部署在 Vercel 时：`https://你的域名/api/create-task`  
- 请求方法：`POST`  
- 请求体（JSON）：见下方「请求体说明」  
- 认证（可选）：若在环境变量中配置了 `TASK_API_KEY`，请求头需带 `Authorization: Bearer <TASK_API_KEY>` 或 `X-API-Key: <TASK_API_KEY>`

**请求体说明**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `userCode` | string | ✅ | 专属码，任务会归属到该用户（与你在本系统登录的专属码一致） |
| `title` | string | 可选 | 任务标题。若传了 `text` 会优先用 `text` 解析结果 |
| `date` | string | 可选 | 日期，格式 `YYYY-MM-DD`。不传则默认今天 |
| `text` | string | 可选 | 自然语言一句，如「明天开会」「下周一例会」，服务端会解析出标题和日期 |

**示例（方式一：直接调用）**  
```bash
curl -X POST "https://你的域名/api/create-task" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer 你的TASK_API_KEY" \
  -d '{"userCode":"mypin123","text":"明天开会"}'
```

**示例（方式二：Webhook）**  
在 OpenClaw 中配置 Webhook URL 为 `https://你的域名/api/create-task`，并配置相同的认证方式；当 OpenClaw 推送时，请求体格式与上表一致即可。

**环境变量（服务端）**  
在 Vercel 项目 **Settings → Environment Variables** 中配置：

- `SUPABASE_URL`、`SUPABASE_ANON_KEY`：与前端 Supabase 一致（也可用 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`）
- `TASK_API_KEY`（可选）：用于校验请求；不配置则接口不校验认证（不推荐生产环境不设 Key）

**注意**：OpenClaw 对接依赖 **云端模式**（已配置 Supabase）。本地仅 localStorage 时无法从外部写入，需先完成「生产部署与数据上云」中的 Supabase 配置，并部署到 Vercel（或支持 Node 的托管），才能使用 `/api/create-task`。

### 方式三：Cursor Skill 对接（在 Cursor 里用自然语言加任务）

本项目内置了一个 **Cursor Skill**，让 AI 在对话中直接帮你在任务系统里创建任务，无需离开 Cursor。

**使用方式**：在本仓库用 Cursor 聊天时，直接说例如：
- 「在任务系统里加一个明天开会的任务」
- 「帮我创建个任务：下周一例会」
- 「把“后天交报告”加到 MicroTask 里」

AI 会根据 Skill 调用 `POST /api/create-task` 完成创建（需已部署并配置云端）。

**首次使用前配置**（任选其一）：

1. **推荐：项目内配置文件**  
   在项目根目录下复制示例并填写：
   ```bash
   cp .cursor/microtask-api.env.example .cursor/microtask-api.env
   ```
   编辑 `.cursor/microtask-api.env`，填写：
   - `MICROTASK_API_URL`：你的任务系统地址（如 `https://xxx.vercel.app`）
   - `MICROTASK_USER_CODE`：你的专属码
   - `MICROTASK_TASK_API_KEY`：若 API 需要认证则填写，否则可留空  

   `.cursor/microtask-api.env` 已加入 .gitignore，不会被提交。

2. **环境变量**  
   在 Cursor 或系统环境中设置 `MICROTASK_API_URL`、`MICROTASK_USER_CODE`，以及可选的 `MICROTASK_TASK_API_KEY`。

配置完成后，在 Cursor 中说出「什么时候加什么任务」即可通过 Skill 写入任务系统。

### 其他 API 与 OpenClaw Skills（查询、移动任务）

除创建任务外，任务系统还提供以下接口，可用于 OpenClaw 或其它客户端：

| 功能 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 创建任务 | POST | `/api/create-task` | Body: `userCode`, `text` 或 `title`+`date` |
| 查询任务 | GET / POST | `/api/list-tasks` | GET 示例：`?userCode=xxx&date=YYYY-MM-DD&onlyIncomplete=true` |
| 批量移动任务日期 | POST | `/api/move-tasks` | Body: `userCode`, `fromDate`, `toDate`, 可选 `onlyIncomplete`（默认 true） |

**移动任务**典型场景：「把今天所有未完成的任务移到明天」。  
POST Body 示例：`{"userCode":"hanli816","fromDate":"2025-02-26","toDate":"2025-02-27","onlyIncomplete":true}`  
返回：`{ "ok": true, "moved": N, "tasks": [...] }`。

项目中提供的 OpenClaw Skill 包：

- `openclaw-skill-microtask`：创建任务（「帮我加一个任务：明天开会」）
- `openclaw-skill-microtask-query`：查询任务（「今天有哪些任务」「所有未完成的任务」）
- `openclaw-skill-microtask-move`：移动任务（「把今天待完成的任务移到明天」）

将对应文件夹复制到 `~/.openclaw/skills/` 并在 `openclaw.json` 的 `skills.entries` 中配置相同 env 即可使用。

### 📝 任务录入格式说明

系统支持以下时间表达方式，输入后会自动识别并创建任务：

- **今天/今日**: 例如 "今天开会"
- **明天/明日**: 例如 "明天提交报告"
- **后天**: 例如 "后天面试"
- **大后天**: 例如 "大后天体检"
- **下周X**: 例如 "下周一例会"、"下周五聚餐"
- **日期格式**: 例如 "2024-12-25 圣诞节"
- **纯文本**: 如果不包含时间信息，默认创建为今天的任务

**示例**：
- 输入 "明天开会" → 自动创建明天的任务，标题为"开会"
- 输入 "下周一例会" → 自动创建下周一的任务，标题为"例会"
- 输入 "2024-12-25 圣诞节" → 自动创建指定日期的任务

### 🎯 任务操作说明

系统支持以下任务操作：

1. **完成任务**: 点击任务卡片或复选框，可以切换任务的完成状态
2. **编辑任务**: 
   - 在**月视图**中：将鼠标悬停在任务卡片上，右侧会显示编辑按钮（✏️），点击即可打开编辑对话框
   - 在**周视图**中：将鼠标悬停在任务卡片上，右上角会显示编辑按钮（✏️），点击即可打开编辑对话框
   - 在编辑对话框中，可以修改任务标题和日期，还支持快速日期设置（今天、明天、后天、下周一）
3. **删除任务**: 
   - 在**月视图**中：将鼠标悬停在任务卡片上，右侧会显示删除按钮（×），点击即可删除
   - 在**周视图**中：将鼠标悬停在任务卡片上，右上角会显示删除按钮（×），点击即可删除
4. **移动任务**: 在月视图和周视图中，都可以通过拖拽任务卡片到不同的日期来调整任务日期
5. **查看任务**: 点击日期可以聚焦到该日期，方便查看和管理

### 📅 日看板功能说明

日看板专注「今天的任务」，同时方便快速查看数据：

1. **打开方式**：点击顶部视图切换中的「日看板」按钮。
2. **布局**：
   - **左侧（约 1/3 屏幕）**：当日任务列表，支持勾选完成、编辑、删除；可通过「上一天 / 下一天」或「回到今天」切换日期。
   - **右侧（约 2/3 屏幕）**：看见大盘（Metabase 仪表盘）内嵌展示，无需弹窗即可查看数据。
3. **适用场景**：每天开工时专注今日待办，同时一眼看到业务数据情况。

### 📈 看见大盘功能说明

系统集成了Metabase仪表盘，方便你随时查看关注的数据大盘：

1. **打开大盘**: 点击顶部导航栏中的"看见大盘"按钮，会以弹窗形式展示Metabase仪表盘
2. **关闭大盘**: 点击弹窗右上角的关闭按钮（×），或点击弹窗外的灰色区域，即可关闭弹窗
3. **继续使用**: 关闭弹窗后，可以继续正常使用任务管理功能，不影响任何操作

**使用场景**：
- 在管理任务的同时，快速查看数据大盘
- 无需切换页面，保持工作流程的连续性
- 弹窗设计，不遮挡主要任务管理界面

### ⭐ 我的收藏功能说明

系统提供了强大的链接收藏管理功能，帮助你整理和管理常用链接：

1. **打开收藏**: 点击顶部导航栏中的"我的收藏"按钮（位于"看见大盘"左侧），会以弹窗形式展示收藏管理界面
2. **添加收藏**: 
   - 点击弹窗右上角的"+ 添加收藏"按钮
   - 输入链接URL（必填）
   - 输入名称（可选，留空将自动识别网页标题）
   - 选择所属分组（默认为"默认分组"）
   - 点击"添加"完成
3. **自动识别标题**: 如果添加收藏时没有输入名称，系统会自动尝试获取网页标题作为默认名称
4. **编辑收藏**: 鼠标悬停在收藏链接上，点击编辑按钮（✏️）可以修改链接URL、名称和所属分组
5. **删除收藏**: 鼠标悬停在收藏链接上，点击删除按钮（🗑️）可以删除该收藏
6. **分组管理**:
   - 点击"+ 新建分组"按钮可以创建新的分组
   - 每个分组可以独立管理，方便分类整理
   - 可以编辑分组名称（鼠标悬停在分组标题旁，点击编辑按钮）
   - 可以删除分组（删除后，该分组下的收藏会自动移动到"默认分组"）
   - "默认分组"不能删除
7. **拖拽移动**: 
   - 可以直接拖拽收藏链接到不同的分组中
   - 拖拽时目标分组会高亮显示，方便识别
   - 松开鼠标即可完成移动
8. **大屏展示**: 弹窗采用大屏设计（98%视窗），支持多列网格布局，可以同时查看多个分组的收藏，字体较小但清晰易读
9. **关闭收藏**: 点击弹窗右上角的关闭按钮（×），或点击弹窗外的灰色区域，或按ESC键即可关闭弹窗

**使用场景**：
- 收藏常用的工作网站、工具链接
- 按项目或类别分组管理链接
- 快速访问常用资源
- 通过拖拽快速整理收藏

**数据存储**：
- **本地模式**：未配置 Supabase 时，收藏数据存储在浏览器本地（localStorage），按专属码隔离
- **云端模式**：配置 Supabase 后，收藏数据存储在云端数据库，与任务数据一样支持：
  - 多设备/多浏览器实时同步
  - 数据自动备份，不怕丢失
  - 增删改查直接操作云端数据库
  - 通过 Realtime 订阅自动刷新，多标签页实时同步
- 刷新页面后数据不会丢失
- 每个专属码的收藏数据独立存储，互不影响

---

## 常见问题解决

### ❌ ERR_CONNECTION_REFUSED 错误（页面无法打开）

**这是最常见的问题！** 如果浏览器显示 `ERR_CONNECTION_REFUSED` 或"无法访问此网站"，说明开发服务器没有运行。

#### 🔧 快速解决方法：

1. **最简单的方法**：双击项目文件夹中的 **`启动服务器.command`** 文件
   - 如果 macOS 提示"无法打开"，请右键点击文件 → 选择"打开" → 点击"打开"
   - 等待服务器启动完成（会显示 `Local: http://localhost:5173`）

2. **使用终端启动**：
   ```bash
   cd 你的项目文件夹路径
   npm run dev
   ```

3. **确认服务器已启动**：启动成功后，终端中应该能看到类似这样的输出：
   ```
   VITE v6.0.3  ready in xxx ms
   ➜  Local:   http://localhost:5173/
   ```

4. **检查端口是否被占用**：如果 5173 端口被占用，Vite 会自动使用下一个可用端口（如 5174），请查看终端输出的实际端口号，然后访问对应的地址。

5. **停止服务器**：在终端窗口中按 `Ctrl + C` 可以停止服务器

### ❓ 云端模式：添加任务后刷新就没了 / 添加失败

**说明**：已配置 Supabase 时，任务只存云端，不写本地。若添加后刷新消失，多半是**写入云端失败**（之前未显示错误，现已改为显示具体错误信息）。

**请按下面检查**：

1. **环境变量**：项目根目录 `.env` 中必须有：
   - `VITE_SUPABASE_URL` = Supabase 项目 URL（Settings → API）
   - `VITE_SUPABASE_ANON_KEY` = anon public 密钥（不要用 service_role）
2. **改完 .env 后**：必须**重启**开发服务器（停掉 `npm run dev` 再重新运行），否则前端读不到新变量。
3. **建表**：在 Supabase 控制台 → SQL Editor 中执行项目里 **`supabase/schema.sql`** 的全部 SQL，确保存在 `public.tasks` 表及 RLS 策略（允许 anon 读写）。
4. **看具体错误**：添加任务或刷新后，若顶部出现「添加失败: xxx」或「列表加载失败: xxx」，其中的 `xxx` 即为 Supabase 返回的错误原因，可根据提示排查（如权限、列类型、网络等）。

**若出现「TypeError: Failed to fetch」**（无法连接 Supabase），请依次检查：

- **① 网络**：本机能否正常上网？VPN/代理是否拦截了 Supabase 域名？
- **② 项目是否暂停**：Supabase 免费版项目一段时间不用会**自动暂停**。请打开 [Supabase 控制台](https://supabase.com/dashboard)，若项目显示 Paused，点击 **Restore project** 恢复，等几分钟后再试。
- **③ URL 与重启**：`.env` 里 `VITE_SUPABASE_URL` 必须为 `https://你的项目ID.supabase.co`（无末尾斜杠）。修改 `.env` 后**必须重启** `npm run dev`（或重新双击「启动服务器」），否则前端不会读到新变量。

### ❓ 专属码登录后没有任何数据

**这是正常现象。** 每个专属码对应一个独立的任务空间，首次使用某个专属码时，该空间里本来就没有任务。

#### 如何开始使用：

1. **在页面底部的输入框**里添加任务即可。
2. 支持自然语言，例如：
   - 输入「今天开会」→ 会创建今天的任务「开会」
   - 输入「明天提交报告」→ 会创建明天的任务
   - 输入「下周一例会」→ 会创建下周一的任务
3. 添加后任务会出现在月视图/周看板中，并自动保存（本地或云端）。

**说明**：
- **本地模式**（未配置 Supabase）：数据按专属码存在浏览器本地，换一个专属码就是全新的空空间。
- **云端模式**（已配置 Supabase）：同一专属码在多设备/多浏览器登录会看到同一份任务；首次使用该专属码时云端也是空的，需要先添加任务。

#### 💡 为什么每天都需要启动？

这个项目是一个**开发服务器**，需要手动启动才能运行。每次关闭电脑后，服务器就会停止，所以下次使用时需要重新启动。

**建议**：
- 使用 **`启动服务器-后台运行.command`**（推荐），这样启动后可以关闭终端窗口
- 将启动脚本添加到 Dock 或桌面，这样每次使用只需双击即可启动！
- 要停止服务器时，运行 **`停止服务器.command`**

### 📝 项目配置文件说明

项目包含以下重要配置文件：
- `index.css` - Tailwind CSS 样式入口文件
- `tailwind.config.js` - Tailwind CSS 配置（支持暗黑模式）
- `postcss.config.js` - PostCSS 配置
- `vite.config.ts` - Vite 构建工具配置
- `public/favicon.svg` - 网站图标（浏览器标签页上显示的小图标）

如果这些文件缺失，服务器可能无法正常启动。

---

## 🚀 性能优化说明

### ✅ 已解决的问题

**问题1**: 新建任务需要等待很长时间  
**原因**: 之前每次创建任务都会调用AI接口，需要等待网络响应  
**解决方案**: 
- ✅ 移除了AI依赖，改为本地快速解析
- ✅ 任务创建现在是**即时响应**，无需等待
- ✅ 支持常见的时间表达格式，智能识别日期
- ✅ 无需配置API密钥，开箱即用

**问题2**: 刷新页面后任务会丢失  
**原因**: 初始状态和保存逻辑存在竞态条件，可能用空数组覆盖已保存的数据  
**解决方案**: 
- ✅ 初始状态直接从 localStorage 读取，确保数据不丢失
- ✅ 优化保存逻辑，跳过初始渲染时的保存操作
- ✅ 任务数据现在会**自动保存**，刷新页面后**完整保留**

### 📊 性能对比

| 功能 | 优化前 | 优化后 |
|------|--------|--------|
| 任务创建速度 | 2-5秒（等待AI响应） | **< 0.1秒（即时响应）** |
| 网络依赖 | 需要 | **不需要** |
| API配置 | 需要配置密钥 | **无需配置** |

---

---

## 🎁 使用技巧

### 快速启动技巧

1. **将启动脚本添加到 Dock**：
   - 右键点击 `启动服务器-后台运行.command` 文件
   - 选择"选项" → "在 Dock 中保留"
   - 以后直接从 Dock 启动，超级方便！

2. **创建桌面快捷方式**：
   - 将 `启动服务器-后台运行.command` 和 `停止服务器.command` 文件拖到桌面
   - 每次使用只需双击桌面图标
   - **使用后台运行版本，启动后可以关闭终端窗口！**

3. **记住服务器地址**：
   - 默认地址：`http://localhost:5173`
   - 如果端口被占用，查看终端输出的实际地址

---

如果你本地运行遇到任何红色的报错，别担心，直接截图发给我，我会帮你解决！
