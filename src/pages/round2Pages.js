/**
 * 第 2 批独立二级页面模板（与 customPages / profileSubPages / extraPages 同属薄荷翡翠视觉体系）：
 * 1. topic-hub：深度专题总览页（主推卡 + 筛选 + 全量专题列表 + 新建专题）
 * 2. weekly-report：专属周报页（周五自动推送开关 + 本周杂志 Hero + 精读展开 + 离线缓存 + 往期归档）
 * 3. report-quota：研报额度明细页（环形仪表 + 页内兑换码 + 赚额度任务 + 全量收支流水 + Pro 引导）
 */

const SHARED_NAV_TOP_CSS = (scope) => `
${scope} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #F5F7F6;
  color: #101816;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 28px);
  position: relative;
}
${scope} .brand-top {
  background: linear-gradient(180deg, #9CF0C8 0%, #CFF9E6 56%, #ECFDF5 88%, #F5F7F6 100%);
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
${scope} .nav-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
${scope} .nav-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 6px rgba(6, 78, 59, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #064E3B;
  flex-shrink: 0;
  cursor: pointer;
}
${scope} .nav-title {
  font-size: 16px;
  font-weight: 800;
  color: #064E3B;
  white-space: nowrap;
}
${scope} .nav-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #059669;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(6, 78, 59, 0.07);
}
${scope} .content {
  padding: 6px 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
`;

const BACK_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;

/* ------------------------------------------------------------------ */
/* 1. topic-hub：深度专题总览页                                        */
/* ------------------------------------------------------------------ */

const TOPIC_SCOPE = '.page-canvas[data-page="topic-hub"]';

const TOPIC_HUB_CSS = `
${SHARED_NAV_TOP_CSS(TOPIC_SCOPE)}
${TOPIC_SCOPE} .th-hero {
  border-radius: 20px;
  padding: 14px 15px 12px;
  background: linear-gradient(135deg, #0C4A38 0%, #0F5C43 58%, #10714F 100%);
  box-shadow: 0 12px 24px rgba(6, 61, 44, 0.24);
  color: #FFFFFF;
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
  overflow: hidden;
  cursor: pointer;
}
${TOPIC_SCOPE} .th-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 22px 22px;
  mask-image: radial-gradient(circle at 86% 24%, #000 0%, transparent 72%);
  -webkit-mask-image: radial-gradient(circle at 86% 24%, #000 0%, transparent 72%);
  pointer-events: none;
}
${TOPIC_SCOPE} .th-hero::after {
  content: "";
  position: absolute;
  right: -32px;
  top: -32px;
  width: 156px;
  height: 156px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(52, 211, 153, 0.28) 0%, transparent 70%);
  pointer-events: none;
}
${TOPIC_SCOPE} .th-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: relative;
  z-index: 1;
}
${TOPIC_SCOPE} .th-hero-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
${TOPIC_SCOPE} .th-hero-kicker {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(110, 231, 183, 0.18);
  border: 1px solid rgba(167, 243, 208, 0.28);
  color: #86EFAC;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.4px;
}
${TOPIC_SCOPE} .th-hero-title {
  margin: 0;
  font-size: 17.5px;
  font-weight: 900;
  line-height: 1.25;
  color: #FFFFFF;
}
${TOPIC_SCOPE} .th-hero-desc {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: rgba(236, 253, 245, 0.84);
}
${TOPIC_SCOPE} .th-hero-foot {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  padding-top: 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  z-index: 1;
}
${TOPIC_SCOPE} .th-hero-meta {
  font-size: 10.5px;
  font-weight: 600;
  color: #B8F5D6;
}
${TOPIC_SCOPE} .th-hero-cta {
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  color: #065F46;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
}
${TOPIC_SCOPE} .th-hero-thumb {
  width: 82px;
  height: 82px;
  border-radius: 14px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 8px 18px rgba(4, 47, 35, 0.34);
  background: #083D2D;
}
${TOPIC_SCOPE} .th-hero-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

${TOPIC_SCOPE} .th-filter-row {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
}
${TOPIC_SCOPE} .th-filter-row::-webkit-scrollbar { display: none; }
${TOPIC_SCOPE} .th-chip {
  flex: 0 0 auto;
  border: 1px solid #E2E8E6;
  background: #FFFFFF;
  color: #4B5B56;
  font-size: 11.5px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: all .15s;
}
${TOPIC_SCOPE} .th-chip.active {
  background: #0E5C42;
  border-color: #0E5C42;
  color: #FFFFFF;
  box-shadow: 0 3px 10px rgba(14, 92, 66, 0.22);
}

${TOPIC_SCOPE} .th-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
${TOPIC_SCOPE} .th-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 11px;
  box-shadow: 0 4px 14px rgba(16, 24, 22, 0.045);
  display: flex;
  gap: 11px;
  align-items: stretch;
  cursor: pointer;
  border: 1px solid rgba(15, 23, 42, 0.03);
}
${TOPIC_SCOPE} .th-card:active {
  transform: scale(0.992);
}
${TOPIC_SCOPE} .th-cover-wrap {
  width: 92px;
  height: 78px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  position: relative;
  background: #E8F5EF;
}
${TOPIC_SCOPE} .th-cover-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
${TOPIC_SCOPE} .th-cover-tag {
  position: absolute;
  left: 5px;
  top: 5px;
  max-width: calc(100% - 10px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.62);
  backdrop-filter: blur(4px);
  color: #ECFDF5;
  font-size: 9.5px;
  font-weight: 700;
}
${TOPIC_SCOPE} .th-card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
}
${TOPIC_SCOPE} .th-card-title {
  font-size: 14px;
  font-weight: 800;
  color: #101816;
  line-height: 1.32;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${TOPIC_SCOPE} .th-card-desc {
  font-size: 11.5px;
  color: #6B7280;
  line-height: 1.42;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
${TOPIC_SCOPE} .th-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 2px;
}
${TOPIC_SCOPE} .th-card-meta {
  font-size: 10.5px;
  color: #8A9691;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
${TOPIC_SCOPE} .th-follow-btn {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #10B981;
  background: #ECFDF5;
  color: #047857;
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
${TOPIC_SCOPE} .th-follow-btn.is-on {
  border-color: #D1D5DB;
  background: #F3F4F6;
  color: #4B5563;
}
${TOPIC_SCOPE} .th-empty {
  text-align: center;
  padding: 28px 14px;
  background: #FFFFFF;
  border-radius: 16px;
  color: #8A9691;
  font-size: 12.5px;
}
${TOPIC_SCOPE} .th-create-btn {
  width: 100%;
  height: 44px;
  border-radius: 14px;
  border: 1.5px dashed #34D399;
  background: #ECFDF5;
  color: #065F46;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
`;

