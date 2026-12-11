/**
 * 个人中心 5 个高定独立二级页面模板：
 * 1. realname-auth：正规身份证/证件实名认证页
 * 2. survey-feedback：4 部分详细产品体验调研问卷页
 * 3. my-perks：高定流光权益中心页（黑金/薄荷实体主卡 + 2×3 特权矩阵 + 任务联动 + 流水明细）
 * 4. my-notes：我的研报批注笔记独立页（页内新增 + 筛选 + 复制/删除 + 回原文）
 * 5. about-guda：关于咕哒情报独立页（新版小鸽子图标 + 版本特性 + 协议 + 数据重置）
 */

const SHARED_SUBPAGE_CSS = (scope) => `
${scope} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #F5F7F6;
  color: #111827;
  width: 100%;
  min-height: 100%;
  height: auto !important;
  max-height: none !important;
  overflow-x: clip !important;
  overflow-y: visible !important;
  padding-bottom: calc(var(--safe-bottom, 0px) + 32px);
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
  background: rgba(255, 255, 255, 0.88);
  color: #059669;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(6, 78, 59, 0.06);
}
${scope} .content {
  padding: 6px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
${scope} .card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.045);
  display: flex;
  flex-direction: column;
  gap: 11px;
}
${scope} .sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
${scope} .sec-title {
  font-size: 14px;
  font-weight: 800;
  color: #111827;
}
${scope} .sec-sub {
  font-size: 11px;
  color: #6B7280;
}
${scope} .primary-cta {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, #22DA70 0%, #11C75D 100%);
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 8px 18px rgba(17, 199, 93, 0.24);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
${scope} .secondary-cta {
  width: 100%;
  height: 40px;
  border: 1px solid #E5E7EB;
  border-radius: 999px;
  background: #F8FAFC;
  color: #374151;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
${scope} .field-lbl {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
  color: #1F2937;
  margin-bottom: 5px;
}
${scope} .field-input,
${scope} .field-select,
${scope} .field-textarea {
  width: 100%;
  border: 1.5px solid #E5EAE7;
  border-radius: 12px;
  background: #F9FBFA;
  padding: 10px 12px;
  font-size: 13px;
  color: #111827;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.16s ease, background 0.16s ease;
}
${scope} .field-input:focus,
${scope} .field-select:focus,
${scope} .field-textarea:focus {
  border-color: #11C75D;
  background: #FFFFFF;
}
${scope} .field-textarea {
  min-height: 88px;
  resize: vertical;
  line-height: 1.55;
}
${scope} .is-hidden {
  display: none !important;
}
`;

/* ------------------------------------------------------------------ */
/* 1. 实名认证独立页 CSS                                                */
/* ------------------------------------------------------------------ */
const REALNAME_AUTH_CSS = `
${SHARED_SUBPAGE_CSS('.page-canvas[data-page="realname-auth"]')}
.page-canvas[data-page="realname-auth"] .content {
  gap: 9px;
}
.page-canvas[data-page="realname-auth"] .card {
  padding: 12px;
  gap: 8px;
}
.page-canvas[data-page="realname-auth"] .rn-trust-card {
  background: linear-gradient(135deg, #ECFDF5 0%, #FFFFFF 100%);
  border: 1px solid #BBF7D0;
  border-radius: 16px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.page-canvas[data-page="realname-auth"] .rn-trust-top {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.page-canvas[data-page="realname-auth"] .rn-shield {
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: linear-gradient(135deg, #22DA70 0%, #0EA55C 100%);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 10px rgba(17, 199, 93, 0.22);
}
.page-canvas[data-page="realname-auth"] .rn-trust-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #064E3B;
}
.page-canvas[data-page="realname-auth"] .rn-trust-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: #4B5563;
  margin-top: 2px;
}
.page-canvas[data-page="realname-auth"] .rn-perk-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.page-canvas[data-page="realname-auth"] .rn-perk-tag {
  padding: 3px 9px;
  border-radius: 999px;
  background: #FFFFFF;
  border: 1px solid #D1FAE5;
  color: #059669;
  font-size: 10.5px;
  font-weight: 700;
}
.page-canvas[data-page="realname-auth"] .rn-demo-btn {
  border: 1px solid #A7F3D0;
  background: #ECFDF5;
  color: #059669;
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
}
.page-canvas[data-page="realname-auth"] .rn-type-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.page-canvas[data-page="realname-auth"] .rn-type-btn {
  padding: 8px 4px;
  border-radius: 10px;
  border: 1.5px solid #E5E7EB;
  background: #F9FAFB;
  color: #4B5563;
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.page-canvas[data-page="realname-auth"] .rn-type-btn.active {
  border-color: #11C75D;
  background: #ECFDF5;
  color: #059669;
}
.page-canvas[data-page="realname-auth"] .rn-hint {
  font-size: 11px;
  color: #6B7280;
  margin-top: 4px;
  min-height: 15px;
}
.page-canvas[data-page="realname-auth"] .rn-hint.is-err {
  color: #DC2626;
  font-weight: 600;
}
.page-canvas[data-page="realname-auth"] .rn-hint.is-ok {
  color: #059669;
  font-weight: 600;
}
.page-canvas[data-page="realname-auth"] .rn-upload-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.page-canvas[data-page="realname-auth"] .rn-upload-box {
  border: 1.5px dashed #CBD5E1;
  border-radius: 14px;
  background: #F8FAFC;
  padding: 9px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  text-align: center;
  transition: all 0.16s ease;
}
.page-canvas[data-page="realname-auth"] .rn-upload-box.is-uploaded {
  border-style: solid;
  border-color: #11C75D;
  background: #ECFDF5;
}
.page-canvas[data-page="realname-auth"] .rn-upload-title {
  font-size: 12px;
  font-weight: 700;
  color: #1F2937;
}
.page-canvas[data-page="realname-auth"] .rn-upload-sub {
  font-size: 10.5px;
  color: #6B7280;
}
.page-canvas[data-page="realname-auth"] .rn-upload-box.is-uploaded .rn-upload-sub {
  color: #059669;
  font-weight: 700;
}
.page-canvas[data-page="realname-auth"] .rn-agree-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 4px 2px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #4B5563;
  cursor: pointer;
}
.page-canvas[data-page="realname-auth"] .rn-agree-box {
  width: 17px;
  height: 17px;
  border-radius: 5px;
  border: 1.5px solid #9CA3AF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: #FFFFFF;
  flex-shrink: 0;
  margin-top: 1px;
}
.page-canvas[data-page="realname-auth"] .rn-agree-box.checked {
  background: #11C75D;
  border-color: #11C75D;
}
.page-canvas[data-page="realname-auth"] .rn-agree-link {
  color: #059669;
  font-weight: 700;
}
.page-canvas[data-page="realname-auth"] .rn-cert-card {
  border-radius: 18px;
  padding: 18px 16px;
  background: linear-gradient(135deg, #0D2920 0%, #124031 58%, #092018 100%);
  color: #FFFFFF;
  box-shadow: 0 10px 24px rgba(6, 78, 59, 0.22);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.page-canvas[data-page="realname-auth"] .rn-cert-glow {
  position: absolute;
  top: -36px;
  right: -36px;
  width: 130px;
  height: 130px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(52, 211, 153, 0.34), transparent 70%);
  pointer-events: none;
}
.page-canvas[data-page="realname-auth"] .rn-cert-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.page-canvas[data-page="realname-auth"] .rn-cert-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(17, 199, 93, 0.22);
  border: 1px solid rgba(110, 231, 183, 0.45);
  color: #6EE7B7;
  font-size: 11px;
  font-weight: 800;
}
.page-canvas[data-page="realname-auth"] .rn-cert-no {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.65);
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.page-canvas[data-page="realname-auth"] .rn-cert-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 12px;
}
.page-canvas[data-page="realname-auth"] .rn-cert-lbl {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.65);
}
.page-canvas[data-page="realname-auth"] .rn-cert-val {
  font-size: 13.5px;
  font-weight: 800;
  color: #FFFFFF;
  margin-top: 2px;
  word-break: break-all;
}
.page-canvas[data-page="realname-auth"] .rn-perk-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.page-canvas[data-page="realname-auth"] .rn-perk-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 11px;
  border-radius: 12px;
  background: #F6FAF8;
  font-size: 12px;
}
`;

