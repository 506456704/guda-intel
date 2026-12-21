/**
 * 自定义重绘页面模板（100% 沿用 sub-06-vane-verify.html 视觉体系与长页滚动规范）：
 * 1. vane-history：往期风向标归档列表页（含每期明确过期时间、命中状态筛选）
 * 2. vane-detail：往期风向标详情与复盘页（过期横幅、定格结果、置灰投票按钮、官方定论与关联研报入口）
 * 3-7. PROFILE_SUB_PAGE_TEMPLATES：realname-auth / survey-feedback / my-perks / my-notes / about-guda
 */
import { PROFILE_SUB_PAGE_TEMPLATES } from './profileSubPages.js';
import { EXTRA_PAGE_TEMPLATES } from './extraPages.js';
import { ROUND2_PAGE_TEMPLATES } from './round2Pages.js';
import { ROUND3_PAGE_TEMPLATES } from './round3Pages.js';

const COMMON_BRAND_TOP_CSS = (scope) => `
${scope} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #F6F7F9;
  color: #111827;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 24px);
  position: relative;
}
${scope} .brand-top {
  background: linear-gradient(180deg, #9CF0C8 0%, #CFF9E6 54%, #ECFDF5 86%, #F6F7F9 100%);
  position: relative;
}
${scope} .nav-bar {
  height: 46px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
${scope} .nav-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
${scope} .nav-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 2px 6px rgba(6, 78, 59, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #064E3B;
  cursor: pointer;
}
${scope} .nav-title {
  font-size: 16px;
  font-weight: 800;
  color: #064E3B;
}
${scope} .content {
  padding: 6px 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
`;

const VANE_HISTORY_CSS = `
${COMMON_BRAND_TOP_CSS('.page-canvas[data-page="vane-history"]')}
.page-canvas[data-page="vane-history"] .vh-total-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  color: #059669;
  font-size: 11px;
  font-weight: 700;
}
.page-canvas[data-page="vane-history"] .stat-banner {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 12px 14px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  text-align: center;
}
.page-canvas[data-page="vane-history"] .st-val {
  font-size: 16px;
  font-weight: 800;
  color: #111827;
}
.page-canvas[data-page="vane-history"] .st-val.green {
  color: #059669;
}
.page-canvas[data-page="vane-history"] .st-lbl {
  font-size: 10.5px;
  color: #6B7280;
  margin-top: 2px;
}
.page-canvas[data-page="vane-history"] .vh-filter-row {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow-x: auto;
  padding: 2px 0;
}
.page-canvas[data-page="vane-history"] .vh-chip {
  padding: 5px 12px;
  border-radius: 999px;
  background: #EAECEF;
  color: #4B5563;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  border: 0;
  cursor: pointer;
  transition: all 0.16s ease;
}
.page-canvas[data-page="vane-history"] .vh-chip.active {
  background: linear-gradient(135deg, #22DA70 0%, #11C75D 100%);
  color: #FFFFFF;
  font-weight: 700;
  box-shadow: 0 3px 8px rgba(17, 199, 93, 0.22);
}
.page-canvas[data-page="vane-history"] .vh-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.page-canvas[data-page="vane-history"] .vh-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 13px 14px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
  display: flex;
  flex-direction: column;
  gap: 9px;
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}
.page-canvas[data-page="vane-history"] .vh-card:active {
  transform: scale(0.99);
}
.page-canvas[data-page="vane-history"] .vh-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.page-canvas[data-page="vane-history"] .vh-top-left {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.page-canvas[data-page="vane-history"] .vh-issue {
  font-size: 11px;
  font-weight: 700;
  color: #374151;
}
.page-canvas[data-page="vane-history"] .vh-expired-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 6px;
  background: #F3F4F6;
  color: #6B7280;
  font-size: 10px;
  font-weight: 600;
}
.page-canvas[data-page="vane-history"] .vh-res {
  padding: 2.5px 7px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 700;
}
.page-canvas[data-page="vane-history"] .vh-res.is-hit {
  background: #ECFDF5;
  color: #059669;
}
.page-canvas[data-page="vane-history"] .vh-res.is-miss {
  background: #FEF2F2;
  color: #DC2626;
}
.page-canvas[data-page="vane-history"] .vh-res.is-none {
  background: #F3F4F6;
  color: #6B7280;
}
.page-canvas[data-page="vane-history"] .vh-title {
  font-size: 13.5px;
  font-weight: 800;
  line-height: 1.42;
  color: #111827;
}
.page-canvas[data-page="vane-history"] .vh-bar-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.page-canvas[data-page="vane-history"] .vh-track {
  height: 6px;
  border-radius: 999px;
  background: #E5E7EB;
  overflow: hidden;
  display: flex;
}
.page-canvas[data-page="vane-history"] .vh-track-pro {
  background: linear-gradient(90deg, #10B981, #34D399);
  border-radius: 999px;
}
.page-canvas[data-page="vane-history"] .vh-pct-row {
  display: flex;
  justify-content: space-between;
  font-size: 10.5px;
  font-weight: 600;
  color: #6B7280;
}
.page-canvas[data-page="vane-history"] .vh-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid #F3F4F6;
  font-size: 11px;
  color: #6B7280;
}
.page-canvas[data-page="vane-history"] .vh-go {
  color: #059669;
  font-weight: 700;
}
`;