/* ------------------------------------------------------------------ */
/* 2. weekly-report：专属周报页                                        */
/* ------------------------------------------------------------------ */

const WR_SCOPE = '.page-canvas[data-page="weekly-report"]';

const WEEKLY_REPORT_CSS = `
${SHARED_NAV_TOP_CSS(WR_SCOPE)}
${WR_SCOPE} .nav-pill.is-off {
  color: #6B7280;
  background: rgba(255, 255, 255, 0.78);
}
${WR_SCOPE} .wr-hero {
  border-radius: 20px;
  padding: 15px;
  background: linear-gradient(140deg, #0B4635 0%, #0E5B42 56%, #117352 100%);
  box-shadow: 0 12px 26px rgba(6, 61, 44, 0.24);
  color: #FFFFFF;
  display: flex;
  flex-direction: column;
  gap: 11px;
  position: relative;
  overflow: hidden;
}
${WR_SCOPE} .wr-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    -32deg,
    rgba(255, 255, 255, 0.03) 0px,
    rgba(255, 255, 255, 0.03) 1px,
    transparent 1px,
    transparent 14px
  );
  mask-image: linear-gradient(120deg, transparent 25%, #000 100%);
  -webkit-mask-image: linear-gradient(120deg, transparent 25%, #000 100%);
  pointer-events: none;
}
${WR_SCOPE} .wr-hero::after {
  content: "";
  position: absolute;
  right: -28px;
  bottom: -28px;
  width: 148px;
  height: 148px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(110, 231, 183, 0.22) 0%, transparent 72%);
  pointer-events: none;
}
${WR_SCOPE} .wr-hero-wm {
  position: absolute;
  right: 14px;
  top: 6px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 34px;
  font-weight: 900;
  letter-spacing: -1px;
  color: rgba(255, 255, 255, 0.065);
  pointer-events: none;
  user-select: none;
}
${WR_SCOPE} .wr-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  z-index: 1;
}
${WR_SCOPE} .wr-issue-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(110, 231, 183, 0.18);
  border: 1px solid rgba(167, 243, 208, 0.3);
  color: #86EFAC;
  font-size: 10.5px;
  font-weight: 800;
}
${WR_SCOPE} .wr-date {
  font-size: 11px;
  font-weight: 600;
  color: rgba(220, 252, 231, 0.85);
}
${WR_SCOPE} .wr-hero-mid {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  position: relative;
  z-index: 1;
}
${WR_SCOPE} .wr-hero-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
${WR_SCOPE} .wr-hero-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 900;
  line-height: 1.35;
  color: #FFFFFF;
}
${WR_SCOPE} .wr-hero-bullets {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
${WR_SCOPE} .wr-hero-bullets li {
  position: relative;
  padding-left: 11px;
  font-size: 11px;
  line-height: 1.48;
  color: rgba(236, 253, 245, 0.88);
}
${WR_SCOPE} .wr-hero-bullets li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 6px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #4ADE80;
}
${WR_SCOPE} .wr-mag-cover {
  width: 78px;
  height: 100px;
  border-radius: 10px;
  flex-shrink: 0;
  overflow: hidden;
  position: relative;
  border: 1.5px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 8px 18px rgba(4, 38, 28, 0.42);
  background: #073829;
}
${WR_SCOPE} .wr-mag-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
${WR_SCOPE} .wr-mag-badge {
  position: absolute;
  right: 5px;
  bottom: 5px;
  padding: 2px 5px;
  border-radius: 5px;
  background: rgba(6, 46, 35, 0.82);
  color: #D1FAE5;
  font-size: 9.5px;
  font-weight: 700;
}
${WR_SCOPE} .wr-hero-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
  position: relative;
  z-index: 1;
}
${WR_SCOPE} .wr-btn-light {
  height: 36px;
  border: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.95);
  color: #065F46;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
${WR_SCOPE} .wr-btn-ghost {
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(167, 243, 208, 0.42);
  background: rgba(255, 255, 255, 0.12);
  color: #ECFDF5;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
${WR_SCOPE} .wr-btn-ghost.is-cached {
  background: rgba(52, 211, 153, 0.24);
  border-color: #6EE7B7;
  color: #FFFFFF;
}
${WR_SCOPE} .wr-hero-expand {
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  padding-top: 11px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  position: relative;
  z-index: 1;
}
${WR_SCOPE} .wr-hero-expand[hidden] { display: none; }
${WR_SCOPE} .wr-hl-card {
  background: rgba(255, 255, 255, 0.11);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 11px;
  padding: 9px 10px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #F0FDF4;
}
${WR_SCOPE} .wr-rel-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
${WR_SCOPE} .wr-rel-chip {
  padding: 5px 10px;
  border-radius: 999px;
  border: 0;
  background: rgba(255, 255, 255, 0.92);
  color: #065F46;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

${WR_SCOPE} .wr-filter-row {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
}
${WR_SCOPE} .wr-filter-row::-webkit-scrollbar { display: none; }
${WR_SCOPE} .wr-chip {
  flex: 0 0 auto;
  border: 1px solid #E2E8E6;
  background: #FFFFFF;
  color: #4B5B56;
  font-size: 11.5px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}
${WR_SCOPE} .wr-chip.active {
  background: #0E5C42;
  border-color: #0E5C42;
  color: #FFFFFF;
}

${WR_SCOPE} .wr-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
${WR_SCOPE} .wr-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 12px;
  box-shadow: 0 4px 14px rgba(16, 24, 22, 0.045);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
${WR_SCOPE} .wr-card-main {
  display: flex;
  gap: 11px;
  align-items: stretch;
}
${WR_SCOPE} .wr-cover-sm {
  width: 64px;
  height: 82px;
  border-radius: 9px;
  overflow: hidden;
  flex-shrink: 0;
  position: relative;
  background: #E8F5EF;
}
${WR_SCOPE} .wr-cover-sm img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
${WR_SCOPE} .wr-vol-tag {
  position: absolute;
  left: 4px;
  top: 4px;
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(6, 78, 59, 0.85);
  color: #ECFDF5;
  font-size: 9px;
  font-weight: 800;
}
${WR_SCOPE} .wr-card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
}
${WR_SCOPE} .wr-card-meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
${WR_SCOPE} .wr-tag {
  padding: 2px 7px;
  border-radius: 6px;
  background: #ECFDF5;
  color: #047857;
  font-size: 10px;
  font-weight: 700;
}
${WR_SCOPE} .wr-pub-date {
  font-size: 10.5px;
  color: #8A9691;
  font-weight: 600;
}
${WR_SCOPE} .wr-card-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #101816;
  line-height: 1.38;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
${WR_SCOPE} .wr-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
${WR_SCOPE} .wr-len {
  font-size: 10px;
  color: #9CA3AF;
  white-space: nowrap;
}
${WR_SCOPE} .wr-card-btns {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}
${WR_SCOPE} .wr-sm-btn {
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid #E5E7EB;
  background: #F9FAFB;
  color: #374151;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
${WR_SCOPE} .wr-sm-btn.is-on {
  border-color: #10B981;
  background: #ECFDF5;
  color: #047857;
}
${WR_SCOPE} .wr-card-detail {
  border-top: 1px dashed #E5ECE9;
  padding-top: 9px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
${WR_SCOPE} .wr-detail-item {
  font-size: 11.5px;
  line-height: 1.48;
  color: #374151;
  background: #F7FAF8;
  padding: 8px 10px;
  border-radius: 10px;
}
${WR_SCOPE} .wr-detail-rel {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
${WR_SCOPE} .wr-detail-link {
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid #A7F3D0;
  background: #ECFDF5;
  color: #065F46;
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
}
`;

