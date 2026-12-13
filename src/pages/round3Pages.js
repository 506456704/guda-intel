/**
 * 第 3 批独立二级页面模板（彻底去同质化：摒弃顶部大深绿头卡模板，按页功能定调）
 * 1. industry-prefs：纯白精密工作台风（吸顶白栏 + 多彩配比条 + 2x3 赛道图标阵 + 权重滑块）
 * 2. search-campaign：清爽天蓝晨光 × 杂志活动特辑风（原图海报 + Ticket 票券卡 + 01-03 引导 + 精选试读）
 * 3. trend-board：轻肤色报刊/金融终端双榜风（暖杏/浅薄荷动态轻底 + 双段胶囊 + Top3图文卡 + 4-10排行白卡）
 */

const BACK_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;

const BASE_FLOW_CSS = (scope, bgColor = '#F5F6F8') => `
${scope} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: ${bgColor};
  color: #111827;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 28px);
  position: relative;
}
${scope} .nav-bar {
  height: 46px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
${scope} .nav-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
}
`;

/* ------------------------------------------------------------------ */
/* 1. industry-prefs：行业偏好设置（纯白精密工作台风）                   */
/* ------------------------------------------------------------------ */

const IP_SCOPE = '.page-canvas[data-page="industry-prefs"]';

