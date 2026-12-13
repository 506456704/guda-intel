# 咕哒情报 AI 问情报（Cloudflare Worker）部署说明

## 1. 架构概览

- **Worker 源码**：`worker/index.js`（独立 ES 模块，零外部依赖）
- **Worker 配置**：根目录 `wrangler.jsonc`（服务名 `guda-intel-ai`，Workers AI 绑定名 `AI`）
- **接口路径**：`POST /ask`（支持 `OPTIONS /ask` CORS 预检）
- **推理模型**：`@cf/meta/llama-3.3-70b-instruct-fp8-fast`（Cloudflare Workers AI 免费额度可用）
- **前端默认地址**：`https://guda-intel-ai.bigedike35.workers.dev/ask`（可通过 `VITE_ASK_URL` 覆盖）

## 2. 部署 Cloudflare Worker

前提：本机已安装 Node.js 18+，并拥有 Cloudflare 账号（开通 Workers AI 免费套餐即可，无需额外 API Key）。

```bash
# 1. 登录 Cloudflare（首次部署需要浏览器授权）
npx wrangler login

# 2. 在项目根目录部署（自动读取 wrangler.jsonc）
npx wrangler deploy
```

部署成功后，Wrangler 会输出实际域名，例如：
`https://guda-intel-ai.<your-subdomain>.workers.dev`

若实际子域名与默认值 `bigedike35` 一致，前端无需修改即可直接请求 `https://guda-intel-ai.bigedike35.workers.dev/ask`。

## 3. 前端自定义接口地址（可选）

如需在本地开发或 GitHub Pages 构建时指向其他 Worker 域名，设置环境变量 `VITE_ASK_URL` 即可：

- **本地开发**（`.env.local`，注意勿提交敏感配置）：
  ```env
  VITE_ASK_URL=https://guda-intel-ai.<your-subdomain>.workers.dev/ask
  ```
- **GitHub Actions 构建**：在仓库 Variables 中配置 `VITE_ASK_URL` 并传入 `npm run build` 步骤。

## 4. 本地运行 Mock 自动化测试

使用 Node 内置测试运行器（无需安装任何额外依赖）：

```bash
npm test
```

或直接运行：

```bash
node --test tests/ask-ai.test.mjs
```

## 5. 安全与限额说明

- **CORS 白名单**：仅允许 `https://506456704.github.io`、本地 Vite（`http://localhost:<port>` / `http://127.0.0.1:<port>` / `http://[::1]:<port>`）及 Capacitor 原生容器（`capacitor://localhost`、`ionic://localhost`、`https://localhost`、`http://localhost`）。
- **输入输出限制**：请求体 ≤ 24 KB、问题 ≤ 240 字、单次最多提交 8 条（实际使用前 6 条且总资料 ≤ 3200 字）、模型输出 `max_tokens = 600` 且硬截断至 1600 字以内。
- **限流保护**：单实例每 IP 每 60 秒默认最多 10 次请求（超出或上游限流均返回 `429` 与 `Retry-After`）。可通过 Worker 环境变量 `RATE_LIMIT_MAX`、`RATE_LIMIT_WINDOW_MS` 调整。
- **数据来源与防注入**：前端仅在用户主动触发「AI 问情报」且实时公开检索完成后，只提交真实公开资料（不含本地演示数据）；Worker 对用户输入与资料做定界符隔离与防注入清洗，并隐藏所有内部错误详情。