/* ------------------------------------------------------------------ */
/* 3. report-quota：研报额度明细页                                      */
/* ------------------------------------------------------------------ */

const RQ_SCOPE = '.page-canvas[data-page="report-quota"]';

const REPORT_QUOTA_CSS = `
${SHARED_NAV_TOP_CSS(RQ_SCOPE)}
${RQ_SCOPE} .rq-hero {
  border-radius: 20px;
  padding: 15px 15px 13px;
  background: linear-gradient(138deg, #0B4635 0%, #0F5E44 58%, #107652 100%);
  box-shadow: 0 12px 26px rgba(6, 61, 44, 0.25);
  color: #FFFFFF;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
  overflow: hidden;
}
${RQ_SCOPE} .rq-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 16px 16px;
  mask-image: radial-gradient(circle at 88% 20%, #000 0%, transparent 64%);
  -webkit-mask-image: radial-gradient(circle at 88% 20%, #000 0%, transparent 64%);
  pointer-events: none;
}
${RQ_SCOPE} .rq-hero::after {
  content: "";
  position: absolute;
  right: -30px;
  top: -30px;
  width: 148px;
  height: 148px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(110, 231, 183, 0.22) 0%, transparent 70%);
  pointer-events: none;
}
${RQ_SCOPE} .rq-hero-top {
  display: flex;
  align-items: center;
  gap: 15px;
  position: relative;
  z-index: 1;
}
${RQ_SCOPE} .rq-ring-wrap {
  width: 96px;
  height: 96px;
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
${RQ_SCOPE} .rq-ring-svg {
  width: 96px;
  height: 96px;
  transform: rotate(-90deg);
}
${RQ_SCOPE} .rq-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
${RQ_SCOPE} .rq-ring-num {
  font-size: 24px;
  font-weight: 900;
  line-height: 1.05;
  color: #FFFFFF;
}
${RQ_SCOPE} .rq-ring-lbl {
  margin-top: 2px;
  font-size: 9.5px;
  font-weight: 600;
  color: #B8F5D6;
}
${RQ_SCOPE} .rq-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
${RQ_SCOPE} .rq-hero-title {
  font-size: 16px;
  font-weight: 900;
  color: #FFFFFF;
}
${RQ_SCOPE} .rq-stat-pair {
  display: flex;
  gap: 16px;
}
${RQ_SCOPE} .rq-stat-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
${RQ_SCOPE} .rq-stat-val {
  font-size: 14px;
  font-weight: 800;
  color: #6EE7B7;
}
${RQ_SCOPE} .rq-stat-val.is-out {
  color: #FDE68A;
}
${RQ_SCOPE} .rq-stat-lbl {
  font-size: 10px;
  color: rgba(236, 253, 245, 0.72);
}
${RQ_SCOPE} .rq-hero-note {
  font-size: 10.5px;
  color: rgba(209, 250, 229, 0.8);
}
${RQ_SCOPE} .rq-pro-bar {
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  padding-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  position: relative;
  z-index: 1;
}
${RQ_SCOPE} .rq-pro-txt {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.35;
  color: #ECFDF5;
  flex: 1;
  min-width: 0;
}
${RQ_SCOPE} .rq-pro-go {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  color: #065F46;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
}

${RQ_SCOPE} .rq-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 4px 14px rgba(16, 24, 22, 0.045);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
${RQ_SCOPE} .rq-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
${RQ_SCOPE} .rq-card-title {
  font-size: 14px;
  font-weight: 800;
  color: #101816;
}
${RQ_SCOPE} .rq-card-sub {
  font-size: 11px;
  color: #6B7280;
}
${RQ_SCOPE} .rq-redeem-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
${RQ_SCOPE} .rq-input {
  flex: 1;
  min-width: 0;
  height: 38px;
  padding: 0 12px;
  border-radius: 11px;
  border: 1.2px solid #D1DDD8;
  background: #F8FAF9;
  font-size: 13px;
  color: #111827;
  outline: none;
}
${RQ_SCOPE} .rq-input:focus {
  border-color: #10B981;
  background: #FFFFFF;
}
${RQ_SCOPE} .rq-redeem-btn {
  height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 11px;
  background: linear-gradient(135deg, #109E6B 0%, #0C6B49 100%);
  color: #FFFFFF;
  font-size: 12.5px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(12, 107, 73, 0.22);
}
${RQ_SCOPE} .rq-demo-codes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
${RQ_SCOPE} .rq-code-pill {
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px dashed #A7F3D0;
  background: #F2FBF7;
  color: #047857;
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
}

${RQ_SCOPE} .rq-task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
${RQ_SCOPE} .rq-task-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 11px;
  border-radius: 12px;
  background: #F7FAF8;
}
${RQ_SCOPE} .rq-task-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}
${RQ_SCOPE} .rq-task-ico {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #E4F7EE;
  color: #0B6B49;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
${RQ_SCOPE} .rq-task-info {
  min-width: 0;
}
${RQ_SCOPE} .rq-task-name {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
}
${RQ_SCOPE} .rq-task-desc {
  margin-top: 2px;
  font-size: 11px;
  color: #6B7280;
}
${RQ_SCOPE} .rq-task-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 999px;
  border: 0;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
}
${RQ_SCOPE} .rq-task-btn.go {
  background: #0E5C42;
  color: #FFFFFF;
}
${RQ_SCOPE} .rq-task-btn.done {
  background: #E5E7EB;
  color: #6B7280;
}

${RQ_SCOPE} .rq-log-tabs {
  display: flex;
  gap: 6px;
}
${RQ_SCOPE} .rq-log-tab {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #E5E7EB;
  background: #FFFFFF;
  color: #6B7280;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
${RQ_SCOPE} .rq-log-tab.active {
  background: #ECFDF5;
  border-color: #10B981;
  color: #047857;
}
${RQ_SCOPE} .rq-log-list {
  display: flex;
  flex-direction: column;
}
${RQ_SCOPE} .rq-log-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #F1F5F9;
}
${RQ_SCOPE} .rq-log-row:last-child {
  border-bottom: 0;
  padding-bottom: 2px;
}
${RQ_SCOPE} .rq-log-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #111827;
  line-height: 1.38;
}
${RQ_SCOPE} .rq-log-time {
  margin-top: 2px;
  font-size: 10.5px;
  color: #9CA3AF;
}
${RQ_SCOPE} .rq-log-delta {
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
}
${RQ_SCOPE} .rq-log-delta.plus { color: #059669; }
${RQ_SCOPE} .rq-log-delta.minus { color: #D97706; }
`;

