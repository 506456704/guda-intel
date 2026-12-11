/**
 * 追加页面模板（与 customPages / profileSubPages 同一视觉体系）：
 * 1. industry-radar：行业雷达独立页（雷达图 + 赛道切换 + 今日异动 + 热度榜）
 * 2. edit-profile：编辑个人资料独立页（头像 / 昵称 / 性别 / 地区 / 签名 / 职业 / 账号）
 */

const RADAR_SCOPE = '.page-canvas[data-page="industry-radar"]';

const INDUSTRY_RADAR_CSS = `
${RADAR_SCOPE} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #F4F7F6;
  color: #101816;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 26px);
  position: relative;
}
${RADAR_SCOPE} .ir-top {
  background: linear-gradient(180deg, #0B3B2C 0%, #10513C 52%, #F4F7F6 100%);
  padding-bottom: 6px;
  position: relative;
  overflow: hidden;
}
${RADAR_SCOPE} .ir-top::after {
  content: "";
  position: absolute; inset: 0;
  background-image: radial-gradient(circle at 82% 18%, rgba(52, 211, 153, 0.28), transparent 46%);
  pointer-events: none;
}
${RADAR_SCOPE} .ir-nav {
  height: 46px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  z-index: 2;
}
${RADAR_SCOPE} .ir-nav-left { display: flex; align-items: center; gap: 10px; }
${RADAR_SCOPE} .ir-nav-btn {
  width: 30px; height: 30px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center;
  color: #EAFBF2; cursor: pointer;
}
${RADAR_SCOPE} .ir-nav-title { font-size: 16px; font-weight: 800; color: #FFFFFF; letter-spacing: .2px; }
${RADAR_SCOPE} .ir-nav-pill {
  font-size: 10.5px; font-weight: 700; color: #C9F7E1;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 4px 9px; border-radius: 999px;
  white-space: nowrap;
}

/* Hero 雷达舞台 */
${RADAR_SCOPE} .ir-hero {
  margin: 4px 14px 0;
  border-radius: 20px;
  padding: 16px 16px 14px;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0C4A38 0%, #0F5C43 58%, #10714F 100%);
  box-shadow: 0 12px 26px rgba(6, 61, 44, 0.28);
  color: #FFFFFF;
}
${RADAR_SCOPE} .ir-hero-grid {
  position: absolute; inset: 0;
  background-image: linear-gradient(rgba(255,255,255,.055) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,.055) 1px, transparent 1px);
  background-size: 26px 26px;
  mask-image: radial-gradient(circle at 78% 32%, #000 0%, transparent 72%);
  -webkit-mask-image: radial-gradient(circle at 78% 32%, #000 0%, transparent 72%);
}
${RADAR_SCOPE} .ir-hero-sweep {
  position: absolute;
  width: 260px; height: 260px;
  right: -62px; top: -54px;
  border-radius: 50%;
  background: conic-gradient(from 0deg, rgba(52,211,153,.42), rgba(52,211,153,0) 42%, rgba(52,211,153,0) 100%);
  animation: irSweep 7.5s linear infinite;
  opacity: .85;
}
${RADAR_SCOPE} .ir-hero-ring {
  position: absolute;
  right: -30px; top: -22px;
  width: 196px; height: 196px;
  border-radius: 50%;
  border: 1px solid rgba(167, 243, 208, 0.3);
  box-shadow: inset 0 0 0 26px rgba(255,255,255,0.03), inset 0 0 0 27px rgba(167,243,208,.14);
}
@keyframes irSweep { to { transform: rotate(360deg); } }
${RADAR_SCOPE} .ir-hero-body { position: relative; z-index: 2; }
${RADAR_SCOPE} .ir-hero-kicker {
  font-size: 9.5px; letter-spacing: 2.2px; font-weight: 800;
  color: #7CF3BF; text-transform: uppercase;
}
${RADAR_SCOPE} .ir-hero-title {
  margin: 5px 0 0; font-size: 23px; font-weight: 900; letter-spacing: -.4px;
  color: #FFFFFF;
}
${RADAR_SCOPE} .ir-hero-sub { margin: 6px 0 0; font-size: 12px; color: rgba(236, 253, 245, .78); }
${RADAR_SCOPE} .ir-hero-meta {
  margin-top: 12px; display: inline-flex; align-items: center; gap: 6px;
  font-size: 10.5px; font-weight: 600; color: #B8F5D6;
  background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.16);
  padding: 4px 9px; border-radius: 999px;
}
${RADAR_SCOPE} .ir-live-dot {
  width: 6px; height: 6px; border-radius: 50%; background: #4ADE80;
  box-shadow: 0 0 0 3px rgba(74, 222, 128, .22);
  animation: irPulse 1.8s ease-in-out infinite;
}
@keyframes irPulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
${RADAR_SCOPE} .ir-hero-badge {
  position: absolute; right: 16px; bottom: 14px; z-index: 2;
  text-align: right;
}
${RADAR_SCOPE} .ir-hero-badge-val {
  display: block; font-size: 26px; font-weight: 900; line-height: 1;
  color: #FFFFFF; letter-spacing: -.5px;
}
${RADAR_SCOPE} .ir-hero-badge-lbl { font-size: 9.5px; color: rgba(209, 250, 229, .8); font-weight: 600; }

/* 赛道 chips */
${RADAR_SCOPE} .ir-chip-row {
  display: flex; gap: 8px; overflow-x: auto; padding: 14px 14px 2px;
  scrollbar-width: none;
}
${RADAR_SCOPE} .ir-chip-row::-webkit-scrollbar { display: none; }
${RADAR_SCOPE} .ir-chip {
  flex: 0 0 auto;
  border: 1px solid #E2E8E6; background: #FFFFFF; color: #4B5B56;
  font-size: 12px; font-weight: 700; padding: 7px 13px; border-radius: 999px;
  cursor: pointer; transition: all .18s;
}
${RADAR_SCOPE} .ir-chip.active {
  background: #0E5C42; border-color: #0E5C42; color: #FFFFFF;
  box-shadow: 0 4px 12px rgba(14, 92, 66, .26);
}

/* 雷达卡 */
${RADAR_SCOPE} .ir-radar-card {
  margin: 10px 14px 0; background: #FFFFFF; border-radius: 18px;
  padding: 14px 14px 10px; box-shadow: 0 4px 16px rgba(16, 24, 22, .05);
}
${RADAR_SCOPE} .ir-radar-head { display: flex; align-items: flex-start; justify-content: space-between; }
${RADAR_SCOPE} .ir-radar-title { font-size: 15px; font-weight: 800; color: #101816; }
${RADAR_SCOPE} .ir-radar-sub { font-size: 11px; color: #8A9691; margin-top: 3px; }
${RADAR_SCOPE} .ir-radar-stat { text-align: right; }
${RADAR_SCOPE} .ir-delta { font-size: 14px; font-weight: 900; }
${RADAR_SCOPE} .ir-delta.up { color: #C2410C; }
${RADAR_SCOPE} .ir-delta.down { color: #047857; }
${RADAR_SCOPE} .ir-radar-stat-lbl { display: block; font-size: 9.5px; color: #98A29D; margin-top: 2px; }
${RADAR_SCOPE} .ir-radar-stage {
  display: flex; justify-content: center; padding: 4px 0 0;
}
${RADAR_SCOPE} .ir-radar-svg { width: 268px; height: 268px; overflow: visible; }
${RADAR_SCOPE} .ir-axis-lbl { font-size: 9.5px; font-weight: 700; fill: #7C8B85; }
${RADAR_SCOPE} .ir-legend {
  display: flex; flex-wrap: wrap; gap: 6px 10px; padding: 2px 2px 6px;
  border-top: 1px dashed #EEF2F0; margin-top: 2px; padding-top: 9px;
}
${RADAR_SCOPE} .ir-legend-item { font-size: 10.5px; color: #6B7A74; }
${RADAR_SCOPE} .ir-legend-item b { color: #0E5C42; font-weight: 800; margin-left: 3px; }

/* 段落标题 */
${RADAR_SCOPE} .ir-sec-head {
  display: flex; align-items: baseline; justify-content: space-between;
  padding: 18px 16px 8px;
}
${RADAR_SCOPE} .ir-sec-title { font-size: 15px; font-weight: 900; color: #101816; }
${RADAR_SCOPE} .ir-sec-more { font-size: 11px; font-weight: 700; color: #0E9F6E; cursor: pointer; }
${RADAR_SCOPE} .ir-sec-sub { font-size: 10.5px; color: #9AA5A0; font-weight: 700; letter-spacing: .5px; }

/* 异动卡片 */
${RADAR_SCOPE} .ir-signal-list { padding: 0 14px; display: flex; flex-direction: column; gap: 9px; }
${RADAR_SCOPE} .ir-signal {
  background: #FFFFFF; border-radius: 14px; padding: 12px 13px 11px 14px;
  box-shadow: 0 3px 12px rgba(16, 24, 22, .045);
  position: relative; overflow: hidden; cursor: pointer;
}
${RADAR_SCOPE} .ir-signal::before {
  content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px;
  border-radius: 0 3px 3px 0; background: #0E9F6E;
}
${RADAR_SCOPE} .ir-signal.is-down::before { background: #2563EB; }
${RADAR_SCOPE} .ir-signal-head { display: flex; align-items: center; gap: 7px; margin-bottom: 6px; }
${RADAR_SCOPE} .ir-sig-tag {
  font-size: 9.5px; font-weight: 800; padding: 2.5px 7px; border-radius: 6px;
  background: #E9FBF2; color: #0E7A55;
}
${RADAR_SCOPE} .ir-signal.is-down .ir-sig-tag { background: #EEF3FF; color: #2B57C4; }
${RADAR_SCOPE} .ir-sig-time { font-size: 9.5px; color: #A3ADA8; margin-left: auto; }
${RADAR_SCOPE} .ir-sig-title { font-size: 13.5px; font-weight: 700; color: #16211D; line-height: 1.42; }
${RADAR_SCOPE} .ir-sig-desc { font-size: 11.5px; color: #7A8782; line-height: 1.5; margin-top: 4px; }
${RADAR_SCOPE} .ir-sig-bar { margin-top: 9px; display: flex; align-items: center; gap: 8px; }
${RADAR_SCOPE} .ir-sig-track {
  flex: 1; height: 5px; border-radius: 999px; background: #EFF4F2; overflow: hidden;
}
${RADAR_SCOPE} .ir-sig-fill {
  height: 100%; border-radius: 999px;
  background: linear-gradient(90deg, #34D399, #0E9F6E);
  transition: width .5s ease;
}
${RADAR_SCOPE} .ir-signal.is-down .ir-sig-fill { background: linear-gradient(90deg, #93C5FD, #2563EB); }
${RADAR_SCOPE} .ir-sig-strength { font-size: 10px; font-weight: 800; color: #0E7A55; }
${RADAR_SCOPE} .ir-signal.is-down .ir-sig-strength { color: #2B57C4; }

/* 热度榜 */
${RADAR_SCOPE} .ir-rank-list {
  margin: 0 14px; background: #FFFFFF; border-radius: 16px; padding: 6px 4px;
  box-shadow: 0 3px 12px rgba(16, 24, 22, .045);
}
${RADAR_SCOPE} .ir-rank {
  display: flex; align-items: center; gap: 10px; padding: 9px 11px;
  border-radius: 11px; cursor: pointer;
}
${RADAR_SCOPE} .ir-rank:active { background: #F5F9F7; }
${RADAR_SCOPE} .ir-rank-no {
  width: 20px; height: 20px; border-radius: 7px; flex: 0 0 auto;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 900; color: #8A9691; background: #F1F5F3;
}
${RADAR_SCOPE} .ir-rank:nth-child(1) .ir-rank-no { background: #0E5C42; color: #FFF; }
${RADAR_SCOPE} .ir-rank:nth-child(2) .ir-rank-no { background: #1A7F5A; color: #FFF; }
${RADAR_SCOPE} .ir-rank:nth-child(3) .ir-rank-no { background: #2E9B71; color: #FFF; }
${RADAR_SCOPE} .ir-rank-name { font-size: 13px; font-weight: 700; color: #16211D; flex: 0 0 auto; width: 78px; }
${RADAR_SCOPE} .ir-rank-track {
  flex: 1; height: 6px; border-radius: 999px; background: #F0F5F3; overflow: hidden;
}
${RADAR_SCOPE} .ir-rank-fill {
  height: 100%; border-radius: 999px;
  background: linear-gradient(90deg, #A7F3D0, #0E9F6E);
}
${RADAR_SCOPE} .ir-rank-heat { font-size: 11.5px; font-weight: 800; color: #0E5C42; width: 34px; text-align: right; }
${RADAR_SCOPE} .ir-rank-delta { font-size: 10px; font-weight: 700; color: #C2410C; width: 42px; text-align: right; }
${RADAR_SCOPE} .ir-rank-delta.down { color: #047857; }

/* CTA */
${RADAR_SCOPE} .ir-cta {
  margin: 18px 14px 0; width: calc(100% - 28px);
  border: 0; border-radius: 15px; padding: 14px;
  background: linear-gradient(135deg, #12B76A, #0A7E51);
  color: #FFFFFF; font-size: 14px; font-weight: 800; letter-spacing: .2px;
  box-shadow: 0 10px 22px rgba(10, 126, 81, .26); cursor: pointer;
}
${RADAR_SCOPE} .ir-cta.is-on {
  background: #EAF8F1; color: #0E7A55;
  box-shadow: inset 0 0 0 1px #C8EDDA;
}
${RADAR_SCOPE} .ir-foot-tip {
  text-align: center; font-size: 10.5px; color: #A7B1AC; margin: 10px 20px 0; line-height: 1.5;
}
`;