/* ------------------------------------------------------------------ */
/* 2. 4 部分产品体验调研问卷独立页 CSS                                  */
/* ------------------------------------------------------------------ */
const SURVEY_FEEDBACK_CSS = `
${SHARED_SUBPAGE_CSS('.page-canvas[data-page="survey-feedback"]')}
.page-canvas[data-page="survey-feedback"] .sv-hero {
  background: linear-gradient(135deg, #ECFDF5 0%, #FFFFFF 100%);
  border: 1px solid #D1FAE5;
  border-radius: 16px;
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.page-canvas[data-page="survey-feedback"] .sv-hero-title {
  font-size: 15px;
  font-weight: 800;
  color: #064E3B;
}
.page-canvas[data-page="survey-feedback"] .sv-hero-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11px;
  color: #4B5563;
}
.page-canvas[data-page="survey-feedback"] .sv-reward-chip {
  padding: 2.5px 8px;
  border-radius: 999px;
  background: #DCFCE7;
  color: #059669;
  font-weight: 800;
}
.page-canvas[data-page="survey-feedback"] .sv-bar-track {
  height: 7px;
  border-radius: 999px;
  background: #E5E7EB;
  overflow: hidden;
}
.page-canvas[data-page="survey-feedback"] .sv-bar-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #22DA70 0%, #10B981 100%);
  transition: width 0.25s ease;
}
.page-canvas[data-page="survey-feedback"] .sv-part-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #F1F5F3;
}
.page-canvas[data-page="survey-feedback"] .sv-part-num {
  padding: 2.5px 8px;
  border-radius: 999px;
  background: #064E3B;
  color: #FFFFFF;
  font-size: 10.5px;
  font-weight: 800;
  white-space: nowrap;
}
.page-canvas[data-page="survey-feedback"] .sv-part-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
}
.page-canvas[data-page="survey-feedback"] .sv-q-block {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.page-canvas[data-page="survey-feedback"] .sv-q-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #1F2937;
  line-height: 1.45;
}
.page-canvas[data-page="survey-feedback"] .sv-req {
  color: #10B981;
  font-weight: 800;
  margin-left: 3px;
}
.page-canvas[data-page="survey-feedback"] .sv-opt-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.page-canvas[data-page="survey-feedback"] .sv-opt-btn {
  padding: 7px 11px;
  border-radius: 10px;
  border: 1.5px solid #E5E7EB;
  background: #F9FAFB;
  color: #374151;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: all 0.14s ease;
}
.page-canvas[data-page="survey-feedback"] .sv-opt-btn.active {
  border-color: #11C75D;
  background: #ECFDF5;
  color: #059669;
  font-weight: 700;
}
.page-canvas[data-page="survey-feedback"] .sv-rate-row {
  padding: 9px 10px;
  border-radius: 12px;
  background: #F8FAFC;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.page-canvas[data-page="survey-feedback"] .sv-rate-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #1F2937;
}
.page-canvas[data-page="survey-feedback"] .sv-rate-label {
  font-size: 11px;
  font-weight: 700;
  color: #059669;
}
.page-canvas[data-page="survey-feedback"] .sv-stars {
  display: flex;
  align-items: center;
  gap: 6px;
}
.page-canvas[data-page="survey-feedback"] .sv-star-btn {
  border: 0;
  background: transparent;
  padding: 2px;
  cursor: pointer;
  color: #D1D5DB;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.page-canvas[data-page="survey-feedback"] .sv-star-btn.active {
  color: #F59E0B;
}
.page-canvas[data-page="survey-feedback"] .sv-count-line {
  text-align: right;
  font-size: 11px;
  color: #9CA3AF;
  margin-top: -4px;
}
.page-canvas[data-page="survey-feedback"] .sv-receipt-hero {
  background: linear-gradient(135deg, #ECFDF5 0%, #FFFFFF 100%);
  border: 1px solid #BBF7D0;
  border-radius: 18px;
  padding: 20px 16px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.page-canvas[data-page="survey-feedback"] .sv-ok-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #22DA70 0%, #11C75D 100%);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 18px rgba(17, 199, 93, 0.25);
}
.page-canvas[data-page="survey-feedback"] .sv-summary-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #F8FAFC;
  font-size: 12px;
}
.page-canvas[data-page="survey-feedback"] .sv-summary-row span {
  color: #6B7280;
  white-space: nowrap;
}
.page-canvas[data-page="survey-feedback"] .sv-summary-row strong {
  color: #111827;
  text-align: right;
  word-break: break-word;
}
`;