const INDUSTRY_PREFS_CSS = `
${BASE_FLOW_CSS(IP_SCOPE, '#F4F6F8')}
${IP_SCOPE} .ip-top-shell {
  background: #FFFFFF;
  border-bottom: 1px solid #EBEEF2;
  position: sticky;
  top: 0;
  z-index: 8;
}
${IP_SCOPE} .nav-btn {
  background: #F3F5F8;
  color: #1F2937;
}
${IP_SCOPE} .nav-title-center {
  font-size: 16px;
  font-weight: 800;
  color: #111827;
  letter-spacing: -0.2px;
}
${IP_SCOPE} .ip-reset-btn {
  border: 0;
  background: transparent;
  padding: 4px 6px;
  font-size: 12px;
  font-weight: 600;
  color: #6B7280;
  cursor: pointer;
  white-space: nowrap;
}
${IP_SCOPE} .ip-content {
  padding: 12px 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
${IP_SCOPE} .ip-card {
  background: #FFFFFF;
  border: 1px solid #EAECEF;
  border-radius: 16px;
  padding: 13px 14px;
  box-shadow: 0 2px 10px rgba(17, 24, 39, 0.028);
}
${IP_SCOPE} .ip-alloc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
${IP_SCOPE} .ip-sec-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
}
${IP_SCOPE} .ip-count-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: #ECFDF5;
  color: #047857;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
${IP_SCOPE} .ip-alloc-bar {
  height: 9px;
  border-radius: 999px;
  background: #EEF1F4;
  overflow: hidden;
  display: flex;
  gap: 2px;
  padding: 1px;
}
${IP_SCOPE} .ip-alloc-seg {
  height: 100%;
  border-radius: 999px;
  transition: width 0.22s ease;
  min-width: 4px;
}
${IP_SCOPE} .ip-alloc-legend {
  margin-top: 9px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
}
${IP_SCOPE} .ip-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #4B5563;
  font-variant-numeric: tabular-nums;
}
${IP_SCOPE} .ip-leg-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
${IP_SCOPE} .ip-sec-head-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
${IP_SCOPE} .ip-sec-sub {
  font-size: 11px;
  color: #8A94A6;
}
${IP_SCOPE} .ip-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
${IP_SCOPE} .ip-sector-card {
  position: relative;
  border: 1.5px solid #E8ECEF;
  border-radius: 14px;
  background: #FAFBFC;
  padding: 11px 10px;
  display: flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
}
${IP_SCOPE} .ip-sector-card.is-selected {
  border-color: #0E8F64;
  background: #FFFFFF;
  box-shadow: 0 4px 12px rgba(14, 143, 100, 0.08);
}
${IP_SCOPE} .ip-sector-ico {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: #F1F4F7;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  transition: filter 0.18s ease, background 0.18s ease;
}
${IP_SCOPE} .ip-sector-card:not(.is-selected) .ip-sector-ico {
  filter: grayscale(0.55) opacity(0.74);
}
${IP_SCOPE} .ip-sector-card.is-selected .ip-sector-ico {
  background: #ECFDF5;
}
${IP_SCOPE} .ip-sector-ico img {
  width: 30px;
  height: 30px;
  object-fit: contain;
  display: block;
}
${IP_SCOPE} .ip-sector-meta {
  flex: 1;
  min-width: 0;
}
${IP_SCOPE} .ip-sector-name {
  font-size: 13px;
  font-weight: 800;
  color: #111827;
  line-height: 1.25;
  white-space: nowrap;
}
${IP_SCOPE} .ip-sector-sub {
  margin-top: 2px;
  font-size: 10.5px;
  color: #7D8794;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${IP_SCOPE} .ip-check-badge {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.4px solid #D1D5DB;
  background: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  color: transparent;
}
${IP_SCOPE} .ip-sector-card.is-selected .ip-check-badge {
  border-color: #0E8F64;
  background: #0E8F64;
  color: #FFFFFF;
}
${IP_SCOPE} .ip-weight-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}
${IP_SCOPE} .ip-weight-row {
  padding-bottom: 10px;
  border-bottom: 1px dashed #EDF0F3;
}
${IP_SCOPE} .ip-weight-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
${IP_SCOPE} .ip-weight-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
}
${IP_SCOPE} .ip-weight-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 700;
  color: #1F2937;
}
${IP_SCOPE} .ip-weight-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
${IP_SCOPE} .ip-pct-txt {
  font-weight: 800;
  color: #111827;
}
${IP_SCOPE} .ip-tier-pill {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  background: #F3F4F6;
  color: #4B5563;
}
${IP_SCOPE} .ip-tier-pill.is-high {
  background: #ECFDF5;
  color: #047857;
}
${IP_SCOPE} .ip-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: #E5E7EB;
  outline: none;
  cursor: pointer;
}
${IP_SCOPE} .ip-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: #FFFFFF;
  border: 2.5px solid #0E8F64;
  box-shadow: 0 2px 6px rgba(17, 24, 39, 0.16);
  cursor: pointer;
}
${IP_SCOPE} .ip-flag-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
}
${IP_SCOPE} .ip-flag-row + .ip-flag-row {
  border-top: 1px solid #F1F3F6;
}
${IP_SCOPE} .ip-flag-row:first-child {
  padding-top: 2px;
}
${IP_SCOPE} .ip-flag-row:last-child {
  padding-bottom: 2px;
}
${IP_SCOPE} .ip-flag-title {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
}
${IP_SCOPE} .ip-flag-desc {
  margin-top: 2px;
  font-size: 11px;
  color: #7D8794;
}
${IP_SCOPE} .ip-switch {
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: #D1D5DB;
  border: 0;
  padding: 2px;
  position: relative;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 0.18s ease;
}
${IP_SCOPE} .ip-switch.is-on {
  background: #0E8F64;
}
${IP_SCOPE} .ip-switch-knob {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  transition: transform 0.18s ease;
}
${IP_SCOPE} .ip-switch.is-on .ip-switch-knob {
  transform: translateX(18px);
}
${IP_SCOPE} .ip-save-bar {
  background: #FFFFFF;
  border: 1px solid #E5E7EB;
  border-radius: 16px;
  padding: 11px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-shadow: 0 6px 16px rgba(17, 24, 39, 0.04);
}
${IP_SCOPE} .ip-dirty-hint {
  font-size: 11.5px;
  color: #6B7280;
  min-width: 0;
}
${IP_SCOPE} .ip-save-btn {
  border: 0;
  border-radius: 999px;
  background: #111827;
  color: #FFFFFF;
  font-size: 13px;
  font-weight: 700;
  padding: 9px 18px;
  flex-shrink: 0;
  cursor: pointer;
}
${IP_SCOPE} .ip-save-btn.is-dirty {
  background: #0E8F64;
}
`;

/* ------------------------------------------------------------------ */
/* 2. search-campaign：搜索活动落地页（清爽天蓝晨光 × 杂志特辑风）       */
/* ------------------------------------------------------------------ */