const INDUSTRY_RADAR_HTML = `
  <div class="ir-top">
    <div class="safe-top-spacer" aria-hidden="true"></div>
    <div class="ir-nav">
      <div class="ir-nav-left">
        <div class="ir-nav-btn" data-ir-back aria-label="返回">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </div>
        <span class="ir-nav-title">行业雷达</span>
      </div>
      <span class="ir-nav-pill">6 大赛道 · 68 信源</span>
    </div>

    <section class="ir-hero">
      <div class="ir-hero-grid"></div>
      <div class="ir-hero-ring"></div>
      <div class="ir-hero-sweep"></div>
      <div class="ir-hero-body">
        <div class="ir-hero-kicker">Radar · Live</div>
        <h1 class="ir-hero-title">看见赛道正在发生什么</h1>
        <p class="ir-hero-sub">热点、异动、资金与产能，一屏扫完</p>
        <div class="ir-hero-meta"><span class="ir-live-dot"></span>09:00 刷新 · 覆盖 68 个一手信源</div>
      </div>
      <div class="ir-hero-badge">
        <span class="ir-hero-badge-val" id="irTotalHeat">92.4</span>
        <span class="ir-hero-badge-lbl">综合热度</span>
      </div>
    </section>
  </div>

  <div class="ir-chip-row" id="irChips"></div>

  <section class="ir-radar-card">
    <div class="ir-radar-head">
      <div>
        <div class="ir-radar-title" id="irSectorName">AI 算力</div>
        <div class="ir-radar-sub" id="irSectorSub">液冷 · 光模块 · 代工扩产</div>
      </div>
      <div class="ir-radar-stat">
        <span class="ir-delta up" id="irSectorDelta">+8.6%</span>
        <span class="ir-radar-stat-lbl">近 24 小时</span>
      </div>
    </div>
    <div class="ir-radar-stage">
      <svg class="ir-radar-svg" viewBox="0 0 268 268" id="irRadarSvg"></svg>
    </div>
    <div class="ir-legend" id="irLegend"></div>
  </section>

  <div class="ir-sec-head">
    <span class="ir-sec-title">今日异动</span>
    <span class="ir-sec-more" id="irSignalMore">全部信号 ›</span>
  </div>
  <div class="ir-signal-list" id="irSignals"></div>

  <div class="ir-sec-head">
    <span class="ir-sec-title">赛道热度榜</span>
    <span class="ir-sec-sub" id="irRankScope">AI 算力 · TOP 5</span>
  </div>
  <div class="ir-rank-list" id="irRanks"></div>

  <button type="button" class="ir-cta" id="irSubscribe">订阅「AI 算力」异动提醒</button>
  <p class="ir-foot-tip">热度由信源覆盖度、异动强度与资金/产能信号合成，仅供研究参考。</p>
`;

