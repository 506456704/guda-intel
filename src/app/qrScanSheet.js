/**
 * 真实本机二维码解码弹窗模块（动态按需加载 jsqr 1.4.0）
 *
 * 安全与隐私约束：
 * - 纯本机 Canvas + jsQR 解码，图片绝不上云、不发起任何网络请求
 * - 严格控制图片文件大小与 Canvas 解码尺寸，异常给出明确提示
 * - 所有识别结果与域名均通过 textContent 渲染，防范 XSS
 * - 链接仅允许 http/https，明示域名且需二次点击确认打开，禁止自动导航
 * - 仅当精确匹配到站内已有真实情报时才允许进详情，否则在用户确认后跳转搜索
 */
import { getState, addSearchHistory } from '../data/gudaStore.js';
import { openExternalUrl } from '../services/liveSearch.js';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_CANVAS_PIXELS = 3600000;
const DECODE_MAX_DIMS = [1200, 1800, 720];
const MAX_SEARCH_QUERY_LEN = 120;

let jsQrPromise = null;

async function loadJsQr() {
  if (!jsQrPromise) {
    jsQrPromise = import('jsqr').then((mod) => mod?.default || mod);
  }
  return jsQrPromise;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (!img.naturalWidth || !img.naturalHeight) {
        reject(new Error('无法读取图片尺寸，请换一张有效图片'));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('图片读取失败或格式不受支持，请重新选择图片'));
    };
    img.src = objectUrl;
  });
}

function computeScaledSize(srcW, srcH, maxDim) {
  let scale = 1;
  const maxSide = Math.max(srcW, srcH);
  if (maxSide > maxDim) {
    scale = Math.min(scale, maxDim / maxSide);
  }
  let w = Math.max(1, Math.round(srcW * scale));
  let h = Math.max(1, Math.round(srcH * scale));
  const pixels = w * h;
  if (pixels > MAX_CANVAS_PIXELS) {
    const shrink = Math.sqrt(MAX_CANVAS_PIXELS / pixels);
    w = Math.max(1, Math.floor(w * shrink));
    h = Math.max(1, Math.floor(h * shrink));
  }
  return { width: w, height: h };
}

