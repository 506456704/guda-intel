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
| **Android APK 直链（v1.2.0）** | Capacitor 7 编译并经 `apksigner` 校验的正式签名包 | https://github.com/506456704/guda-intel/releases/download/v1.2.0/guda-intel-v1.2.0.apk |

---

## v1.2.0 功能与边界

- 首页与搜索整合华尔街见闻、Hacker News 和 9 个静态目录渠道。安装包内置打包时的目录快照，在线搜索需联网。详见 [信源与刷新](docs/SOURCE_FEEDS.md)。
- 用户提交问题后，前端最多选取 6 条资料，交给 Cloudflare Worker 调用 Workers AI。点击引用可定位来源，结论仍需核对原文。详见 [问答服务](docs/AI_ASK_DEPLOY.md)。
- 支持本机收藏与批注、二维码图片识别、可选时间提醒及设备语音合成。提醒依赖页面运行，后台或关闭后的送达没有保证。
- 登录、实名、会员与收款保留演示流程。在线检索会发送检索词，AI 问答会提交问题和筛选后的公开资料，请勿填写敏感信息。
- [手机网页验收范围](docs/PHONE-QA-20261213.md)。安装包的原生权限和覆盖升级需单独测试。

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

使用 Node 22 执行 npm test。Android 发布构建使用 JDK 21，签名密钥和本地配置不纳入版本控制。