export const ROUND2_PAGE_TEMPLATES = {
  'topic-hub': {
    id: 'topic-hub',
    title: '深度专题',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: TOPIC_HUB_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" data-th-back aria-label="返回">${BACK_SVG}</div>
            <span class="nav-title">深度专题</span>
          </div>
          <span class="nav-pill" id="thCountPill">共 6 个专题</span>
        </div>
      </div>

      <div class="content">
        <section class="th-hero" id="thHeroCard"></section>
        <div class="th-filter-row" id="thFilterRow"></div>
        <div class="th-list" id="thList"></div>
        <button type="button" class="th-create-btn" id="thCreateBtn">+ 新建自定义深度专题</button>
      </div>
    `
  },

  'weekly-report': {
    id: 'weekly-report',
    title: '专属周报',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: WEEKLY_REPORT_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" data-wr-back aria-label="返回">${BACK_SVG}</div>
            <span class="nav-title">专属周报</span>
          </div>
          <button type="button" class="nav-pill" id="wrSubBtn">✓ 周五自动发</button>
        </div>
      </div>

      <div class="content">
        <section class="wr-hero" id="wrHero"></section>
        <div class="wr-filter-row" id="wrFilterRow"></div>
        <div class="wr-list" id="wrList"></div>
      </div>
    `
  },

  'report-quota': {
    id: 'report-quota',
    title: '研报额度',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: REPORT_QUOTA_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" data-rq-back aria-label="返回">${BACK_SVG}</div>
            <span class="nav-title">研报额度</span>
          </div>
          <button type="button" class="nav-pill" id="rqGoPerks">权益中心 ›</button>
        </div>
      </div>

      <div class="content">
        <section class="rq-hero" id="rqHero">
          <div class="rq-hero-top">
            <div class="rq-ring-wrap">
              <svg class="rq-ring-svg" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="45" fill="none" stroke="rgba(167,243,208,0.22)" stroke-width="1.4" stroke-dasharray="2 7.4" />
                <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="8" />
                <circle id="rqRingArc" cx="48" cy="48" r="40" fill="none" stroke="#5EEAD4" stroke-width="8" stroke-linecap="round" stroke-dasharray="251.33" stroke-dashoffset="35.9" />
              </svg>
              <div class="rq-ring-center">
                <span class="rq-ring-num" id="rqRingNum">6</span>
                <span class="rq-ring-lbl" id="rqRingLbl">可用份数</span>
              </div>
            </div>
            <div class="rq-hero-info">
              <div class="rq-hero-title" id="rqHeroTitle">本月研报解锁额度</div>
              <div class="rq-stat-pair">
                <div class="rq-stat-item">
                  <span class="rq-stat-val" id="rqTotalIn">+7 份</span>
                  <span class="rq-stat-lbl">累计获取</span>
                </div>
                <div class="rq-stat-item">
                  <span class="rq-stat-val is-out" id="rqTotalOut">-1 份</span>
                  <span class="rq-stat-lbl">已解锁消耗</span>
                </div>
              </div>
              <div class="rq-hero-note">额度永久有效 · 打卡、实名、问卷可叠加</div>
            </div>
          </div>
          <div class="rq-pro-bar" id="rqProBar">
            <span class="rq-pro-txt" id="rqProTxt">升级 Pro 享无限研报解锁与深度附表</span>
            <span class="rq-pro-go" id="rqProGo">查看特权 ›</span>
          </div>
        </section>

        <section class="rq-card" id="rqRedeemCard">
          <div class="rq-card-head">
            <span class="rq-card-title">兑换码领额度</span>
            <span class="rq-card-sub">支持研究团队口令</span>
          </div>
          <div class="rq-redeem-row">
            <input type="text" class="rq-input" id="rqCodeInput" placeholder="输入兑换码，如 GUDA2026" maxlength="24" />
            <button type="button" class="rq-redeem-btn" id="rqRedeemBtn">立即兑换</button>
          </div>
          <div class="rq-demo-codes">
            <button type="button" class="rq-code-pill" data-rq-fill="GUDA2026">GUDA2026 · +3份额度</button>
            <button type="button" class="rq-code-pill" data-rq-fill="GUDAPRO">GUDAPRO · 7天Pro体验</button>
          </div>
        </section>

        <section class="rq-card" id="rqTasksCard">
          <div class="rq-card-head">
            <span class="rq-card-title">赚取更多额度</span>
            <span class="rq-card-sub">到账即时可用</span>
          </div>
          <div class="rq-task-list" id="rqTaskList"></div>
        </section>

        <section class="rq-card" id="rqLogsCard">
          <div class="rq-card-head">
            <span class="rq-card-title">额度收支明细</span>
            <div class="rq-log-tabs" id="rqLogFilter">
              <button type="button" class="rq-log-tab active" data-rq-tab="all">全部</button>
              <button type="button" class="rq-log-tab" data-rq-tab="reward">获取</button>
              <button type="button" class="rq-log-tab" data-rq-tab="spend">消耗</button>
            </div>
          </div>
          <div class="rq-log-list" id="rqLogList"></div>
        </section>
      </div>
    `
  }
};