/* ------------------------------------------------------------------ */
/* 3. 高定「我的权益中心」独立页 CSS                                      */
/* ------------------------------------------------------------------ */
const MY_PERKS_CSS = `
${SHARED_SUBPAGE_CSS('.page-canvas[data-page="my-perks"]')}
.page-canvas[data-page="my-perks"] .pk-hero-card {
  border-radius: 20px;
  padding: 18px 16px;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 12px 26px rgba(6, 78, 59, 0.16);
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-pro {
  background: linear-gradient(135deg, #0D201A 0%, #113529 55%, #071913 100%);
  color: #FFFFFF;
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-free {
  background: linear-gradient(135deg, #E2FCEF 0%, #B8F5D4 100%);
  color: #064E3B;
}
.page-canvas[data-page="my-perks"] .pk-glow {
  position: absolute;
  top: -38px;
  right: -30px;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(34, 218, 112, 0.34), transparent 68%);
  pointer-events: none;
}
.page-canvas[data-page="my-perks"] .pk-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: relative;
}
.page-canvas[data-page="my-perks"] .pk-tier-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.3px;
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-pro .pk-tier-pill {
  background: linear-gradient(135deg, #FDE68A 0%, #F59E0B 100%);
  color: #451A03;
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-free .pk-tier-pill {
  background: rgba(255, 255, 255, 0.85);
  color: #059669;
}
.page-canvas[data-page="my-perks"] .pk-card-no {
  font-size: 10.5px;
  font-family: ui-monospace, SFMono-Regular, monospace;
  opacity: 0.72;
}
.page-canvas[data-page="my-perks"] .pk-card-main {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  position: relative;
}
.page-canvas[data-page="my-perks"] .pk-card-main > div {
  min-width: 0;
  flex: 1;
}
.page-canvas[data-page="my-perks"] .pk-big-num {
  font-size: 27px;
  font-weight: 900;
  line-height: 1.15;
}
.page-canvas[data-page="my-perks"] .pk-big-sub {
  font-size: 11.5px;
  opacity: 0.82;
  margin-top: 4px;
}
.page-canvas[data-page="my-perks"] .pk-card-cta {
  padding: 8px 14px;
  border-radius: 999px;
  border: 0;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-pro .pk-card-cta {
  background: rgba(255, 255, 255, 0.16);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.page-canvas[data-page="my-perks"] .pk-hero-card.is-free .pk-card-cta {
  background: linear-gradient(135deg, #22DA70 0%, #0EA55C 100%);
  color: #FFFFFF;
  box-shadow: 0 6px 14px rgba(17, 199, 93, 0.26);
}
.page-canvas[data-page="my-perks"] .pk-kpi-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: #FFFFFF;
  border-radius: 16px;
  padding: 12px 10px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
  text-align: center;
}
.page-canvas[data-page="my-perks"] .pk-kpi-val {
  font-size: 16px;
  font-weight: 800;
  color: #059669;
}
.page-canvas[data-page="my-perks"] .pk-kpi-lbl {
  font-size: 10.5px;
  color: #6B7280;
  margin-top: 2px;
}
.page-canvas[data-page="my-perks"] .pk-matrix {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
}
.page-canvas[data-page="my-perks"] .pk-item-card {
  border-radius: 14px;
  padding: 11px;
  background: #F8FBFA;
  border: 1px solid #EAF2EE;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  text-align: left;
  transition: transform 0.14s ease;
}
.page-canvas[data-page="my-perks"] .pk-item-card:active {
  transform: scale(0.985);
}
.page-canvas[data-page="my-perks"] .pk-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.page-canvas[data-page="my-perks"] .pk-ico {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.page-canvas[data-page="my-perks"] .pk-badge {
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 9.5px;
  font-weight: 800;
}
.page-canvas[data-page="my-perks"] .pk-badge.is-on {
  background: #DCFCE7;
  color: #059669;
}
.page-canvas[data-page="my-perks"] .pk-badge.is-lock {
  background: #FEF3C7;
  color: #B45309;
}
.page-canvas[data-page="my-perks"] .pk-item-name {
  font-size: 12.5px;
  font-weight: 800;
  color: #111827;
}
.page-canvas[data-page="my-perks"] .pk-item-desc {
  font-size: 10.5px;
  color: #6B7280;
  line-height: 1.4;
}
.page-canvas[data-page="my-perks"] .pk-task-list,
.page-canvas[data-page="my-perks"] .pk-log-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.page-canvas[data-page="my-perks"] .pk-task-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 11px;
  border-radius: 12px;
  background: #F8FAFC;
}
.page-canvas[data-page="my-perks"] .pk-task-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #111827;
}
.page-canvas[data-page="my-perks"] .pk-task-sub {
  font-size: 11px;
  color: #059669;
  font-weight: 600;
  margin-top: 2px;
}
.page-canvas[data-page="my-perks"] .pk-task-btn {
  padding: 5px 11px;
  border-radius: 999px;
  border: 0;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
}
.page-canvas[data-page="my-perks"] .pk-task-btn.go {
  background: linear-gradient(135deg, #22DA70 0%, #11C75D 100%);
  color: #FFFFFF;
}
.page-canvas[data-page="my-perks"] .pk-task-btn.done {
  background: #E5E7EB;
  color: #6B7280;
}
.page-canvas[data-page="my-perks"] .pk-log-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 4px;
  border-bottom: 1px solid #F3F4F6;
}
.page-canvas[data-page="my-perks"] .pk-log-row:last-child {
  border-bottom: 0;
}
.page-canvas[data-page="my-perks"] .pk-log-title {
  font-size: 12px;
  font-weight: 600;
  color: #1F2937;
}
.page-canvas[data-page="my-perks"] .pk-log-time {
  font-size: 10.5px;
  color: #9CA3AF;
  margin-top: 2px;
}
.page-canvas[data-page="my-perks"] .pk-log-delta {
  font-size: 12.5px;
  font-weight: 800;
  white-space: nowrap;
}
.page-canvas[data-page="my-perks"] .pk-log-delta.plus { color: #059669; }
.page-canvas[data-page="my-perks"] .pk-log-delta.minus { color: #6B7280; }
`;