const SC_SCOPE = '.page-canvas[data-page="search-campaign"]';

const SEARCH_CAMPAIGN_CSS = `
${BASE_FLOW_CSS(SC_SCOPE, '#F4F7FA')}
${SC_SCOPE} .sc-sky-top {
  background: linear-gradient(180deg, #D5F0FF 0%, #EAF7FF 58%, #F4F7FA 100%);
  padding-bottom: 8px;
}
${SC_SCOPE} .nav-btn {
  background: rgba(255, 255, 255, 0.92);
  color: #0F4C81;
  box-shadow: 0 2px 8px rgba(14, 116, 144, 0.1);
}
${SC_SCOPE} .nav-title-center {
  font-size: 16px;
  font-weight: 800;
  color: #0C365C;
}
${SC_SCOPE} .sc-top-tag {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  color: #0284C7;
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}
${SC_SCOPE} .sc-poster-wrap {
  margin: 4px 14px 0;
  border-radius: 16px;
  overflow: hidden;
  border: 2px solid #FFFFFF;
  box-shadow: 0 8px 20px rgba(2, 132, 199, 0.14);
  background: #E0F2FE;
}
${SC_SCOPE} .sc-poster-wrap img {
  width: 100%;
  height: auto;
  display: block;
}
${SC_SCOPE} .sc-content {
  padding: 12px 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
${SC_SCOPE} .sc-ticket {
  background: #FFFFFF;
  border: 1px solid #DCEEFB;
  border-radius: 16px;
  padding: 13px 14px;
  box-shadow: 0 6px 18px rgba(14, 116, 144, 0.06);
  position: relative;
}
${SC_SCOPE} .sc-ticket-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
${SC_SCOPE} .sc-ticket-left {
  flex: 1;
  min-width: 0;
}
${SC_SCOPE} .sc-kicker {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 6px;
  background: #E0F2FE;
  color: #0369A1;
  font-size: 10px;
  font-weight: 700;
  margin-bottom: 5px;
}
${SC_SCOPE} .sc-ticket-title {
  font-size: 16px;
  font-weight: 900;
  color: #0F172A;
  line-height: 1.25;
}
${SC_SCOPE} .sc-ticket-sub {
  margin-top: 3px;
  font-size: 11.5px;
  color: #64748B;
}
${SC_SCOPE} .sc-claim-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 15px;
  background: linear-gradient(135deg, #0284C7 0%, #0EA5E9 52%, #10B981 100%);
  color: #FFFFFF;
  font-size: 12.5px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: 0 6px 14px rgba(2, 132, 199, 0.24);
  cursor: pointer;
}
${SC_SCOPE} .sc-claim-btn.is-claimed {
  background: #ECFDF5;
  color: #047857;
  border: 1px solid #A7F3D0;
  box-shadow: none;
}
${SC_SCOPE} .sc-ticket-foot {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed #E2E8F0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: #64748B;
}
${SC_SCOPE} .sc-balance-val {
  color: #0284C7;
  font-weight: 800;
}
${SC_SCOPE} .sc-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 2px 0;
}
${SC_SCOPE} .sc-section-title {
  font-size: 14px;
  font-weight: 800;
  color: #0F172A;
}
${SC_SCOPE} .sc-section-sub {
  font-size: 11px;
  color: #64748B;
}
${SC_SCOPE} .sc-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
${SC_SCOPE} .sc-step-card {
  background: #FFFFFF;
  border: 1px solid #E8EDF3;
  border-radius: 14px;
  padding: 11px 12px;
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.025);
}
${SC_SCOPE} .sc-step-num {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 900;
  flex-shrink: 0;
}
${SC_SCOPE} .sc-step-num.n1 {
  background: #E0F2FE;
  color: #0284C7;
}
${SC_SCOPE} .sc-step-num.n2 {
  background: #FFEDD5;
  color: #EA580C;
}
${SC_SCOPE} .sc-step-num.n3 {
  background: #DCFCE7;
  color: #059669;
}
${SC_SCOPE} .sc-step-body {
  flex: 1;
  min-width: 0;
}
${SC_SCOPE} .sc-step-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
}
${SC_SCOPE} .sc-step-desc {
  margin-top: 2px;
  font-size: 11.5px;
  color: #6B7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${SC_SCOPE} .sc-step-arrow {
  font-size: 14px;
  font-weight: 700;
  color: #94A3B8;
  flex-shrink: 0;
}
${SC_SCOPE} .sc-featured-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
${SC_SCOPE} .sc-feat-card {
  background: #FFFFFF;
  border: 1px solid #E8EDF3;
  border-radius: 14px;
  padding: 10px;
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
  text-align: left;
}
${SC_SCOPE} .sc-feat-thumb {
  width: 72px;
  height: 54px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
  background: #E2E8F0;
}
${SC_SCOPE} .sc-feat-info {
  flex: 1;
  min-width: 0;
}
${SC_SCOPE} .sc-feat-title {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
  line-height: 1.38;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
${SC_SCOPE} .sc-feat-meta {
  margin-top: 4px;
  font-size: 10.5px;
  color: #64748B;
}
${SC_SCOPE} .sc-rules {
  background: #FFFFFF;
  border: 1px solid #E8EDF3;
  border-radius: 12px;
  padding: 10px 12px;
  font-size: 11.5px;
  color: #64748B;
}
${SC_SCOPE} .sc-rules summary {
  font-weight: 700;
  color: #334155;
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
${SC_SCOPE} .sc-rules p {
  margin: 7px 0 0;
  line-height: 1.55;
}
`;