/* ------------------------------------------------------------------ */
/* 编辑个人资料                                                        */
/* ------------------------------------------------------------------ */

const EP_SCOPE = '.page-canvas[data-page="edit-profile"]';

const EDIT_PROFILE_CSS = `
${EP_SCOPE} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #F4F7F6;
  color: #101816;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 26px);
}
${EP_SCOPE} .ep-top {
  background: linear-gradient(180deg, #9CF0C8 0%, #CFF9E6 56%, #F4F7F6 100%);
  padding-bottom: 10px;
}
${EP_SCOPE} .ep-nav {
  height: 46px; padding: 0 14px;
  display: flex; align-items: center; justify-content: space-between;
}
${EP_SCOPE} .ep-nav-left { display: flex; align-items: center; gap: 10px; }
${EP_SCOPE} .ep-nav-btn {
  width: 30px; height: 30px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 2px 6px rgba(6, 78, 59, 0.08);
  display: flex; align-items: center; justify-content: center;
  color: #064E3B; cursor: pointer;
}
${EP_SCOPE} .ep-nav-title { font-size: 16px; font-weight: 800; color: #064E3B; }
${EP_SCOPE} .ep-save-txt {
  border: 0; background: #0E5C42; color: #FFFFFF;
  font-size: 12px; font-weight: 800; padding: 7px 14px; border-radius: 999px;
  cursor: pointer; box-shadow: 0 4px 12px rgba(14, 92, 66, .22);
}
${EP_SCOPE} .ep-avatar-card {
  margin: 2px 14px 0; background: #FFFFFF; border-radius: 18px;
  padding: 16px 14px; display: flex; align-items: center; gap: 14px;
  box-shadow: 0 6px 18px rgba(16, 24, 22, .06);
  cursor: pointer;
}
${EP_SCOPE} .ep-avatar-wrap { position: relative; flex: 0 0 auto; }
${EP_SCOPE} .ep-avatar-img {
  width: 68px; height: 68px; border-radius: 50%; object-fit: cover; display: block;
  box-shadow: 0 6px 16px rgba(6, 78, 59, .16);
}
${EP_SCOPE} .ep-avatar-cam {
  position: absolute; right: -2px; bottom: -2px;
  width: 24px; height: 24px; border-radius: 50%;
  background: #0E9F6E; border: 2.5px solid #FFFFFF;
  display: flex; align-items: center; justify-content: center; color: #FFF;
}
${EP_SCOPE} .ep-avatar-meta { flex: 1; min-width: 0; }
${EP_SCOPE} .ep-avatar-t { font-size: 14.5px; font-weight: 800; color: #101816; }
${EP_SCOPE} .ep-avatar-s { font-size: 11.5px; color: #8A9691; margin-top: 4px; line-height: 1.4; }
${EP_SCOPE} .ep-avatar-uid {
  display: inline-flex; align-items: center; gap: 5px; margin-top: 8px;
  font-size: 10px; font-weight: 700; color: #0E7A55;
  background: #EAF8F1; padding: 3px 8px; border-radius: 999px;
}
${EP_SCOPE} .ep-row-arrow { color: #C4CDC9; font-size: 16px; line-height: 1; margin-left: 6px; }

${EP_SCOPE} .ep-group {
  margin: 12px 14px 0; background: #FFFFFF; border-radius: 16px;
  box-shadow: 0 3px 12px rgba(16, 24, 22, .04);
  overflow: hidden;
}
${EP_SCOPE} .ep-group-title {
  font-size: 11px; font-weight: 800; color: #94A09B; letter-spacing: .6px;
  padding: 13px 14px 4px; text-transform: uppercase;
}
${EP_SCOPE} .ep-row {
  width: 100%; border: 0; background: transparent; cursor: pointer;
  display: flex; align-items: center; gap: 10px;
  padding: 13px 14px; text-align: left;
  border-top: 1px solid #F3F6F4;
}
${EP_SCOPE} .ep-group-title + .ep-row { border-top: 0; }
${EP_SCOPE} .ep-row:active { background: #F7FAF8; }
${EP_SCOPE} .ep-row-k { font-size: 13.5px; font-weight: 600; color: #303B37; flex: 0 0 auto; width: 74px; }
${EP_SCOPE} .ep-row-v {
  flex: 1; min-width: 0; font-size: 13px; color: #101816; font-weight: 600;
  text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
${EP_SCOPE} .ep-row-v.is-empty { color: #B6C0BB; font-weight: 500; }
${EP_SCOPE} .ep-row-v.is-multi { white-space: normal; line-height: 1.45; }
${EP_SCOPE} .ep-row-lock { font-size: 11.5px; color: #A9B4AF; font-weight: 500; }
${EP_SCOPE} .ep-tag-row {
  display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; flex: 1;
}
${EP_SCOPE} .ep-tag {
  font-size: 10.5px; font-weight: 700; color: #0E7A55;
  background: #EAF8F1; border-radius: 999px; padding: 3px 8px;
}
${EP_SCOPE} .ep-submit {
  margin: 18px 14px 0; width: calc(100% - 28px);
  border: 0; border-radius: 15px; padding: 14px;
  background: linear-gradient(135deg, #12B76A, #0A7E51);
  color: #FFFFFF; font-size: 14.5px; font-weight: 800;
  box-shadow: 0 10px 22px rgba(10, 126, 81, .24); cursor: pointer;
}
${EP_SCOPE} .ep-tip {
  text-align: center; font-size: 10.5px; color: #A7B1AC;
  margin: 10px 24px 0; line-height: 1.6;
}
`;