async function decodeQrFromImageFile(file) {
  if (!file) {
    throw new Error('未选择任何图片文件');
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('仅支持常见图片格式（PNG / JPG / WebP 等）');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('图片体积超过 20MB，请压缩或裁剪二维码区域后重试');
  }

  const [jsQR, img] = await Promise.all([loadJsQr(), loadImageFromFile(file)]);
  if (typeof jsQR !== 'function') {
    throw new Error('本地二维码解码引擎初始化失败');
  }

  const canvas = document.createElement('canvas');
  const ctx2d = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx2d) {
    throw new Error('当前环境不支持 Canvas 图像处理，无法本机解码');
  }

  try {
    const tried = new Set();
    for (const maxDim of DECODE_MAX_DIMS) {
      const { width, height } = computeScaledSize(img.naturalWidth, img.naturalHeight, maxDim);
      const key = `${width}x${height}`;
      if (tried.has(key)) continue;
      tried.add(key);

      canvas.width = width;
      canvas.height = height;
      ctx2d.fillStyle = '#FFFFFF';
      ctx2d.fillRect(0, 0, width, height);
      ctx2d.drawImage(img, 0, 0, width, height);

      const imageData = ctx2d.getImageData(0, 0, width, height);
      const decoded = jsQR(imageData.data, width, height, {
        inversionAttempts: 'attemptBoth'
      });
      if (decoded && typeof decoded.data === 'string' && decoded.data.trim()) {
        return decoded.data.trim();
      }
    }
    throw new Error('未在图片中识别到清晰的二维码，请确保二维码完整、清晰无反光后重试');
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function normalizeComparableUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    u.hash = '';
    return u.toString().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function findRealMatchedIntel(rawText, safeHttpUrl) {
  const items = Array.isArray(getState().intelItems) ? getState().intelItems : [];
  if (!items.length) return null;

  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  // 1. 精确匹配站内 report-detail 路由 ID 或纯情报 ID
  let candidateId = '';
  const hashMatch = trimmed.match(/report-detail\?[^#]*\bid=([A-Za-z0-9_-]+)/i);
  if (hashMatch) {
    candidateId = hashMatch[1];
  } else {
    const protoMatch = trimmed.match(/^guda:\/\/report\/([A-Za-z0-9_-]+)$/i);
    if (protoMatch) candidateId = protoMatch[1];
  }

  if (candidateId) {
    const byRouteId = items.find((it) => it && it.id === candidateId);
    if (byRouteId) return byRouteId;
  }

  const byExactId = items.find((it) => it && it.id === trimmed);
  if (byExactId) return byExactId;

  // 2. 若是合法 http(s) 链接，精确匹配站内已有情报的 sourceUrl
  if (safeHttpUrl) {
    const targetNorm = normalizeComparableUrl(safeHttpUrl);
    if (targetNorm) {
      const byUrl = items.find((it) => it?.sourceUrl && normalizeComparableUrl(it.sourceUrl) === targetNorm);
      if (byUrl) return byUrl;
    }
  }

  // 3. 精确匹配站内已有情报标题
  const byTitle = items.find((it) => it && (it.title === trimmed || it.shortTitle === trimmed));
  if (byTitle) return byTitle;

  return null;
}

function analyzeQrText(rawText) {
  const text = String(rawText || '').trim();
  let kind = 'text';
  let safeUrl = '';
  let host = '';
  let blockedScheme = '';

  const hasControlChars = /[\r\n\t\u0000-\u001F]/.test(text);
  const looksLikeScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(text);

  if (!hasControlChars && looksLikeScheme) {
    try {
      const parsed = new URL(text);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
        kind = 'http-url';
        safeUrl = parsed.toString();
        host = parsed.hostname;
      } else {
        kind = 'blocked-scheme';
        blockedScheme = parsed.protocol;
      }
    } catch {
      kind = 'text';
    }
  }

  const matchedItem = findRealMatchedIntel(text, safeUrl);
  const searchQuery = (kind === 'http-url' ? host : text).replace(/\s+/g, ' ').trim().slice(0, MAX_SEARCH_QUERY_LEN);

  return {
    text,
    kind,
    safeUrl,
    host,
    blockedScheme,
    matchedItem,
    searchQuery
  };
}

export function openQrScanSheet(ctx, { onRecognized } = {}) {
  ctx.openSheet({
    title: '本机扫码识别二维码',
    bodyHtml: `
      <div class="guda-scan-box" id="qrDropZone" style="height:auto;min-height:132px;padding:16px 14px;gap:10px;">
        <div class="guda-scan-frame" style="width:62px;height:62px;box-shadow:none;display:flex;align-items:center;justify-content:center;">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#22DA70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <path d="M14 14h3v3h-3zM20 14v3h-1M14 20h6"/>
          </svg>
        </div>
        <span id="qrStatusText" style="text-align:center;line-height:1.45;">纯本机离线解码二维码，图片不会上传云端</span>
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="guda-primary-btn" id="qrPickAlbumBtn" style="flex:1;height:38px;font-size:12.5px;">选择二维码图片</button>
          <button type="button" class="guda-secondary-btn" id="qrPickCameraBtn" style="flex:1;height:38px;font-size:12.5px;background:rgba(255,255,255,0.14);color:#FFFFFF;border:1px solid rgba(213,246,228,0.35);">手机拍照识别</button>
        </div>
        <input type="file" id="qrAlbumInput" accept="image/*" style="display:none;" />
        <input type="file" id="qrCameraInput" accept="image/*" capture="environment" style="display:none;" />
      </div>
      <div id="qrErrorBox" style="display:none;padding:10px 12px;border-radius:12px;background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;font-size:12px;line-height:1.5;"></div>
      <div id="qrResultCard" style="display:none;padding:12px;border-radius:14px;background:#F8FAFC;border:1px solid #E2E8F0;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:12.5px;color:#111827;" id="qrResultBadge">识别结果预览</strong>
          <span style="font-size:11px;color:#059669;font-weight:700;" id="qrResultDomain"></span>
        </div>
        <div id="qrPreviewText" style="padding:9px 10px;border-radius:10px;background:#FFFFFF;border:1px solid #E5E7EB;font-size:12px;color:#1F2937;line-height:1.55;word-break:break-all;max-height:120px;overflow-y:auto;"></div>
        <div id="qrSecurityHint" style="display:none;font-size:11.5px;line-height:1.45;padding:7px 9px;border-radius:9px;"></div>
        <div id="qrMatchBox" style="display:none;padding:9px 10px;border-radius:10px;background:#ECFDF5;border:1px solid #A7F3D0;flex-direction:column;gap:4px;">
          <span style="font-size:11px;color:#047857;font-weight:700;">已精确匹配站内情报</span>
          <span id="qrMatchTitle" style="font-size:12.5px;color:#064E3B;font-weight:700;line-height:1.4;"></span>
        </div>
        <div id="qrActionRow" style="display:flex;flex-direction:column;gap:8px;"></div>
      </div>
      <div style="font-size:11px;color:#6B7280;line-height:1.5;">
        支持桌面端选图与手机相册/拍照；识别后仅在本地预览文本，不会自动跳转或访问任何外部链接。
      </div>`,
    onBind: (sheet) => {
      if (!sheet) return;
      const statusEl = sheet.querySelector('#qrStatusText');
      const errEl = sheet.querySelector('#qrErrorBox');
      const resultCard = sheet.querySelector('#qrResultCard');
      const badgeEl = sheet.querySelector('#qrResultBadge');
      const domainEl = sheet.querySelector('#qrResultDomain');
      const previewEl = sheet.querySelector('#qrPreviewText');
      const secHintEl = sheet.querySelector('#qrSecurityHint');
      const matchBox = sheet.querySelector('#qrMatchBox');
      const matchTitleEl = sheet.querySelector('#qrMatchTitle');
      const actionRow = sheet.querySelector('#qrActionRow');
      const albumInput = sheet.querySelector('#qrAlbumInput');
      const cameraInput = sheet.querySelector('#qrCameraInput');
      const albumBtn = sheet.querySelector('#qrPickAlbumBtn');
      const cameraBtn = sheet.querySelector('#qrPickCameraBtn');

      let decodeSeq = 0;

      const showError = (msg) => {
        if (resultCard) resultCard.style.display = 'none';
        if (errEl) {
          errEl.textContent = msg;
          errEl.style.display = 'block';
        }
      };

      const clearError = () => {
        if (errEl) {
          errEl.textContent = '';
          errEl.style.display = 'none';
        }
      };

      const dispatchConfirmedSearch = (query) => {
        const clean = String(query || '').trim();
        if (!clean) {
          ctx.toast('识别内容为空，无法搜索');
          return;
        }
        ctx.closeSheet();
        if (ctx.route?.name === 'search-input' && typeof onRecognized === 'function' && onRecognized.length >= 2) {
          onRecognized(null, clean);
          return;
        }
        addSearchHistory(clean);
        ctx.navigate('search-results', { q: clean });
      };

      const renderDecodedResult = (info) => {
        clearError();
        if (!resultCard || !previewEl || !actionRow) return;
        resultCard.style.display = 'flex';
        previewEl.textContent = info.text;

        if (badgeEl) {
          badgeEl.textContent =
            info.kind === 'http-url'
              ? '识别到网页链接（未自动打开）'
              : info.kind === 'blocked-scheme'
                ? '识别到非 http(s) 协议内容'
                : '识别到二维码文本';
        }
        if (domainEl) {
          domainEl.textContent = info.host ? `域名：${info.host}` : '';
        }

        if (secHintEl) {
          if (info.kind === 'http-url') {
            secHintEl.style.display = 'block';
            secHintEl.style.background = '#FFFBEB';
            secHintEl.style.border = '1px solid #FDE68A';
            secHintEl.style.color = '#92400E';
            secHintEl.textContent = `目标域名：${info.host}。本应用不会自动访问或预请求外链，如需打开请二次点击确认。`;
          } else if (info.kind === 'blocked-scheme') {
            secHintEl.style.display = 'block';
            secHintEl.style.background = '#FEF2F2';
            secHintEl.style.border = '1px solid #FECACA';
            secHintEl.style.color = '#B91C1C';
            secHintEl.textContent = `出于安全限制，已禁止打开 ${info.blockedScheme} 协议链接（仅允许 http/https）。`;
          } else {
            secHintEl.style.display = 'none';
            secHintEl.textContent = '';
          }
        }

        if (matchBox && matchTitleEl) {
          if (info.matchedItem) {
            matchBox.style.display = 'flex';
            matchTitleEl.textContent = info.matchedItem.shortTitle || info.matchedItem.title || info.matchedItem.id;
          } else {
            matchBox.style.display = 'none';
            matchTitleEl.textContent = '';
          }
        }

        actionRow.replaceChildren();

        // 1. 仅存在站内真实匹配时才提供进详情按钮
        if (info.matchedItem) {
          const detailBtn = document.createElement('button');
          detailBtn.type = 'button';
          detailBtn.className = 'guda-primary-btn';
          detailBtn.textContent = '查看匹配情报详情';
          detailBtn.addEventListener('click', () => {
            ctx.closeSheet();
            ctx.navigate('report-detail', { id: info.matchedItem.id });
          });
          actionRow.appendChild(detailBtn);
        }

        // 2. 确认后去搜索（普通文本或链接均允许用户确认搜索）
        const searchBtn = document.createElement('button');
        searchBtn.type = 'button';
        searchBtn.className = info.matchedItem ? 'guda-secondary-btn' : 'guda-primary-btn';
        searchBtn.textContent = info.kind === 'http-url'
          ? `确认搜索「${info.searchQuery}」`
          : '确认并搜索此内容';
        searchBtn.addEventListener('click', () => {
          dispatchConfirmedSearch(info.searchQuery);
        });
        actionRow.appendChild(searchBtn);

        // 3. 仅允许 http/https 外链，且必须二次点击确认打开
        if (info.kind === 'http-url' && info.safeUrl) {
          let confirmArmed = false;
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'guda-secondary-btn';
          openBtn.textContent = `打开外部链接（${info.host}）`;
          openBtn.addEventListener('click', () => {
            if (!confirmArmed) {
              confirmArmed = true;
              openBtn.style.background = '#FFF7ED';
              openBtn.style.borderColor = '#FB923C';
              openBtn.style.color = '#C2410C';
              openBtn.textContent = `再次点击确认打开 ${info.host}`;
              ctx.toast(`请确认域名 ${info.host} 可信，再次点击打开`);
              return;
            }
            confirmArmed = false;
            openBtn.style.background = '';
            openBtn.style.borderColor = '';
            openBtn.style.color = '';
            openBtn.textContent = `打开外部链接（${info.host}）`;
            if (!openExternalUrl(info.safeUrl)) {
              ctx.toast('链接校验未通过，已阻止打开');
            }
          });
          actionRow.appendChild(openBtn);
        }
      };

      const handleFileSelected = async (inputEl) => {
        const file = inputEl?.files?.[0];
        if (inputEl) inputEl.value = '';
        if (!file) return;

        const seq = ++decodeSeq;
        clearError();
        if (resultCard) resultCard.style.display = 'none';
        if (statusEl) statusEl.textContent = '正在本机解码二维码，请稍候…';
        if (albumBtn) albumBtn.disabled = true;
        if (cameraBtn) cameraBtn.disabled = true;

        try {
          const decodedText = await decodeQrFromImageFile(file);
          if (seq !== decodeSeq || !sheet.isConnected) return;
          if (statusEl) statusEl.textContent = '解码完成 · 请确认下方内容后再操作';
          const info = analyzeQrText(decodedText);
          renderDecodedResult(info);
        } catch (err) {
          if (seq !== decodeSeq || !sheet.isConnected) return;
          if (statusEl) statusEl.textContent = '纯本机离线解码二维码，图片不会上传云端';
          showError(err instanceof Error ? err.message : '二维码解码失败，请换一张清晰图片重试');
        } finally {
          if (seq === decodeSeq && sheet.isConnected) {
            if (albumBtn) albumBtn.disabled = false;
            if (cameraBtn) cameraBtn.disabled = false;
          }
        }
      };

      albumBtn?.addEventListener('click', () => albumInput?.click());
      cameraBtn?.addEventListener('click', () => cameraInput?.click());
      albumInput?.addEventListener('change', () => handleFileSelected(albumInput));
      cameraInput?.addEventListener('change', () => handleFileSelected(cameraInput));
    }
  });
}