/* ------------------------------------------------------------------ */
/* 3. trend-board：榜单完整页（轻肤色报刊/金融终端双榜风）                */
/* ------------------------------------------------------------------ */

const TB_SCOPE = '.page-canvas[data-page="trend-board"]';

const TREND_BOARD_CSS = `
${BASE_FLOW_CSS(TB_SCOPE, '#F6F7F9')}
${TB_SCOPE} .tb-top-shell {
  transition: background 0.22s ease;
  padding-bottom: 6px;
}
${TB_SCOPE}[data-tb-mode="hot"] .tb-top-shell {
  background: linear-gradient(180deg, #FFEFE5 0%, #FFF7F2 56%, #F6F7F9 100%);
}
${TB_SCOPE}[data-tb-mode="industry"] .tb-top-shell {
  background: linear-gradient(180deg, #E5F8ED 0%, #F3FCF7 56%, #F6F7F9 100%);
}
${TB_SCOPE} .nav-btn {
  background: rgba(255, 255, 255, 0.92);
  color: #1F2937;
  box-shadow: 0 2px 8px rgba(17, 24, 39, 0.06);
}
${TB_SCOPE} .tb-seg-wrap {
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(17, 24, 39, 0.06);
  border-radius: 999px;
  padding: 3px;
  gap: 2px;
}
${TB_SCOPE} .tb-seg-btn {
  border: 0;
  background: transparent;
  padding: 5px 13px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 700;
  color: #6B7280;
  cursor: pointer;
  white-space: nowrap;
}
${TB_SCOPE} .tb-seg-btn.is-active[data-tb-tab="hot"] {
  background: linear-gradient(135deg, #FF7A18 0%, #FF4D1A 100%);
  color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(255, 91, 34, 0.24);
}
${TB_SCOPE} .tb-seg-btn.is-active[data-tb-tab="industry"] {
  background: linear-gradient(135deg, #0D9488 0%, #0E9F6E 100%);
  color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(14, 159, 110, 0.22);
}
${TB_SCOPE} .tb-refresh-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 0;
  background: rgba(255, 255, 255, 0.92);
  color: #374151;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(17, 24, 39, 0.06);
  cursor: pointer;
}
${TB_SCOPE} .tb-meta-strip {
  margin: 4px 14px 0;
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(17, 24, 39, 0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #4B5563;
}
${TB_SCOPE} .tb-meta-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
${TB_SCOPE} .tb-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #FF5B22;
}
${TB_SCOPE}[data-tb-mode="industry"] .tb-live-dot {
  background: #0E9F6E;
}
${TB_SCOPE} .tb-sector-filter {
  margin: 8px 14px 0;
  display: flex;
  gap: 7px;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 2px;
}
${TB_SCOPE} .tb-sector-filter::-webkit-scrollbar {
  display: none;
}
${TB_SCOPE} .tb-sec-pill {
  border: 1px solid #E5E7EB;
  background: #FFFFFF;
  color: #4B5563;
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}
${TB_SCOPE} .tb-sec-pill.is-active {
  background: #ECFDF5;
  border-color: #0E9F6E;
  color: #047857;
}
${TB_SCOPE} .tb-content {
  padding: 10px 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
${TB_SCOPE} .tb-top3-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
${TB_SCOPE} .tb-top-card {
  background: #FFFFFF;
  border: 1px solid #ECEEF2;
  border-radius: 15px;
  padding: 11px 12px;
  display: flex;
  align-items: center;
  gap: 11px;
  box-shadow: 0 3px 12px rgba(17, 24, 39, 0.03);
  cursor: pointer;
  text-align: left;
}
${TB_SCOPE} .tb-top-left {
  flex: 1;
  min-width: 0;
}
${TB_SCOPE} .tb-top-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}
${TB_SCOPE} .tb-rank-tag {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
${TB_SCOPE} .tb-rank-tag.hot-1 { background: #FF5B22; }
${TB_SCOPE} .tb-rank-tag.hot-2 { background: #FF881B; }
${TB_SCOPE} .tb-rank-tag.hot-3 { background: #FFA726; }
${TB_SCOPE} .tb-rank-tag.ind-1 { background: #059669; }
${TB_SCOPE} .tb-rank-tag.ind-2 { background: #10B981; }
${TB_SCOPE} .tb-rank-tag.ind-3 { background: #34D399; }
${TB_SCOPE} .tb-top-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
  line-height: 1.32;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${TB_SCOPE} .tb-top-desc {
  font-size: 11.5px;
  color: #6B7280;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${TB_SCOPE} .tb-heat-row {
  margin-top: 7px;
  display: flex;
  align-items: center;
  gap: 7px;
}
${TB_SCOPE} .tb-heat-bar {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: #F1F3F5;
  overflow: hidden;
  max-width: 110px;
}
${TB_SCOPE} .tb-heat-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #FF881B 0%, #FF4D1A 100%);
}
${TB_SCOPE}[data-tb-mode="industry"] .tb-heat-fill {
  background: linear-gradient(90deg, #34D399 0%, #059669 100%);
}
${TB_SCOPE} .tb-heat-txt {
  font-size: 10.5px;
  font-weight: 700;
  color: #EA580C;
  font-variant-numeric: tabular-nums;
}
${TB_SCOPE}[data-tb-mode="industry"] .tb-heat-txt {
  color: #059669;
}
${TB_SCOPE} .tb-top-badge {
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 700;
  background: #FFF1E6;
  color: #EA580C;
}
${TB_SCOPE}[data-tb-mode="industry"] .tb-top-badge {
  background: #ECFDF5;
  color: #047857;
}
${TB_SCOPE} .tb-top-thumb {
  width: 62px;
  height: 62px;
  border-radius: 11px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(17, 24, 39, 0.06);
  background: #F1F5F9;
}
${TB_SCOPE} .tb-rest-card {
  background: #FFFFFF;
  border: 1px solid #ECEEF2;
  border-radius: 15px;
  padding: 4px 12px;
  box-shadow: 0 2px 10px rgba(17, 24, 39, 0.025);
}
${TB_SCOPE} .tb-rest-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 0;
  border-bottom: 1px solid #F2F4F7;
  cursor: pointer;
}
${TB_SCOPE} .tb-rest-row:last-child {
  border-bottom: 0;
}
${TB_SCOPE} .tb-rest-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
${TB_SCOPE} .tb-rest-num {
  width: 18px;
  text-align: center;
  font-size: 12.5px;
  font-weight: 800;
  color: #9CA3AF;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
${TB_SCOPE} .tb-rest-title {
  font-size: 12.8px;
  font-weight: 600;
  color: #1F2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${TB_SCOPE} .tb-rest-tag {
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 9.5px;
  font-weight: 700;
  background: #ECFDF5;
  color: #059669;
  flex-shrink: 0;
}
${TB_SCOPE} .tb-rest-tag.is-hot {
  background: #FFF1E6;
  color: #EA580C;
}
${TB_SCOPE} .tb-rest-right {
  font-size: 11px;
  font-weight: 600;
  color: #9CA3AF;
  white-space: nowrap;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}
${TB_SCOPE} .tb-radar-strip {
  background: #FFFFFF;
  border: 1px solid #E5E7EB;
  border-radius: 14px;
  padding: 11px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
${TB_SCOPE} .tb-radar-copy {
  font-size: 12px;
  font-weight: 700;
  color: #374151;
}
${TB_SCOPE} .tb-radar-btn {
  border: 0;
  border-radius: 999px;
  background: #ECFDF5;
  color: #047857;
  font-size: 11.5px;
  font-weight: 700;
  padding: 6px 12px;
  white-space: nowrap;
  cursor: pointer;
}
`;