const EDIT_PROFILE_HTML = `
  <div class="ep-top">
    <div class="safe-top-spacer" aria-hidden="true"></div>
    <div class="ep-nav">
      <div class="ep-nav-left">
        <div class="ep-nav-btn" data-ep-back aria-label="返回">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </div>
        <span class="ep-nav-title">编辑资料</span>
      </div>
      <button type="button" class="ep-save-txt" id="epSaveTop">保存</button>
    </div>

    <section class="ep-avatar-card" id="epAvatarCard">
      <div class="ep-avatar-wrap">
        <img class="ep-avatar-img" id="epAvatar" src="assets/media/user_avatar_real.png" alt="头像" />
        <span class="ep-avatar-cam">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h2.6l1.3-2h8.2l1.3 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.4" r="3.2"/></svg>
        </span>
      </div>
      <div class="ep-avatar-meta">
        <div class="ep-avatar-t">更换头像</div>
        <div class="ep-avatar-s">支持相册照片与预设头像，建议正方形</div>
        <span class="ep-avatar-uid" id="epUidPill">UID: 804926 · LV.3</span>
      </div>
      <span class="ep-row-arrow">›</span>
    </section>

    <div class="ep-group">
      <div class="ep-group-title">基础资料</div>
      <button type="button" class="ep-row" data-ep="nickname">
        <span class="ep-row-k">昵称</span>
        <span class="ep-row-v" id="epVNickname">林知远</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="gender">
        <span class="ep-row-k">性别</span>
        <span class="ep-row-v" id="epVGender">男</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="region">
        <span class="ep-row-k">所在地</span>
        <span class="ep-row-v" id="epVRegion">上海</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="bio">
        <span class="ep-row-k">个性签名</span>
        <span class="ep-row-v is-multi" id="epVBio"></span>
        <span class="ep-row-arrow">›</span>
      </button>
    </div>

    <div class="ep-group">
      <div class="ep-group-title">职业信息</div>
      <button type="button" class="ep-row" data-ep="role">
        <span class="ep-row-k">研究身份</span>
        <span class="ep-row-v" id="epVRole">行业研究员</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="org">
        <span class="ep-row-k">所属机构</span>
        <span class="ep-row-v" id="epVOrg">咕哒研究院</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="jobTitle">
        <span class="ep-row-k">职位</span>
        <span class="ep-row-v" id="epVJobTitle">资深行业研究员</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="topics">
        <span class="ep-row-k">关注方向</span>
        <span class="ep-tag-row" id="epVTopics"></span>
        <span class="ep-row-arrow">›</span>
      </button>
    </div>

    <div class="ep-group">
      <div class="ep-group-title">账号与安全</div>
      <button type="button" class="ep-row" data-ep="phone">
        <span class="ep-row-k">手机号</span>
        <span class="ep-row-v" id="epVPhone">138****6621</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="email">
        <span class="ep-row-k">邮箱</span>
        <span class="ep-row-v" id="epVEmail">未绑定</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="password">
        <span class="ep-row-k">登录密码</span>
        <span class="ep-row-v ep-row-lock" id="epVPwd">已设置</span>
        <span class="ep-row-arrow">›</span>
      </button>
      <button type="button" class="ep-row" data-ep="uid">
        <span class="ep-row-k">咕哒 UID</span>
        <span class="ep-row-v ep-row-lock" id="epVUid">804926</span>
        <span class="ep-row-arrow">›</span>
      </button>
    </div>

    <button type="button" class="ep-submit" id="epSave">保存资料</button>
    <p class="ep-tip">资料会同步到首页、研究员主页与核验署名；手机号、邮箱仅用于找回账号，不会对外展示。</p>
  </div>
`;

export const EXTRA_PAGE_TEMPLATES = {
  'industry-radar': {
    id: 'industry-radar',
    title: '行业雷达',
    isMainTab: false,
    tabKey: null,
    themeBg: '#0B3B2C',
    css: INDUSTRY_RADAR_CSS,
    bodyHtml: INDUSTRY_RADAR_HTML
  },
  'edit-profile': {
    id: 'edit-profile',
    title: '编辑资料',
    isMainTab: false,
    tabKey: null,
    themeBg: '#9CF0C8',
    css: EDIT_PROFILE_CSS,
    bodyHtml: EDIT_PROFILE_HTML
  }
};