/* ------------------------------------------------------------------ */
/* 4. 我的研报批注笔记独立页 CSS                                        */
/* ------------------------------------------------------------------ */
const MY_NOTES_CSS = `
${SHARED_SUBPAGE_CSS('.page-canvas[data-page="my-notes"]')}
.page-canvas[data-page="my-notes"] .nt-stats {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 12px 10px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  text-align: center;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
}
.page-canvas[data-page="my-notes"] .nt-st-val {
  font-size: 16px;
  font-weight: 800;
  color: #111827;
}
.page-canvas[data-page="my-notes"] .nt-st-val.green { color: #059669; }
.page-canvas[data-page="my-notes"] .nt-st-lbl {
  font-size: 10.5px;
  color: #6B7280;
  margin-top: 2px;
}
.page-canvas[data-page="my-notes"] .nt-filter-row {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow-x: auto;
  padding: 2px 0;
}
.page-canvas[data-page="my-notes"] .nt-chip {
  padding: 5px 12px;
  border-radius: 999px;
  border: 0;
  background: #EAECEF;
  color: #4B5563;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.page-canvas[data-page="my-notes"] .nt-chip.active {
  background: linear-gradient(135deg, #22DA70 0%, #11C75D 100%);
  color: #FFFFFF;
  font-weight: 700;
}
.page-canvas[data-page="my-notes"] .nt-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.page-canvas[data-page="my-notes"] .nt-card {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 13px 14px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
  border-left: 3.5px solid #11C75D;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.page-canvas[data-page="my-notes"] .nt-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.page-canvas[data-page="my-notes"] .nt-rep-title {
  font-size: 12px;
  font-weight: 700;
  color: #059669;
  line-height: 1.4;
}
.page-canvas[data-page="my-notes"] .nt-cat-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: #ECFDF5;
  color: #059669;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
.page-canvas[data-page="my-notes"] .nt-quote {
  padding: 7px 10px;
  border-radius: 9px;
  background: #F4F7F5;
  font-size: 11.5px;
  color: #6B7280;
  line-height: 1.45;
}
.page-canvas[data-page="my-notes"] .nt-body {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  line-height: 1.55;
  white-space: pre-wrap;
}
.page-canvas[data-page="my-notes"] .nt-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: #9CA3AF;
  padding-top: 4px;
  border-top: 1px solid #F3F4F6;
}
.page-canvas[data-page="my-notes"] .nt-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-canvas[data-page="my-notes"] .nt-act-btn {
  border: 0;
  background: transparent;
  font-size: 11px;
  font-weight: 700;
  color: #4B5563;
  cursor: pointer;
  padding: 2px 4px;
}
.page-canvas[data-page="my-notes"] .nt-act-btn.go { color: #059669; }
.page-canvas[data-page="my-notes"] .nt-act-btn.del { color: #DC2626; }
.page-canvas[data-page="my-notes"] .nt-empty {
  background: #FFFFFF;
  border-radius: 16px;
  padding: 26px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.04);
}
.page-canvas[data-page="my-notes"] .nt-rep-picker {
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid #D9EFE2;
  background: #F6FBF8;
  display: flex;
  flex-direction: column;
  gap: 5px;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.12s ease;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker:active {
  transform: scale(0.99);
  border-color: #11C75D;
  background: #ECFDF5;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker-cat {
  padding: 2px 8px;
  border-radius: 999px;
  background: #E2F8EC;
  color: #059669;
  font-size: 10.5px;
  font-weight: 700;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker-change {
  font-size: 11px;
  font-weight: 700;
  color: #059669;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker-title {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.page-canvas[data-page="my-notes"] .nt-rep-picker-meta {
  font-size: 11px;
  color: #6B7280;
}
`;