export const ROUND3_PAGE_TEMPLATES = {
  'industry-prefs': {
    id: 'industry-prefs',
    title: '行业偏好',
    isMainTab: false,
    tabKey: null,
    themeBg: '#FFFFFF',
    css: INDUSTRY_PREFS_CSS,
    bodyHtml: `
      <div class="ip-top-shell">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-btn" id="ipBackBtn" aria-label="返回">${BACK_SVG}</div>
          <span class="nav-title-center">行业偏好</span>
          <button type="button" class="ip-reset-btn" id="ipResetBtn">恢复默认</button>
        </div>
      </div>

      <div class="ip-content">
        <section class="ip-card">
          <div class="ip-alloc-head">
            <span class="ip-sec-title">首页信息流实时配比</span>
            <span class="ip-count-pill" id="ipCountBadge">已选 4 / 6</span>
          </div>
          <div class="ip-alloc-bar" id="ipAllocBar"></div>
          <div class="ip-alloc-legend" id="ipAllocLegend"></div>
        </section>

        <section class="ip-card">
          <div class="ip-sec-head-row">
            <span class="ip-sec-title">重点关注赛道</span>
            <span class="ip-sec-sub">至少保留 1 个赛道</span>
          </div>
          <div class="ip-grid" id="ipGrid"></div>
        </section>

        <section class="ip-card">
          <div class="ip-sec-head-row">
            <span class="ip-sec-title">已选赛道权重调音</span>
            <span class="ip-sec-sub">拖动调节出现频率</span>
          </div>
          <div class="ip-weight-list" id="ipWeightList"></div>
        </section>

        <section class="ip-card">
          <div class="ip-flag-row">
            <div>
              <div class="ip-flag-title">优先推送已核验一手信源</div>
              <div class="ip-flag-desc">提高多方交叉印证研报的排序权重</div>
            </div>
            <button type="button" class="ip-switch is-on" id="ipFlagVerified" role="switch" aria-checked="true">
              <span class="ip-switch-knob"></span>
            </button>
          </div>
          <div class="ip-flag-row">
            <div>
              <div class="ip-flag-title">静默未关注赛道的突发提醒</div>
              <div class="ip-flag-desc">仅保留上方已选赛道的桌面推送</div>
            </div>
            <button type="button" class="ip-switch" id="ipFlagMute" role="switch" aria-checked="false">
              <span class="ip-switch-knob"></span>
            </button>
          </div>
        </section>

        <div class="ip-save-bar">
          <span class="ip-dirty-hint" id="ipDirtyHint">已同步至专属信息流</span>
          <button type="button" class="ip-save-btn" id="ipSaveBtn">保存偏好</button>
        </div>
      </div>
    `
  },

  'search-campaign': {
    id: 'search-campaign',
    title: '看情报 一点就有',
    isMainTab: false,
    tabKey: null,
    themeBg: '#D5F0FF',
    css: SEARCH_CAMPAIGN_CSS,
    bodyHtml: `
      <div class="sc-sky-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-btn" id="scBackBtn" aria-label="返回">${BACK_SVG}</div>
          <span class="nav-title-center">限时研究特辑</span>
          <span class="sc-top-tag">来源可查</span>
        </div>
        <div class="sc-poster-wrap">
          <img src="assets/extracted/img_987d8f09eedb.jpg" alt="看情报 一点就有" />
        </div>
      </div>

      <div class="sc-content">
        <section class="sc-ticket">
          <div class="sc-ticket-main">
            <div class="sc-ticket-left">
              <span class="sc-kicker">限时补贴 · 每日简报计划</span>
              <div class="sc-ticket-title">免费领 +3 份研报额度</div>
              <div class="sc-ticket-sub">解锁任意深度研报原件</div>
            </div>
            <button type="button" class="sc-claim-btn" id="scClaimBtn">一键领取</button>
          </div>
          <div class="sc-ticket-foot">
            <span>领取后直接计入研究账户余额</span>
            <span>当前额度：<strong class="sc-balance-val" id="scBalanceHint">6 份</strong></span>
          </div>
        </section>

        <div class="sc-section-head">
          <span class="sc-section-title">三步高效看情报</span>
          <span class="sc-section-sub">点击即达对应功能</span>
        </div>
        <div class="sc-steps">
          <button type="button" class="sc-step-card" data-sc-go="morning">
            <span class="sc-step-num n1">01</span>
            <div class="sc-step-body">
              <div class="sc-step-title">早八速递语音播报</div>
              <div class="sc-step-desc">三分钟通勤速听当日重要异动</div>
            </div>
            <span class="sc-step-arrow">›</span>
          </button>
          <button type="button" class="sc-step-card" data-sc-go="vane">
            <span class="sc-step-num n2">02</span>
            <div class="sc-step-body">
              <div class="sc-step-title">风向标核验台账</div>
              <div class="sc-step-desc">回溯历史推演结论与命中证据</div>
            </div>
            <span class="sc-step-arrow">›</span>
          </button>
          <button type="button" class="sc-step-card" data-sc-go="topics">
            <span class="sc-step-num n3">03</span>
            <div class="sc-step-body">
              <div class="sc-step-title">深度专题脉络追踪</div>
              <div class="sc-step-desc">六大核心赛道按产业链归档</div>
            </div>
            <span class="sc-step-arrow">›</span>
          </button>
        </div>

        <div class="sc-section-head">
          <span class="sc-section-title">本期精选研报试读</span>
          <span class="sc-section-sub">多信源交叉印证</span>
        </div>
        <div class="sc-featured-list" id="scFeaturedList"></div>

        <details class="sc-rules">
          <summary><span>活动规则与额度使用说明</span><span>展开 ▾</span></summary>
          <p>1. 每位研究员可领取一次「看情报 一点就有」专项补贴，+3 份解锁额度长期有效；2. 额度可用于解锁全站深度研报原文与附表，可在「我的 → 研报额度」随时核对收支明细。</p>
        </details>
      </div>
    `
  },

  'trend-board': {
    id: 'trend-board',
    title: '热榜总览',
    isMainTab: false,
    tabKey: null,
    themeBg: '#FFEFE5',
    css: TREND_BOARD_CSS,
    bodyHtml: `
      <div class="tb-top-shell">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-btn" id="tbBackBtn" aria-label="返回">${BACK_SVG}</div>
          <div class="tb-seg-wrap" id="tbSegWrap">
            <button type="button" class="tb-seg-btn is-active" data-tb-tab="hot">今日热搜</button>
            <button type="button" class="tb-seg-btn" data-tb-tab="industry">行业热榜</button>
          </div>
          <button type="button" class="tb-refresh-btn" id="tbRefreshBtn" aria-label="刷新榜单">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          </button>
        </div>

        <div class="tb-meta-strip" id="tbMetaStrip">
          <span class="tb-meta-left"><span class="tb-live-dot"></span><span id="tbLiveTxt">全站综合热度追踪 · 刚刚更新</span></span>
          <span>TOP 10 完整榜</span>
        </div>

        <div class="tb-sector-filter" id="tbSectorFilter" style="display:none;"></div>
      </div>

      <div class="tb-content">
        <div class="tb-top3-list" id="tbTop3"></div>
        <div class="tb-rest-card" id="tbRestList"></div>
        <div class="tb-radar-strip">
          <span class="tb-radar-copy">想追踪赛道长期景气度变化？</span>
          <button type="button" class="tb-radar-btn" id="tbGoRadarBtn">行业雷达 ›</button>
        </div>
      </div>
    `
  }
};