const VANE_DETAIL_CSS = `
${COMMON_BRAND_TOP_CSS('.page-canvas[data-page="vane-detail"]')}
.page-canvas[data-page="vane-detail"] .vd-expired-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: #E5E7EB;
  color: #4B5563;
  font-size: 11px;
  font-weight: 700;
}
.page-canvas[data-page="vane-detail"] .vd-expire-banner {
  background: #F3F4F6;
  border: 1px solid #E5E7EB;
  border-radius: 13px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  line-height: 1.45;
  color: #4B5563;
  font-weight: 600;
}
.page-canvas[data-page="vane-detail"] .vd-expire-banner strong {
  color: #1F2937;
  font-weight: 800;
}
.page-canvas[data-page="vane-detail"] .topic-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 5px 16px rgba(17, 24, 39, 0.05);
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.page-canvas[data-page="vane-detail"] .tp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #6B7280;
  gap: 8px;
}
.page-canvas[data-page="vane-detail"] .tp-badge.is-expired {
  padding: 2.5px 8px;
  border-radius: 6px;
  background: #F3F4F6;
  color: #4B5563;
  font-weight: 700;
  font-size: 10.5px;
}
.page-canvas[data-page="vane-detail"] .tp-title {
  font-size: 15px;
  font-weight: 800;
  line-height: 1.42;
  color: #111827;
}
.page-canvas[data-page="vane-detail"] .tp-desc {
  font-size: 12px;
  line-height: 1.5;
  color: #6B7280;
}
.page-canvas[data-page="vane-detail"] .vote-bar-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.page-canvas[data-page="vane-detail"] .vote-track {
  height: 8px;
  border-radius: 999px;
  background: #E5E7EB;
  overflow: hidden;
  display: flex;
}
.page-canvas[data-page="vane-detail"] .vote-pro {
  background: linear-gradient(90deg, #10B981, #34D399);
  border-radius: 999px;
}
.page-canvas[data-page="vane-detail"] .vote-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
}
.page-canvas[data-page="vane-detail"] .vl-pro { color: #059669; }
.page-canvas[data-page="vane-detail"] .vl-con { color: #6B7280; }
.page-canvas[data-page="vane-detail"] .vote-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.page-canvas[data-page="vane-detail"] .v-btn {
  height: 38px;
  padding: 0 8px;
  border-radius: 10px;
  background: #F3F4F6;
  border: 1px solid #E5E7EB;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 700;
  color: #9CA3AF;
  white-space: nowrap;
  cursor: not-allowed;
  user-select: none;
}
.page-canvas[data-page="vane-detail"] .v-btn.is-picked {
  background: #E5E7EB;
  border: 1.5px solid #9CA3AF;
  color: #374151;
}
.page-canvas[data-page="vane-detail"] .vd-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.page-canvas[data-page="vane-detail"] .vd-verdict-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.page-canvas[data-page="vane-detail"] .vd-verdict-badge {
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 800;
}
.page-canvas[data-page="vane-detail"] .vd-verdict-badge.is-ok {
  background: #ECFDF5;
  color: #059669;
}
.page-canvas[data-page="vane-detail"] .vd-verdict-badge.is-no {
  background: #FEF2F2;
  color: #DC2626;
}
.page-canvas[data-page="vane-detail"] .vd-reward-badge {
  font-size: 11.5px;
  font-weight: 700;
  color: #059669;
}
.page-canvas[data-page="vane-detail"] .vd-conclusion-text {
  font-size: 12.5px;
  line-height: 1.65;
  color: #374151;
}
.page-canvas[data-page="vane-detail"] .vd-sec-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
}
.page-canvas[data-page="vane-detail"] .vd-ev-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.page-canvas[data-page="vane-detail"] .vd-ev-item {
  background: #F8FAFC;
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.page-canvas[data-page="vane-detail"] .vd-ev-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
}
.page-canvas[data-page="vane-detail"] .vd-ev-author {
  font-weight: 700;
  color: #111827;
}
.page-canvas[data-page="vane-detail"] .vd-ev-tag {
  padding: 1.5px 6px;
  border-radius: 5px;
  background: #ECFDF5;
  color: #059669;
  font-weight: 700;
  font-size: 10px;
}
.page-canvas[data-page="vane-detail"] .vd-ev-summary {
  font-size: 12px;
  line-height: 1.55;
  color: #4B5563;
}
.page-canvas[data-page="vane-detail"] .vd-related-card {
  background: #FFFFFF;
  border-radius: 14px;
  padding: 12px 14px;
  box-shadow: 0 3px 10px rgba(17, 24, 39, 0.035);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}
.page-canvas[data-page="vane-detail"] .vd-rel-label {
  font-size: 10.5px;
  font-weight: 700;
  color: #059669;
  margin-bottom: 3px;
}
.page-canvas[data-page="vane-detail"] .vd-rel-title {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
  line-height: 1.38;
}
.page-canvas[data-page="vane-detail"] .vd-rel-go {
  font-size: 11.5px;
  font-weight: 700;
  color: #059669;
  white-space: nowrap;
}
`;