/* ------------------------------------------------------------------ */
/* 5. 关于咕哒情报独立页 CSS                                            */
/* ------------------------------------------------------------------ */
const ABOUT_GUDA_CSS = `
${SHARED_SUBPAGE_CSS('.page-canvas[data-page="about-guda"]')}
.page-canvas[data-page="about-guda"] .ab-hero {
  background: linear-gradient(180deg, #FFFFFF 0%, #F7FCF9 100%);
  border-radius: 18px;
  padding: 22px 16px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 6px 18px rgba(17, 24, 39, 0.045);
}
.page-canvas[data-page="about-guda"] .ab-icon {
  width: 72px;
  height: 72px;
  border-radius: 20px;
  object-fit: cover;
  box-shadow: 0 8px 20px rgba(17, 199, 93, 0.2);
}
.page-canvas[data-page="about-guda"] .ab-name {
  font-size: 18px;
  font-weight: 900;
  color: #111827;
}
.page-canvas[data-page="about-guda"] .ab-slogan {
  font-size: 12px;
  color: #4B5563;
}
.page-canvas[data-page="about-guda"] .ab-ver-pill {
  padding: 4px 12px;
  border-radius: 999px;
  background: #ECFDF5;
  color: #059669;
  font-size: 11px;
  font-weight: 800;
}
.page-canvas[data-page="about-guda"] .ab-feat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.page-canvas[data-page="about-guda"] .ab-feat {
  padding: 11px;
  border-radius: 12px;
  background: #F8FBFA;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.page-canvas[data-page="about-guda"] .ab-feat strong {
  font-size: 12px;
  color: #064E3B;
}
.page-canvas[data-page="about-guda"] .ab-feat span {
  font-size: 11px;
  color: #6B7280;
  line-height: 1.45;
}
.page-canvas[data-page="about-guda"] .ab-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 4px;
  border-bottom: 1px solid #F3F4F6;
  font-size: 13px;
  color: #1F2937;
  cursor: pointer;
}
.page-canvas[data-page="about-guda"] .ab-row:last-child {
  border-bottom: 0;
}
.page-canvas[data-page="about-guda"] .ab-row-right {
  font-size: 12px;
  color: #6B7280;
  font-weight: 600;
}
.page-canvas[data-page="about-guda"] .ab-footer {
  text-align: center;
  font-size: 11px;
  color: #9CA3AF;
  padding: 4px 0 8px;
}
`;

