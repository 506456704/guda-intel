# 公开信源与成本控制

## 数据从哪里来

网页直连华尔街见闻的文章、快讯和 Hacker News 的检索接口。其他渠道使用与网页一同发布的静态索引，访问量增加时不会为每个访客重新采集，也不会调用 Workers AI。

| 分类 | 入口 | 阅读时注意 |
| --- | --- | --- |
| 官方发布 | OpenAI、Anthropic、Google DeepMind、GitHub Blog、Hugging Face 博客、工信部、国家统计局 | 表示发布渠道，产品效果等说法仍需独立核对 |
| 预印本 | arXiv cs.AI | 论文可能修订，不能据此推断通过同行评审 |
| 社区线索 | Hugging Face Daily Papers、Hacker News | 收录与热度不能替代原文证据 |
| 媒体 | 华尔街见闻文章及快讯 | 两个栏目属于同一个媒体平台 |

中国信通院本次返回 HTTP 412，未纳入采集。静态索引只收集公开标题、链接、日期和来源元数据。同题文章可能来自同一新闻稿，不能据此自动判定已有独立核验。

## 更新索引

在项目目录使用 Node 22 和 npm，执行 `npm ci` 安装依赖，再执行 `npm run sources:refresh`。每个来源最多保留 12 条，并发上限 3。单源失败时保留本机上次成功的条目，标记陈旧。静态文件位于 `public/authority-feed.json`，更新后刷新网页即可查看。发布前执行 `npm run build` 将其复制到 dist。

本机已启用 Windows 计划任务 `Guda-Local-Feed-Daily`，北京时间每天 07:17 运行 `node scripts/refresh-local.mjs`。需要当前用户已登录并能联网，错过后可补跑。开发目录和已构建的预览目录共用同一次采集结果。全部来源不可用时保留原文件，任务失败后每隔 15 分钟重试，最多 3 次。可用 PowerShell 命令 `Get-ScheduledTaskInfo -TaskName Guda-Local-Feed-Daily` 查看结果。移动项目或更换 Node 路径后需修改任务操作。

未启用云端定时发布。现有 GitHub Pages 工作流增加了可选刷新步骤，仅当仓库公开且仓库变量 `GUDA_DAILY_FEEDS` 为 `true` 时生效。启用后的计划时间为北京时间每天 07:17，实际运行时间取决于 GitHub 调度。工作流只更新部署产物，不提交代码。全新工作目录的回退数据来自仓库中的快照。

## Cloudflare 预算

此次信源扩展没有新增 Worker、数据库、KV 或定时任务。现有「AI 问情报」按用户操作调用 Workers AI。公开接口的实例限流无法保证账户每日余额。免费额度在同一账户下共享，其他项目和外部请求也会消耗额度。

按 2026-12-13 查阅的 [Workers 限制](https://developers.cloudflare.com/workers/platform/limits/) 和 [Workers AI 定价](https://developers.cloudflare.com/workers-ai/platform/pricing/)，免费套餐每天有 100,000 次 Worker 请求和 10,000 Neurons。后者按模型及 token 消耗，不能直接换算成固定提问次数。免费套餐用完后请求会失败。维持免费套餐，不自动接入付费模型。