export const CUSTOM_PAGE_TEMPLATES = {
  'vane-history': {
    id: 'vane-history',
    title: '往期风向标',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: VANE_HISTORY_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">往期风向标</span>
          </div>
          <span class="vh-total-pill">共 5 期</span>
        </div>
      </div>

      <div class="content">
        <div class="stat-banner">
          <div><div class="st-val" data-vh-stat="total">5 期</div><div class="st-lbl">累计往期</div></div>
          <div><div class="st-val green" data-vh-stat="accuracy">75%</div><div class="st-lbl">历史命中率</div></div>
          <div><div class="st-val green" data-vh-stat="rewards">+2 份</div><div class="st-lbl">累计获赠额度</div></div>
        </div>

        <div class="vh-filter-row">
          <button type="button" class="vh-chip active" data-vh-filter="all">全部</button>
          <button type="button" class="vh-chip" data-vh-filter="hit">已命中</button>
          <button type="button" class="vh-chip" data-vh-filter="miss">未命中</button>
          <button type="button" class="vh-chip" data-vh-filter="none">未参与</button>
        </div>

        <div class="vh-list" id="vhList"></div>
      </div>
    `
  },

  'vane-detail': {
    id: 'vane-detail',
    title: '往期风向标详情',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: VANE_DETAIL_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">往期风向标</span>
          </div>
          <span class="vd-expired-pill">已过期</span>
        </div>
      </div>

      <div class="content">
        <div class="vd-expire-banner">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:#6B7280;">
            <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>
          </svg>
          <span>本期风向标已于 <strong class="vd-expire-time">--</strong> 过期截止，投票通道已关闭</span>
        </div>

        <section class="topic-card">
          <div class="tp-top">
            <span class="tp-badge is-expired" id="vdIssueBadge">第 -- 期 · 已过期</span>
            <span id="vdDateLabel">截止 --</span>
          </div>
          <div class="tp-title" id="vdTitle">加载中...</div>
          <div class="tp-desc" id="vdDesc"></div>

          <div class="vote-bar-wrap">
            <div class="vote-track"><div class="vote-pro" id="vdVotePro" style="width:50%;"></div></div>
            <div class="vote-labels">
              <span class="vl-pro" id="vdLblPro">支持成立 --%</span>
              <span class="vl-con" id="vdLblCon">存疑待证 --%</span>
            </div>
          </div>

          <div class="vote-btns">
            <div class="v-btn" id="vdBtnYes" aria-disabled="true">支持成立</div>
            <div class="v-btn" id="vdBtnNo" aria-disabled="true">存疑待证</div>
          </div>
        </section>

        <section class="vd-card">
          <div class="vd-verdict-row">
            <span class="vd-verdict-badge is-ok" id="vdVerdictBadge">官方定论：--</span>
            <span class="vd-reward-badge" id="vdRewardLabel">--</span>
          </div>
          <p class="vd-conclusion-text" id="vdConclusion"></p>
        </section>

        <section class="vd-card">
          <div class="vd-sec-title">核验员精选佐证</div>
          <div class="vd-ev-list" id="vdEvidenceList"></div>
        </section>

        <div class="vd-related-card" id="vdRelatedCard">
          <div>
            <div class="vd-rel-label">关联深度研报</div>
            <div class="vd-rel-title" id="vdRelatedTitle">查看深度追踪报告</div>
          </div>
          <span class="vd-rel-go">细读原文 ›</span>
        </div>
      </div>
    `
  },
  splash: {
    id: 'splash',
    isMainTab: false,
    tabKey: null,
    themeBg: '#F1FCF6',
    css: `
.page-canvas[data-page="splash"] {
  min-height: 100%;
  height: 100%;
  background: radial-gradient(70% 55% at 50% 35%, #DCFBE9 0%, #F1FCF6 55%, #FAFDFB 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: calc(var(--safe-top, 0px) + 18px) 24px calc(var(--safe-bottom, 0px) + 38px);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", sans-serif;
  position: relative;
  overflow: hidden;
}
.page-canvas[data-page="splash"] .splash-top {
  width: 100%;
  display: flex;
  justify-content: flex-end;
}
.page-canvas[data-page="splash"] .splash-skip {
  border: 1px solid #16A34A26;
  background: #FFFFFFCC;
  color: #4B5E53;
  font-size: 12px;
  font-weight: 500;
  padding: 6px 13px;
  border-radius: 999px;
  cursor: pointer;
}
.page-canvas[data-page="splash"] .splash-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  animation: gudaSplashRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.page-canvas[data-page="splash"] .splash-logo {
  width: 92px;
  height: 92px;
  border-radius: 24px;
  box-shadow: 0 18px 40px -12px rgba(17, 185, 92, 0.35), 0 4px 12px rgba(13, 43, 26, 0.08);
  margin-bottom: 20px;
}
.page-canvas[data-page="splash"] .splash-title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #0F261A;
}
.page-canvas[data-page="splash"] .splash-sub {
  margin-top: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: #11B95C;
}
.page-canvas[data-page="splash"] .splash-foot {
  width: 100%;
  max-width: 240px;
  text-align: center;
}
.page-canvas[data-page="splash"] .splash-slogan {
  font-size: 13px;
  color: #5C6F64;
  margin-bottom: 14px;
}
.page-canvas[data-page="splash"] .splash-bar {
  height: 3px;
  border-radius: 99px;
  background: #D9EFE2;
  overflow: hidden;
}
.page-canvas[data-page="splash"] .splash-bar i {
  display: block;
  height: 100%;
  width: 100%;
  background: linear-gradient(90deg, #22DA70, #11B95C);
  transform-origin: left center;
  animation: gudaSplashLoad 1.5s linear forwards;
}
@keyframes gudaSplashRise {
  from { opacity: 0; transform: translateY(14px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes gudaSplashLoad {
  from { transform: scaleX(0.08); }
  to { transform: scaleX(1); }
}
`,
    bodyHtml: `
      <div class="splash-top">
        <button type="button" class="splash-skip" id="splashSkipBtn">跳过</button>
      </div>
      <div class="splash-center">
        <img class="splash-logo" src="assets/app-icon.png" alt="咕哒情报" />
        <h1 class="splash-title">咕哒情报</h1>
        <p class="splash-sub">GUDA INTEL</p>
      </div>
      <div class="splash-foot">
        <p class="splash-slogan">看见真信号 · 全网降噪，一秒看透</p>
        <div class="splash-bar"><i aria-hidden="true"></i></div>
      </div>
    `
  },
  ...PROFILE_SUB_PAGE_TEMPLATES,
  ...EXTRA_PAGE_TEMPLATES,
  ...ROUND2_PAGE_TEMPLATES,
  ...ROUND3_PAGE_TEMPLATES
};