export const PROFILE_SUB_PAGE_TEMPLATES = {
  'realname-auth': {
    id: 'realname-auth',
    title: '实名认证',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: REALNAME_AUTH_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">实名认证</span>
          </div>
          <span class="nav-pill">🔒 加密保护</span>
        </div>
      </div>

      <div class="content">
        <section class="rn-trust-card">
          <div class="rn-trust-top">
            <div class="rn-shield">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l7 3v5a9 9 0 0 1-7 9 9 9 0 0 1-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/>
              </svg>
            </div>
            <div>
              <div class="rn-trust-title">个人身份实名核验（本地加密演示）</div>
              <div class="rn-trust-desc">依据个人实名核验标准校验姓名与证件格式，仅在本机做脱敏摘要存储，绝不向外部服务器上传明文身份信息。</div>
            </div>
          </div>
          <div class="rn-perk-tags">
            <span class="rn-perk-tag">✓ 赠送 +1 研报额度</span>
            <span class="rn-perk-tag">✓ 风向标高权重标识</span>
            <span class="rn-perk-tag">✓ 自定义信源上限提升</span>
          </div>
        </section>

        <div id="authFormView" style="display:flex;flex-direction:column;gap:9px;">
          <section class="card">
            <div class="sec-head">
              <span class="sec-title">填写实名身份信息</span>
              <button type="button" class="rn-demo-btn" id="rnFillDemo">填入测试身份</button>
            </div>

            <div>
              <div class="field-lbl"><span>真实姓名</span><span class="sec-sub">与证件一致</span></div>
              <input class="field-input" id="rnName" maxlength="12" placeholder="请输入身份证件上的真实姓名" />
            </div>

            <div>
              <div class="field-lbl"><span>证件类型</span></div>
              <div class="rn-type-tabs" id="rnTypeGroup">
                <button type="button" class="rn-type-btn active" data-id-type="居民身份证">居民身份证</button>
                <button type="button" class="rn-type-btn" data-id-type="港澳台居住证">港澳台居住证</button>
                <button type="button" class="rn-type-btn" data-id-type="护照">护照</button>
              </div>
              <input type="hidden" id="rnIdType" value="居民身份证" />
            </div>

            <div>
              <div class="field-lbl"><span>证件号码</span><span class="sec-sub" id="rnIdModeTip">18 位身份证号</span></div>
              <input class="field-input" id="rnIdNum" maxlength="20" placeholder="请输入 18 位居民身份证号码" />
              <div class="rn-hint" id="rnIdHint">系统将校验出生年月与末尾校验位格式</div>
            </div>

            <div>
              <div class="field-lbl"><span>预留手机号</span><span class="sec-sub">11 位大陆号码</span></div>
              <input class="field-input" id="rnPhone" maxlength="11" inputmode="numeric" placeholder="请输入本人实名手机号" />
            </div>
          </section>

          <section class="card">
            <div class="sec-head">
              <span class="sec-title">证件正反面核验照（选填）</span>
              <span class="sec-sub">点击模拟上传</span>
            </div>
            <div class="rn-upload-grid">
              <button type="button" class="rn-upload-box" id="rnUploadFront">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 15.5c.8-1.4 2-2 3-2s2.2.6 3 2M14.5 10h4M14.5 13.5h3"/>
                </svg>
                <span class="rn-upload-title">人像面上传</span>
                <span class="rn-upload-sub" id="rnFrontTxt">点击拍摄 / 选图</span>
              </button>
              <button type="button" class="rn-upload-box" id="rnUploadBack">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="10.5" r="2.2"/><path d="M8 15.5h8"/>
                </svg>
                <span class="rn-upload-title">国徽面上传</span>
                <span class="rn-upload-sub" id="rnBackTxt">点击拍摄 / 选图</span>
              </button>
            </div>
          </section>

          <div class="rn-agree-row" id="rnAgreeRow">
            <span class="rn-agree-box" id="rnAgreeBox">✓</span>
            <span>我已阅读并同意 <span class="rn-agree-link" data-legal="privacy">《实名认证隐私协议》</span>，知晓本演示版仅做本地脱敏保存，不上传任何证件图片或证件原号。</span>
          </div>

          <button type="button" class="primary-cta" id="rnSubmitBtn">提交实名认证并领 +1 额度</button>
        </div>

        <div id="authDoneView" class="is-hidden" style="display:flex;flex-direction:column;gap:12px;">
          <section class="rn-cert-card">
            <div class="rn-cert-glow" aria-hidden="true"></div>
            <div class="rn-cert-head">
              <span class="rn-cert-badge">✓ 实名认证已通过</span>
              <span class="rn-cert-no" id="rnCertNo">CERT NO. --</span>
            </div>
            <div class="rn-cert-grid">
              <div><div class="rn-cert-lbl">认证姓名</div><div class="rn-cert-val" id="rnDoneName">--</div></div>
              <div><div class="rn-cert-lbl">证件类型</div><div class="rn-cert-val" id="rnDoneType">居民身份证</div></div>
              <div><div class="rn-cert-lbl">脱敏证件号</div><div class="rn-cert-val" id="rnDoneId">--</div></div>
              <div><div class="rn-cert-lbl">绑定手机</div><div class="rn-cert-val" id="rnDonePhone">--</div></div>
            </div>
            <div class="rn-cert-no" id="rnDoneTime">认证时间：--</div>
          </section>

          <section class="card">
            <div class="sec-head"><span class="sec-title">已解锁实名权益</span></div>
            <div class="rn-perk-list">
              <div class="rn-perk-row"><span>研报原件赠送额度</span><strong style="color:#059669;">已到账 (+1 份)</strong></div>
              <div class="rn-perk-row"><span>个人页实名徽章展示</span><strong style="color:#059669;">✓ 已生效</strong></div>
              <div class="rn-perk-row"><span>风向标核验可信权</span><strong style="color:#059669;">✓ 优先展示</strong></div>
            </div>
          </section>

          <button type="button" class="secondary-cta" id="rnResetBtn">解除实名认证（演示重测）</button>
        </div>
      </div>
    `
  },

  'survey-feedback': {
    id: 'survey-feedback',
    title: '体验调研问卷',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: SURVEY_FEEDBACK_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">用户体验调研问卷</span>
          </div>
          <span class="nav-pill" id="surveyProgressPill">完成 0/4 部分</span>
        </div>
      </div>

      <div class="content">
        <section class="sv-hero">
          <div class="sv-hero-title">咕哒情报 · 产品体验与内容深度调研</div>
          <div class="sv-hero-meta">
            <span>共 4 个部分 · 约需 2 分钟</span>
            <span class="sv-reward-chip" id="surveyRewardBadge">首次提交赠 +1 研报额度</span>
          </div>
          <div class="sv-bar-track"><div class="sv-bar-fill" id="surveyBarFill"></div></div>
        </section>

        <div id="surveyFormView" style="display:flex;flex-direction:column;gap:12px;">
          <!-- 第一部分 -->
          <section class="card" data-section="1">
            <div class="sv-part-head">
              <span class="sv-part-num">第一部分</span>
              <span class="sv-part-title">您的背景与使用场景</span>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">1. 您目前的职业 / 身份是？<span class="sv-req">*</span></div>
              <div class="sv-opt-grid" id="sq1Group">
                <button type="button" class="sv-opt-btn" data-val="产业/券商研究员">产业 / 券商研究员</button>
                <button type="button" class="sv-opt-btn" data-val="二级投资/基金经理">二级投资 / 基金经理</button>
                <button type="button" class="sv-opt-btn" data-val="科技/制造从业者">科技 / 制造从业者</button>
                <button type="button" class="sv-opt-btn" data-val="创业者/企业高管">创业者 / 企业高管</button>
                <button type="button" class="sv-opt-btn" data-val="在校学生/求职者">在校学生 / 求职者</button>
                <button type="button" class="sv-opt-btn" data-val="个人进阶读者">个人进阶读者</button>
              </div>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">2. 您平均每周打开咕哒情报的频次？<span class="sv-req">*</span></div>
              <div class="sv-opt-grid" id="sq2Group">
                <button type="button" class="sv-opt-btn" data-val="每天必看">每天必看</button>
                <button type="button" class="sv-opt-btn" data-val="每周 3-5 次">每周 3–5 次</button>
                <button type="button" class="sv-opt-btn" data-val="每周 1-2 次">每周 1–2 次</button>
                <button type="button" class="sv-opt-btn" data-val="偶尔刷到热点看">偶尔刷到热点看</button>
              </div>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">3. 您最常在哪些场景使用本产品？（多选）<span class="sv-req">*</span></div>
              <div class="sv-opt-grid" id="sq3Group">
                <button type="button" class="sv-opt-btn" data-val="早八通勤收听">早八通勤收听</button>
                <button type="button" class="sv-opt-btn" data-val="午休碎片快览">午休碎片快览</button>
                <button type="button" class="sv-opt-btn" data-val="晚间深度复盘">晚间深度复盘</button>
                <button type="button" class="sv-opt-btn" data-val="盘中/突发查证">盘中 / 突发查证</button>
                <button type="button" class="sv-opt-btn" data-val="周末专题整理">周末专题整理</button>
              </div>
            </div>
          </section>

          <!-- 第二部分 -->
          <section class="card" data-section="2">
            <div class="sv-part-head">
              <span class="sv-part-num">第二部分</span>
              <span class="sv-part-title">核心功能满意度评价（1–5 星）</span>
            </div>

            <div class="sv-rate-row" data-rate-key="morning">
              <div class="sv-rate-top"><span>早八速递内容浓缩与播报体验</span><span class="sv-rate-label">请点击评分</span></div>
              <div class="sv-stars"></div>
            </div>
            <div class="sv-rate-row" data-rate-key="vane">
              <div class="sv-rate-top"><span>咕哒风向标交叉核验可信度</span><span class="sv-rate-label">请点击评分</span></div>
              <div class="sv-stars"></div>
            </div>
            <div class="sv-rate-row" data-rate-key="search">
              <div class="sv-rate-top"><span>研报检索、筛选与专题收藏效率</span><span class="sv-rate-label">请点击评分</span></div>
              <div class="sv-stars"></div>
            </div>
            <div class="sv-rate-row" data-rate-key="ui">
              <div class="sv-rate-top"><span>整体薄荷视觉与界面交互流畅度</span><span class="sv-rate-label">请点击评分</span></div>
              <div class="sv-stars"></div>
            </div>
          </section>

          <!-- 第三部分 -->
          <section class="card" data-section="3">
            <div class="sv-part-head">
              <span class="sv-part-num">第三部分</span>
              <span class="sv-part-title">内容偏好与下版本功能投票</span>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">4. 最希望扩充哪些一手信源赛道？（选 1–3 项）<span class="sv-req">*</span></div>
              <div class="sv-opt-grid" id="sq4Group">
                <button type="button" class="sv-opt-btn" data-val="AI算力与大模型">AI 算力与大模型</button>
                <button type="button" class="sv-opt-btn" data-val="半导体设备与制造">半导体设备与制造</button>
                <button type="button" class="sv-opt-btn" data-val="新能源与海外建厂">新能源与海外建厂</button>
                <button type="button" class="sv-opt-btn" data-val="创新药与合成生物">创新药与合成生物</button>
                <button type="button" class="sv-opt-btn" data-val="海外宏观与央行纪要">海外宏观与央行纪要</button>
                <button type="button" class="sv-opt-btn" data-val="一级市场投融资">一级市场投融资</button>
              </div>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">5. 下个版本您最期待优先上线哪项功能？<span class="sv-req">*</span></div>
              <div class="sv-opt-grid" id="sq5Group">
                <button type="button" class="sv-opt-btn" data-val="研报PDF原件一键导出">研报 PDF 原件一键导出</button>
                <button type="button" class="sv-opt-btn" data-val="AI针对单篇研报多轮追问">AI 针对单篇研报多轮追问</button>
                <button type="button" class="sv-opt-btn" data-val="自定义关键词突发推送告警">自定义关键词突发推送告警</button>
                <button type="button" class="sv-opt-btn" data-val="团队共享专题收藏夹">团队共享专题收藏夹</button>
              </div>
            </div>
          </section>

          <!-- 第四部分 -->
          <section class="card" data-section="4">
            <div class="sv-part-head">
              <span class="sv-part-num">第四部分</span>
              <span class="sv-part-title">开放建议与回访联系</span>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">6. 本次反馈最主要属于以下哪类？</div>
              <div class="sv-opt-grid" id="sq6Group">
                <button type="button" class="sv-opt-btn active" data-val="功能建议">功能建议</button>
                <button type="button" class="sv-opt-btn" data-val="信源推荐">信源推荐</button>
                <button type="button" class="sv-opt-btn" data-val="体验优化">体验优化</button>
                <button type="button" class="sv-opt-btn" data-val="问题报错">问题报错</button>
              </div>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">7. 您的具体建议、痛点或想新增的机构信源</div>
              <textarea class="field-textarea" id="surveyComment" maxlength="300" placeholder="例如：希望增加海外半导体产业链纪要，或补充研报表格导出功能..."></textarea>
              <div class="sv-count-line" id="surveyCharCount">0 / 300</div>
            </div>

            <div class="sv-q-block">
              <div class="sv-q-title">8. 联系方式（选填，方便回访与奖励核对）</div>
              <input class="field-input" id="surveyContact" placeholder="邮箱或微信号（选填）" />
            </div>
          </section>

          <button type="button" class="primary-cta" id="surveySubmitBtn">提交调研问卷</button>
        </div>

        <div id="surveyReceiptView" class="is-hidden" style="display:flex;flex-direction:column;gap:12px;">
          <section class="sv-receipt-hero">
            <div class="sv-ok-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div style="font-size:17px;font-weight:900;color:#064E3B;">感谢您的深度参与！</div>
            <div style="font-size:12px;color:#4B5563;" id="surveyDoneDesc">您的 4 部分调研问卷已完整存档</div>
          </section>

          <section class="card">
            <div class="sec-head"><span class="sec-title">本次作答摘要</span><span class="sec-sub" id="surveyDoneTime">--</span></div>
            <div id="surveySummaryList" style="display:flex;flex-direction:column;gap:7px;"></div>
          </section>

          <button type="button" class="primary-cta" id="surveyBackProfileBtn">返回个人中心</button>
          <button type="button" class="secondary-cta" id="surveyEditBtn">修改并重新提交</button>
        </div>
      </div>
    `
  },

  'my-perks': {
    id: 'my-perks',
    title: '我的权益中心',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: MY_PERKS_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">我的权益中心</span>
          </div>
          <button type="button" class="nav-pill" id="perksCouponBtn">🎟 兑换码</button>
        </div>
      </div>

      <div class="content">
        <section class="pk-hero-card is-free" id="pkHeroCard">
          <div class="pk-glow" aria-hidden="true"></div>
          <div class="pk-card-top">
            <span class="pk-tier-pill" id="pkTierPill">LV.3 研究员权益卡</span>
            <span class="pk-card-no" id="pkCardNo">NO. GD2026 804926</span>
          </div>
          <div class="pk-card-main">
            <div>
              <div class="pk-big-num" id="pkBigTitle">余 6 份研报额度</div>
              <div class="pk-big-sub" id="pkBigSub">每日打卡、实名与风向标表态均可赚额度</div>
            </div>
            <button type="button" class="pk-card-cta" id="pkHeroCta">升级 Pro</button>
          </div>
        </section>

        <section class="pk-kpi-row">
          <div><div class="pk-kpi-val" id="pkStatCredits">6 份</div><div class="pk-kpi-lbl">可用原件额度</div></div>
          <div><div class="pk-kpi-val" id="pkStatVane">12 期 · 83%</div><div class="pk-kpi-lbl">风向标命中</div></div>
          <div><div class="pk-kpi-val" id="pkStatPerks">4 / 6 项</div><div class="pk-kpi-lbl">已激活特权</div></div>
        </section>

        <section class="card">
          <div class="sec-head">
            <span class="sec-title">会员尊享特权矩阵</span>
            <span class="sec-sub">点击直达功能</span>
          </div>
          <div class="pk-matrix" id="pkMatrix"></div>
        </section>

        <section class="card">
          <div class="sec-head">
            <span class="sec-title">做任务领研报额度</span>
            <span class="sec-sub">实时结算到账</span>
          </div>
          <div class="pk-task-list" id="pkTaskList"></div>
        </section>

        <section class="card">
          <div class="sec-head">
            <span class="sec-title">额度与权益变动明细</span>
            <span class="sec-sub" id="pkLogCount">最近记录</span>
          </div>
          <div class="pk-log-list" id="pkLogList"></div>
        </section>
      </div>
    `
  },

  'my-notes': {
    id: 'my-notes',
    title: '我的研报批注',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: MY_NOTES_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">我的研报批注</span>
          </div>
          <button type="button" class="nav-pill" id="notesToggleComposeBtn">+ 记笔记</button>
        </div>
      </div>

      <div class="content">
        <section class="nt-stats">
          <div><div class="nt-st-val green" id="ntTotalCount">0 条</div><div class="nt-st-lbl">累计批注</div></div>
          <div><div class="nt-st-val" id="ntReportCount">0 篇</div><div class="nt-st-lbl">涉及研报</div></div>
          <div><div class="nt-st-val" id="ntLatestTime">暂无</div><div class="nt-st-lbl">最近记录</div></div>
        </section>

        <section class="card is-hidden" id="noteComposerCard">
          <div class="sec-head">
            <span class="sec-title">新建研报批注</span>
            <button type="button" class="nt-act-btn" id="noteCancelCompose">收起</button>
          </div>
          <div>
            <div class="field-lbl"><span>关联研报</span></div>
            <input type="hidden" id="noteReportSelect" value="" />
            <button type="button" class="nt-rep-picker" id="noteReportPicker" aria-label="选择关联研报"></button>
          </div>
          <div>
            <div class="field-lbl"><span>原文关键句摘录（选填）</span></div>
            <input class="field-input" id="noteQuoteInput" placeholder="可粘贴关注的数据或原文核心句..." />
          </div>
          <div>
            <div class="field-lbl"><span>批注与思考心得</span></div>
            <textarea class="field-textarea" id="noteBodyInput" placeholder="记录估值假设、跟踪验证点或个人判断..."></textarea>
          </div>
          <button type="button" class="primary-cta" id="noteSaveBtn">保存批注笔记</button>
        </section>

        <div class="nt-filter-row" id="notesFilterRow"></div>
        <div class="nt-list" id="notesList"></div>

        <section class="nt-empty is-hidden" id="notesEmptyCard">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#11C75D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>
          </svg>
          <div style="font-size:14.5px;font-weight:800;color:#111827;">还没有任何研报批注笔记</div>
          <div style="font-size:12px;color:#6B7280;line-height:1.5;">你可以直接在这里新建批注，或在阅读任意深度研报时随时记下你的研究思考。</div>
          <div style="display:flex;gap:8px;width:100%;margin-top:4px;">
            <button type="button" class="secondary-cta" id="ntEmptyBrowseBtn" style="flex:1;">去逛逛研报</button>
            <button type="button" class="primary-cta" id="ntEmptyWriteBtn" style="flex:1;">立即写笔记</button>
          </div>
        </section>
      </div>
    `
  },

  'about-guda': {
    id: 'about-guda',
    title: '关于咕哒情报',
    isMainTab: false,
    tabKey: null,
    themeBg: '#d7f7e6',
    css: ABOUT_GUDA_CSS,
    bodyHtml: `
      <div class="brand-top">
        <div class="safe-top-spacer" aria-hidden="true"></div>
        <div class="nav-bar">
          <div class="nav-left">
            <div class="nav-btn" aria-label="返回">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </div>
            <span class="nav-title">关于咕哒情报</span>
          </div>
          <span class="nav-pill">v1.1.0</span>
        </div>
      </div>

      <div class="content">
        <section class="ab-hero">
          <img class="ab-icon" src="assets/app-icon.png" alt="咕哒情报图标" />
          <div class="ab-name">咕哒情报</div>
          <div class="ab-slogan">看见真信号 · 一手情报，即刻洞察</div>
          <span class="ab-ver-pill">正式体验版 v1.1.0 (Build 20261211)</span>
        </section>

        <section class="card">
          <div class="sec-head"><span class="sec-title">核心设计理念</span></div>
          <div class="ab-feat-grid">
            <div class="ab-feat"><strong>早八结构化简报</strong><span>3 分钟掌握隔夜科技、半导体与宏观主线变化</span></div>
            <div class="ab-feat"><strong>风向标交叉核验</strong><span>多信源佐证与历史准确率复盘，拒绝单一观点</span></div>
            <div class="ab-feat"><strong>本地优先持久化</strong><span>笔记、收藏、订阅与问卷全量本地安全保存</span></div>
            <div class="ab-feat"><strong>零付费纯净体验</strong><span>全端功能本地离线演示，不产生任何真实扣费</span></div>
          </div>
        </section>

        <section class="card">
          <div class="sec-head"><span class="sec-title">应用与合规信息</span></div>
          <div>
            <div class="ab-row" id="abCheckVer"><span>版本更新检查</span><span class="ab-row-right">v1.1.0 · 已是最新 ›</span></div>
            <div class="ab-row" id="abStorageRow"><span>数据存储方式</span><span class="ab-row-right">本机加密存储（离线可用）</span></div>
            <div class="ab-row" data-ab-legal="user"><span>《用户服务协议》</span><span class="ab-row-right">查看详情 ›</span></div>
            <div class="ab-row" data-ab-legal="privacy"><span>《隐私保护政策》</span><span class="ab-row-right">查看详情 ›</span></div>
            <div class="ab-row" data-ab-legal="vip"><span>《会员服务与零扣费说明》</span><span class="ab-row-right">查看详情 ›</span></div>
          </div>
        </section>

        <button type="button" class="secondary-cta" id="aboutResetBtn">恢复初始状态</button>
        <div class="ab-footer">© 2026 咕哒情报 · Guda Intel · 看见真信号</div>
      </div>
    `
  }
};
