# 咕哒情报（Guda Intel）

> **看见真信号 · 一手情报，即刻洞察**  
> 每日结构化行业情报与风向标交叉核验应用，支持 Web 全端在线体验与 Android 原生安装包。

![咕哒情报 10 屏全景预览](docs/preview-overview.jpg)

---

## 在线体验与下载入口

| 入口 | 说明 | 访问地址 |
| :--- | :--- | :--- |
| **Web 在线体验** | 移动端直铺全屏沉浸体验，桌面端自动呈居中手机预览壳 | https://506456704.github.io/guda-intel/ |
| **Android 下载落地页** | 含特性介绍、安装指引与版本号自检的移动友好下载页 | https://506456704.github.io/guda-intel/download.html |
| **Android APK 直链（v1.0.0）** | Capacitor 7 编译并经 `apksigner` 校验的正式签名包（约 54.4 MB） | https://github.com/506456704/guda-intel/releases/download/v1.0.0/guda-intel-v1.0.0.apk |

---

## 核心功能亮点

- **25 屏完整交互闭环**：涵盖首页、搜索发现、我的收藏、个人中心 4 大主 Tab，以及搜索输入、实时筛选、研报详情、早八速递、深度专题收藏夹、风向标核验、往期风向标归档/复盘、信源管理、每日提醒与推送、Pro 会员权益、3 步新手引导、登录/注册与 4 类缺省状态页。
- **本地优先状态持久化（`gudaStore`）**：基于 `localStorage` 实现无后端零成本持久化——支持关注赛道与信源订阅、早八播报进度、研报收藏与专题收藏夹增删/批量管理、模拟一键登录与 Pro 权益兑换演示，并提供向后兼容的状态合并逻辑。
- **咕哒风向标单次锁定与往期复盘**：首页与核验页投票状态实时联动，表态后按钮立即置灰并单次锁定防重复刷票；同时支持跳转往期风向标归档列表与详情复盘页，明确标注每期过期截止时间与官方核验定论。
- **早八速递语音播报**：支持播放/暂停实时计时、进度条拖动定位、倍速切换、定时关闭、日期条切换每日简报以及上下条连续切歌体验。
- **桌面端自动壳体适配**：在手机屏幕与 Android App 内全屏沉浸渲染；在桌面浏览器访问时自动呈居中手机框与侧边产品导览卡片，便于直接演示与面试展示。
- **Android 原生包装与零成本 CI/CD**：基于 Capacitor 7 打包为原生 Android 应用（适配浅色沉浸状态栏、物理返回键双击退出与 15 档自适应桌面图标），并由 GitHub Actions 自动构建部署至 GitHub Pages。

---

## 技术栈与项目结构

- **前端构建**：Vite 6 + 原生 ES Modules + Hash 路由栈 + 作用域 CSS（零重型运行时框架，轻量高保真还原）
- **端侧容器**：Capacitor 7（`@capacitor/app`、`@capacitor/haptics`、`@capacitor/share`、`@capacitor/status-bar`）
- **自动化部署**：GitHub Actions → GitHub Pages + GitHub Releases

```text
├── .github/workflows/
│   └── deploy.yml                # GitHub Pages 自动构建与部署工作流
├── android/                      # Capacitor 7 Android 原生工程与 5 档自适应图标
├── docs/
│   └── preview-overview.jpg      # 10 屏功能全景展示图
├── public/
│   ├── assets/                   # 定稿视觉素材、角色与话题图标及 1024px 应用图标
│   └── download.html             # Android APK 扫码下载落地页
├── scripts/
│   └── build-templates.mjs       # 高保真设计稿精准去壳与作用域样式提取脚本
├── src/
│   ├── app/interactions.js       # 全站 25 屏事件绑定、底部抽屉交互与状态联动
│   ├── data/gudaStore.js         # 本地优先数据仓库、收藏夹映射、风向标与订阅持久化
│   ├── pages/
│   │   ├── templates.js          # 23 页提取视觉模板
│   │   └── customPages.js        # 往期风向标归档与复盘详情扩展视图
│   ├── styles/app-shell.css      # 沉浸式壳体、桌面预览框与交互反馈样式
│   └── main.js                   # Hash 路由栈、底部导航栏与原生返回键适配
├── capacitor.config.json         # Capacitor 应用配置（com.guda.qingbao）
├── index.html                    # 主应用入口页
├── package.json
└── vite.config.js
```

---

## 本地开发与构建

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 生产环境构建（输出至 dist/）
npm run build

# 4. 构建 Web 资源并同步至 Android 工程
npm run cap:sync
```

> 说明：本应用采用纯本地持久化演示环境，所有登录、Pro 会员权益、打赏核验及订阅操作均在本地运行，不涉及任何真实付费扣款或服务端个人数据收集；Android Release 签名密钥文件已在 `.gitignore` 中严格排除，未纳入版本控制。
