import { searchHints } from '../services/searchHints.js';
/**
 * 全页真实交互挂载中心：bindPageInteractions(effectivePageId, rootEl, ctx)
 * 为全部 25 个页面绑定真实状态同步、路由跳转、投票/收藏/筛选/开关/播放器/弹窗抽屉等交互，不留死按钮。
 */
import { pickNewsCover } from '../services/newsCover.js';
import {
  getState,
  getVaneStats,
  voteVane,
  addVaneEvidence,
  getPastVanes,
  getPastVaneById,
  getReportById,
  registerLiveIntelItems,
  resolveReportDetail,
  filterHomeItems,
  toggleFavorite,
  clearAllFavorites,
  getFavoriteItems,
  toggleLikeReport,
  addReportNote,
  deleteReportNote,
  getAllNotesFlat,
  addSearchHistory,
  clearSearchHistory,
  searchIntel,
  createFolder,
  updateFolder,
  getFolderItems,
  addItemToFolder,
  removeItemsFromFolder,
  setHomeTab,
  setHomeCategory,
  updateUserProfile,
  saveIndustryPrefs,
  claimSearchCampaignReward,
  toggleRadarSectorSubscribe,
  toggleFollowTopic,
  toggleWeeklySubscribe,
  toggleWeeklyCache,
  signInDaily,
  activateProDemo,
  cancelProDemo,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  toggleSourceMorningPush,
  toggleSourceSubscribe,
  isSourceFollowed,
  toggleFollowSourceByName,
  toggleOfflineCache,
  clearOfflineCache,
  submitRealNameAuth,
  resetRealNameAuth,
  submitSurveyFeedback,
  redeemCouponDemo,
  addCustomSource,
  updateReminders,
  addTrackedKeyword,
  removeTrackedKeyword,
  resetDemoData
} from '../data/gudaStore.js';
import {
  searchLiveNews,
  fetchHomeFeed,
  fetchAuthorityFeed,
  formatCollectedTime,
  openExternalUrl
} from '../services/liveSearch.js';
import { openTimePickerSheet } from './timePicker.js';
import { reminderService, collectTrackedTargets } from '../services/reminderService.js';
import { getQuietHoursConflict, describeNextReminder } from '../services/reminderTime.js';
import {
  askIntelAi,
  selectPublicSources,
  formatCitedTextHtml,
  isSafeHttpUrl
} from '../services/askAi.js';
import { openQrScanSheet } from './qrScanSheet.js';
import { mountMorningBrief } from './morningBriefController.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function getSourceBadgeClass(tag = '') {
  if (tag.includes('一手') || tag.includes('RSS')) return 'sb-green';
  if (tag.includes('券商') || tag.includes('研报')) return 'sb-blue';
  if (tag.includes('海外') || tag.includes('快讯')) return 'sb-amber';
  return 'sb-purple';
}

function getTierBadgeMeta(item) {
  const tier = item?.sourceTier || (item?.liveProvider === 'hacker-news' ? 'community' : 'media');
  if (tier === 'official') {
    return { cls: 'is-official', label: '官方发布', thumbTheme: 'is-official', thumbLabel: '官方' };
  }
  if (tier === 'preprint') {
    return { cls: 'is-preprint', label: '预印本', thumbTheme: 'is-preprint', thumbLabel: '预印' };
  }
  if (tier === 'community') {
    return {
      cls: 'is-intl',
      label: '社区线索',
      thumbTheme: 'is-intl',
      thumbLabel: item?.liveProvider === 'hacker-news' ? 'HN' : '社区'
    };
  }
  const isFlash = item?.liveProvider === 'wscn-live';
  return {
    cls: isFlash ? 'is-flash' : 'is-media',
    label: '媒体',
    thumbTheme: isFlash ? 'is-flash' : 'is-news',
    thumbLabel: isFlash ? '快讯' : '媒体'
  };
}

function renderSameTopicHtml(item, { compact = false } = {}) {
  const peers = Array.isArray(item?.sameTopicSources) ? item.sameTopicSources : [];
  if (!peers.length) return '';
  const linksHtml = peers
    .slice(0, 3)
    .map(
      (p) =>
        `<button type="button" class="same-topic-link" data-cross-url="${escapeHtml(p.url)}" title="查看同题对照原文：${escapeHtml(p.fullSourceName || p.sourceName)}">${escapeHtml(p.sourceName)}${p.tierLabel ? `·${escapeHtml(p.tierLabel)}` : ''} ↗</button>`
    )
    .join('');
  return `
    <div class="same-topic-row ${compact ? 'is-compact' : ''}">
      <span class="same-topic-label">同题对照</span>
      <div class="same-topic-links">${linksHtml}</div>
    </div>`;
}

function bindCrossUrlButtons(container, ctx) {
  if (!container) return;
  container.querySelectorAll('[data-cross-url]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const url = btn.getAttribute('data-cross-url');
      if (!openExternalUrl(url)) {
        ctx.toast('对照原文链接无效');
      }
    });
  });
}

function renderHomeNewsItemHtml(item) {
  const dots = (item.sourceDots || [])
    .slice(0, 3)
    .map((src) => `<img class="src-dot-img" src="${escapeHtml(src)}" alt="源" />`)
    .join('');
  const tierMeta = getTierBadgeMeta(item);
  const cover = pickNewsCover(item);
  const sourceDisplay = item.shortSource || item.source || '公开源';
  const staleSuffix = item.stale ? ' · 缓存' : '';
  const sourceMeta = item.isLive
    ? `${escapeHtml(sourceDisplay)} · ${escapeHtml(item.timeLabel)}${staleSuffix}`
    : `${item.sourceCount} 个信源 · ${escapeHtml(item.timeLabel)}`;
  const actionBtn = item.sourceUrl
    ? `<button type="button" class="read-btn home-open-origin-btn" data-home-url="${escapeHtml(item.sourceUrl)}">原文 ↗</button>`
    : `<span class="read-btn">细读原文</span>`;
  const sameTopicHtml = renderSameTopicHtml(item, { compact: true });

  return `
    <article class="news-item" data-report-id="${escapeHtml(item.id)}">
      <div class="news-thumb-wrap is-cover">
        <img src="${escapeHtml(cover)}" alt="" loading="lazy" />
        <span class="cover-label">配图</span>
        ${item.thumb ? `<img class="news-original" src="${escapeHtml(item.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />` : ''}
      </div>
      <div class="news-body">
        <div>
          <div class="news-title">${escapeHtml(item.title)}</div>
          <span class="news-rank-tag">${escapeHtml(item.isLive ? item.sourceTierLabel || tierMeta.label : item.rankTag)}</span>
          ${sameTopicHtml}
        </div>
        <div class="news-footer">
          <div class="source-group">
            ${dots ? `<div class="source-dots">${dots}</div>` : ''}
            <span>${sourceMeta}</span>
          </div>
          ${actionBtn}
        </div>
      </div>
    </article>`;
}

function renderStoryThumbnail(item, className) {
  const cover = pickNewsCover(item);
  return `<img class="${className}" src="${escapeHtml(item.thumb || cover)}"
    data-story-cover="${escapeHtml(cover)}" alt="${item.thumb ? '' : '配图'}" referrerpolicy="no-referrer" />`;
}

function renderFavCardHtml(item, folderName) {
  const tagClass = item.verified ? 'tag-source' : 'tag-unverified';
  const cardTheme = item.verified ? 'card-amber' : 'card-violet';
  return `
    <article class="saved-card ${cardTheme}" data-report-id="${escapeHtml(item.id)}">
      <div class="card-body">
        <div class="card-top-tags">
          <span class="tag-pill tag-cat"># ${escapeHtml(item.tagLabel || item.category)}</span>
          <span class="tag-pill tag-folder">收录于：${escapeHtml(folderName || item.folderName || '精选')}</span>
        </div>
        <div class="card-title">${escapeHtml(item.shortTitle || item.title)}</div>
        <div class="card-footer">
          <span class="card-source">${item.sourceCount} 个信源 · ${escapeHtml(item.timeLabel)}</span>
          <div class="card-actions" style="display:flex;align-items:center;gap:6px;">
            <span class="tag-pill ${tagClass}">${escapeHtml(item.badgeBottom)}</span>
            <button type="button" class="fav-remove-btn" data-unfav-id="${escapeHtml(item.id)}" title="取消收藏" style="border:0;background:transparent;color:#808A94;font-size:14px;padding:0 4px;cursor:pointer;">✕</button>
          </div>
        </div>
      </div>
      <div class="card-thumb-wrap">
        ${renderStoryThumbnail(item, 'card-thumb-img')}
      </div>
    </article>`;
}

/* ------------------------------------------------------------------ */
/* 公共顶部头部壳（首页 & 空关注引导页共用）                             */
/* ------------------------------------------------------------------ */

function bindHeroHeaderShell(root, ctx) {
  const st = getState();
  const nameEl = root.querySelector('.v4-brand-title');
  const uidEl = root.querySelector('.v5-uid-text');
  const homeAvatarEl = root.querySelector('.v6-avatar-real img');
  if (homeAvatarEl && st.user.avatar) {
    homeAvatarEl.src = st.user.avatar;
  }
  if (nameEl) nameEl.textContent = st.user.name;
  if (uidEl) {
    uidEl.innerHTML = st.user.isPro
      ? `UID: ${escapeHtml(st.user.uid)} <span style="margin-left:4px;padding:1px 6px;border-radius:999px;background:#FFF1E6;color:#D9530F;font-weight:800;font-size:9.5px;">PRO</span>`
      : `UID: ${escapeHtml(st.user.uid)}`;
  }

  root.querySelector('.v4-user-brand')?.addEventListener('click', () => ctx.navigate('profile'));
  root.querySelector('.v3-mini-search')?.addEventListener('click', () => ctx.navigate('search-input'));

  const bellDot = root.querySelector('.v3-bell-dot');
  const syncBellDot = () => {
    if (bellDot) bellDot.style.display = getUnreadNotificationCount() > 0 ? 'block' : 'none';
  };
  syncBellDot();
  root.querySelector('.v3-bell-btn')?.addEventListener('click', () => {
    openNotificationsSheet(ctx, syncBellDot);
  });

  root.querySelector('.v9-btn-white')?.addEventListener('click', () => {
    ctx.navigate('morning-brief', { focus: 'list' });
  });

  const kkRoutes = [
    ['morning-brief', { focus: 'player' }],
    ['topic-hub', {}],
    ['vane-history', { from: 'home' }],
    ['industry-radar', {}]
  ];
  root.querySelectorAll('.kingkong-item').forEach((item, idx) => {
    if (idx === 0) {
      const lbl = item.querySelector('.kk-label');
      if (lbl) lbl.textContent = '早八速递';
    }
    const target = kkRoutes[idx];
    if (target) {
      item.addEventListener('click', () => ctx.navigate(target[0], target[1]));
    }
  });
}

/* ------------------------------------------------------------------ */
/* 1. 首页                                                            */
/* ------------------------------------------------------------------ */

function bindHome(root, ctx) {
  const st = getState();
  bindHeroHeaderShell(root, ctx);

  // 咕哒风向标交互层（保持原图，支持头部进核验台账 + 底部两按钮单次锁定投票）
  const vaneImg = root.querySelector('img[alt="咕哒风向标"]');
  if (vaneImg && vaneImg.parentElement) {
    const box = vaneImg.parentElement;
    box.classList.add('vane-interactive-box');
    box.removeAttribute('style');

    const headerHit = document.createElement('div');
    headerHit.className = 'vane-header-hit';
    headerHit.title = '进入风向标核验台账';
    headerHit.addEventListener('click', () => ctx.navigate('vane-verify'));

    const countBadge = document.createElement('span');
    countBadge.className = 'vane-count-live';

    const barRow = document.createElement('div');
    barRow.className = 'vane-bar-hit-row';

    const btnYes = document.createElement('button');
    btnYes.type = 'button';
    btnYes.className = 'vane-hit-btn yes';

    const btnNo = document.createElement('button');
    btnNo.type = 'button';
    btnNo.className = 'vane-hit-btn no';

    const syncVaneUi = () => {
      const stats = getVaneStats();
      countBadge.textContent = `${stats.totalLabel} 研究员已表态`;
      box.classList.toggle('is-voted', stats.userChoice !== null);
      btnYes.classList.toggle('is-chosen', stats.userChoice === 'yes');
      btnNo.classList.toggle('is-chosen', stats.userChoice === 'no');
      btnYes.classList.toggle('is-muted', stats.userChoice === 'no');
      btnNo.classList.toggle('is-muted', stats.userChoice === 'yes');
      btnYes.style.flex = String(Math.max(25, stats.yesPct));
      btnNo.style.flex = String(Math.max(25, stats.noPct));
      btnYes.textContent = stats.userChoice === 'yes' ? `✓ 继续大增 ${stats.yesPct}%` : `↗ 继续大增 ${stats.yesPct}%`;
      btnNo.textContent = stats.userChoice === 'no' ? `✓ 增速放缓 ${stats.noPct}%` : `↘ 增速放缓 ${stats.noPct}%`;
    };

    btnYes.addEventListener('click', () => {
      const stats = voteVane('yes');
      syncVaneUi();
      ctx.toast(stats.alreadyVoted ? '本期已完成表态，点击卡片上方查看核验详情' : `已表态支持「继续大增」，当前占比 ${stats.yesPct}%`);
    });
    btnNo.addEventListener('click', () => {
      const stats = voteVane('no');
      syncVaneUi();
      ctx.toast(stats.alreadyVoted ? '本期已完成表态，点击卡片上方查看核验详情' : `已表态「增速放缓」，当前占比 ${stats.noPct}%`);
    });

    barRow.append(btnYes, btnNo);
    box.append(headerHit, countBadge, barRow);
    syncVaneUi();
  }

  // 今日简报 / 一手信源库 双 Tab + 分类胶囊过滤（接入免费实时公开信息源）
  const stage = root.querySelector('#v17DualTabs');
  const newsList = root.querySelector('.news-list');
  const modBody = root.querySelector('.v10-mod-body');
  let sourceLinkBar = null;
  let homeLiveBar = null;
  let homeMoreBtn = null;
  let homeFeedState = {
    loading: true,
    items: [],
    sources: [],
    authorityMeta: null,
    fallback: false,
    expanded: false,
    reqSeq: 0
  };

  const ensureHomeLiveBar = () => {
    if (!newsList || !newsList.parentElement) return null;
    if (!homeLiveBar) {
      homeLiveBar = document.createElement('div');
      homeLiveBar.className = 'home-live-bar';
      newsList.parentElement.insertBefore(homeLiveBar, newsList);
    }
    return homeLiveBar;
  };

  const renderHomeStatusAndList = () => {
    const curState = getState();
    const bar = ensureHomeLiveBar();
    if (!newsList) return;

    if (homeMoreBtn) {
      homeMoreBtn.remove();
      homeMoreBtn = null;
    }

    if (homeFeedState.loading) {
      if (bar) {
        bar.innerHTML = `
          <span class="home-live-status"><span class="live-dot is-pulse"></span>正在加载${curState.homeTab === 'right' ? '一手信源库' : '今日简报'}（${escapeHtml(curState.homeCategory)}）…</span>
          <span class="home-live-meta">${curState.homeTab === 'right' ? '官方优先 · 均衡展示' : '公开源'}</span>`;
      }
      newsList.innerHTML = `
        <div class="live-skeleton-list" style="padding:4px 0;">
          <div class="live-skeleton-row" style="height:86px;"></div>
          <div class="live-skeleton-row" style="height:86px;"></div>
          <div class="live-skeleton-row" style="height:86px;"></div>
        </div>`;
    } else {
      const displayItems = homeFeedState.fallback
        ? filterHomeItems(curState.homeCategory, curState.homeTab)
        : homeFeedState.items;
      const onlineSources = homeFeedState.sources.filter((s) => s.kind !== 'static');
      const onlineOkCount = onlineSources.filter((s) => s.status === 'ok').length;
      const hasAuthority = Boolean(homeFeedState.authorityMeta);
      const authSummary = homeFeedState.authorityMeta?.summary;
      const authTimeText = homeFeedState.authorityMeta?.generatedAt
        ? formatCollectedTime(homeFeedState.authorityMeta.generatedAt)
        : '';

      if (bar) {
        if (homeFeedState.fallback) {
          bar.innerHTML = `
            <span class="home-live-status"><span class="live-dot is-warn"></span>公开源暂不可用，已回退本地演示数据</span>
            <button type="button" class="live-refresh-btn" data-home-refresh>重试</button>`;
        } else if (curState.homeTab === 'right' && hasAuthority) {
          const staleHint = authSummary?.staleSources > 0 ? ' · 含待更新' : '';
          const statusCopy = `目录 ${authTimeText} · 在线 ${onlineOkCount}/${onlineSources.length} · ${displayItems.length} 条${staleHint}`;
          bar.innerHTML = `
            <span class="home-live-status"><span class="live-dot${authSummary?.staleSources > 0 ? ' is-warn' : ''}"></span>${escapeHtml(statusCopy)}</span>
            <button type="button" class="live-refresh-btn" data-home-refresh>刷新</button>`;
        } else {
          bar.innerHTML = `
            <span class="home-live-status"><span class="live-dot"></span>公开在线源 · 共 ${displayItems.length} 条（${onlineOkCount}/${onlineSources.length || homeFeedState.sources.length} 源在线）</span>
            <button type="button" class="live-refresh-btn" data-home-refresh>刷新</button>`;
        }
        bar.querySelector('[data-home-refresh]')?.addEventListener('click', () => loadHomeFeed(true));
      }

      if (!displayItems.length) {
        newsList.innerHTML = `<div style="padding:20px 10px;text-align:center;color:#7C8782;font-size:12.5px;">该分类下暂未匹配到公开信源条目，点击右上角「刷新」或切换「全部」查看</div>`;
      } else {
        const visible = homeFeedState.expanded ? displayItems : displayItems.slice(0, 6);
        newsList.innerHTML = visible.map(renderHomeNewsItemHtml).join('');
        newsList.querySelectorAll('.news-original').forEach(img => {
          const showOriginal = () => {
            if (img.naturalWidth) img.parentElement?.classList.remove('is-cover');
          };
          if (img.complete) showOriginal();
          else img.addEventListener('load', showOriginal, { once: true });
        });
        newsList.querySelectorAll('.news-item').forEach((card) => {
          card.addEventListener('click', () => {
            ctx.navigate('report-detail', { id: card.dataset.reportId });
          });
        });
        newsList.querySelectorAll('[data-home-url]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const url = btn.getAttribute('data-home-url');
            if (!openExternalUrl(url)) {
              ctx.toast('原文链接无效');
            }
          });
        });
        bindCrossUrlButtons(newsList, ctx);

        if (displayItems.length > 6 && newsList.parentElement) {
          homeMoreBtn = document.createElement('button');
          homeMoreBtn.type = 'button';
          homeMoreBtn.className = 'home-live-more-btn';
          homeMoreBtn.textContent = homeFeedState.expanded
            ? '收起部分条目'
            : `展开更多（还有 ${displayItems.length - 6} 条信源条目）`;
          homeMoreBtn.addEventListener('click', () => {
            homeFeedState.expanded = !homeFeedState.expanded;
            renderHomeStatusAndList();
          });
          newsList.insertAdjacentElement('afterend', homeMoreBtn);
        }
      }
    }

    if (modBody) {
      if (!sourceLinkBar) {
        sourceLinkBar = document.createElement('div');
        sourceLinkBar.style.cssText = 'display:none;margin-top:10px;padding:9px 12px;border-radius:12px;background:#ECFDF5;color:#059669;font-size:12px;font-weight:700;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;';
        sourceLinkBar.innerHTML = '<span>官方优先 · 公开目录与在线源</span><span style="flex-shrink:0;">查看信源 ›</span>';
        sourceLinkBar.addEventListener('click', () => ctx.navigate('source-manage'));
        modBody.appendChild(sourceLinkBar);
      }
      sourceLinkBar.style.display = curState.homeTab === 'right' ? 'flex' : 'none';
    }
  };

  const loadHomeFeed = async (force = false) => {
    const curState = getState();
    const seq = ++homeFeedState.reqSeq;
    homeFeedState.loading = true;
    homeFeedState.expanded = false;
    renderHomeStatusAndList();
    try {
      const res = await fetchHomeFeed({
        tab: curState.homeTab,
        category: curState.homeCategory,
        force
      });
      if (seq !== homeFeedState.reqSeq || !root.isConnected) return;
      registerLiveIntelItems(res.items);
      homeFeedState.loading = false;
      homeFeedState.items = res.items;
      homeFeedState.sources = res.sources;
      homeFeedState.authorityMeta = res.authorityMeta || null;
      homeFeedState.fallback = Boolean(res.allFailed);
      renderHomeStatusAndList();
    } catch {
      if (seq !== homeFeedState.reqSeq || !root.isConnected) return;
      homeFeedState.loading = false;
      homeFeedState.items = [];
      homeFeedState.sources = [];
      homeFeedState.authorityMeta = null;
      homeFeedState.fallback = true;
      renderHomeStatusAndList();
    }
  };

  const renderNewsFeed = () => loadHomeFeed(false);

  if (stage) {
    const tabBtns = stage.querySelectorAll('.v17-tab-btn');
    const syncTabs = (side) => {
      stage.setAttribute('data-active', side);
      tabBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-tab') === side));
    };
    syncTabs(st.homeTab);
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = btn.getAttribute('data-tab');
        setHomeTab(side);
        syncTabs(side);
        renderNewsFeed();
      });
    });
  }

  const chips = root.querySelectorAll('.filter-chip');
  chips.forEach((chip) => {
    const label = chip.textContent.trim();
    chip.classList.toggle('active', label === st.homeCategory);
    chip.addEventListener('click', () => {
      setHomeCategory(label);
      chips.forEach((c) => c.classList.toggle('active', c === chip));
      renderNewsFeed();
    });
  });

  renderNewsFeed();

  // 为你推荐瀑布流卡片
  const recMap = ['intel-nvda-next', 'intel-gemini-bf', 'intel-claude-next', 'intel-foreign-flow'];
  root.querySelectorAll('.rec-card').forEach((card, idx) => {
    const reportId = recMap[idx] || 'intel-nvda-next';
    const item = getReportById(reportId);
    const favBtn = card.querySelector('.rec-fav');
    if (favBtn && item) {
      favBtn.classList.toggle('is-saved', Boolean(item.favorite));
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const saved = toggleFavorite(reportId);
        favBtn.classList.toggle('is-saved', saved);
        ctx.toast(saved ? '已添加到我的收藏' : '已取消收藏');
      });
    }
    card.addEventListener('click', () => {
      ctx.navigate('report-detail', { id: reportId });
    });
  });
}

/* ------------------------------------------------------------------ */
/* 2. 搜索发现 / 搜索输入 / 搜索结果 / 高级筛选                          */
/* ------------------------------------------------------------------ */

function bindSearchDiscover(root, ctx) {
  root.querySelector('.back-btn')?.addEventListener('click', () => ctx.goBack());
  root.querySelector('.nav-sub-item')?.addEventListener('click', () => ctx.navigate('search-input', { mode: 'ai' }));
  root.querySelector('.search-input-box')?.addEventListener('click', () => ctx.navigate('search-input'));
  root.querySelector('.search-btn')?.addEventListener('click', () => ctx.navigate('search-input'));

  root.querySelector('.notice-btn')?.addEventListener('click', () => ctx.navigate('reminder-settings'));
  root.querySelector('.notice-close')?.addEventListener('click', () => {
    const wrap = root.querySelector('.notice-bar-wrap');
    if (wrap) wrap.style.display = 'none';
  });

  const groups = root.querySelectorAll('.chip-group');
  const historyGroup = groups[0];
  let historyExpanded = false;

  if (historyGroup) {
    const renderHistory = () => {
      const list = getState().searchHistory;
      if (!list.length) {
        historyGroup.innerHTML = `<span style="font-size:12px;color:#8A928E;">暂无历史搜索</span>`;
        return;
      }
      const visible = historyExpanded ? list : list.slice(0, 6);
      const chipsHtml = visible.map((kw) => `<span class="chip">${escapeHtml(kw)}</span>`).join('');
      const moreHtml = list.length > 4
        ? `<span class="chip chip-more" title="${historyExpanded ? '收起历史' : '展开全部'}">${historyExpanded ? '‹' : '›'}</span>`
        : '';
      historyGroup.innerHTML = chipsHtml + moreHtml;

      historyGroup.querySelectorAll('.chip:not(.chip-more)').forEach((chip) => {
        chip.addEventListener('click', () => {
          const q = chip.textContent.trim();
          addSearchHistory(q);
          ctx.navigate('search-results', { q });
        });
      });
      historyGroup.querySelector('.chip-more')?.addEventListener('click', () => {
        historyExpanded = !historyExpanded;
        renderHistory();
      });
    };
    renderHistory();

    const trashBtn = root.querySelector('.section-actions')?.lastElementChild;
    trashBtn?.addEventListener('click', () => {
      clearSearchHistory();
      renderHistory();
      ctx.toast('已清空历史搜索');
    });
  }

  const exploreGroup = groups[1];
  if (exploreGroup) {
    const exploreBatches = [
      [
        { label: 'Q4机构闭门会', badge: '独家', badgeCls: 'badge-green' },
        { label: '央行货币政策报告', badge: '', badgeCls: '' },
        { label: '商业航天排期', badge: '热', badgeCls: 'badge-orange' },
        { label: '固态电池中试', badge: 'NEW', badgeCls: 'badge-green-soft' }
      ],
      [
        { label: 'AI 算力液冷', badge: '热', badgeCls: 'badge-orange' },
        { label: 'CoWoS 封装', badge: '独家', badgeCls: 'badge-green' },
        { label: '特高压设备出海', badge: '', badgeCls: '' },
        { label: '大模型推理降本', badge: 'NEW', badgeCls: 'badge-green-soft' }
      ],
      [
        { label: '新能源出海建厂', badge: '热', badgeCls: 'badge-orange' },
        { label: '央行买断式逆回购', badge: '独家', badgeCls: 'badge-green' },
        { label: '外资核心资产调研', badge: '', badgeCls: '' },
        { label: '端侧 Agent 商业化', badge: 'NEW', badgeCls: 'badge-green-soft' }
      ]
    ];
    let batchIdx = 0;
    let exploreExtra = false;

    const renderExplore = () => {
      const base = exploreBatches[batchIdx];
      const extra = exploreExtra
        ? [
            { label: 'HBM4 堆叠良率', badge: 'NEW', badgeCls: 'badge-green-soft' },
            { label: '高股息红利资产', badge: '', badgeCls: '' }
          ]
        : [];
      const all = [...base, ...extra];
      exploreGroup.innerHTML =
        all
          .map((it) => {
            const b = it.badge ? `<span class="chip-badge ${it.badgeCls}">${escapeHtml(it.badge)}</span>` : '';
            return `<span class="chip" data-kw="${escapeHtml(it.label)}">${b}<span>${escapeHtml(it.label)}</span></span>`;
          })
          .join('') +
        `<span class="chip chip-more" title="${exploreExtra ? '收起' : '更多发现'}">${exploreExtra ? '‹' : '›'}</span>`;

      exploreGroup.querySelectorAll('.chip:not(.chip-more)').forEach((chip) => {
        chip.addEventListener('click', () => {
          const text = chip.getAttribute('data-kw') || chip.textContent.replace(/独家|热|NEW/g, '').trim();
          addSearchHistory(text);
          ctx.navigate('search-results', { q: text });
        });
      });
      exploreGroup.querySelector('.chip-more')?.addEventListener('click', () => {
        exploreExtra = !exploreExtra;
        renderExplore();
      });
    };
    renderExplore();

    root.querySelectorAll('.section-actions .action-item').forEach((act) => {
      const txt = act.textContent.trim();
      if (txt.includes('换一换')) {
        act.addEventListener('click', () => {
          batchIdx = (batchIdx + 1) % exploreBatches.length;
          renderExplore();
          ctx.toast('已换一批热门信号');
        });
      } else if (txt.includes('隐藏')) {
        act.addEventListener('click', () => {
          const hidden = exploreGroup.style.display === 'none';
          exploreGroup.style.display = hidden ? 'flex' : 'none';
          act.textContent = hidden ? '隐藏' : '展开';
        });
      }
    });
  }

  root.querySelector('.banner-slot')?.addEventListener('click', () => ctx.navigate('search-campaign'));

  const rankMap = ['intel-pboc-liquidity', 'intel-eu-ev', 'intel-foreign-flow', 'intel-nvda-next', 'intel-claude-next'];
  root.querySelectorAll('.board-card-orange .top-rank-item, .board-card-orange .plain-rank-item').forEach((row, idx) => {
    row.addEventListener('click', () => {
      ctx.navigate('report-detail', { id: rankMap[idx % rankMap.length] });
    });
  });

  root.querySelector('.board-card-orange .board-more, .board-card-orange .board-card-top .more-link')?.addEventListener('click', () => {
    ctx.navigate('trend-board', { tab: 'hot' });
  });

  const carousel = root.querySelector('.board-carousel');
  const greenCard = root.querySelector('.board-card-green');
  if (greenCard) {
    greenCard.innerHTML = `
      <div class="board-watermark board-watermark-green" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M4 17L9.5 11.5L13.5 15L20 7.5" stroke="#0EA84D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M15.5 7.5H20V12" stroke="#0EA84D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="board-watermark-text">INDUSTRY</span>
      </div>
      <div class="board-card-top">
        <span class="art-title-hot">
          <span class="dark-part">行业</span><span class="green-part">热榜</span>
          <svg class="art-title-swoosh" viewBox="0 0 68 7" fill="none">
            <path d="M2 5.2C18 1.5 42 1.2 65 4.5" stroke="#11C75D" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.72"/>
          </svg>
        </span>
        <span class="board-more" id="greenBoardMore">
          <span>更多</span>
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path d="M4.2 2.5L7.8 6L4.2 9.5" stroke="#161B21" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </div>
      <div class="top-rank-list">
        <div class="top-rank-item" data-report-id="intel-nvda-next">
          <div class="thumb-box">
            <span class="rank-corner rank-g1">1</span>
            <img src="assets/extracted/img_eeadb9f6b4e0.jpg" alt="北美云厂液冷招标" />
          </div>
          <div class="top-rank-info">
            <div class="top-rank-title-row">
              <span class="top-rank-title">北美云厂液冷机柜招标提速</span>
            </div>
            <div class="top-rank-desc">GB300 单卡功耗突破带动液冷翻倍</div>
          </div>
          <span class="trend-green">↗</span>
        </div>
        <div class="top-rank-item" data-report-id="intel-cowos-hbm">
          <div class="thumb-box">
            <span class="rank-corner rank-g2">2</span>
            <img src="assets/extracted/img_82b2f0f2ce64.jpg" alt="先进封装追踪" />
          </div>
          <div class="top-rank-info">
            <div class="top-rank-title-row">
              <span class="top-rank-title">台积电 CoWoS 先进封装追踪</span>
              <span class="chip-badge badge-green-soft">赛道</span>
            </div>
            <div class="top-rank-desc">HBM4 堆叠良率与设备交付周期</div>
          </div>
        </div>
        <div class="top-rank-item" data-report-id="intel-foreign-flow">
          <div class="thumb-box">
            <span class="rank-corner rank-g3">3</span>
            <img src="assets/extracted/img_d4c2b9735901.jpg" alt="特高压出海" />
          </div>
          <div class="top-rank-info">
            <div class="top-rank-title-row">
              <span class="top-rank-title">外资基金加仓特高压红利龙头</span>
            </div>
            <div class="top-rank-desc">电网出海订单能见度延至 2027</div>
          </div>
          <span class="trend-green">热</span>
        </div>
      </div>
      <div class="plain-rank-list">
        <div class="plain-rank-item" data-kw="特高压设备出海">
          <div class="plain-rank-left"><span class="rank-num">4</span><span class="plain-rank-text">特高压设备出海</span></div>
          <span class="plain-rank-heat">368w热度</span>
        </div>
        <div class="plain-rank-item" data-kw="银发经济消费趋势">
          <div class="plain-rank-left"><span class="rank-num">5</span><span class="plain-rank-text">银发经济消费趋势</span></div>
          <span class="plain-rank-heat">294w热度</span>
        </div>
        <div class="plain-rank-item" data-kw="2027 宏观策略展望">
          <div class="plain-rank-left"><span class="rank-dot" style="background:#11C75D;"></span><span class="plain-rank-text">2027 宏观策略展望</span></div>
          <span class="trend-green">↗</span>
        </div>
        <div class="plain-rank-item" data-kw="汽车智能化渗透率">
          <div class="plain-rank-left"><span class="rank-num">7</span><span class="plain-rank-text">汽车智能化渗透率</span></div>
          <span class="plain-rank-heat">156w热度</span>
        </div>
        <div class="plain-rank-item" data-kw="医疗器械集采出清">
          <div class="plain-rank-left"><span class="rank-num">8</span><span class="plain-rank-text">医疗器械集采出清</span><span class="chip-badge badge-green">新</span></div>
          <span class="plain-rank-heat">92w热度</span>
        </div>
      </div>`;

    greenCard.querySelector('.board-card-top')?.addEventListener('click', () => {
      ctx.navigate('trend-board', { tab: 'industry' });
    });
    greenCard.querySelectorAll('.top-rank-item[data-report-id]').forEach((item) => {
      item.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: item.getAttribute('data-report-id') });
      });
    });
    greenCard.querySelectorAll('.plain-rank-item[data-kw]').forEach((row) => {
      row.addEventListener('click', () => {
        const kw = row.getAttribute('data-kw') || '';
        if (kw) addSearchHistory(kw);
        ctx.navigate('search-results', { q: kw });
      });
    });
  }

  if (carousel && !carousel.parentElement?.querySelector('.board-dots')) {
    const dotsRow = document.createElement('div');
    dotsRow.className = 'board-dots';
    dotsRow.innerHTML = `
      <button type="button" class="board-dot is-orange" data-board-idx="0" aria-label="今日热搜"></button>
      <button type="button" class="board-dot" data-board-idx="1" aria-label="行业热榜"></button>`;
    carousel.after(dotsRow);

    const dotBtns = dotsRow.querySelectorAll('.board-dot');
    const syncBoardDots = () => {
      const maxScroll = Math.max(1, carousel.scrollWidth - carousel.clientWidth);
      const showGreen = carousel.scrollLeft > maxScroll * 0.4;
      dotBtns[0]?.classList.toggle('is-orange', !showGreen);
      dotBtns[1]?.classList.toggle('is-green', showGreen);
    };
    carousel.addEventListener('scroll', syncBoardDots, { passive: true });
    dotBtns[0]?.addEventListener('click', () => carousel.scrollTo({ left: 0, behavior: 'smooth' }));
    dotBtns[1]?.addEventListener('click', () => carousel.scrollTo({ left: carousel.scrollWidth - carousel.clientWidth, behavior: 'smooth' }));
  }

  const miniCards = root.querySelectorAll('.mini-feature-card');
  miniCards[0]?.addEventListener('click', () => ctx.navigate('vip-pro'));
  miniCards[1]?.addEventListener('click', () => ctx.navigate('source-manage'));
}

function bindSearchInput(root, ctx) {
  root.querySelector('.back-btn')?.addEventListener('click', () => ctx.goBack());

  let activeMode = ctx.route.params.mode === 'ai' ? 'ai' : 'all';
  const initialQuery = String(ctx.route.params.q || '').trim();
  const modeTabs = root.querySelectorAll('.mode-tab');
  const input = root.querySelector('#searchInput');

  const syncModeUi = () => {
    modeTabs.forEach((t, idx) => t.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0)));
    if (input) {
      input.placeholder = activeMode === 'ai' ? '输入你想了解的问题' : '输入关键词、公司或机构';
    }
  };
  syncModeUi();

  modeTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      activeMode = idx === 1 ? 'ai' : 'all';
      syncModeUi();
      renderSuggests(input?.value);
    });
  });

  const goSearch = (q) => {
    const raw = String(q || '').trim();
    if (!raw) {
      ctx.toast(activeMode === 'ai' ? '请输入想咨询的情报问题' : '请输入搜索关键词');
      input?.focus();
      return;
    }
    const query = raw;
    addSearchHistory(query);
    ctx.navigate('search-results', { q: query, mode: activeMode === 'ai' ? 'ai' : undefined });
  };

  const suggestList = root.querySelector('#suggestList');
  const feedbackWrap = suggestList?.querySelector('.feedback-wrap');
  const renderSuggests = (keyword) => {
    if (!suggestList) return;
    const q = String(keyword || '').trim();
    if (!q) {
      const ai = activeMode === 'ai';
      suggestList.innerHTML = '<div class="query-guide"><img src="assets/media/' +
        (ai ? 'kk_verified.png' : 'kk_history.png') + '" alt=""><strong>' +
        (ai ? '你想了解什么？' : '从一个关键词开始') + '</strong><p>' +
        (ai ? '提交问题后，AI 会检索资料并标注来源。' : '输入公司、行业或事件，查找相关资讯。') +
        '</p></div>';
      return;
    }
    const rows = searchHints(q, getState().intelItems.map(item => item.title));

    const iconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9AA3AE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`;
    const arrowSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#B0B8C1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="17" x2="7" y2="7"/><polyline points="7 16 7 7 16 7"/></svg>`;

    const itemsHtml = rows
      .map((text) => {
        const hlToken = q;
        const idx = text.toLowerCase().indexOf(hlToken.toLowerCase());
        let labelHtml = escapeHtml(text);
        if (idx >= 0) {
          const before = escapeHtml(text.slice(0, idx));
          const mid = escapeHtml(text.slice(idx, idx + hlToken.length));
          const after = escapeHtml(text.slice(idx + hlToken.length));
          labelHtml = `${before}<span class="kw-highlight">${mid}</span>${after}`;
        }
        return `
          <div class="suggest-item" data-q="${escapeHtml(text)}">
            <div class="suggest-left">${iconSvg}<span class="suggest-text">${labelHtml}</span></div>
            <span class="suggest-fill-arrow" title="填入搜索框">${arrowSvg}</span>
          </div>`;
      })
      .join('');

    suggestList.innerHTML = itemsHtml;
    if (feedbackWrap) suggestList.appendChild(feedbackWrap);

    suggestList.querySelectorAll('.suggest-item').forEach((item) => {
      const kw = item.getAttribute('data-q') || item.querySelector('.suggest-text')?.textContent?.trim();
      item.querySelector('.suggest-fill-arrow')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (input && kw) {
          input.value = kw;
          input.focus();
          renderSuggests(kw);
        }
      });
      item.addEventListener('click', () => {
        if (input && kw) input.value = kw;
        goSearch(kw);
      });
    });
  };

  if (input && initialQuery) {
    input.value = initialQuery;
  }
  renderSuggests(initialQuery);

  if (input) {
    input.focus();
    if (initialQuery) {
      try {
        input.setSelectionRange(initialQuery.length, initialQuery.length);
      } catch {
        /* 忽略不支持选区的环境 */
      }
    }
    input.addEventListener('input', () => renderSuggests(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        goSearch(input.value);
      }
    });
  }

  root.querySelector('.search-submit-btn')?.addEventListener('click', () => {
    goSearch(input?.value);
  });

  root.querySelector('.scan-btn')?.addEventListener('click', () => {
    openQrScanSheet(ctx, {
      onRecognized: (_id, label) => {
        if (input) {
          input.value = label;
          renderSuggests(label);
        }
        goSearch(label);
      }
    });
  });

  root.querySelector('.feedback-btn')?.addEventListener('click', () => ctx.navigate('survey-feedback'));
}

function bindSearchResults(root, ctx, isEmptyMode = false) {
  const query = String(ctx.route.params.q || '').trim();
  if (!query && !isEmptyMode) {
    ctx.navigate('search-input', { mode: ctx.route.params.mode }, { replace: true });
    return;
  }
  let activeMode = ctx.route.params.mode === 'ai' ? 'ai' : 'all';
  const requestedTab = String(ctx.route.params.tab || '').trim();
  const input = root.querySelector('#searchInput');
  const clearBtn = root.querySelector('.search-clear-btn');
  const barRow = root.querySelector('.search-bar-row');

  const aiState = {
    status: 'idle', // 'idle' | 'waiting_live' | 'loading' | 'streaming' | 'success' | 'empty_query' | 'empty_sources' | 'error'
    result: null,
    streamingText: '',
    streamingTtftMs: 0,
    errorCode: '',
    errorMsg: '',
    retryable: true,
    reqSeq: 0,
    abortController: null,
    lastLiveSeq: -1
  };
  let renderDeepSearchPanel = () => {};

  function cancelAiRequest() {
    aiState.reqSeq += 1;
    if (aiState.abortController) {
      aiState.abortController.abort();
      aiState.abortController = null;
    }
  }

  if (barRow && !barRow.querySelector('.sr-back-btn')) {
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'sr-back-btn';
    backBtn.setAttribute('aria-label', '返回上一页');
    backBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
    backBtn.addEventListener('click', () => {
      cancelAiRequest();
      ctx.goBack();
    });
    barRow.prepend(backBtn);
  }

  const navigateWithQuery = (nextQ) => {
    const raw = String(nextQ || '').trim();
    if (!raw && activeMode === 'ai') {
      cancelAiRequest();
      aiState.status = 'empty_query';
      aiState.result = null;
      aiState.errorCode = 'EMPTY_QUESTION';
      aiState.errorMsg = '请输入想咨询的情报问题后再发起 AI 问答。';
      renderDeepSearchPanel();
      ctx.toast('请输入想咨询的情报问题');
      input?.focus();
      return;
    }
    if (!raw) { ctx.toast('请输入搜索关键词'); input?.focus(); return; }
    const clean = raw;
    cancelAiRequest();
    addSearchHistory(clean);
    ctx.navigate('search-results', { q: clean, mode: activeMode === 'ai' ? 'ai' : undefined });
  };

  if (input) {
    input.value = query;
    input.style.width = `${Math.max(60, Math.min(180, query.length * 14))}px`;
    if (clearBtn) clearBtn.style.display = input.value ? 'flex' : 'none';
    input.addEventListener('input', () => {
      input.style.width = `${Math.max(28, Math.min(180, input.value.length * 14))}px`;
      if (clearBtn) clearBtn.style.display = input.value ? 'flex' : 'none';
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        navigateWithQuery(input.value);
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      cancelAiRequest();
      ctx.navigate('search-input', { mode: activeMode });
    });
  }

  root.querySelector('.search-btn')?.addEventListener('click', () => {
    navigateWithQuery(input ? input.value : query);
  });

  root.querySelector('.filter-icons, .filter-funnel-wrap')?.addEventListener('click', () => {
    const currentQ = String(input?.value || '').trim() || query;
    ctx.navigate('search-filter', { q: currentQ, mode: activeMode === 'ai' ? 'ai' : undefined });
  });

  root.querySelectorAll('.sub-pill').forEach((el) => {
    const label = el.textContent.trim();
    el.classList.toggle('active', label === query || (label === '全部' && !['AI 算力', '半导体', '光模块', '云厂开支', '液冷芯片'].includes(query)));
    el.addEventListener('click', () => {
      root.querySelectorAll('.sub-pill').forEach((t) => t.classList.remove('active'));
      el.classList.add('active');
      const base = ctx.route.params.base || query;
      const next = label === '全部' ? base : label;
      if (next === query) return;
      cancelAiRequest();
      ctx.navigate('search-results', { q: next, base, mode: activeMode });
    });
  });

  if (isEmptyMode) {
    const emptyPrimaryTabs = [...root.querySelectorAll('.primary-tab')];
    const validEmptyTabs = emptyPrimaryTabs.map((t) => t.textContent.trim());
    let activeEmptyTab = validEmptyTabs.includes(requestedTab)
      ? requestedTab
      : root.querySelector('.primary-tab.active')?.textContent?.trim() || validEmptyTabs[0] || '综合';

    const goRealSearchResults = ({ tab = activeEmptyTab, mode = activeMode } = {}) => {
      const targetQ = String(input?.value || '').trim() || query;
      addSearchHistory(targetQ);
      ctx.navigate('search-results', {
        q: targetQ,
        tab: tab || undefined,
        mode: mode === 'ai' ? 'ai' : undefined
      });
    };

    root.querySelectorAll('.mode-tab').forEach((el, idx) => {
      el.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0));
      el.addEventListener('click', () => {
        const nextMode = idx === 1 ? 'ai' : 'all';
        activeMode = nextMode;
        root.querySelectorAll('.mode-tab').forEach((t, ti) => t.classList.toggle('active', ti === idx));
        goRealSearchResults({ tab: activeEmptyTab, mode: nextMode });
      });
    });

    emptyPrimaryTabs.forEach((el) => {
      const tabLabel = el.textContent.trim();
      el.classList.toggle('active', tabLabel === activeEmptyTab);
      el.addEventListener('click', () => {
        activeEmptyTab = tabLabel;
        emptyPrimaryTabs.forEach((t) => t.classList.toggle('active', t === el));
        goRealSearchResults({ tab: tabLabel, mode: activeMode });
      });
    });

    root.querySelector('.empty-cta-dark, .empty-cta-btn')?.addEventListener('click', () => {
      const result = addTrackedKeyword(query);
      ctx.toast(result.message);
      ctx.navigate('reminder-settings');
      document.getElementById('remTrackCard')?.scrollIntoView({block: 'start'});
    });
    return;
  }

  const feedFlow = root.querySelector('main.feed-flow');
  const rankCard = root.querySelector('.rank-card');
  const dualGrid = root.querySelector('.dual-grid');
  const sourceCard = root.querySelector('.source-card');
  const topicCard = root.querySelector('.topic-card');
  const matchedItems = searchIntel(query);

  // 动态将搜索结果写入热榜列表
  const rankBrand = root.querySelector('.rank-title-brand');
  if (rankBrand) rankBrand.textContent = query.slice(0, 8);

  const renderRankList = (items) => {
    const rankList = root.querySelector('.rank-list');
    if (!rankList) return;
    const list = items.length ? items : getState().intelItems.slice(0, 4);
    const heats = ['6.8万', '6.2万', '5.4万', '4.3万', '3.1万', '2.6万', '1.9万'];
    rankList.innerHTML = list
      .slice(0, 5)
      .map((item, idx) => {
        const topCls = idx < 3 ? ` top${idx + 1}` : '';
        const hotBadge = idx === 0 ? '<span class="tag-hot">热</span>' : '';
        return `
          <div class="rank-item" data-report-id="${escapeHtml(item.id)}">
            <div class="rank-left">
              <span class="rank-num${topCls}">${idx + 1}</span>
              <span class="rank-text">${escapeHtml(item.shortTitle || item.title)}</span>
              ${hotBadge}
            </div>
            <span class="rank-hot">${heats[idx] || '1.8万'}</span>
          </div>`;
      })
      .join('');

    rankList.querySelectorAll('.rank-item').forEach((row) => {
      row.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: row.getAttribute('data-report-id') });
      });
    });
  };
  renderRankList(matchedItems);

  // 实时公开资讯检索区块（免费公开源直连，支持详情与一键打开原文，兼顾自然语言问题检索）
  let liveState = {
    loading: true,
    items: [],
    sources: [],
    effectiveQuery: query,
    isNaturalLanguage: false,
    allFailed: false,
    expanded: false,
    reqSeq: 0,
    promise: null
  };
  const primaryTabs = [...root.querySelectorAll('.primary-tab')];
  const validPrimaryTabs = primaryTabs.map((t) => t.textContent.trim());
  let activePrimaryTab = validPrimaryTabs.includes(requestedTab) ? requestedTab : '综合';
  let livePanel = null;

  const ensureLivePanel = () => {
    if (!feedFlow) return null;
    if (!livePanel) {
      livePanel = document.createElement('section');
      livePanel.className = 'live-search-panel';
      const aiPanel = feedFlow.querySelector('.deepsearch-panel');
      if (aiPanel) aiPanel.after(livePanel);
      else feedFlow.prepend(livePanel);
    }
    return livePanel;
  };

  const getFilteredLiveItems = () => {
    if (activePrimaryTab === '早八简报') {
      const briefs = liveState.items.filter((it) => it.liveProvider === 'wscn-live');
      return briefs.length ? briefs : liveState.items;
    }
    if (activePrimaryTab === '研报') {
      const articles = liveState.items.filter((it) => it.liveProvider !== 'wscn-live');
      return articles.length ? articles : liveState.items;
    }
    return liveState.items;
  };

  const renderLivePanel = () => {
    const panel = ensureLivePanel();
    if (!panel) return;
    const shouldShow = ['综合', '早八简报', '研报'].includes(activePrimaryTab);
    panel.style.display = shouldShow ? '' : 'none';
    if (!shouldShow) return;

    if (liveState.loading) {
      panel.innerHTML = `
        <div class="live-search-head">
          <div class="live-search-title-wrap">
            <span class="live-dot is-pulse"></span>
            <strong class="live-search-title">公开可信信源</strong>
            <span class="live-search-count">检索中…</span>
          </div>
          <span class="live-search-sub">官方目录 · 媒体 · 社区</span>
        </div>
        <div class="live-skeleton-list">
          <div class="live-skeleton-row"></div>
          <div class="live-skeleton-row"></div>
          <div class="live-skeleton-row"></div>
        </div>`;
      return;
    }

    const staticSource = liveState.sources.find((s) => s.kind === 'static');
    const onlineSources = liveState.sources.filter((s) => s.kind !== 'static');
    const onlineOkSources = onlineSources.filter((s) => s.status === 'ok').length;
    const filtered = getFilteredLiveItems();
    const visible = liveState.expanded ? filtered : filtered.slice(0, 6);

    if (liveState.allFailed) {
      panel.innerHTML = `
        <div class="live-search-head">
          <div class="live-search-title-wrap">
            <span class="live-dot is-warn"></span>
            <strong class="live-search-title">公开可信信源</strong>
          </div>
          <button type="button" class="live-refresh-btn" data-live-retry>重试</button>
        </div>
        <div class="live-empty-box">
          暂未连上公开资讯源（可能处于离线状态或网络超时），下方仍可浏览本地演示情报。
        </div>`;
      panel.querySelector('[data-live-retry]')?.addEventListener('click', () => {
        runLiveSearch(true);
        if (activeMode === 'ai') triggerAiAsk({ refreshLive: false });
      });
      return;
    }

    if (!filtered.length) {
      const hintQuery =
        liveState.effectiveQuery && liveState.effectiveQuery !== query
          ? `（核心词「${escapeHtml(liveState.effectiveQuery)}」）`
          : '';
      panel.innerHTML = `
        <div class="live-search-head">
          <div class="live-search-title-wrap">
            <span class="live-dot"></span>
            <strong class="live-search-title">公开可信信源</strong>
            <span class="live-search-count">0 条</span>
          </div>
          <button type="button" class="live-refresh-btn" data-live-retry>刷新</button>
        </div>
        <div class="live-empty-box">
          暂未在公开源中找到与「${escapeHtml(query)}」${hintQuery}直接匹配的条目，建议换一个更简短的关键词（如 OpenAI、统计局、arXiv、AI）。
        </div>`;
      panel.querySelector('[data-live-retry]')?.addEventListener('click', () => {
        runLiveSearch(true);
        if (activeMode === 'ai') triggerAiAsk({ refreshLive: false });
      });
      return;
    }

    const rowsHtml = visible
      .map((item) => {
        const tierMeta = getTierBadgeMeta(item);
        const sourceLabel = item.shortSource || item.source || item.sourceHost || '公开信源';
        const staleTag = item.stale ? '<span class="live-stale-pill">待更新</span>' : '';
        const sameTopicHtml = renderSameTopicHtml(item);
        const summaryHtml = item.isAuthorityFeed || item.summary === item.title
          ? ''
          : `<p class="live-news-summary">${escapeHtml(item.summary)}</p>`;
        return `
          <article class="live-news-card" data-live-id="${escapeHtml(item.id)}">
            <div class="live-news-top">
              <div class="live-tag-group">
                <span class="live-tag ${tierMeta.cls}">${escapeHtml(item.sourceTierLabel || tierMeta.label)}</span>
                ${staleTag}
              </div>
              <span class="live-meta">${escapeHtml(sourceLabel)} · ${escapeHtml(item.timeLabel)}</span>
            </div>
            <h4 class="live-news-title">${escapeHtml(item.title)}</h4>
            ${summaryHtml}
            ${sameTopicHtml}
            <div class="live-news-foot">
              <span class="live-host">${escapeHtml(item.sourceHost || '公开信源')}</span>
              <div class="live-actions">
                <button type="button" class="live-detail-btn" data-live-detail="${escapeHtml(item.id)}">详情<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
                <button type="button" class="live-open-btn" data-live-url="${escapeHtml(item.sourceUrl)}">原文<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h14v-5M12 12 20 4m-7 0h7v7"/></svg></button>
              </div>
            </div>
          </article>`;
      })
      .join('');

    const moreHtml =
      filtered.length > 6
        ? `<button type="button" class="live-more-btn" data-live-toggle>${
            liveState.expanded ? '收起部分结果' : `展开全部 ${filtered.length} 条信源结果`
          }</button>`
        : '';

    const sourceStatusText = staticSource
      ? `权威库(${staticSource.count}) + ${onlineOkSources}/${onlineSources.length} 在线`
      : `${onlineOkSources}/${onlineSources.length} 源在线`;

    panel.innerHTML = `
      <div class="live-search-head">
        <div class="live-search-title-wrap">
          <span class="live-dot"></span>
          <strong class="live-search-title">公开可信信源</strong>
          <span class="live-search-count">共 ${filtered.length} 条</span>
        </div>
        <div class="live-head-right">
          <span class="live-search-sub">${escapeHtml(sourceStatusText)}</span>
          <button type="button" class="live-refresh-btn" data-live-retry>刷新</button>
        </div>
      </div>
      <div class="live-news-list">${rowsHtml}</div>
      ${moreHtml}`;

    panel.querySelector('[data-live-retry]')?.addEventListener('click', () => {
      runLiveSearch(true);
      if (activeMode === 'ai') triggerAiAsk({ refreshLive: false });
    });
    panel.querySelector('[data-live-toggle]')?.addEventListener('click', () => {
      liveState.expanded = !liveState.expanded;
      renderLivePanel();
    });
    panel.querySelectorAll('[data-live-url]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const url = btn.getAttribute('data-live-url');
        if (!openExternalUrl(url)) {
          ctx.toast('原文链接无效');
        }
      });
    });
    bindCrossUrlButtons(panel, ctx);
    panel.querySelectorAll('.live-news-card').forEach((card) => {
      card.addEventListener('click', () => {
        const reportId = card.getAttribute('data-live-id');
        if (reportId) ctx.navigate('report-detail', { id: reportId });
      });
    });
    panel.querySelectorAll('[data-live-detail]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const reportId = btn.getAttribute('data-live-detail');
        if (reportId) ctx.navigate('report-detail', { id: reportId });
      });
    });
  };

  const runLiveSearch = (force = false) => {
    const seq = ++liveState.reqSeq;
    liveState.loading = true;
    renderLivePanel();
    const task = (async () => {
      try {
        const res = await searchLiveNews(query, { force });
        if (seq !== liveState.reqSeq || !root.isConnected) return null;
        registerLiveIntelItems(res.items);
        liveState.loading = false;
        liveState.items = res.items;
        liveState.sources = res.sources;
        liveState.effectiveQuery = res.effectiveQuery || query;
        liveState.isNaturalLanguage = Boolean(res.isNaturalLanguage);
        liveState.allFailed = Boolean(res.allFailed);
        renderLivePanel();
        return res;
      } catch {
        if (seq !== liveState.reqSeq || !root.isConnected) return null;
        liveState.loading = false;
        liveState.items = [];
        liveState.allFailed = true;
        renderLivePanel();
        return null;
      }
    })();
    liveState.promise = task;
    return task;
  };

  runLiveSearch(false);

  // AI 问情报 DeepSearch 真实公开资料分析面板（仅用户主动进入/切换 AI 模式时请求）
  renderDeepSearchPanel = () => {
    if (!feedFlow) return;
    let panel = feedFlow.querySelector('.deepsearch-panel');
    if (activeMode !== 'ai') {
      panel?.remove();
      return;
    }
    if (!panel) {
      panel = document.createElement('section');
      panel.className = 'deepsearch-panel';
      feedFlow.prepend(panel);
    }

    const queryMetaHtml =
      liveState.effectiveQuery && liveState.effectiveQuery !== query
        ? `<div class="deepsearch-submeta">已提炼公开检索词：「${escapeHtml(liveState.effectiveQuery)}」</div>`
        : '';

    if (aiState.status === 'waiting_live' || aiState.status === 'loading') {
      const stageBadge = aiState.status === 'waiting_live' ? '检索公开源' : 'AI 分析中';
      const stageDesc =
        aiState.status === 'waiting_live'
          ? '正在等待实时公开资讯检索完成，随后仅基于公开资料生成回答…'
          : `已获取 ${selectPublicSources(liveState.items).length} 条实时公开资料，AI 正在提炼事实、推断与建议…`;
      panel.innerHTML = `
        <div class="deepsearch-head">
          <span class="deepsearch-title">AI 问情报 · 「${escapeHtml(query.slice(0, 26))}」</span>
          <span class="deepsearch-badge">${stageBadge}</span>
        </div>
        ${queryMetaHtml}
        <div class="deepsearch-status-note">
          <span class="live-dot is-pulse"></span>
          <span>${escapeHtml(stageDesc)}</span>
        </div>
        <div class="deepsearch-skeleton">
          <div class="live-skeleton-row"></div>
          <div class="live-skeleton-row"></div>
        </div>`;
      return;
    }

    if (aiState.status === 'streaming') {
      const existingStreamEl = panel.querySelector('[data-ai-stream-text]');
      if (existingStreamEl) {
        existingStreamEl.textContent = aiState.streamingText;
        const ttftEl = panel.querySelector('[data-ai-stream-ttft]');
        if (ttftEl && aiState.streamingTtftMs > 0) {
          ttftEl.textContent = `首字 ${(aiState.streamingTtftMs / 1000).toFixed(1)}s`;
        }
        return;
      }
      const ttftLabel = aiState.streamingTtftMs > 0 ? `首字 ${(aiState.streamingTtftMs / 1000).toFixed(1)}s` : '实时输出中';
      panel.innerHTML = `
        <div class="deepsearch-head">
          <span class="deepsearch-title">AI 问情报 · 「${escapeHtml(query.slice(0, 26))}」</span>
          <span class="deepsearch-badge" data-ai-stream-ttft>${escapeHtml(ttftLabel)}</span>
        </div>
        ${queryMetaHtml}
        <div class="deepsearch-stream-box"><span class="deepsearch-stream-text" data-ai-stream-text>${escapeHtml(aiState.streamingText)}</span><span class="ai-stream-cursor" aria-hidden="true"></span></div>
        <div class="deepsearch-disclaimer">正在基于公开资料实时生成，完成后自动结构化并关联可点击来源…</div>`;
      return;
    }

    if (aiState.status === 'empty_query' || aiState.status === 'empty_sources') {
      const badge = aiState.status === 'empty_query' ? '待输入问题' : '暂无公开源';
      const retryBtn =
        aiState.status === 'empty_sources'
          ? `<button type="button" class="deepsearch-action-btn" data-ai-retry-live>重新检索公开源</button>`
          : '';
      panel.innerHTML = `
        <div class="deepsearch-head">
          <span class="deepsearch-title">AI 问情报</span>
          <span class="deepsearch-badge is-muted">${badge}</span>
        </div>
        ${queryMetaHtml}
        <div class="deepsearch-empty-box">${escapeHtml(aiState.errorMsg)}</div>
        ${retryBtn ? `<div class="deepsearch-foot-actions">${retryBtn}</div>` : ''}`;
      panel.querySelector('[data-ai-retry-live]')?.addEventListener('click', () => {
        triggerAiAsk({ refreshLive: true });
      });
      return;
    }

    if (aiState.status === 'error') {
      const isLiveFail = aiState.errorCode === 'LIVE_FAILED';
      const retryLabel = isLiveFail ? '重新检索并重试' : '重新生成';
      panel.innerHTML = `
        <div class="deepsearch-head">
          <span class="deepsearch-title">AI 问情报 · 「${escapeHtml(query.slice(0, 26))}」</span>
          <span class="deepsearch-badge is-warn">暂未完成</span>
        </div>
        ${queryMetaHtml}
        <div class="deepsearch-error-box">${escapeHtml(aiState.errorMsg || 'AI 服务暂时不可用，请稍后重试。')}</div>
        ${
          aiState.retryable
            ? `<div class="deepsearch-foot-actions"><button type="button" class="deepsearch-action-btn" data-ai-retry>${retryLabel}</button></div>`
            : ''
        }`;
      panel.querySelector('[data-ai-retry]')?.addEventListener('click', () => {
        triggerAiAsk({ refreshLive: isLiveFail });
      });
      return;
    }

    if (aiState.status !== 'success' || !aiState.result) {
      panel.innerHTML = `
        <div class="deepsearch-head">
          <span class="deepsearch-title">AI 问情报</span>
          <span class="deepsearch-badge is-muted">就绪</span>
        </div>
        <div class="deepsearch-empty-box">点击下方按钮，基于当前实时公开资料生成分析回答。</div>
        <div class="deepsearch-foot-actions"><button type="button" class="deepsearch-action-btn" data-ai-start>立即生成 AI 分析</button></div>`;
      panel.querySelector('[data-ai-start]')?.addEventListener('click', () => triggerAiAsk({ refreshLive: false }));
      return;
    }

    const res = aiState.result;
    const totalSources = res.citations.length;
    const citedCount = res.citedIndices.length || totalSources;
    const hasStructured =
      res.sections.facts.length > 0 || res.sections.inference.length > 0 || res.sections.advice.length > 0;

    const renderSectionBlock = (label, cls, items) => {
      if (!items.length) return '';
      return `
        <div class="deepsearch-sec">
          <div class="deepsearch-sec-head"><span class="deepsearch-sec-tag ${cls}">${label}</span></div>
          <ul class="deepsearch-sec-list">
            ${items
              .map((line) => `<li>${formatCitedTextHtml(line, totalSources)}</li>`)
              .join('')}
          </ul>
        </div>`;
    };

    const bodyHtml = hasStructured
      ? [
          renderSectionBlock('事实', 'is-fact', res.sections.facts),
          renderSectionBlock('推断', 'is-infer', res.sections.inference),
          renderSectionBlock('建议', 'is-advice', res.sections.advice)
        ].join('')
      : `<div class="deepsearch-plain">${res.answer
          .split('\n')
          .filter((l) => l.trim())
          .map((l) => `<p>${formatCitedTextHtml(l.trim(), totalSources)}</p>`)
          .join('')}</div>`;

    const sourcesHtml = res.citations
      .map((src) => {
        const safeHref = isSafeHttpUrl(src.url) ? src.url : '';
        const citedBadge = src.cited ? '<span class="ai-src-cited">已引用</span>' : '';
        const detailBtn = src.reportId
          ? `<button type="button" class="ai-src-detail" data-ai-report-id="${escapeHtml(src.reportId)}">详情</button>`
          : '';
        const linkHtml = safeHref
          ? `<a class="ai-source-link" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" data-ai-ext-url="${escapeHtml(safeHref)}">${escapeHtml(src.title)}</a>`
          : `<span class="ai-source-title-text">${escapeHtml(src.title)}</span>`;
        const fmtPub = (() => {
          const raw = String(src.publishedAt || '').trim();
          const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(raw);
          if (!m) return raw;
          return m[4] === '00' && m[5] === '00' ? `${m[2]}-${m[3]}` : `${m[2]}-${m[3]} ${m[4]}:${m[5]}`;
        })();
        const metaText = [src.source, src.sourceTierLabel, fmtPub].filter(Boolean).join(' · ');
        return `
          <div class="ai-source-item" data-ai-source-idx="${src.index}">
            <span class="ai-source-num">[${src.index}]</span>
            <div class="ai-source-main">
              <div class="ai-source-top">${linkHtml}</div>
              <div class="ai-source-meta">
                <span>${escapeHtml(metaText || '公开信源')}</span>
                ${citedBadge}
              </div>
            </div>
            <div class="ai-source-ops">
              ${detailBtn}
              ${
                safeHref
                  ? `<a class="ai-src-open" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" data-ai-ext-url="${escapeHtml(safeHref)}">原文 ↗</a>`
                  : ''
              }
            </div>
          </div>`;
      })
      .join('');

    const metrics = res.metrics || null;
    const baseMetricsLabel = metrics?.fromCache
      ? '已缓存'
      : metrics
        ? `${metrics.streamed ? '流式 · ' : ''}首字 ${(Number(metrics.ttftMs || 0) / 1000).toFixed(1)}s · 总计 ${(Number(metrics.totalMs || 0) / 1000).toFixed(1)}s`
        : '';
    const metricsLabel = metrics?.fallback
      ? `${baseMetricsLabel ? `${baseMetricsLabel} · ` : ''}降级摘要`
      : baseMetricsLabel;

    panel.innerHTML = `
      <div class="deepsearch-head">
        <span class="deepsearch-title">AI 问情报 · 「${escapeHtml(res.question.slice(0, 24))}」</span>
        <div class="deepsearch-head-right">
          <span class="deepsearch-badge">引用 ${citedCount}/${totalSources} 公开源</span>
          <button type="button" class="deepsearch-mini-btn" data-ai-rerun>重答</button>
        </div>
      </div>
      ${queryMetaHtml}
      <div class="deepsearch-body">${bodyHtml}</div>
      <div class="deepsearch-sources">
        <div class="deepsearch-sources-title">可核验公开来源（点击直达原文）</div>
        <div class="ai-source-list">${sourcesHtml}</div>
      </div>
      <div class="deepsearch-meta-foot">
        <div class="deepsearch-disclaimer">${escapeHtml(res.disclaimer)}</div>
        ${metricsLabel ? `<span class="ai-metrics-chip">${escapeHtml(metricsLabel)}</span>` : ''}
      </div>`;

    panel.querySelector('[data-ai-rerun]')?.addEventListener('click', () => {
      triggerAiAsk({ force: true });
    });
    panel.querySelectorAll('[data-cite-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.getAttribute('data-cite-index');
        const target = panel.querySelector(`.ai-source-item[data-ai-source-idx="${idx}"]`);
        if (target) {
          panel.querySelectorAll('.ai-source-item.is-highlight').forEach((el) => el.classList.remove('is-highlight'));
          target.classList.add('is-highlight');
          target.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
          window.setTimeout(() => target.classList.remove('is-highlight'), 1800);
        }
      });
    });
    panel.querySelectorAll('[data-ai-report-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reportId = btn.getAttribute('data-ai-report-id');
        if (reportId) ctx.navigate('report-detail', { id: reportId });
      });
    });
  };

  async function triggerAiAsk({ refreshLive = false, force = false } = {}) {
    if (activeMode !== 'ai' || !root.isConnected) return;
    cancelAiRequest();
    const seq = aiState.reqSeq;

    const currentQuestion = String(query || '').trim();
    if (!currentQuestion) {
      aiState.status = 'empty_query';
      aiState.result = null;
      aiState.errorCode = 'EMPTY_QUESTION';
      aiState.errorMsg = '请输入想咨询的情报问题。';
      renderDeepSearchPanel();
      return;
    }

    if (refreshLive || !liveState.promise) {
      aiState.status = 'waiting_live';
      aiState.result = null;
      renderDeepSearchPanel();
      runLiveSearch(refreshLive);
    } else if (liveState.loading) {
      aiState.status = 'waiting_live';
      aiState.result = null;
      renderDeepSearchPanel();
    }

    await liveState.promise;
    if (seq !== aiState.reqSeq || activeMode !== 'ai' || !root.isConnected) return;

    if (liveState.allFailed) {
      aiState.status = 'error';
      aiState.result = null;
      aiState.errorCode = 'LIVE_FAILED';
      aiState.errorMsg = '实时公开资讯源暂未连通，无法获取公开资料生成 AI 回答，请稍后重试。';
      aiState.retryable = true;
      renderDeepSearchPanel();
      return;
    }

    const publicSources = selectPublicSources(liveState.items);
    if (!publicSources.length) {
      aiState.status = 'empty_sources';
      aiState.result = null;
      aiState.errorCode = 'NO_PUBLIC_SOURCES';
      aiState.errorMsg = '暂未在公开源中找到与当前问题匹配的实时资料，为避免编造已暂停 AI 生成，请精简核心词后重试。';
      aiState.retryable = true;
      renderDeepSearchPanel();
      return;
    }

    const controller = new AbortController();
    aiState.abortController = controller;
    aiState.status = 'loading';
    aiState.streamingText = '';
    aiState.streamingTtftMs = 0;
    aiState.errorCode = '';
    aiState.errorMsg = '';
    aiState.retryable = true;
    renderDeepSearchPanel();

    try {
      const result = await askIntelAi({
        force,
        question: currentQuestion,
        liveItems: liveState.items,
        signal: controller.signal,
        onChunk: ({ text, ttftMs }) => {
          if (seq !== aiState.reqSeq || activeMode !== 'ai' || !root.isConnected) return;
          aiState.status = 'streaming';
          aiState.streamingText = text;
          aiState.streamingTtftMs = ttftMs;
          renderDeepSearchPanel();
        }
      });
      if (seq !== aiState.reqSeq || activeMode !== 'ai' || !root.isConnected) return;
      aiState.abortController = null;
      aiState.status = 'success';
      aiState.result = result;
      aiState.lastLiveSeq = liveState.reqSeq;
      renderDeepSearchPanel();
    } catch (err) {
      if (seq !== aiState.reqSeq || activeMode !== 'ai' || !root.isConnected) return;
      aiState.abortController = null;
      if (err?.code === 'ABORTED') return;
      aiState.status = 'error';
      aiState.result = null;
      aiState.errorCode = err?.code || 'UPSTREAM_ERROR';
      aiState.errorMsg = err?.message || 'AI 服务暂时不可用，请稍后重试。';
      aiState.retryable = err?.retryable !== false;
      renderDeepSearchPanel();
    }
  }

  root.querySelectorAll('.mode-tab').forEach((el, idx) => {
    el.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0));
    el.addEventListener('click', () => {
      const nextMode = idx === 1 ? 'ai' : 'all';
      if (nextMode === activeMode) return;
      activeMode = nextMode;
      root.querySelectorAll('.mode-tab').forEach((t, ti) => t.classList.toggle('active', ti === idx));
      if (activeMode === 'all') {
        cancelAiRequest();
        renderDeepSearchPanel();
      } else if (aiState.status === 'success' && aiState.result && aiState.lastLiveSeq === liveState.reqSeq) {
        renderDeepSearchPanel();
      } else {
        triggerAiAsk({ refreshLive: false });
      }
    });
  });

  if (activeMode === 'ai') {
    triggerAiAsk({ refreshLive: false });
  }

  // 一级分类 Tab 真实切换各业务区块与内容
  const showVaneTabCard = (show) => {
    if (!feedFlow) return;
    let card = feedFlow.querySelector('.sr-vane-card');
    if (!show) {
      card?.remove();
      return;
    }
    if (!card) {
      const stats = getVaneStats();
      const past = getPastVanes().slice(0, 2);
      card = document.createElement('section');
      card.className = 'sr-vane-card';
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <strong style="font-size:14px;color:#111827;">第 48 期 · 进行中风向标</strong>
          <span style="font-size:11px;font-weight:700;color:#059669;background:#ECFDF5;padding:3px 8px;border-radius:999px;">${stats.totalLabel} 人已表态</span>
        </div>
        <div style="font-size:12.5px;color:#4B5563;">当前成立占比 ${stats.yesPct}% · 存疑占比 ${stats.noPct}%</div>
        <button type="button" class="guda-primary-btn" id="srGoVaneVerify" style="height:36px;font-size:12.5px;">进入风向标核验台账 ›</button>
        <div style="border-top:1px solid #F1F5F9;padding-top:8px;display:flex;flex-direction:column;gap:8px;">
          ${past
            .map(
              (v) => `
            <div class="sr-past-row" data-vane-id="${escapeHtml(v.id)}" style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#374151;cursor:pointer;">
              <span>第 ${v.issueNo} 期 · ${escapeHtml(v.title)}</span>
              <span style="color:#6B7280;flex-shrink:0;margin-left:8px;">已过期 ›</span>
            </div>`
            )
            .join('')}
        </div>`;
      card.querySelector('#srGoVaneVerify')?.addEventListener('click', () => ctx.navigate('vane-verify'));
      card.querySelectorAll('.sr-past-row').forEach((row) => {
        row.addEventListener('click', () => ctx.navigate('vane-detail', { id: row.getAttribute('data-vane-id') }));
      });
      feedFlow.appendChild(card);
    }
  };

  const applyPrimaryTab = (tabLabel, { scroll = false } = {}) => {
    const resolved = validPrimaryTabs.includes(tabLabel) ? tabLabel : '综合';
    activePrimaryTab = resolved;
    primaryTabs.forEach((t) => {
      const isMatch = t.textContent.trim() === resolved;
      t.classList.toggle('active', isMatch);
      if (isMatch && scroll) {
        t.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
    renderLivePanel();
    showVaneTabCard(resolved === '风向');
    if (resolved === '综合') {
      if (rankCard) rankCard.style.display = '';
      if (dualGrid) dualGrid.style.display = '';
      if (sourceCard) sourceCard.style.display = '';
      if (topicCard) topicCard.style.display = '';
      renderRankList(matchedItems);
    } else if (resolved === '早八简报') {
      if (rankCard) rankCard.style.display = '';
      if (dualGrid) dualGrid.style.display = '';
      if (sourceCard) sourceCard.style.display = 'none';
      if (topicCard) topicCard.style.display = 'none';
      renderRankList(matchedItems.filter((i) => i.isBrief));
    } else if (resolved === '研报') {
      if (rankCard) rankCard.style.display = '';
      if (dualGrid) dualGrid.style.display = 'none';
      if (sourceCard) sourceCard.style.display = 'none';
      if (topicCard) topicCard.style.display = '';
      renderRankList(matchedItems);
    } else if (resolved === '信源') {
      if (rankCard) rankCard.style.display = 'none';
      if (dualGrid) dualGrid.style.display = 'none';
      if (sourceCard) sourceCard.style.display = '';
      if (topicCard) topicCard.style.display = 'none';
    } else if (resolved === '风向') {
      if (rankCard) rankCard.style.display = 'none';
      if (dualGrid) dualGrid.style.display = 'none';
      if (sourceCard) sourceCard.style.display = 'none';
      if (topicCard) topicCard.style.display = 'none';
    } else if (resolved === '专题') {
      if (rankCard) rankCard.style.display = 'none';
      if (dualGrid) dualGrid.style.display = '';
      if (sourceCard) sourceCard.style.display = 'none';
      if (topicCard) topicCard.style.display = '';
    }
  };

  primaryTabs.forEach((el) => {
    el.addEventListener('click', () => {
      applyPrimaryTab(el.textContent.trim(), { scroll: true });
    });
  });

  if (activePrimaryTab !== '综合') {
    applyPrimaryTab(activePrimaryTab, { scroll: true });
  }

  // 认证信源行点击 & 持久化订阅状态联动
  root.querySelectorAll('.user-row').forEach((row) => {
    const nameEl = row.querySelector('.user-name');
    const sourceName = nameEl ? nameEl.textContent.trim() : '中金半导体与算力组';
    const btn = row.querySelector('.sub-btn');
    if (btn) {
      const syncBtn = () => {
        const sub = isSourceFollowed(sourceName);
        btn.classList.toggle('subscribed', sub);
        btn.textContent = sub ? '已订阅' : '订阅';
      };
      syncBtn();
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sub = toggleFollowSourceByName(sourceName);
        syncBtn();
        ctx.toast(sub ? `已订阅「${sourceName}」` : `已取消订阅「${sourceName}」`);
      });
    }
    row.addEventListener('click', () => ctx.navigate('source-manage'));
  });

  root.querySelector('.card-more')?.addEventListener('click', () => ctx.navigate('source-manage'));
  root.querySelectorAll('.dual-card').forEach((dc, idx) => {
    dc.addEventListener('click', () => ctx.navigate(idx === 0 ? 'source-manage' : 'morning-brief'));
  });

  // 专题介绍「展开 / 收起」
  const topicMeta = root.querySelector('.topic-meta');
  if (topicMeta) {
    let expanded = false;
    const renderMeta = () => {
      topicMeta.innerHTML = expanded
        ? `更新：2026年12月01日（今日）<br>覆盖：头部云厂 · CoWoS · 国产算力卡 · 液冷 CDU<br>信源：产线公告 / 供应链纪要 / 半导体前沿交叉核验，已验证 12 篇 <span style="color:var(--brand-green-dark);font-weight:700;">收起</span>`
        : `更新：2026年12月01日（今日）<br>覆盖：头部云厂 · CoWoS · 国产算力卡<br>信源：产线公告 / 供应链纪要… <span style="color:var(--brand-green-dark);font-weight:700;">展开</span>`;
      topicMeta.querySelector('span:last-child')?.addEventListener('click', (e) => {
        e.stopPropagation();
        expanded = !expanded;
        renderMeta();
      });
    };
    renderMeta();
  }

  root.querySelector('.topic-head')?.addEventListener('click', () => ctx.navigate('folder-detail', { id: 'ai-chip' }));
  const thumbReportIds = ['intel-nvda-next', 'intel-cowos-hbm', 'intel-claude-next'];
  root.querySelectorAll('.thumb-card').forEach((card, idx) => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.navigate('report-detail', { id: thumbReportIds[idx % thumbReportIds.length] });
    });
  });
}

/* ------------------------------------------------------------------ */
/* 3. 我的收藏 & 空收藏                                                 */
/* ------------------------------------------------------------------ */

function bindCollections(root, ctx, isEmptyMode = false) {
  root.querySelector('.col-mascot-peek')?.remove();
  const st = getState();
  const allFavs = getFavoriteItems('全部');

  const counts = {
    全部: allFavs.length,
    今日简报: getFavoriteItems('今日简报').length,
    推荐图文: getFavoriteItems('推荐图文').length,
    一手信源: getFavoriteItems('一手信源').length
  };
  let activeFilter = '全部';
  let verifiedOnly = false;
  let selectedFolderId = 'all';
  let hasNotesOnly = false;
  const sortModes = [
    { key: 'time', label: '按收藏时间 ▾' },
    { key: 'sources', label: '按信源最多 ▴' },
    { key: 'likes', label: '按热度优先 ▴' }
  ];
  let sortIdx = 0;

  const tabs = root.querySelectorAll('.col-tab');
  const syncTabsUi = () => {
    tabs.forEach((t) => {
      const lbl = t.textContent.replace(/\s*\d+$/, '').trim();
      t.classList.toggle('active', lbl === activeFilter);
    });
  };
  tabs.forEach((tab) => {
    const label = tab.textContent.replace(/\s*\d+$/, '').trim();
    if (counts[label] !== undefined) {
      tab.textContent = `${label} ${counts[label]}`;
    }
    tab.addEventListener('click', () => {
      activeFilter = label;
      syncTabsUi();
      if (!isEmptyMode) renderFavCards();
    });
  });

  const filterBtnEl = root.querySelector('.col-filter-btn');
  const syncFilterBtnBadge = () => {
    if (!filterBtnEl) return;
    const activeCount =
      (selectedFolderId !== 'all' ? 1 : 0) +
      (hasNotesOnly ? 1 : 0) +
      (verifiedOnly ? 1 : 0) +
      (activeFilter !== '全部' ? 1 : 0) +
      (sortIdx !== 0 ? 1 : 0);
    filterBtnEl.classList.toggle('has-active-filter', activeCount > 0);
    filterBtnEl.setAttribute('aria-label', activeCount > 0 ? `筛选（已启用 ${activeCount} 项）` : '筛选');
  };

  root.querySelector('.search-capsule')?.addEventListener('click', () => ctx.navigate('search-input'));
  filterBtnEl?.addEventListener('click', () => {
    if (isEmptyMode) {
      ctx.toast('暂无收藏可筛选，先去浏览早八速递吧');
      return;
    }
    openCollectionFilterSheet();
  });

  const pills = root.querySelectorAll('.col-action-pill');
  pills[0]?.addEventListener('click', () => openCreateFolderSheet(ctx));
  pills[1]?.addEventListener('click', () => {
    ctx.openSheet({
      title: '管理收藏与专题夹',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="guda-secondary-btn" data-act="clear-favs">清空全部收藏（演示空状态）</button>
          <button type="button" class="guda-primary-btn" data-act="restore-demo">恢复默认收藏数据</button>
        </div>`,
      onBind: (sheet) => {
        sheet.querySelector('[data-act="clear-favs"]')?.addEventListener('click', () => {
          clearAllFavorites();
          ctx.closeSheet();
          ctx.toast('已清空全部收藏');
          ctx.rerender();
        });
        sheet.querySelector('[data-act="restore-demo"]')?.addEventListener('click', () => {
          resetDemoData();
          ctx.closeSheet();
          ctx.toast('已恢复默认演示收藏');
          ctx.rerender();
        });
      }
    });
  });

  if (isEmptyMode) {
    root.querySelector('.empty-cta-light, .empty-cta-btn')?.addEventListener('click', () => ctx.navigate('morning-brief'));
    return;
  }

  const renderFoldersTrack = () => {
    const foldersTrack = root.querySelector('.folders-track');
    const secMore = root.querySelector('.sec-more');
    const folders = getState().folders || [];
    if (secMore) secMore.textContent = `全部 ${folders.length} 个 ›`;
    if (!foldersTrack) return;

    const defaultCovers = [
      'assets/extracted/img_eeadb9f6b4e0.jpg',
      'assets/extracted/img_82b2f0f2ce64.jpg',
      'assets/extracted/img_d4c2b9735901.jpg',
      'assets/extracted/img_4ea18a7dacb3.jpg'
    ];
    const defaultThemes = ['folder-red', 'folder-orange', 'folder-blue', 'folder-rose', 'folder-indigo', 'folder-emerald'];
    foldersTrack.innerHTML =
      folders
        .map((f, idx) => {
          const theme = f.theme || defaultThemes[idx % defaultThemes.length];
          const cover = f.cover || defaultCovers[idx % defaultCovers.length];
          const count = getFolderItems(f.id).length;
          return `
            <div class="folder-card ${escapeHtml(theme)}" data-folder-id="${escapeHtml(f.id)}">
              <div class="folder-cover-wrap">
                <img class="folder-cover-img" src="${escapeHtml(cover)}" alt="${escapeHtml(f.name)}" />
                <div class="folder-grad-overlay"></div>
                <span class="folder-ear-tag">${escapeHtml(f.tag || '专题追踪')}</span>
              </div>
              <div class="folder-info">
                <div class="folder-name">${escapeHtml(f.name)}</div>
                <div class="folder-meta">${count} 条内容 · ${escapeHtml(f.updated || '今日更新')}</div>
              </div>
            </div>`;
        })
        .join('') +
      `<button type="button" class="folder-card folder-card-add" id="colAddFolderTile">
        <span class="folder-card-add-icon">+</span>
        <span class="folder-card-add-text">新建专题夹</span>
      </button>`;

    foldersTrack.querySelectorAll('[data-folder-id]').forEach((card) => {
      card.addEventListener('click', () => {
        ctx.navigate('folder-detail', { id: card.getAttribute('data-folder-id') });
      });
    });
    foldersTrack.querySelector('#colAddFolderTile')?.addEventListener('click', () => openCreateFolderSheet(ctx));
  };
  renderFoldersTrack();

  root.querySelector('.sec-more')?.addEventListener('click', () => {
    const folders = getState().folders || [];
    ctx.openSheet({
      title: `全部专题收藏夹 (${folders.length})`,
      headerActionHtml: '<button type="button" class="guda-pill-btn" id="sheetNewFolderBtn">+ 新建</button>',
      bodyHtml: `
        <div class="guda-noti-list">
          ${folders
            .map(
              (f) => `
            <button type="button" class="guda-noti-item" data-go-folder="${escapeHtml(f.id)}">
              <div class="guda-noti-top">
                <span>${escapeHtml(f.name)}</span>
                <span style="font-size:11px;color:#059669;flex-shrink:0;">${getFolderItems(f.id).length} 条 ›</span>
              </div>
              <div class="guda-noti-time">${escapeHtml(f.tag || '专题')} · ${escapeHtml(f.desc || '')}</div>
            </button>`
            )
            .join('')}
        </div>`,
      onBind: (sheet) => {
        sheet.querySelector('#sheetNewFolderBtn')?.addEventListener('click', () => {
          ctx.closeSheet();
          openCreateFolderSheet(ctx);
        });
        sheet.querySelectorAll('[data-go-folder]').forEach((btn) => {
          btn.addEventListener('click', () => {
            ctx.closeSheet();
            ctx.navigate('folder-detail', { id: btn.getAttribute('data-go-folder') });
          });
        });
      }
    });
  });

  const togglePill = root.querySelector('.toggle-pill');
  const toggleSwitch = root.querySelector('.toggle-switch');
  const syncVerifiedToggleUi = () => {
    toggleSwitch?.classList.toggle('is-on', verifiedOnly);
    togglePill?.classList.toggle('active', verifiedOnly);
    togglePill?.setAttribute('aria-pressed', String(verifiedOnly));
    togglePill?.setAttribute('aria-checked', String(verifiedOnly));
  };
  if (togglePill) {
    togglePill.setAttribute('role', 'switch');
    syncVerifiedToggleUi();
    togglePill.addEventListener('click', () => {
      verifiedOnly = !verifiedOnly;
      syncVerifiedToggleUi();
      renderFavCards();
      ctx.toast(verifiedOnly ? '已开启：只看已核验情报' : '已关闭：显示全部收藏');
    });
  }

  const sortChip = root.querySelector('.chip-select');
  const syncSortChipUi = () => {
    if (!sortChip) return;
    const mode = sortModes[sortIdx];
    sortChip.textContent = mode.label;
    sortChip.classList.toggle('is-active', mode.key !== 'time');
  };
  if (sortChip) {
    syncSortChipUi();
    sortChip.addEventListener('click', () => {
      sortIdx = (sortIdx + 1) % sortModes.length;
      syncSortChipUi();
      renderFavCards();
      const labelClean = sortModes[sortIdx].label.replace(/\s*[▾▴]$/, '');
      ctx.toast(`已切换排序：${labelClean}`);
    });
  }

  const cardsList = root.querySelector('.cards-list');
  const getFilteredFavItems = (opts = {}) => {
    const folderId = opts.folderId ?? selectedFolderId;
    const typeFilter = opts.typeFilter ?? activeFilter;
    const onlyVer = opts.verified ?? verifiedOnly;
    const onlyNotes = opts.notesOnly ?? hasNotesOnly;
    const sortIndex = opts.sortIndex ?? sortIdx;

    let items = [...getFavoriteItems(typeFilter)];
    if (folderId && folderId !== 'all') {
      const folderSet = new Set(getFolderItems(folderId).map((x) => x.id));
      items = items.filter((i) => folderSet.has(i.id));
    }
    if (onlyVer) items = items.filter((i) => i.verified);
    if (onlyNotes) items = items.filter((i) => Array.isArray(i.notes) && i.notes.length > 0);

    const sortKey = (sortModes[sortIndex] || sortModes[0]).key;
    if (sortKey === 'sources') {
      items.sort((a, b) => (b.sourceCount || 0) - (a.sourceCount || 0));
    } else if (sortKey === 'likes') {
      items.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }
    return items;
  };

  const renderActiveFilterBar = () => {
    if (!cardsList) return;
    let bar = root.querySelector('#colActiveFilterBar');
    const tags = [];
    if (selectedFolderId !== 'all') {
      const f = (getState().folders || []).find((x) => x.id === selectedFolderId);
      if (f) tags.push(`专题：${f.name}`);
    }
    if (activeFilter !== '全部') tags.push(`形态：${activeFilter}`);
    if (verifiedOnly) tags.push('只看已核验');
    if (hasNotesOnly) tags.push('含我的批注');
    if (sortIdx !== 0) tags.push(sortModes[sortIdx].label.replace(/\s*[▾▴]$/, ''));

    if (!tags.length) {
      bar?.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'colActiveFilterBar';
      bar.className = 'col-active-bar';
      cardsList.before(bar);
    }
    bar.innerHTML = `
      <div class="col-active-chips">${tags.map((t) => `<span class="col-active-chip">${escapeHtml(t)}</span>`).join('')}</div>
      <button type="button" class="col-active-clear" id="colClearAllFilters">清空</button>`;
    bar.querySelector('#colClearAllFilters')?.addEventListener('click', () => {
      selectedFolderId = 'all';
      hasNotesOnly = false;
      activeFilter = '全部';
      verifiedOnly = false;
      sortIdx = 0;
      syncTabsUi();
      syncVerifiedToggleUi();
      syncSortChipUi();
      renderFavCards();
      ctx.toast('已重置收藏筛选');
    });
  };

  function openCollectionFilterSheet() {
    const folders = getState().folders || [];
    const draft = {
      folderId: selectedFolderId,
      typeFilter: activeFilter,
      verified: verifiedOnly,
      notesOnly: hasNotesOnly,
      sortIndex: sortIdx
    };
    const countMatches = () => getFilteredFavItems(draft).length;

    ctx.openSheet({
      title: '筛选我的收藏',
      headerActionHtml: '<span style="font-size:11px;color:#6B7280;">按专题 · 形态 · 批注</span>',
      bodyHtml: `
        <div class="col-filter-sheet">
          <div class="col-f-group">
            <div class="col-f-label">所属专题夹</div>
            <div class="col-f-chips" id="colSfFolders">
              <button type="button" class="col-f-chip ${draft.folderId === 'all' ? 'active' : ''}" data-f-folder="all">全部专题</button>
              ${folders
                .map((f) => {
                  const favInFolder = getFolderItems(f.id).filter((it) => it.favorite).length;
                  return `<button type="button" class="col-f-chip ${draft.folderId === f.id ? 'active' : ''}" data-f-folder="${escapeHtml(f.id)}">${escapeHtml(f.name)} (${favInFolder})</button>`;
                })
                .join('')}
            </div>
          </div>

          <div class="col-f-group">
            <div class="col-f-label">内容形态</div>
            <div class="col-f-chips" id="colSfTypes">
              ${['全部', '今日简报', '推荐图文', '一手信源']
                .map((tp) => `<button type="button" class="col-f-chip ${draft.typeFilter === tp ? 'active' : ''}" data-f-type="${tp}">${tp}</button>`)
                .join('')}
            </div>
          </div>

          <div class="col-f-group">
            <div class="col-f-label">精准标识（可多选）</div>
            <div class="col-f-chips">
              <button type="button" class="col-f-chip ${draft.verified ? 'active' : ''}" id="colSfVerified">✓ 只看已核验</button>
              <button type="button" class="col-f-chip ${draft.notesOnly ? 'active' : ''}" id="colSfNotes">✎ 仅看含我的批注</button>
            </div>
          </div>

          <div class="col-f-group">
            <div class="col-f-label">排序方式</div>
            <div class="col-f-chips" id="colSfSorts">
              ${sortModes
                .map((m, idx) => `<button type="button" class="col-f-chip ${draft.sortIndex === idx ? 'active' : ''}" data-f-sort="${idx}">${escapeHtml(m.label.replace(/\s*[▾▴]$/, ''))}</button>`)
                .join('')}
            </div>
          </div>

          <div class="col-f-actions">
            <button type="button" class="guda-secondary-btn" id="colSfResetBtn">重置</button>
            <button type="button" class="guda-primary-btn" id="colSfApplyBtn">应用筛选（${countMatches()} 条）</button>
          </div>
        </div>`,
      onBind: (sheet) => {
        const applyBtn = sheet.querySelector('#colSfApplyBtn');
        const syncApplyText = () => {
          if (applyBtn) applyBtn.textContent = `应用筛选（${countMatches()} 条）`;
        };

        sheet.querySelectorAll('[data-f-folder]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.folderId = btn.getAttribute('data-f-folder') || 'all';
            sheet.querySelectorAll('[data-f-folder]').forEach((b) => b.classList.toggle('active', b === btn));
            syncApplyText();
          });
        });

        sheet.querySelectorAll('[data-f-type]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.typeFilter = btn.getAttribute('data-f-type') || '全部';
            sheet.querySelectorAll('[data-f-type]').forEach((b) => b.classList.toggle('active', b === btn));
            syncApplyText();
          });
        });

        const verBtn = sheet.querySelector('#colSfVerified');
        verBtn?.addEventListener('click', () => {
          draft.verified = !draft.verified;
          verBtn.classList.toggle('active', draft.verified);
          syncApplyText();
        });

        const noteBtn = sheet.querySelector('#colSfNotes');
        noteBtn?.addEventListener('click', () => {
          draft.notesOnly = !draft.notesOnly;
          noteBtn.classList.toggle('active', draft.notesOnly);
          syncApplyText();
        });

        sheet.querySelectorAll('[data-f-sort]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.sortIndex = Number(btn.getAttribute('data-f-sort') || 0);
            sheet.querySelectorAll('[data-f-sort]').forEach((b) => b.classList.toggle('active', b === btn));
            syncApplyText();
          });
        });

        sheet.querySelector('#colSfResetBtn')?.addEventListener('click', () => {
          draft.folderId = 'all';
          draft.typeFilter = '全部';
          draft.verified = false;
          draft.notesOnly = false;
          draft.sortIndex = 0;
          sheet.querySelectorAll('[data-f-folder]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-f-folder') === 'all'));
          sheet.querySelectorAll('[data-f-type]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-f-type') === '全部'));
          verBtn?.classList.remove('active');
          noteBtn?.classList.remove('active');
          sheet.querySelectorAll('[data-f-sort]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-f-sort') === '0'));
          syncApplyText();
        });

        applyBtn?.addEventListener('click', () => {
          selectedFolderId = draft.folderId;
          activeFilter = draft.typeFilter;
          verifiedOnly = draft.verified;
          hasNotesOnly = draft.notesOnly;
          sortIdx = draft.sortIndex;
          syncTabsUi();
          syncVerifiedToggleUi();
          syncSortChipUi();
          ctx.closeSheet();
          renderFavCards();
        });
      }
    });
  }

  const renderFavCards = () => {
    if (!cardsList) return;
    syncFilterBtnBadge();
    renderActiveFilterBar();
    const items = getFilteredFavItems();

    if (!items.length) {
      cardsList.innerHTML = `<div style="padding:24px 12px;text-align:center;color:#7C8782;font-size:12.5px;">当前筛选条件下暂无收藏内容</div>`;
      return;
    }

    cardsList.innerHTML = items.map((item) => renderFavCardHtml(item, item.folderName)).join('');
    cardsList.querySelectorAll('.saved-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.fav-remove-btn')) return;
        ctx.navigate('report-detail', { id: card.dataset.reportId });
      });
    });
    cardsList.querySelectorAll('.fav-remove-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-unfav-id');
        toggleFavorite(id);
        ctx.toast('已移出收藏');
        if (getFavoriteItems('全部').length === 0) {
          ctx.rerender();
        } else {
          const fresh = {
            全部: getFavoriteItems('全部').length,
            今日简报: getFavoriteItems('今日简报').length,
            推荐图文: getFavoriteItems('推荐图文').length,
            一手信源: getFavoriteItems('一手信源').length
          };
          tabs.forEach((t) => {
            const lbl = t.textContent.replace(/\s*\d+$/, '').trim();
            if (fresh[lbl] !== undefined) t.textContent = `${lbl} ${fresh[lbl]}`;
          });
          renderFavCards();
        }
      });
    });
  };

  renderFavCards();
}

/* ------------------------------------------------------------------ */
/* 4. 我的页面                                                          */
/* ------------------------------------------------------------------ */

function bindProfile(root, ctx) {
  const st = getState();

  const nameEl = root.querySelector('.user-name');
  const lvlEl = root.querySelector('.level-badge');
  const uidEl = root.querySelector('.mini-pill');
  const avatarEl = root.querySelector('.avatar-img');
  if (avatarEl && st.user.avatar) {
    avatarEl.src = st.user.avatar;
  }
  if (nameEl) nameEl.textContent = st.user.name;
  if (lvlEl) {
    lvlEl.textContent = st.user.isPro ? 'PRO' : st.user.level;
    if (st.user.isPro) {
      lvlEl.style.background = 'linear-gradient(135deg,#FFA370,#F36C4F)';
      lvlEl.style.color = '#FFFFFF';
    }
  }
  if (uidEl) uidEl.textContent = `UID: ${st.user.uid}`;

  // 头部用户资料卡点击跳转编辑资料独立页
  root.querySelector('.user-left')?.addEventListener('click', () => {
    ctx.navigate('edit-profile');
  });

  // 签到按钮
  const signinBtn = root.querySelector('.signin-pill');
  if (signinBtn) {
    if (st.user.signedInToday) {
      signinBtn.innerHTML = `<span class="coin-dot">✓</span> 已签到 ${st.user.streakDays}天`;
    }
    signinBtn.addEventListener('click', () => {
      if (signInDaily()) {
        signinBtn.innerHTML = `<span class="coin-dot">✓</span> 已签到 ${getState().user.streakDays}天`;
        ctx.toast('今日早读签到成功！+2 研报额度');
      } else {
        ctx.toast('今日已签到，连续早读打卡保持中');
      }
    });
  }

  // Pro 会员卡联动（修复 .vip-cta 类名）
  const vipSub = root.querySelector('.vip-sub-text');
  const vipCta = root.querySelector('.vip-cta');
  if (st.user.isPro) {
    if (vipSub) vipSub.textContent = `已尊享：${st.user.proPlan || 'Pro 会员'} · 无限畅读原件`;
    if (vipCta) vipCta.textContent = '会员中心';
  }
  root.querySelector('.vip-card')?.addEventListener('click', () => ctx.navigate('vip-pro'));

  root.querySelector('.notice-bar')?.addEventListener('click', () => {
    ctx.navigate('morning-brief', { focus: 'player' });
  });

  // 金刚位 5 项 + 右侧补全 3 项共 8 项可横向滑动，并与底部绿色进度条联动
  const kkItems = root.querySelectorAll('.kk-item');
  kkItems[0]?.addEventListener('click', () => openHistorySheet(ctx));
  kkItems[1]?.addEventListener('click', () => ctx.navigate('vane-history', { from: 'profile' }));
  kkItems[2]?.addEventListener('click', () => ctx.navigate('source-manage'));
  kkItems[3]?.addEventListener('click', () => ctx.navigate('reminder-settings'));
  kkItems[4]?.addEventListener('click', () => openSettingsSheet(ctx));

  const kkScroll = root.querySelector('.kk-scroll');
  if (kkScroll && !kkScroll.dataset.extended) {
    kkScroll.dataset.extended = '1';
    const extraItems = [
      { label: '研报笔记', route: 'my-notes', params: {}, icon: 'assets/media/kk_notes.png' },
      { label: '我的权益', route: 'my-perks', params: {}, icon: 'assets/media/kk_perks.png' },
      { label: '早八速递', route: 'morning-brief', params: { focus: 'player' }, icon: 'assets/media/kk_morning.png' }
    ];
    extraItems.forEach((ext) => {
      const item = document.createElement('div');
      item.className = 'kk-item';
      item.innerHTML = `<img class="kk-icon-img" src="${ext.icon}" alt="${ext.label}" /><span class="kk-label">${ext.label}</span>`;
      item.addEventListener('click', () => ctx.navigate(ext.route, ext.params));
      kkScroll.appendChild(item);
    });
  }

  const kkTrack = root.querySelector('.scrollbar-track');
  const kkThumb = root.querySelector('.scrollbar-thumb');
  if (kkScroll && kkTrack && kkThumb) {
    const syncKkBar = () => {
      const maxScroll = Math.max(1, kkScroll.scrollWidth - kkScroll.clientWidth);
      const ratio = Math.max(0, Math.min(1, kkScroll.scrollLeft / maxScroll));
      const travel = Math.max(0, kkTrack.clientWidth - kkThumb.clientWidth);
      kkThumb.style.transform = `translateX(${(ratio * travel).toFixed(1)}px)`;
    };
    kkScroll.addEventListener('scroll', syncKkBar, { passive: true });
    requestAnimationFrame(syncKkBar);
  }

  // 右上角 扫码 & 设置
  const topBtns = root.querySelectorAll('.icon-btn');
  topBtns[0]?.addEventListener('click', () => {
    openQrScanSheet(ctx, {
      onRecognized: (id) => ctx.navigate('report-detail', { id })
    });
  });
  topBtns[1]?.addEventListener('click', () => openSettingsSheet(ctx));

  // 横幅条（[0] 风向标兑换，[1] 实名认证福利）
  const subStrips = root.querySelectorAll('.sub-strip');
  subStrips[0]?.addEventListener('click', () => ctx.navigate('vane-verify'));
  subStrips[1]?.addEventListener('click', () => ctx.navigate('realname-auth'));

  // 我的福利 4 格动态数字 + 更多福利
  const subs = root.querySelectorAll('.welfare-card .wf-sub');
  if (subs[0]) subs[0].textContent = `连续${st.user.streakDays}天`;
  if (subs[1]) subs[1].textContent = st.user.isPro ? '无限畅读' : `本月余${st.user.credits}份`;
  if (subs[3]) subs[3].textContent = st.user.weeklySubscribed === false ? '已暂停推送' : '每周五发';
  root.querySelector('.sec-more')?.addEventListener('click', () => ctx.navigate('my-perks'));

  const welfareCards = root.querySelectorAll('.welfare-card');
  welfareCards[0]?.addEventListener('click', () => ctx.navigate('morning-brief', { focus: 'list' }));
  welfareCards[1]?.addEventListener('click', () => ctx.navigate('report-quota'));
  welfareCards[2]?.addEventListener('click', () => ctx.navigate('vane-verify'));
  welfareCards[3]?.addEventListener('click', () => ctx.navigate('weekly-report'));

  // 实名认证 & 更多功能 5 格
  const verifyBtn = root.querySelector('.more-b-btn');
  if (verifyBtn) {
    if (st.user.realNameAuth?.verified || st.user.verifiedAnalyst) {
      verifyBtn.classList.add('is-verified');
      verifyBtn.textContent = '✓ 已实名';
    }
    verifyBtn.addEventListener('click', () => ctx.navigate('realname-auth'));
  }
  const moreItems = root.querySelectorAll('.more-item');
  moreItems[0]?.addEventListener('click', () => ctx.navigate('my-notes'));
  moreItems[1]?.addEventListener('click', () => ctx.navigate('my-perks'));
  moreItems[2]?.addEventListener('click', () => ctx.navigate('industry-prefs'));
  moreItems[3]?.addEventListener('click', () => openCouponSheet(ctx, () => ctx.rerender()));
  moreItems[4]?.addEventListener('click', () => openSettingsSheet(ctx));

  // 底部 4 行菜单（精准一一对应 + 实时右侧摘要）
  const menuRows = root.querySelectorAll('.menu-row');
  const right0 = menuRows[0]?.querySelector('.menu-right');
  if (right0) right0.textContent = `${st.user.offlineIds.length} 份已缓存 ›`;
  const right1 = menuRows[1]?.querySelector('.menu-right');
  if (right1) right1.textContent = `${st.reminders.frequency} ${st.reminders.time} ›`;
  const right2 = menuRows[2]?.querySelector('.menu-right');
  if (right2) right2.textContent = `已参与 ${st.user.verifiedCount} 期 ›`;

  menuRows[0]?.addEventListener('click', () => openOfflineCacheSheet(ctx, () => ctx.rerender()));
  menuRows[1]?.addEventListener('click', () => ctx.navigate('reminder-settings'));
  menuRows[2]?.addEventListener('click', () => ctx.navigate('vane-history'));
  menuRows[3]?.addEventListener('click', () => ctx.navigate('about-guda'));

  root.querySelector('.feedback-banner')?.addEventListener('click', () => ctx.navigate('survey-feedback'));
}

/* ------------------------------------------------------------------ */
/* 5. 研报详情                                                          */
/* ------------------------------------------------------------------ */

async function bindReportDetail(root, ctx) {
  const id = ctx.route.params.id || 'intel-nvda-next';
  let item = resolveReportDetail(id);
  if (!item && id.startsWith('auth-')) {
    root.style.visibility = 'hidden';
    const feed = await fetchAuthorityFeed();
    if (!root.isConnected) return;
    root.style.visibility = '';
    registerLiveIntelItems(feed.items);
    item = resolveReportDetail(id);
  }
  if (!item) {
    root.innerHTML = `<section style="margin:48px 20px;text-align:center">
      <h2>这条资讯暂时无法打开</h2>
      <p style="margin:16px 0">本机没有这条记录，请重新搜索或查看最新目录。</p>
      <button class="guda-primary-btn" type="button">去搜索</button>
      <button class="guda-pill-btn" type="button">返回</button>
    </section>`;
    root.querySelector('.guda-primary-btn').onclick = () => ctx.navigate('search');
    root.querySelector('.guda-pill-btn').onclick = () => ctx.goBack();
    return;
  }
  const st = getState();
  const sourceKey = item.shortSource || item.source;

  const navSourceSpan = root.querySelector('.nav-source span');
  const navSourceImg = root.querySelector('.nav-source img');
  const tagSource = root.querySelector('.tag-pill.source');
  const tagTopic = root.querySelector('.tag-pill.topic');
  const tagVerify = root.querySelector('.tag-pill.verify');
  const titleEl = root.querySelector('.article-title');
  const metaSpans = root.querySelectorAll('.meta-row span');

  if (navSourceSpan) navSourceSpan.textContent = sourceKey;
  if (navSourceImg) {
    if (item.sourceAvatar) {
      navSourceImg.src = item.sourceAvatar;
      navSourceImg.style.display = '';
    } else {
      navSourceImg.style.display = 'none';
    }
  }
  if (tagSource) {
    tagSource.textContent = item.sourceTierLabel || (item.isLive ? '公开信源' : item.isSourceDoc ? '一手信源' : '深度简报');
  }
  if (tagTopic) tagTopic.textContent = item.category;
  if (tagVerify) {
    tagVerify.textContent = item.isAuthorityFeed
      ? item.stale
        ? '静态索引 · 待更新'
        : '静态索引 · 原文目录'
      : item.isLive
        ? `公开原文 · ${item.sourceHost || '外部链接'}`
        : item.verified
          ? `演示核验 · ${item.sourceCount || 3} 个信源`
          : '待交叉核验';
  }
  if (titleEl) titleEl.textContent = item.title;
  if (metaSpans[0]) metaSpans[0].textContent = `${item.timeLabel} · ${item.readTime || '约需 4 分钟'}`;
  if (metaSpans[1]) metaSpans[1].textContent = item.isLive ? item.wordCount || '公开网页原文' : `原文 ${item.wordCount || '5,200 字'}`;

  const metaRowEl = root.querySelector('.meta-row');
  root.querySelector('.live-origin-banner')?.remove();
  root.querySelector('.live-excerpt-card')?.remove();
  root.querySelector('.cross-check-detail-card')?.remove();
  if (item.sourceUrl && metaRowEl) {
    const collectedInfo = item.fetchedAt ? ` · 采集于 ${formatCollectedTime(item.fetchedAt)}` : '';
    const banner = document.createElement('div');
    banner.className = 'live-origin-banner';
    banner.innerHTML = `
      <div class="live-origin-info">
        <span class="live-origin-label">${escapeHtml(item.source || '原始信源链接')}${item.sourceTierLabel ? ` · ${escapeHtml(item.sourceTierLabel)}` : ''}</span>
        <span class="live-origin-url">${escapeHtml((item.sourceHost || item.sourceUrl) + collectedInfo)}</span>
      </div>
      <button type="button" class="live-origin-btn">打开原文 ↗</button>`;
    banner.querySelector('.live-origin-btn')?.addEventListener('click', () => {
      if (!openExternalUrl(item.sourceUrl)) {
        ctx.toast('原文链接无效');
      }
    });
    metaRowEl.insertAdjacentElement('afterend', banner);

    const previewText = String(item.excerpt || (!item.isAuthorityFeed ? item.summary : '') || '').trim();
    let afterBannerEl = banner;
    if (previewText && previewText !== item.title) {
      const excerptCard = document.createElement('div');
      excerptCard.className = 'live-excerpt-card';
      excerptCard.innerHTML = `
        <div class="live-excerpt-head">原文导读</div>
        <p class="live-excerpt-text">${escapeHtml(previewText)}</p>
        <div class="live-excerpt-tip">以上为公开摘要摘录，点击上方「打开原文 ↗」查看完整内容。</div>`;
      banner.insertAdjacentElement('afterend', excerptCard);
      afterBannerEl = excerptCard;
    }

    if (Array.isArray(item.sameTopicSources) && item.sameTopicSources.length > 0) {
      const ccCard = document.createElement('div');
      ccCard.className = 'cross-check-detail-card';
      ccCard.innerHTML = `
        <div class="cross-check-detail-head">
          <strong>同题对照（${item.sameTopicSources.length} 个独立来源）</strong>
          <span>仅作对照，非事实已核验</span>
        </div>
        <div class="cross-check-detail-list">
          ${item.sameTopicSources
            .map(
              (p) => `
                <div class="cross-check-detail-row">
                  <div class="cross-check-detail-meta">
                    <span class="cross-check-detail-src">${escapeHtml(p.fullSourceName || p.sourceName)}</span>
                    <span class="cross-check-detail-tier">${escapeHtml(p.tierLabel || '公开源')} · ${escapeHtml(p.host || '')}</span>
                  </div>
                  <button type="button" class="live-open-btn" data-cross-url="${escapeHtml(p.url)}">原文 ↗</button>
                </div>`
            )
            .join('')}
        </div>`;
      bindCrossUrlButtons(ccCard, ctx);
      afterBannerEl.insertAdjacentElement('afterend', ccCard);
    }
  }

  const bullets = item.bullets || [];
  const aiBadge = root.querySelector('.ai-badge');
  if (item.sourceUrl) {
    root.querySelectorAll('.chart-box, .pro-lock-bar').forEach(el => el.remove());
    const title = root.querySelector('.ai-title');
    if (title) title.textContent = '来源说明';
    aiBadge?.remove();
    if (item.isAuthorityFeed) {
      root.querySelectorAll('.sec-h, .metric-cell').forEach(el => el.closest('.card')?.remove());
    }
  } else if (aiBadge) {
    aiBadge.textContent = `${bullets.length} 条核心结论`;
  }
  const aiItems = root.querySelectorAll('.ai-item');
  aiItems.forEach((el, i) => {
    if (bullets[i]) {
      el.style.display = '';
      el.innerHTML = `<span class="ai-dot"></span><span>${escapeHtml(bullets[i])}</span>`;
    } else {
      el.style.display = 'none';
    }
  });

  const metricCells = root.querySelectorAll('.metric-cell');
  (item.metrics || []).forEach((m, i) => {
    if (metricCells[i]) {
      const val = metricCells[i].querySelector('.metric-val');
      const lbl = metricCells[i].querySelector('.metric-lbl');
      if (val) val.textContent = m.value;
      if (lbl) lbl.textContent = m.label;
    }
  });

  const bodyTitles = root.querySelectorAll('.sec-h');
  const bodyPs = root.querySelectorAll('.body-txt');
  const sections = item.bodySections || [];
  bodyTitles.forEach((hEl, i) => {
    const sec = sections[i];
    if (sec) {
      const card = hEl.closest('.card');
      if (card) card.style.display = '';
      hEl.style.display = '';
      hEl.textContent = sec.heading;
      if (bodyPs[i]) {
        bodyPs[i].style.display = '';
        bodyPs[i].textContent = sec.text;
      }
    } else if (i > 0) {
      const card = hEl.closest('.card');
      if (card) card.style.display = 'none';
    }
  });

  const navBtns = root.querySelectorAll('.nav-btn');
  navBtns[0]?.addEventListener('click', () => ctx.goBack());
  navBtns[1]?.addEventListener('click', () => ctx.share({ title: item.title, text: item.summary }));

  const followPill = root.querySelector('.follow-pill');
  if (followPill) {
    const syncFollow = () => {
      const followed = isSourceFollowed(sourceKey);
      followPill.classList.toggle('is-followed', followed);
      followPill.textContent = followed ? '已订阅' : '+ 订阅信源';
    };
    syncFollow();
    followPill.addEventListener('click', () => {
      const active = toggleFollowSourceByName(sourceKey);
      syncFollow();
      ctx.toast(active ? `已订阅「${sourceKey}」` : `已取消订阅「${sourceKey}」`);
    });
  }

  const proBtn = root.querySelector('.pro-btn');
  if (proBtn) {
    if (item.sourceUrl) {
      proBtn.textContent = '打开原文 ↗';
      proBtn.addEventListener('click', () => {
        if (!openExternalUrl(item.sourceUrl)) {
          ctx.toast('原文链接无效');
        }
      });
    } else {
      if (st.user.isPro) {
        proBtn.textContent = '已解锁 Pro 原件';
      }
      proBtn.addEventListener('click', () => {
        if (getState().user.isPro) {
          const res = toggleOfflineCache(item.id);
          ctx.toast(res.cached ? 'Pro 原件 PDF 已缓存至本地离线库' : '已从离线缓存移除');
        } else {
          ctx.navigate('vip-pro');
        }
      });
    }
  }

  root.querySelector('.note-input-ph')?.addEventListener('click', () => {
    const existing = getState().notes[item.id] || [];
    ctx.openSheet({
      title: '研报批注与划词笔记',
      bodyHtml: `
        <textarea class="guda-textarea" id="noteTextarea" placeholder="记录核心结论、估值假设或跟踪节点..."></textarea>
        <button type="button" class="guda-primary-btn" id="saveNoteBtn">保存批注</button>
        ${existing.length ? `<div style="margin-top:6px;display:flex;flex-direction:column;gap:8px;">
          ${existing.map((n) => `<div style="padding:10px 12px;border-radius:12px;background:#F6F7F8;font-size:12.5px;color:#151917;">${escapeHtml(n.text)}<div style="font-size:10.5px;color:#8A9490;margin-top:4px;">${escapeHtml(n.time)}</div></div>`).join('')}
        </div>` : ''}`,
      onBind: (sheet) => {
        sheet.querySelector('#saveNoteBtn')?.addEventListener('click', () => {
          const val = sheet.querySelector('#noteTextarea')?.value;
          if (addReportNote(item.id, val)) {
            ctx.closeSheet();
            ctx.toast('批注已保存到我的笔记');
          } else {
            ctx.toast('请先输入批注内容');
          }
        });
      }
    });
  });

  const actBtns = root.querySelectorAll('.act-btn');
  const likeBtn = actBtns[0];
  const favBtn = actBtns[1];
  const shareBtn = actBtns[2];

  const syncLike = (cur) => {
    if (!likeBtn) return;
    likeBtn.classList.toggle('liked', Boolean(cur.liked));
    const span = likeBtn.querySelector('span');
    if (span) span.textContent = String(cur.likes);
  };
  syncLike(item);

  likeBtn?.addEventListener('click', () => {
    const updated = toggleLikeReport(item.id);
    if (updated) syncLike(updated);
  });

  const syncFav = (isFav) => {
    if (!favBtn) return;
    favBtn.classList.toggle('liked', Boolean(isFav));
    const span = favBtn.querySelector('span');
    if (span) span.textContent = isFav ? '已收藏' : '收藏';
  };
  syncFav(item.favorite);

  favBtn?.addEventListener('click', () => {
    const saved = toggleFavorite(item.id);
    syncFav(saved);
    ctx.toast(saved ? '已收藏该研报' : '已取消收藏');
  });

  shareBtn?.addEventListener('click', () => {
    ctx.share({ title: item.title, text: item.summary, url: item.sourceUrl || undefined });
  });
}

/* ------------------------------------------------------------------ */
/* 6. 早八速递（播放器 + 倍速/定时 + 日期条 + 真实简报切换）             */
/* ------------------------------------------------------------------ */

function bindMorningBrief(root, ctx) {
  mountMorningBrief(root, ctx);
}

/* ------------------------------------------------------------------ */
/* 7. 高级筛选（真实 Tab/条件/抽屉联动）                                  */
/* ------------------------------------------------------------------ */

function bindSearchFilter(root, ctx) {
  const query = String(ctx.route.params.q || '').trim();
  const activeMode = ctx.route.params.mode === 'ai' ? 'ai' : 'all';
  const boxSpan = root.querySelector('.search-box span');
  if (boxSpan) boxSpan.textContent = query || '搜索全部资讯';

  root.querySelector('.back-btn')?.addEventListener('click', () => ctx.goBack());
  root.querySelector('.search-box')?.addEventListener('click', () => {
    ctx.navigate('search-input', { q: query, mode: activeMode === 'ai' ? 'ai' : undefined });
  });
  root.querySelector('.sb-btn')?.addEventListener('click', () => ctx.navigate('folder-detail', { id: 'ai-chip' }));

  const contentEl = root.querySelector('.content');
  const banner = contentEl?.querySelector('.source-banner');
  if (contentEl) {
    contentEl.querySelectorAll('.result-card').forEach((c) => c.remove());
  }
  const resultsWrap = document.createElement('div');
  resultsWrap.id = 'sfResultsWrap';
  resultsWrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
  if (banner && banner.parentNode) {
    banner.after(resultsWrap);
  } else {
    contentEl?.appendChild(resultsWrap);
  }

  const stateFilter = {
    tab: '全部',
    sortMode: 0, // 0 综合排序, 1 按热度优先, 2 按信源最多
    verifiedOnly: false,
    rangeIdx: 0, // 0 近7天, 1 近24小时, 2 近30天, 3 全部时间
    categories: []
  };
  const sortLabels = ['综合排序', '按热度优先', '按信源最多'];
  const rangeLabels = ['近7天 ▾', '近24小时 ▾', '近30天 ▾', '全部时间 ▾'];

  const allItems = getState().intelItems;
  const matched = query ? searchIntel(query) : allItems;
  const baseItems = matched.length ? matched : allItems;

  const getChipFiltered = () => {
    let list = [...baseItems];
    if (stateFilter.verifiedOnly) {
      list = list.filter((i) => i.verified);
    }
    if (stateFilter.rangeIdx === 1) {
      list = list.filter((i) => /今天|更新|小时/.test(i.timeLabel || ''));
    }
    if (stateFilter.categories.length) {
      list = list.filter(
        (i) =>
          stateFilter.categories.includes(i.category) ||
          (i.subCategories || []).some((sc) => stateFilter.categories.includes(sc))
      );
    }
    if (stateFilter.sortMode === 1) {
      list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (stateFilter.sortMode === 2) {
      list.sort((a, b) => (b.sourceCount || 0) - (a.sourceCount || 0));
    }
    return list;
  };

  const tabs = root.querySelectorAll('.tab-row > span');
  const render = () => {
    const chipList = getChipFiltered();
    const tabBuckets = {
      全部: chipList,
      研报: chipList.filter((i) => !i.isBrief || i.isSourceDoc),
      一手信源: chipList.filter((i) => i.isSourceDoc),
      简报: chipList.filter((i) => i.isBrief)
    };
    const tabOrder = ['全部', '研报', '一手信源', '简报'];
    tabs.forEach((tab, idx) => {
      const key = tabOrder[idx] || '全部';
      tab.textContent = `${key} (${(tabBuckets[key] || []).length})`;
      tab.classList.toggle('active', stateFilter.tab === key);
    });

    const visible = tabBuckets[stateFilter.tab] || chipList;
    if (!visible.length) {
      resultsWrap.innerHTML = `<div style="padding:28px 12px;text-align:center;color:#6B7280;font-size:12.5px;background:#fff;border-radius:14px;">当前筛选条件下暂无匹配情报</div>`;
      return;
    }

    resultsWrap.innerHTML = visible
      .map((item) => {
        const badgeCls = item.isSourceDoc ? 'b-green' : item.isBrief ? 'b-amber' : 'b-blue';
        return `
          <div class="result-card" data-report-id="${escapeHtml(item.id)}">
            <div class="rc-main">
              <div class="rc-meta">
                ${item.sourceAvatar ? `<img class="rc-mini-av" src="${escapeHtml(item.sourceAvatar)}" alt="" />` : ''}
                <span class="rc-badge ${badgeCls}">${escapeHtml(item.badgeBottom)}</span>
                <span>${escapeHtml(item.shortSource || item.source)} · ${escapeHtml(item.timeLabel)}</span>
              </div>
              <div class="rc-title">${escapeHtml(item.shortTitle || item.title)}</div>
              <div class="rc-snippet">${escapeHtml(item.summary)}</div>
            </div>
            ${renderStoryThumbnail(item, 'rc-thumb')}
          </div>`;
      })
      .join('');

    resultsWrap.querySelectorAll('.result-card').forEach((card) => {
      card.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: card.getAttribute('data-report-id') });
      });
    });
  };

  tabs.forEach((tab, idx) => {
    const tabOrder = ['全部', '研报', '一手信源', '简报'];
    tab.addEventListener('click', () => {
      stateFilter.tab = tabOrder[idx] || '全部';
      render();
    });
  });

  const filterChips = root.querySelectorAll('.filter-chips .chip');
  filterChips[0]?.addEventListener('click', () => {
    stateFilter.sortMode = (stateFilter.sortMode + 1) % sortLabels.length;
    filterChips[0].textContent = sortLabels[stateFilter.sortMode];
    filterChips[0].classList.add('active');
    render();
    ctx.toast(`排序切换：${sortLabels[stateFilter.sortMode]}`);
  });
  filterChips[1]?.addEventListener('click', () => {
    stateFilter.verifiedOnly = !stateFilter.verifiedOnly;
    filterChips[1].classList.toggle('active', stateFilter.verifiedOnly);
    render();
    ctx.toast(stateFilter.verifiedOnly ? '已开启：仅看已核验' : '已关闭：全部信源');
  });
  filterChips[2]?.addEventListener('click', () => {
    stateFilter.rangeIdx = (stateFilter.rangeIdx + 1) % rangeLabels.length;
    filterChips[2].textContent = rangeLabels[stateFilter.rangeIdx];
    filterChips[2].classList.toggle('active', stateFilter.rangeIdx !== 0);
    render();
  });

  root.querySelector('.filter-bar > span:last-child')?.addEventListener('click', () => {
    const tracks = ['AI 算力', '半导体', '新能源', '全球宏观'];
    ctx.openSheet({
      title: '高级多维筛选',
      bodyHtml: `
        <div style="font-size:12.5px;font-weight:700;color:#374151;">选择关注赛道（可多选）</div>
        <div class="guda-chip-grid" id="sfCatGrid">
          ${tracks
            .map(
              (c) =>
                `<button type="button" class="guda-chip-opt ${stateFilter.categories.includes(c) ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
            )
            .join('')}
        </div>
        <div style="display:flex;gap:10px;margin-top:4px;">
          <button type="button" class="guda-secondary-btn" id="sfResetBtn" style="flex:1;">重置条件</button>
          <button type="button" class="guda-primary-btn" id="sfApplyBtn" style="flex:1;">应用筛选</button>
        </div>`,
      onBind: (sheet) => {
        sheet.querySelectorAll('#sfCatGrid .guda-chip-opt').forEach((btn) => {
          btn.addEventListener('click', () => btn.classList.toggle('active'));
        });
        sheet.querySelector('#sfResetBtn')?.addEventListener('click', () => {
          stateFilter.categories = [];
          stateFilter.verifiedOnly = false;
          stateFilter.rangeIdx = 0;
          stateFilter.sortMode = 0;
          if (filterChips[0]) filterChips[0].textContent = sortLabels[0];
          filterChips[1]?.classList.remove('active');
          if (filterChips[2]) {
            filterChips[2].textContent = rangeLabels[0];
            filterChips[2].classList.remove('active');
          }
          ctx.closeSheet();
          render();
          ctx.toast('已重置全部筛选条件');
        });
        sheet.querySelector('#sfApplyBtn')?.addEventListener('click', () => {
          stateFilter.categories = [...sheet.querySelectorAll('#sfCatGrid .guda-chip-opt.active')].map((b) =>
            b.getAttribute('data-cat')
          );
          ctx.closeSheet();
          render();
          ctx.toast(stateFilter.categories.length ? `已筛选：${stateFilter.categories.join(' / ')}` : '已应用全部赛道');
        });
      }
    });
  });

  render();
}

/* ------------------------------------------------------------------ */
/* 8. 深度专题详情（真标题联动 + 芯片过滤 + 批量管理 + 添加新情报）        */
/* ------------------------------------------------------------------ */

function bindFolderDetail(root, ctx) {
  const st = getState();
  const folderId = ctx.route.params.id || 'ai-chip';
  const folder = st.folders.find((f) => f.id === folderId) || st.folders[0];

  const titleEl = root.querySelector('.folder-title');
  const descEl = root.querySelector('.folder-desc');
  const metaEl = root.querySelector('.folder-meta');
  const coverEl = root.querySelector('.folder-cover');
  if (titleEl && folder) titleEl.textContent = folder.name;
  if (descEl && folder) descEl.textContent = folder.desc;
  if (coverEl && folder?.cover) coverEl.setAttribute('src', folder.cover);

  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const actionPills = root.querySelectorAll('.nav-actions .pill-btn');
  actionPills[0]?.addEventListener('click', () => {
    ctx.openSheet({
      title: '编辑专题收藏夹',
      bodyHtml: `
        <input class="guda-input" id="folderTitleInput" value="${escapeHtml(folder.name)}" />
        <button type="button" class="guda-primary-btn" id="saveFolderNameBtn">保存专题名称</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#saveFolderNameBtn')?.addEventListener('click', () => {
          const nextName = sheet.querySelector('#folderTitleInput')?.value?.trim();
          if (nextName) {
            updateFolder(folder.id, { name: nextName });
            if (titleEl) titleEl.textContent = nextName;
            ctx.closeSheet();
            ctx.toast('已保存专题名称');
          }
        });
      }
    });
  });
  actionPills[1]?.addEventListener('click', () => ctx.share({ title: folder.name, text: folder.desc }));

  let activeChip = 'all';
  let batchMode = false;
  const selectedIds = new Set();
  const contentEl = root.querySelector('.content');
  const chips = root.querySelectorAll('.chips .chip');
  const batchBtn = root.querySelector('.toolbar > span:last-child');
  const solidBtn = root.querySelector('.btn-solid');

  const syncSolidBtn = () => {
    if (!solidBtn) return;
    if (batchMode) {
      solidBtn.textContent = selectedIds.size ? `移出专题 (${selectedIds.size})` : '请选择要移出的条目';
    } else {
      solidBtn.textContent = '+ 添加新情报';
    }
  };

  const renderItems = () => {
    const allItems = getFolderItems(folder.id);
    const isReportItem = (i) =>
      typeof i.isReport === 'boolean' ? i.isReport : Boolean(i.isSourceDoc && !i.isBrief);
    const reports = allItems.filter(isReportItem);
    const sourceDocs = allItems.filter((i) => i.isSourceDoc);

    if (metaEl) metaEl.textContent = `${allItems.length} 条内容 · ${folder.updated || '今日更新'} · 公开`;
    if (chips[0]) chips[0].textContent = `全部 ${allItems.length}`;
    if (chips[1]) chips[1].textContent = `研报 ${reports.length}`;
    if (chips[2]) chips[2].textContent = `一手信源 ${sourceDocs.length}`;

    const chipKeys = ['all', 'report', 'source'];
    chips.forEach((chip, idx) => {
      const key = chip.getAttribute('data-chip') || chipKeys[idx] || 'all';
      const isSelected = key === activeChip;
      chip.classList.toggle('active', isSelected);
      chip.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    let list = allItems;
    if (activeChip === 'report') list = reports;
    else if (activeChip === 'source') list = sourceDocs;

    if (!contentEl) return;
    contentEl.dataset.activeChip = activeChip;
    contentEl.dataset.visibleCount = String(list.length);

    if (!list.length) {
      if (allItems.length > 0 && activeChip !== 'all') {
        const label = activeChip === 'report' ? '研报' : '一手信源';
        contentEl.innerHTML = `<div style="padding:28px 14px;text-align:center;color:#6B7280;font-size:12.5px;background:#fff;border-radius:14px;"><div>当前「${label}」筛选下暂无内容</div><button type="button" class="guda-chip-reset-btn">查看全部 (${allItems.length})</button></div>`;
        contentEl.querySelector('.guda-chip-reset-btn')?.addEventListener('click', () => {
          activeChip = 'all';
          renderItems();
        });
      } else {
        contentEl.innerHTML = `<div style="padding:28px 12px;text-align:center;color:#6B7280;font-size:12.5px;background:#fff;border-radius:14px;">该专题下暂无内容，点击右下角「+ 添加新情报」收录</div>`;
      }
      syncSolidBtn();
      return;
    }

    contentEl.innerHTML = list
      .map((item) => {
        const cardTagLabel =
          activeChip === 'report' ? '研报' : activeChip === 'source' ? '一手源' : item.badgeBottom;
        const tagCls =
          activeChip === 'report'
            ? 't-blue'
            : activeChip === 'source'
              ? 't-green'
              : item.isSourceDoc
                ? 't-green'
                : isReportItem(item)
                  ? 't-blue'
                  : 't-amber';
        const isSel = selectedIds.has(item.id);
        return `
          <div class="item-card${batchMode ? ' is-batch-mode' : ''}${isSel ? ' is-selected' : ''}" data-report-id="${escapeHtml(item.id)}">
            ${batchMode ? `<span class="item-check-dot">${isSel ? '✓' : ''}</span>` : ''}
            <div class="item-left">
              <span class="item-tag ${tagCls}">${escapeHtml(cardTagLabel)}</span>
              <div class="item-title">${escapeHtml(item.shortTitle || item.title)}</div>
              <div class="item-meta">
                ${item.sourceAvatar ? `<img class="mini-av" src="${escapeHtml(item.sourceAvatar)}" alt="" />` : ''}
                <span>${escapeHtml(item.shortSource || item.source)} · ${escapeHtml(item.timeLabel)}</span>
              </div>
            </div>
            ${renderStoryThumbnail(item, 'item-thumb')}
          </div>`;
      })
      .join('');

    contentEl.querySelectorAll('.item-card').forEach((card) => {
      const rid = card.getAttribute('data-report-id');
      card.addEventListener('click', () => {
        if (batchMode) {
          if (selectedIds.has(rid)) selectedIds.delete(rid);
          else selectedIds.add(rid);
          renderItems();
        } else {
          ctx.navigate('report-detail', { id: rid });
        }
      });
    });
    syncSolidBtn();
  };

  chips.forEach((chip, idx) => {
    const keys = ['all', 'report', 'source'];
    const applyChip = () => {
      activeChip = chip.getAttribute('data-chip') || keys[idx] || 'all';
      renderItems();
    };
    chip.addEventListener('click', applyChip);
    chip.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        applyChip();
      }
    });
  });

  batchBtn?.addEventListener('click', () => {
    batchMode = !batchMode;
    selectedIds.clear();
    batchBtn.textContent = batchMode ? '完成' : '批量管理';
    renderItems();
  });

  root.querySelector('.btn-outline')?.addEventListener('click', () => {
    const items = getFolderItems(folder.id);
    ctx.openSheet({
      title: `AI 专题对比总结 · ${folder.name}`,
      bodyHtml: `
        <div style="padding:12px;border-radius:14px;background:#F2FCF6;font-size:13px;line-height:1.65;color:#151917;">
          <strong>1. 收录覆盖：</strong>本专题当前共收录 ${items.length} 份结构化情报与一手研报原件。<br/><br/>
          <strong>2. 核心主线：</strong>${escapeHtml(items[0]?.bullets?.[0] || folder.desc)}<br/><br/>
          <strong>3. 交叉核验：</strong>专题内已核验信源占比 ${items.length ? Math.round((items.filter((i) => i.verified).length / items.length) * 100) : 100}%。
        </div>
        <button type="button" class="guda-primary-btn" id="copyAiSummary">复制 AI 总结</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#copyAiSummary')?.addEventListener('click', () => {
          ctx.share({ title: folder.name, text: 'AI 专题核心结论已整理完毕' });
          ctx.closeSheet();
        });
      }
    });
  });

  solidBtn?.addEventListener('click', () => {
    if (batchMode) {
      if (!selectedIds.size) {
        ctx.toast('请先勾选要移出的情报条目');
        return;
      }
      removeItemsFromFolder(folder.id, [...selectedIds]);
      const removedCount = selectedIds.size;
      batchMode = false;
      selectedIds.clear();
      if (batchBtn) batchBtn.textContent = '批量管理';
      renderItems();
      ctx.toast(`已从专题移出 ${removedCount} 条情报`);
      return;
    }

    const existingIds = new Set(getFolderItems(folder.id).map((i) => i.id));
    const allIntel = getState().intelItems;
    const candidates = allIntel.filter((i) => !existingIds.has(i.id));
    const listToShow = candidates.length ? candidates : allIntel;

    ctx.openSheet({
      title: `添加情报到「${folder.name}」`,
      bodyHtml: `
        <div class="guda-noti-list">
          ${listToShow
            .map((item) => {
              const inFolder = existingIds.has(item.id);
              return `
                <button type="button" class="guda-noti-item" data-add-id="${escapeHtml(item.id)}" ${inFolder ? 'disabled' : ''}>
                  <div class="guda-noti-top">
                    <span>${escapeHtml(item.shortTitle || item.title)}</span>
                    <span style="font-size:11px;color:${inFolder ? '#9CA3AF' : '#059669'};flex-shrink:0;">${inFolder ? '已收录' : '+ 收录'}</span>
                  </div>
                  <div class="guda-noti-time">${escapeHtml(item.shortSource || item.source)} · ${escapeHtml(item.category)}</div>
                </button>`;
            })
            .join('')}
        </div>`,
      onBind: (sheet) => {
        sheet.querySelectorAll('[data-add-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const rid = btn.getAttribute('data-add-id');
            if (addItemToFolder(folder.id, rid)) {
              ctx.closeSheet();
              renderItems();
              ctx.toast('已收录到当前专题');
            }
          });
        });
      }
    });
  });

  renderItems();
}

/* ------------------------------------------------------------------ */
/* 9. 咕哒 Pro 会员                                                     */
/* ------------------------------------------------------------------ */

function bindVipPro(root, ctx) {
  const st = getState();
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());
  const hcAvatar = root.querySelector('.hc-avatar');
  if (hcAvatar && st.user.avatar) hcAvatar.src = st.user.avatar;

  const userBar = root.querySelector('.hc-sub');
  if (userBar) {
    userBar.textContent = st.user.isPro
      ? `${st.user.name} · 已尊享 ${st.user.proPlan || 'Pro 会员'}（演示版不扣费）`
      : `${st.user.name} · 当前普通用户 · 开通立享 6 项权益`;
  }

  root.querySelector('.restore-txt')?.addEventListener('click', () => {
    activateProDemo('兑换码体验 Pro 会员');
    ctx.toast('已为您兑换 7 天演示版 Pro 权益（不扣费）');
    ctx.rerender();
  });

  let selectedPlan = '连续包年 ¥198';
  const payBtn = root.querySelector('.pay-btn');
  const syncPayBtn = () => {
    if (!payBtn) return;
    if (getState().user.isPro) {
      payBtn.textContent = '已开通演示 Pro 会员 · 点击恢复普通身份';
      payBtn.style.background = 'linear-gradient(135deg, #22DA70 0%, #11C75D 100%)';
    } else {
      payBtn.textContent = `${selectedPlan.split(' ')[1] || '¥198'} 立即开通${selectedPlan.split(' ')[0]}`;
      payBtn.style.background = '';
    }
  };

  root.querySelectorAll('.plan-card').forEach((card) => {
    card.addEventListener('click', () => {
      root.querySelectorAll('.plan-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      const name = card.querySelector('.plan-name')?.textContent?.trim() || '连续包年';
      const price = card.querySelector('.plan-price')?.textContent?.trim() || '¥198';
      selectedPlan = `${name} ${price}`;
      if (!getState().user.isPro) syncPayBtn();
    });
  });

  const perkDetails = [
    '研报直达：无限畅读全部一手机构 PDF 原件与供应链明细表。',
    '早八语音：支持 1.0x–2.0x 完整全文音频播报与定时关闭。',
    'AI 深度拆解：每日 20 次跨研报多维度对比总结。',
    '离线导出：支持将重点研报一键缓存到本地离线库随时阅读。'
  ];
  root.querySelectorAll('.pk-item').forEach((pk, idx) => {
    pk.addEventListener('click', () => ctx.toast(perkDetails[idx] || 'Pro 专属权益'));
  });

  root.querySelector('.agree-txt')?.addEventListener('click', () => {
    openLegalAgreementSheet(ctx, 'vip');
  });

  syncPayBtn();
  payBtn?.addEventListener('click', () => {
    if (getState().user.isPro) {
      cancelProDemo();
      ctx.toast('已切换回普通用户身份');
    } else {
      activateProDemo(selectedPlan);
      ctx.toast(`已开通「${selectedPlan}」演示版（演示环境不扣费）`);
    }
    ctx.rerender();
  });
}

/* ------------------------------------------------------------------ */
/* 10. 风向标核验 / 往期列表 / 往期详情                                   */
/* ------------------------------------------------------------------ */

function bindVaneVerify(root, ctx) {
  const st = getState();
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const statVals = root.querySelectorAll('.st-val');
  if (statVals[0]) statVals[0].textContent = `${st.user.verifiedCount} 期`;
  if (statVals[1]) statVals[1].textContent = st.user.verifyAccuracy;
  if (statVals[2]) statVals[2].textContent = `${st.user.credits} 份`;

  const syncVane = () => {
    const stats = getVaneStats();
    const curUser = getState().user;
    if (statVals[0]) statVals[0].textContent = `${curUser.verifiedCount} 期`;
    if (statVals[2]) statVals[2].textContent = `${curUser.credits} 份`;
    const descEl = root.querySelector('.tp-desc');
    if (descEl) {
      descEl.textContent = `已有 ${stats.total.toLocaleString()} 位研究员/核验员参与投票与佐证提交，高可信佐证额外奖励 +1 研报额度。`;
    }
    const bar = root.querySelector('.vote-pro');
    const lblPro = root.querySelector('.vl-pro');
    const lblCon = root.querySelector('.vl-con');
    if (bar) bar.style.width = `${stats.yesPct}%`;
    if (lblPro) lblPro.textContent = `可信 / 成立 ${stats.yesPct}%`;
    if (lblCon) lblCon.textContent = `存疑 / 待证 ${stats.noPct}%`;

    const vBtns = root.querySelectorAll('.v-btn');
    if (stats.userChoice === null) {
      if (vBtns[0]) {
        vBtns[0].classList.add('primary');
        vBtns[0].classList.remove('is-voted-picked', 'is-voted-muted');
        vBtns[0].removeAttribute('aria-disabled');
        vBtns[0].textContent = '支持成立';
      }
      if (vBtns[1]) {
        vBtns[1].classList.remove('primary', 'is-voted-picked', 'is-voted-muted');
        vBtns[1].removeAttribute('aria-disabled');
        vBtns[1].textContent = '存疑待证';
      }
    } else {
      const pickedYes = stats.userChoice === 'yes';
      if (vBtns[0]) {
        vBtns[0].classList.remove('primary', 'is-voted-picked', 'is-voted-muted');
        vBtns[0].classList.add(pickedYes ? 'is-voted-picked' : 'is-voted-muted');
        vBtns[0].setAttribute('aria-disabled', 'true');
        vBtns[0].textContent = pickedYes ? '✓ 已选：支持成立' : '支持成立';
      }
      if (vBtns[1]) {
        vBtns[1].classList.remove('primary', 'is-voted-picked', 'is-voted-muted');
        vBtns[1].classList.add(!pickedYes ? 'is-voted-picked' : 'is-voted-muted');
        vBtns[1].setAttribute('aria-disabled', 'true');
        vBtns[1].textContent = !pickedYes ? '✓ 已选：存疑待证' : '存疑待证';
      }
    }
  };

  syncVane();

  const vBtns = root.querySelectorAll('.v-btn');
  vBtns[0]?.addEventListener('click', () => {
    const res = voteVane('yes');
    syncVane();
    if (res.alreadyVoted) {
      ctx.toast('本期已完成表态，不可重复投票');
      return;
    }
    ctx.toast('已投「支持成立」，并与首页风向标同步');
  });
  vBtns[1]?.addEventListener('click', () => {
    const res = voteVane('no');
    syncVane();
    if (res.alreadyVoted) {
      ctx.toast('本期已完成表态，不可重复投票');
      return;
    }
    ctx.toast('已投「存疑待证」，并与首页风向标同步');
  });

  root.querySelector('.ev-btn')?.addEventListener('click', () => {
    ctx.openSheet({
      title: '提交风向标一手佐证',
      bodyHtml: `
        <textarea class="guda-textarea" id="evInput" placeholder="粘贴财报原文链接、产线调研数据或供应链交叉印证说明..."></textarea>
        <button type="button" class="guda-primary-btn" id="submitEvBtn">提交佐证（+1 研报额度）</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#submitEvBtn')?.addEventListener('click', () => {
          const text = sheet.querySelector('#evInput')?.value;
          if (addVaneEvidence(text)) {
            ctx.closeSheet();
            syncVane();
            ctx.toast('佐证提交成功！+1 研报额度已到账');
          } else {
            ctx.toast('请填写佐证内容');
          }
        });
      }
    });
  });

  root.querySelector('.rule-link')?.addEventListener('click', () => {
    ctx.openSheet({
      title: '风向标核验与额度兑换规则',
      bodyHtml: `
        <p style="margin:0;font-size:13px;line-height:1.7;color:#4B5563;">
          1. 每期风向标截止后，与最终产业事实一致的投票记为「命中」。<br/>
          2. 每次提交一手链接或研报页码截图佐证且通过审核，额外奖励 <strong>+1 研报额度</strong>。<br/>
          3. 额度可直接在研报详情页解锁完整 PDF 原件与供应链明细表。
        </p>`
    });
  });

  const pastList = getPastVanes();
  root.querySelector('.sec-head > span:last-child')?.addEventListener('click', () => {
    ctx.navigate('vane-history');
  });

  root.querySelectorAll('.hist-card').forEach((card, idx) => {
    const vane = pastList[idx];
    if (!vane) return;
    const rowSpans = card.querySelectorAll('.hc-row span');
    if (rowSpans[0]) rowSpans[0].textContent = `第 ${vane.issueNo} 期 · 已于 ${vane.dateLabel} 20:00 过期`;
    if (rowSpans[1]) rowSpans[1].textContent = vane.rewardLabel;
    const titleEl = card.querySelector('.hc-t');
    if (titleEl) titleEl.textContent = vane.title;
    card.addEventListener('click', () => ctx.navigate('vane-detail', { id: vane.id }));
  });
}

function bindVaneHistory(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const from = ctx.route?.params?.from || '';
  const navTitle = root.querySelector('.nav-title');
  if (navTitle) {
    if (from === 'home') navTitle.textContent = '核验台账';
    else if (from === 'profile') navTitle.textContent = '我的核验记录';
    else navTitle.textContent = '往期风向标';
  }

  const list = getPastVanes();
  const totalPill = root.querySelector('.vh-total-pill');
  if (totalPill) totalPill.textContent = `共 ${list.length} 期`;

  const participated = list.filter((v) => v.userChoice !== null);
  const hitCount = participated.filter((v) => v.hit === true).length;
  const accuracy = participated.length ? Math.round((hitCount / participated.length) * 100) : 0;
  const rewardCredits = list.filter((v) => String(v.rewardLabel || '').includes('+1')).length;

  const statTotal = root.querySelector('[data-vh-stat="total"]');
  const statAcc = root.querySelector('[data-vh-stat="accuracy"]');
  const statRewards = root.querySelector('[data-vh-stat="rewards"]');
  if (statTotal) statTotal.textContent = `${list.length} 期`;
  if (statAcc) statAcc.textContent = `${accuracy}%`;
  if (statRewards) statRewards.textContent = `+${rewardCredits} 份`;

  let currentFilter = 'all';
  const listEl = root.querySelector('#vhList');

  const renderList = () => {
    if (!listEl) return;
    const filtered = list.filter((v) => {
      if (currentFilter === 'hit') return v.hit === true;
      if (currentFilter === 'miss') return v.hit === false;
      if (currentFilter === 'none') return v.userChoice === null;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:28px 12px;text-align:center;color:#6B7280;font-size:12.5px;">该筛选条件下暂无往期风向标记录</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((v) => {
        const resCls = v.hit === true ? 'is-hit' : v.hit === false ? 'is-miss' : 'is-none';
        return `
          <article class="vh-card" data-vane-id="${escapeHtml(v.id)}">
            <div class="vh-top">
              <div class="vh-top-left">
                <span class="vh-issue">第 ${v.issueNo} 期</span>
                <span class="vh-expired-tag">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
                  已过期 · ${escapeHtml(v.dateLabel)} 20:00 截止
                </span>
              </div>
              <span class="vh-res ${resCls}">${escapeHtml(v.rewardLabel)}</span>
            </div>
            <div class="vh-title">${escapeHtml(v.title)}</div>
            <div class="vh-bar-wrap">
              <div class="vh-track"><div class="vh-track-pro" style="width:${v.yesPct}%"></div></div>
              <div class="vh-pct-row">
                <span>支持成立 ${v.yesPct}%</span>
                <span>存疑待证 ${v.noPct}%</span>
              </div>
            </div>
            <div class="vh-foot">
              <span>${v.totalVoters.toLocaleString()} 位研究员参与 · 官方定论：${escapeHtml(v.finalVerdict)}</span>
              <span class="vh-go">查看复盘 ›</span>
            </div>
          </article>`;
      })
      .join('');

    listEl.querySelectorAll('.vh-card').forEach((card) => {
      card.addEventListener('click', () => {
        ctx.navigate('vane-detail', { id: card.getAttribute('data-vane-id') });
      });
    });
  };

  const filterChips = root.querySelectorAll('[data-vh-filter]');
  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentFilter = chip.getAttribute('data-vh-filter') || 'all';
      renderList();
    });
  });

  renderList();
}

function bindVaneDetail(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const vane = getPastVaneById(ctx.route.params.id);
  if (!vane) return;

  const navTitle = root.querySelector('.nav-title');
  if (navTitle) navTitle.textContent = `第 ${vane.issueNo} 期 · 往期风向标`;

  const expireTime = root.querySelector('.vd-expire-time');
  const issueBadge = root.querySelector('#vdIssueBadge');
  const dateLabel = root.querySelector('#vdDateLabel');
  const titleEl = root.querySelector('#vdTitle');
  const descEl = root.querySelector('#vdDesc');
  const votePro = root.querySelector('#vdVotePro');
  const lblPro = root.querySelector('#vdLblPro');
  const lblCon = root.querySelector('#vdLblCon');

  if (expireTime) expireTime.textContent = vane.expiredAt;
  if (issueBadge) issueBadge.textContent = `第 ${vane.issueNo} 期 · 已过期`;
  if (dateLabel) dateLabel.textContent = `截止 ${vane.expiredAt}`;
  if (titleEl) titleEl.textContent = vane.title;
  if (descEl) descEl.textContent = `${vane.desc} 共 ${vane.totalVoters.toLocaleString()} 位研究员参与本期核验与佐证提交。`;
  if (votePro) votePro.style.width = `${vane.yesPct}%`;
  if (lblPro) lblPro.textContent = `${vane.yesLabel} ${vane.yesPct}%`;
  if (lblCon) lblCon.textContent = `${vane.noLabel} ${vane.noPct}%`;

  const btnYes = root.querySelector('#vdBtnYes');
  const btnNo = root.querySelector('#vdBtnNo');
  const expiredNotice = () => ctx.toast(`该期风向标已于 ${vane.expiredAt} 过期，无法修改表态`);

  if (btnYes && btnNo) {
    btnYes.classList.remove('is-picked');
    btnNo.classList.remove('is-picked');
    if (vane.userChoice === 'yes') {
      btnYes.classList.add('is-picked');
      btnYes.textContent = `✓ 已选：${vane.yesLabel}（锁定）`;
      btnNo.textContent = `${vane.noLabel}（已过期）`;
    } else if (vane.userChoice === 'no') {
      btnNo.classList.add('is-picked');
      btnNo.textContent = `✓ 已选：${vane.noLabel}（锁定）`;
      btnYes.textContent = `${vane.yesLabel}（已过期）`;
    } else {
      btnYes.textContent = `${vane.yesLabel}（未参与）`;
      btnNo.textContent = `${vane.noLabel}（未参与）`;
    }
    btnYes.addEventListener('click', expiredNotice);
    btnNo.addEventListener('click', expiredNotice);
  }

  const verdictBadge = root.querySelector('#vdVerdictBadge');
  const rewardBadge = root.querySelector('#vdRewardLabel');
  const conclusionEl = root.querySelector('#vdConclusion');
  if (verdictBadge) {
    const isOk = vane.finalVerdict === '成立';
    verdictBadge.classList.toggle('is-ok', isOk);
    verdictBadge.classList.toggle('is-no', !isOk);
    verdictBadge.textContent = `官方定论：${isOk ? '观点成立' : '观点不成立'}`;
  }
  if (rewardBadge) rewardBadge.textContent = vane.rewardLabel;
  if (conclusionEl) conclusionEl.textContent = vane.conclusionSummary;

  const evListEl = root.querySelector('#vdEvidenceList');
  if (evListEl) {
    evListEl.innerHTML = (vane.evidences || [])
      .map(
        (ev) => `
          <div class="vd-ev-item">
            <div class="vd-ev-head">
              <span class="vd-ev-author">${escapeHtml(ev.author)}</span>
              <span class="vd-ev-tag">${escapeHtml(ev.roleTag)}</span>
            </div>
            <div class="vd-ev-summary">${escapeHtml(ev.summary)}</div>
          </div>`
      )
      .join('');
  }

  const relatedCard = root.querySelector('#vdRelatedCard');
  const relatedTitle = root.querySelector('#vdRelatedTitle');
  const report = getReportById(vane.relatedReportId);
  if (relatedTitle && report) {
    relatedTitle.textContent = report.shortTitle || report.title;
  }
  relatedCard?.addEventListener('click', () => {
    ctx.navigate('report-detail', { id: vane.relatedReportId || 'intel-eu-ev' });
  });
}

/* ------------------------------------------------------------------ */
/* 11. 订阅信源管理（动态渲染新增信源 + 点击查看信源情报）                */
/* ------------------------------------------------------------------ */

function bindSourceManage(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const titleEl = root.querySelector('.nav-title');
  const groupCard = root.querySelector('.group-card');
  const labels = {
    openai: ['模型', 'jade'], deepmind: ['科研', 'blue'], anthropic: ['安全', 'clay'],
    'github-blog': ['开发', 'ink'], 'huggingface-blog': ['开源', 'amber'],
    miit: ['工信', 'blue'], 'nbs-stats': ['统计', 'jade'],
    'arxiv-cs-ai': ['论文', 'clay'], 'huggingface-papers': ['荐读', 'amber'],
    SemiAnalysis: ['芯片', 'ink'], 中金电子组: ['研报', 'blue'], 硅谷观察社: ['硅谷', 'jade'],
    极客前线: ['科技', 'amber'], 半导体产业台账: ['芯片', 'ink'], 出海供应链周刊: ['出海', 'blue']
  };
  const sourceMark = src => {
    const [label, tone] = labels[src.id] || (Object.hasOwn(labels, src.name) ? labels[src.name] : ['自选', 'jade']);
    return `<span class="source-mark tone-${tone}">${label}</span>`;
  };

  let authState = {
    loading: true,
    feed: null,
    expandedIds: new Set(),
    showAllItemIds: new Set()
  };

  const syncCount = () => {
    const demoCount = getState().sources.filter((s) => s.subscribed).length;
    const realCount = authState.feed?.sources?.length || 0;
    if (titleEl) {
      titleEl.textContent = realCount > 0 ? `信源管理 (${realCount})` : `信源管理 (${demoCount})`;
    }
  };

  // 在旧演示分组前注入真实权威信源区块，并清晰划分旧演示分组边界
  let authSection = root.querySelector('.auth-source-section');
  let demoDivider = root.querySelector('.demo-source-divider');
  if (groupCard && groupCard.parentElement) {
    groupCard.parentElement.querySelector('.sec-head')?.remove();
    const localAdd = root.querySelector('.add-pill');
    if (localAdd) localAdd.textContent = '+ 本地添加';
    if (!authSection) {
      authSection = document.createElement('section');
      authSection.className = 'auth-source-section';
      groupCard.parentElement.insertBefore(authSection, groupCard);
    }
    if (!demoDivider) {
      demoDivider = document.createElement('div');
      demoDivider.className = 'demo-source-divider';
      demoDivider.innerHTML = `
        <span class="demo-divider-title">本地演示订阅分组</span>
        <span class="demo-divider-pill">静态演示 · 非真实采集</span>`;
      groupCard.parentElement.insertBefore(demoDivider, groupCard);
    }
  }

  const renderAuthoritySection = () => {
    if (!authSection) return;
    if (authState.loading) {
      authSection.innerHTML = `
        <div class="auth-summary-card">
          <div class="auth-summary-top">
            <div class="auth-summary-title-row">
              <strong>公开信源目录</strong>
              <span class="auth-mode-pill">静态索引</span>
            </div>
          </div>
          <div class="auth-summary-meta">正在读取本地采集目录…</div>
        </div>
        <div class="live-skeleton-list">
          <div class="live-skeleton-row"></div>
          <div class="live-skeleton-row"></div>
        </div>`;
      return;
    }

    const feed = authState.feed;
    if (!feed || !feed.available || !feed.sources.length) {
      authSection.innerHTML = `
        <div class="auth-summary-card">
          <div class="auth-summary-top">
            <div class="auth-summary-title-row">
              <strong>公开信源目录</strong>
              <span class="auth-mode-pill">静态索引</span>
            </div>
            <button type="button" class="live-refresh-btn" data-auth-reload>重新读取</button>
          </div>
          <div class="auth-summary-meta is-warn">暂未读取到采集目录（${escapeHtml(feed?.error || '尚未运行本地采集脚本')}）</div>
          <div class="auth-summary-note">在本地执行 scripts/refresh-sources.mjs 生成 public/authority-feed.json 后，即可在此查看各真实信源最新条目并直达原文。</div>
        </div>`;
      authSection.querySelector('[data-auth-reload]')?.addEventListener('click', () => loadAuthoritySources(true));
      syncCount();
      return;
    }

    const { totalSources, okSources, staleSources, failedSources, totalItems } = feed.summary;
    const genTime = formatCollectedTime(feed.generatedAt);
    const statusParts = [`${okSources}/${totalSources} 正常`];
    if (staleSources > 0) statusParts.push(`${staleSources} 待更新`);
    if (failedSources > 0) statusParts.push(`${failedSources} 失败`);

    const cardsHtml = feed.sources
      .map((src) => {
        const isExpanded = authState.expandedIds.has(src.id);
        const showAll = authState.showAllItemIds.has(src.id);
        const tierCls =
          src.tier === 'official' ? 'is-official' : src.tier === 'preprint' ? 'is-preprint' : 'is-intl';
        const statusMeta =
          src.status === 'ok'
            ? { cls: 'is-ok', text: `正常 · ${src.itemCount}条` }
            : src.status === 'stale'
              ? { cls: 'is-stale', text: `待更新 · ${src.itemCount}条` }
              : { cls: 'is-error', text: '采集失败' };

        const timeDesc =
          src.status === 'ok'
            ? `采集于 ${formatCollectedTime(src.fetchedAt)}`
            : src.status === 'stale'
              ? `上次成功 ${formatCollectedTime(src.lastSuccessAt)} · 待更新`
              : `采集失败（${formatCollectedTime(src.fetchedAt)}）`;

        let drawerHtml = '';
        if (isExpanded) {
          const visibleItems = showAll ? src.items : src.items.slice(0, 6);
          const warnBanner =
            src.status === 'stale'
              ? `<div class="auth-src-alert is-stale">目录待更新，以下为上次成功采集的条目。</div>`
              : src.status === 'error'
                ? `<div class="auth-src-alert is-error">采集失败（${escapeHtml(src.error || '请求异常')}），暂无可用缓存条目。</div>`
                : '';

          const itemsHtml = visibleItems.length
            ? visibleItems
                .map(
                  (it) => `
                    <div class="auth-entry-row">
                      <div class="auth-entry-main" data-auth-detail="${escapeHtml(it.id)}">
                        <div class="auth-entry-title">${escapeHtml(it.title)}</div>
                        <div class="auth-entry-meta">${escapeHtml(it.timeLabel)} · ${escapeHtml(it.sourceHost || '')}</div>
                      </div>
                      <button type="button" class="auth-entry-open" data-auth-url="${escapeHtml(it.sourceUrl)}">原文 ↗</button>
                    </div>`
                )
                .join('')
            : '<div class="auth-entry-empty">该来源暂无可展示条目</div>';

          const moreItemsBtn =
            src.items.length > 6
              ? `<button type="button" class="auth-more-entries-btn" data-auth-more="${escapeHtml(src.id)}">${
                  showAll ? '收起至前 6 条' : `展开全部 ${src.items.length} 条`
                }</button>`
              : '';

          drawerHtml = `
            <div class="auth-src-drawer">
              <div class="auth-drawer-bar">
                <span>最新条目（仅标题与原文链接，不转载正文）</span>
                ${
                  src.siteUrl
                    ? `<button type="button" class="auth-site-btn" data-auth-url="${escapeHtml(src.siteUrl)}">源站 ↗</button>`
                    : ''
                }
              </div>
              ${warnBanner}
              <div class="auth-entry-list">${itemsHtml}</div>
              ${moreItemsBtn}
            </div>`;
        }

        return `
          <div class="auth-src-card ${isExpanded ? 'is-open' : ''}" data-auth-src-id="${escapeHtml(src.id)}">
            <div class="auth-src-head" data-auth-toggle="${escapeHtml(src.id)}" role="button" tabindex="0" aria-expanded="${isExpanded}">
              ${sourceMark(src)}
              <div class="auth-src-info">
                <div class="auth-src-name-row">
                  <span class="auth-src-name">${escapeHtml(src.name)}</span>
                  <span class="live-tag ${tierCls}">${escapeHtml(src.tierLabel)}</span>
                  <span class="auth-status-pill ${statusMeta.cls}">${escapeHtml(statusMeta.text)}</span>
                </div>
                <div class="auth-src-meta">${escapeHtml(timeDesc)}</div>
              </div>
              <span class="auth-src-chevron">${isExpanded ? '收起 ▴' : '条目 ▾'}</span>
            </div>
            ${drawerHtml}
          </div>`;
      })
      .join('');

    authSection.innerHTML = `
      <div class="auth-summary-card">
        <div class="auth-summary-top">
          <div class="auth-summary-title-row">
            <strong>公开信源目录</strong>
            <span class="auth-mode-pill">静态索引</span>
          </div>
          <button type="button" class="live-refresh-btn" data-auth-reload>重新读取</button>
        </div>
        <div class="auth-summary-meta">采集时间：${escapeHtml(genTime)} · ${escapeHtml(statusParts.join(' / '))} · 共 ${totalItems} 条</div>
        <div class="auth-summary-note">展开信源查看原文。同题对照仅供参考，内容未经独立核验。</div>
      </div>
      <div class="auth-src-list">${cardsHtml}</div>`;

    authSection.querySelector('[data-auth-reload]')?.addEventListener('click', () => loadAuthoritySources(true));
    authSection.querySelectorAll('[data-auth-toggle]').forEach((head) => {
      head.addEventListener('click', () => {
        const sid = head.getAttribute('data-auth-toggle');
        if (!sid) return;
        if (authState.expandedIds.has(sid)) {
          authState.expandedIds.delete(sid);
        } else {
          authState.expandedIds.add(sid);
        }
        renderAuthoritySection();
      });
    });
    authSection.querySelectorAll('[data-auth-more]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sid = btn.getAttribute('data-auth-more');
        if (!sid) return;
        if (authState.showAllItemIds.has(sid)) authState.showAllItemIds.delete(sid);
        else authState.showAllItemIds.add(sid);
        renderAuthoritySection();
      });
    });
    authSection.querySelectorAll('[data-auth-url]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const url = btn.getAttribute('data-auth-url');
        if (!openExternalUrl(url)) {
          ctx.toast('原文链接无效');
        }
      });
    });
    authSection.querySelectorAll('[data-auth-detail]').forEach((row) => {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        const reportId = row.getAttribute('data-auth-detail');
        if (reportId) ctx.navigate('report-detail', { id: reportId });
      });
    });

    syncCount();
  };

  const loadAuthoritySources = async (force = false) => {
    authState.loading = true;
    renderAuthoritySection();
    try {
      const feed = await fetchAuthorityFeed({ force });
      if (!root.isConnected) return;
      if (feed?.available && Array.isArray(feed.items) && feed.items.length) {
        registerLiveIntelItems(feed.items);
      }
      authState.loading = false;
      authState.feed = feed;
      renderAuthoritySection();
    } catch {
      if (!root.isConnected) return;
      authState.loading = false;
      authState.feed = null;
      renderAuthoritySection();
    }
  };

  loadAuthoritySources(false);

  const renderSourcesList = () => {
    if (!groupCard) return;
    const subscribedList = getState().sources.filter((s) => s.subscribed);
    if (!subscribedList.length) {
      groupCard.innerHTML = `<div style="padding:20px;text-align:center;color:#6B7280;font-size:12.5px;">暂无已订阅演示信源，可在下方演示推荐中点击订阅或导入 RSS</div>`;
      syncCount();
      return;
    }
    groupCard.innerHTML = subscribedList
      .map((src) => {
        const badgeCls = getSourceBadgeClass(src.tag);
        return `
          <div class="src-row" data-src-id="${escapeHtml(src.id)}">
            <div class="src-left">
              ${sourceMark(src)}
              <div>
                <div class="src-name">${escapeHtml(src.name)} <span class="src-badge ${badgeCls}">${escapeHtml(src.tag)}</span></div>
                <div class="src-meta">${escapeHtml(src.morningPush ? src.desc : '已暂停早八推送')}</div>
              </div>
            </div>
            <div class="toggle${src.morningPush ? '' : ' off'}" role="switch" aria-checked="${src.morningPush}"></div>
          </div>`;
      })
      .join('');

    groupCard.querySelectorAll('.src-row').forEach((row) => {
      const sid = row.getAttribute('data-src-id');
      const srcObj = getState().sources.find((s) => s.id === sid);
      row.querySelector('.src-left')?.addEventListener('click', () => {
        if (srcObj) {
          addSearchHistory(srcObj.name);
          ctx.navigate('search-results', { q: srcObj.name });
        }
      });
      row.querySelector('.toggle')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const updated = toggleSourceMorningPush(sid);
        if (updated) {
          ctx.toast(updated.morningPush ? `已开启「${updated.name}」早八推送` : `已暂停「${updated.name}」早八推送`);
          renderSourcesList();
        }
      });
    });
    syncCount();
  };

  renderSourcesList();

  const recCards = root.querySelectorAll('.rec-card');
  const recIds = ['src-semi-ledger', 'src-overseas-weekly'];
  recCards.forEach((card, idx) => {
    const targetId = recIds[idx];
    const src = getState().sources.find((s) => s.id === targetId) || getState().sources[4 + idx];
    const btn = card.querySelector('.rec-btn');
    if (src && btn) {
      const syncRecBtn = () => {
        const cur = getState().sources.find((s) => s.id === src.id);
        const isSub = Boolean(cur?.subscribed);
        btn.textContent = isSub ? '已订阅' : '+ 订阅';
        btn.style.background = isSub ? '#EAF9F0' : '';
        btn.style.color = isSub ? '#0E9F4B' : '';
      };
      syncRecBtn();
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const updated = toggleSourceSubscribe(src.id);
        syncRecBtn();
        renderSourcesList();
        if (updated) {
          ctx.toast(updated.subscribed ? `已订阅「${updated.name}」` : `已取消订阅「${updated.name}」`);
        }
      });
      card.addEventListener('click', () => {
        addSearchHistory(src.name);
        ctx.navigate('search-results', { q: src.name });
      });
    }
  });

  root.querySelector('.add-pill')?.addEventListener('click', () => {
    ctx.openSheet({
      title: '添加本地演示信源',
      bodyHtml: `
        <input class="guda-input" id="rssNameInput" placeholder="输入机构名称，仅保存在本机" />
        <button type="button" class="guda-primary-btn" id="confirmRssBtn">添加到演示分组</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#confirmRssBtn')?.addEventListener('click', () => {
          const val = sheet.querySelector('#rssNameInput')?.value;
          const added = addCustomSource(val);
          if (added) {
            ctx.closeSheet();
            renderSourcesList();
            ctx.toast(`已在本机添加「${added.name}」`);
          } else {
            ctx.toast('请输入信源名称或链接');
          }
        });
      }
    });
  });

  root.querySelector('.search-ph')?.addEventListener('click', () => ctx.navigate('search-input'));
}

/* ------------------------------------------------------------------ */
/* 12. 每日提醒与推送（权限、时间选择器、自定义星期、免打扰）              */
/* ------------------------------------------------------------------ */

function bindReminderSettings(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const permBadge = root.querySelector('.perm-badge');
  const timeNum = root.querySelector('.time-num');
  const timeBig = root.querySelector('.time-big');
  const timeSubtitle = root.querySelector('.tc-sub');
  const reminderTitle = root.querySelector('.tc-title');
  if (reminderTitle) reminderTitle.textContent = '每日简报提醒';
  const rowLabels = root.querySelectorAll('.set-row .set-name');
  const rowHints = root.querySelectorAll('.set-row .set-desc');
  if (rowLabels[0]) rowLabels[0].textContent = '追踪动态提醒';
  if (rowHints[0]) rowHints[0].textContent = '简报送达时，另列最多 3 条专题更新';
  if (rowHints[1]) rowHints[1].textContent = '仅保存偏好，尚未接入实时核验结果';
  const valArrows = root.querySelectorAll('.val-arrow');

  // 1. 注入运行状态与免打扰冲突提示条（不修改原模板文件）
  const statusBanner = document.createElement('div');
  statusBanner.className = 'rem-runtime-banner';
  statusBanner.id = 'remRuntimeBanner';
  const timeCardHost = timeBig?.closest('.time-card, .hero-card, .card, .group-card') || timeBig?.parentElement;
  if (timeCardHost && timeCardHost.parentElement) {
    timeCardHost.after(statusBanner);
  } else {
    root.appendChild(statusBanner);
  }

  const syncReminderStatusUi = () => {
    const curRem = getState().reminders;
    const browserStatus = reminderService.getBrowserNotificationStatus();
    if (timeSubtitle) timeSubtitle.textContent = curRem.enabled
      ? (curRem.frequency === '自定义' ? curRem.customDays.join('、') : curRem.frequency) + ' · 按设备本地时间提醒'
      : '已暂停，时间和重复日期会保留';
    if (timeNum) timeNum.textContent = curRem.time;
    if (permBadge) {
      if (!curRem.enabled) {
        permBadge.textContent = '提醒已暂停';
      } else if (browserStatus.enabled) {
        permBadge.textContent = '站内 + 桌面通知';
      } else {
        permBadge.textContent = '仅站内 · 运行中';
      }
    }

    const conflict = getQuietHoursConflict(curRem.time, curRem.quietHours);
    const nextDesc = describeNextReminder(curRem, new Date());
    const hasPending = Boolean(curRem.pendingQuietDelivery);

    statusBanner.classList.toggle('is-warn', Boolean(curRem.enabled && (conflict.conflict || hasPending)));
    const lines = [];
    if (!curRem.enabled) {
      lines.push(`<strong>网页定时提醒已关闭</strong>`);
      lines.push(`<div>开启后将按用户本地时钟在网页运行期间触发。</div>`);
    } else if (conflict.conflict) {
      lines.push(`<strong>免打扰时段冲突提示</strong>`);
      lines.push(`<div>${escapeHtml(conflict.message)}</div>`);
      lines.push(`<div class="rem-runtime-sub">下一次预计：${escapeHtml(nextDesc)}</div>`);
    } else {
      lines.push(`<strong>下次提醒 · ${escapeHtml(nextDesc)}</strong>`);
    }
    lines.push(
      `<div class="rem-runtime-sub">请保持网页打开。后台休眠可能延迟提醒，关闭后无法推送。</div>`
    );
    statusBanner.innerHTML = lines.join('');
  };

  // 2. 顶部权限徽章弹窗：真实通道状态、主动选择浏览器通知权限、真实本地测试通知
  const openNotifyChannelSheet = () => {
    const curRem = getState().reminders;
    const bs = reminderService.getBrowserNotificationStatus();
    const toggleLabel = bs.enabled
      ? '关闭浏览器通知'
      : bs.supported
        ? '开启浏览器通知'
        : '当前浏览器不支持桌面通知';

    ctx.openSheet({
      title: '通知设置',
      bodyHtml: `
        <div class="guda-kv-list">
          <div class="guda-kv-row"><span>当前提醒通道</span><strong style="color:#059669;">${escapeHtml(bs.enabled ? '站内 + 浏览器通知' : '仅站内提醒（默认）')}</strong></div>
          <div class="guda-kv-row"><span>浏览器权限状态</span><strong>${escapeHtml(bs.permission === 'granted' ? '已授权' : bs.permission === 'denied' ? '已拦截' : bs.permission === 'unsupported' ? '不支持' : '未请求')}</strong></div>
          <div class="guda-kv-row"><span>本地定时计划</span><strong>${escapeHtml(curRem.time)} · ${escapeHtml(curRem.frequency)}</strong></div>
        </div>
        <div class="rem-sheet-note">
          提醒会保存在首页的消息中心。开启浏览器通知需要授权，关闭网页后无法定时推送。
        </div>
        <div class="rem-sheet-btn-row">
          <button type="button" class="guda-secondary-btn" id="toggleBrowserNotiBtn" ${!bs.supported && !bs.enabled ? 'disabled' : ''}>${escapeHtml(toggleLabel)}</button>
          <button type="button" class="guda-primary-btn" id="sendTestPushBtn">试发一条提醒</button>
        </div>`,
      onBind: (sheet) => {
        sheet.querySelector('#toggleBrowserNotiBtn')?.addEventListener('click', async () => {
          const curStatus = reminderService.getBrowserNotificationStatus();
          if (curStatus.enabled) {
            const res = reminderService.disableBrowserNotification();
            syncReminderStatusUi();
            ctx.toast(res.message);
            openNotifyChannelSheet();
            return;
          }
          const res = await reminderService.requestBrowserNotificationPermission();
          syncReminderStatusUi();
          ctx.toast(res.message);
          openNotifyChannelSheet();
        });

        sheet.querySelector('#sendTestPushBtn')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = '正在拉取公开源并发送测试…';
          try {
            const res = await reminderService.sendTestLocalNotification();
            ctx.closeSheet();
            syncReminderStatusUi();
            ctx.toast(res.message);
          } catch {
            btn.disabled = false;
            btn.textContent = '试发一条提醒';
            ctx.toast('本地测试通知发送失败，请稍后重试');
          }
        });
      }
    });
  };

  permBadge?.addEventListener('click', openNotifyChannelSheet);
  statusBanner.addEventListener('reminder-update', syncReminderStatusUi);

  // 3. 开关绑定（走防误触发配置更新）
  const rem = getState().reminders;
  const toggles = root.querySelectorAll('.toggle');
  const keys = ['enabled', 'breakingPush', 'vanePush', 'autoPlayVoice'];
  toggles.forEach((tgl, idx) => {
    const k = keys[idx];
    if (!k) return;
    tgl.classList.toggle('off', !rem[k]);
    const doToggle = () => {
      const next = !getState().reminders[k];
      reminderService.applyReminderConfigChange({ [k]: next });
      tgl.classList.toggle('off', !next);
      syncReminderStatusUi();
      ctx.toast(next ? '已开启提醒选项' : '已关闭该提醒选项');
    };
    const row = tgl.closest('.set-row');
    if (row) {
      row.style.cursor = 'pointer';
      row.addEventListener('click', (e) => {
        if (e.target.closest('.toggle')) return;
        doToggle();
      });
    }
    tgl.addEventListener('click', (e) => {
      e.stopPropagation();
      doToggle();
    });
  });

  // 4. 双列仿 iOS 时间滚轮底部面板（移除原固定 timeSlots 芯片）
  if (timeNum) timeNum.textContent = rem.time;
  timeBig?.addEventListener('click', () => {
    const curRem = getState().reminders;
    openTimePickerSheet(ctx, {
      title: '选择每日简报推送时间',
      initialTime: curRem.time,
      quietHours: curRem.quietHours,
      onConfirm: (picked) => {
        reminderService.applyReminderConfigChange({ time: picked.normalized });
        if (timeNum) timeNum.textContent = picked.normalized;
        syncReminderStatusUi();
        const conflict = getQuietHoursConflict(picked.normalized, getState().reminders.quietHours);
        if (picked.isMidnight24 && conflict.conflict) {
          ctx.toast(`24 时已规范化为 ${picked.normalized}（免打扰内，将在 ${conflict.quietEnd} 补发）`);
        } else if (picked.isMidnight24) {
          ctx.toast(`24 时已规范化保存为 ${picked.normalized}`);
        } else if (conflict.conflict) {
          ctx.toast(`已设为 ${picked.normalized}（免打扰时段内，将在 ${conflict.quietEnd} 结束后补发）`);
        } else {
          ctx.toast(`每日提醒时间已更新为 ${picked.normalized}`);
        }
      }
    });
  });

  // 5. 推送频率（每天 / 仅工作日 / 自定义星期）
  root.querySelectorAll('.f-chip').forEach((chip) => {
    const label = chip.textContent.trim();
    chip.classList.toggle('active', label === rem.frequency);
    chip.addEventListener('click', () => {
      if (label === '自定义') {
        const week = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
        const currentDays = getState().reminders.customDays || [];
        ctx.openSheet({
          title: '自定义每周推送日期',
          bodyHtml: `
            <div class="guda-chip-grid" id="customDayGrid">
              ${week
                .map(
                  (d) =>
                    `<button type="button" class="guda-chip-opt ${currentDays.includes(d) ? 'active' : ''}" data-day="${d}">${d}</button>`
                )
                .join('')}
            </div>
            <button type="button" class="guda-primary-btn" id="saveCustomDays">保存自定义周期</button>`,
          onBind: (sheet) => {
            sheet.querySelectorAll('[data-day]').forEach((b) => {
              b.addEventListener('click', () => b.classList.toggle('active'));
            });
            sheet.querySelector('#saveCustomDays')?.addEventListener('click', () => {
              const picked = [...sheet.querySelectorAll('#customDayGrid .guda-chip-opt.active')].map((b) =>
                b.getAttribute('data-day')
              );
              if (!picked.length) {
                ctx.toast('请至少选择 1 天');
                return;
              }
              reminderService.applyReminderConfigChange({ frequency: '自定义', customDays: picked });
              root.querySelectorAll('.f-chip').forEach((c) => c.classList.toggle('active', c === chip));
              syncReminderStatusUi();
              ctx.closeSheet();
              ctx.toast(`已设置自定义推送：${picked.join('、')}`);
            });
          }
        });
        return;
      }
      root.querySelectorAll('.f-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      reminderService.applyReminderConfigChange({ frequency: label });
      syncReminderStatusUi();
      ctx.toast(`推送频率已切换为「${label}」`);
    });
  });

  // 6. 免打扰时段 & 摘要样式
  if (valArrows[0]) {
    valArrows[0].textContent = `${rem.quietHours} >`;
    valArrows[0].closest('.set-row')?.addEventListener('click', () => {
      const opts = ['22:30 - 07:30', '23:00 - 07:00', '00:00 - 07:30', '全天提醒'];
      const cur = getState().reminders.quietHours;
      ctx.openSheet({
        title: '设置夜间免打扰时段',
        bodyHtml: `
          <div class="guda-chip-grid">
            ${opts.map((o) => `<button type="button" class="guda-chip-opt ${o === cur ? 'active' : ''}" data-qh="${o}">${o}</button>`).join('')}
          </div>`,
        onBind: (sheet) => {
          sheet.querySelectorAll('[data-qh]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const next = btn.getAttribute('data-qh');
              reminderService.applyReminderConfigChange({ quietHours: next });
              valArrows[0].textContent = `${next} >`;
              syncReminderStatusUi();
              ctx.closeSheet();
              const conflict = getQuietHoursConflict(getState().reminders.time, next);
              if (conflict.conflict) {
                ctx.toast(`免打扰已更新为 ${next}（与当前提醒时间冲突，将在 ${conflict.quietEnd} 后补发）`);
              } else {
                ctx.toast(`免打扰时段已更新为 ${next}`);
              }
            });
          });
        }
      });
    });
  }
  if (valArrows[1]) {
    valArrows[1].textContent = `${rem.summaryStyle} >`;
    valArrows[1].closest('.set-row')?.addEventListener('click', () => {
      const opts = ['详细摘要', '极简一句话', '仅标题提示'];
      const cur = getState().reminders.summaryStyle;
      ctx.openSheet({
        title: '选择提醒摘要样式',
        bodyHtml: `
          <div class="guda-chip-grid">
            ${opts.map((o) => `<button type="button" class="guda-chip-opt ${o === cur ? 'active' : ''}" data-ss="${o}">${o}</button>`).join('')}
          </div>`,
        onBind: (sheet) => {
          sheet.querySelectorAll('[data-ss]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const next = btn.getAttribute('data-ss');
              updateReminders({ summaryStyle: next });
              valArrows[1].textContent = `${next} >`;
              ctx.closeSheet();
              ctx.toast(`提醒摘要样式：${next}`);
            });
          });
        }
      });
    });
  }

  // 7. 自定义关键词与已追更专题实时追踪模块
  const trackCard = document.createElement('section');
  trackCard.className = 'rem-track-card';
  trackCard.id = 'remTrackCard';
  trackCard.innerHTML = `
    <div class="rem-track-head">
      <div>
        <div class="rem-track-title">自定义关键词与专题追踪</div>
        <div class="rem-track-sub" id="remTrackMeta">到点汇总公开资讯</div>
      </div>
      <button type="button" class="rem-track-check-btn" id="remRunTrackBtn">查实时结果</button>
    </div>
    <form class="rem-track-form" id="remTrackForm">
      <input
        type="text"
        class="rem-track-input"
        id="remTrackInput"
        maxlength="24"
        placeholder="输入关键词，如英伟达"
      />
      <button type="submit" class="rem-track-add-btn">添加</button>
    </form>
    <div class="rem-suggest-row">
      <span>快捷添加：</span>
      <button type="button" class="rem-suggest-btn" data-suggest-kw="AI 算力">AI 算力</button>
      <button type="button" class="rem-suggest-btn" data-suggest-kw="英伟达">英伟达</button>
      <button type="button" class="rem-suggest-btn" data-suggest-kw="半导体">半导体</button>
      <button type="button" class="rem-suggest-btn" data-suggest-kw="美联储">美联储</button>
    </div>
    <div class="rem-track-tags" id="remTrackTags"></div>
    <div class="rem-results-list" id="remTrackResults"></div>`;

  const lastAnchorCard =
    valArrows[valArrows.length - 1]?.closest('.group-card, .card, .set-card') ||
    valArrows[valArrows.length - 1]?.closest('.set-row')?.parentElement;
  if (lastAnchorCard && lastAnchorCard.parentElement) {
    lastAnchorCard.after(trackCard);
  } else {
    root.appendChild(trackCard);
  }

  const trackMetaEl = trackCard.querySelector('#remTrackMeta');
  const trackTagsEl = trackCard.querySelector('#remTrackTags');
  const trackResultsEl = trackCard.querySelector('#remTrackResults');
  const trackInputEl = trackCard.querySelector('#remTrackInput');
  const runTrackBtn = trackCard.querySelector('#remRunTrackBtn');

  let liveTrackItems = reminderService.getLastLiveResults() || [];
  let trackLoading = false;
  let trackError = false;

  const renderTrackingSection = () => {
    const st = getState();
    const keywords = Array.isArray(st.reminders?.trackedKeywords) ? st.reminders.trackedKeywords : [];
    const targets = collectTrackedTargets(st);
    liveTrackItems = liveTrackItems.filter(item => targets.some(t => t.query === item.matchedQuery));
    const topicTargets = targets.filter((t) => t.sourceType === 'topic');

    if (trackMetaEl) {
      const checkInfo = st.reminders?.lastCheckSummary
        ? `${st.reminders.lastCheckAt ? `${st.reminders.lastCheckAt} · ` : ''}${st.reminders.lastCheckSummary}`
        : `已追踪 ${keywords.length} 个关键词 + ${topicTargets.length} 个已追更专题`;
      trackMetaEl.textContent = checkInfo;
    }

    if (trackTagsEl) {
      const kwHtml = keywords
        .map(
          (kw) => `
          <span class="rem-kw-chip">
            <span># ${escapeHtml(kw)}</span>
            <button type="button" class="rem-kw-del" data-del-kw="${escapeHtml(kw)}" aria-label="移除 ${escapeHtml(kw)}">×</button>
          </span>`
        )
        .join('');
      const topicHtml = topicTargets
        .map(
          (tp) => `
          <button type="button" class="rem-kw-chip is-topic" data-topic-search="${escapeHtml(tp.query)}">
            专题：${escapeHtml(tp.label)}
          </button>`
        )
        .join('');
      trackTagsEl.innerHTML =
        kwHtml || topicHtml
          ? `${kwHtml}${topicHtml}`
          : `<div class="rem-result-empty" style="width:100%;">尚未添加关键词，可在上方输入或点击快捷词开始追踪</div>`;

      trackTagsEl.querySelectorAll('[data-del-kw]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kw = btn.getAttribute('data-del-kw');
          const res = removeTrackedKeyword(kw);
          if (res.ok) {
            ctx.toast(`已移除追踪关键词「${kw}」`);
            renderTrackingSection();
          }
        });
      });

      trackTagsEl.querySelectorAll('[data-topic-search]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = btn.getAttribute('data-topic-search');
          if (!q) return;
          addSearchHistory(q);
          ctx.navigate('search-results', { q });
        });
      });
    }

    if (trackResultsEl) {
      if (trackLoading) {
        trackResultsEl.innerHTML = `<div class="rem-result-empty">正在从公开资讯源拉取实时匹配结果…</div>`;
      } else if (trackError) {
        trackResultsEl.innerHTML = `<div class="rem-result-empty">公开资讯源暂不可用，请稍后重试。</div>`;
      } else if (!liveTrackItems.length) {
        trackResultsEl.innerHTML = `<div class="rem-result-empty">到点自动整理追踪内容，也可以随时查看最新结果。</div>`;
      } else {
        trackResultsEl.innerHTML = liveTrackItems
          .slice(0, 6)
          .map(
            (item, idx) => `
            <button type="button" class="rem-result-item" data-track-idx="${idx}">
              <div class="rem-result-top">
                <span class="rem-result-badge">${escapeHtml(item.matchedTarget || '追踪命中')}</span>
                <span>${escapeHtml(item.shortSource || item.source || '公开源')} · ${escapeHtml(item.timeLabel || '刚刚')}</span>
              </div>
              <div class="rem-result-title">${escapeHtml(item.shortTitle || item.title)}</div>
            </button>`
          )
          .join('');

        trackResultsEl.querySelectorAll('[data-track-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number.parseInt(btn.getAttribute('data-track-idx') || '', 10);
            const item = liveTrackItems[idx];
            if (!item) return;
            registerLiveIntelItems([item]);
            if (item.id) {
              ctx.navigate('report-detail', { id: item.id });
            } else if (item.matchedQuery) {
              addSearchHistory(item.matchedQuery);
              ctx.navigate('search-results', { q: item.matchedQuery });
            }
          });
        });
      }
    }
  };

  const triggerLiveTrackFetch = async (force = true) => {
    if (trackLoading) {
      trackQueued = true;
      return;
    }
    trackLoading = true;
    trackError = false;
    if (runTrackBtn) {
      runTrackBtn.disabled = true;
      runTrackBtn.textContent = '拉取中…';
    }
    renderTrackingSection();
    try {
      const res = await reminderService.runTrackedTopicsCheck({
        force,
        writeNotifications: false,
        maxTopics: 5
      });
      liveTrackItems = res.items || [];
      trackError = Boolean(res.allFailed);
      ctx.toast(res.summary);
    } catch {
      trackError = true;
      ctx.toast('实时拉取失败，请稍后重试');
    } finally {
      trackLoading = false;
      if (runTrackBtn) {
        runTrackBtn.disabled = false;
        runTrackBtn.textContent = '查实时结果';
      }
      renderTrackingSection();
      if (trackQueued && root.isConnected) {
        trackQueued = false;
        triggerLiveTrackFetch();
      }
    }
  };

  let trackQueued = false;
  trackCard.querySelector('#remTrackForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = trackInputEl?.value || '';
    const res = addTrackedKeyword(val);
    ctx.toast(res.message);
    if (res.ok && trackInputEl) {
      trackInputEl.value = '';
      renderTrackingSection();
      triggerLiveTrackFetch(true);
    }
  });

  trackCard.querySelectorAll('[data-suggest-kw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kw = btn.getAttribute('data-suggest-kw') || '';
      const res = addTrackedKeyword(kw);
      ctx.toast(res.message);
      if (res.ok) {
        renderTrackingSection();
        triggerLiveTrackFetch(true);
      }
    });
  });

  runTrackBtn?.addEventListener('click', () => triggerLiveTrackFetch(true));

  syncReminderStatusUi();
  renderTrackingSection();
}

/* ------------------------------------------------------------------ */
/* 13. 新手引导 1/2/3（去掉左上角上一步按钮，改用跟手左右滑动 + 轻提示）    */
/* ------------------------------------------------------------------ */

function bindOnboarding(root, ctx, step) {
  const checkSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const incomingAnim = window.__gudaObAnim;
  if (incomingAnim) {
    window.__gudaObAnim = '';
    const animCls = incomingAnim === 'prev' ? 'ob-slide-prev' : 'ob-slide-next';
    root.classList.add(animCls);
    root.addEventListener('animationend', () => root.classList.remove(animCls), { once: true });
  }

  const setupTopAndDots = () => {
    const topBar = root.querySelector('.top-bar');
    if (topBar && step === 3 && !topBar.querySelector('.skip-btn')) {
      const skip = document.createElement('span');
      skip.className = 'skip-btn';
      skip.style.cssText = 'padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.72);font-size:11px;font-weight:700;color:#4B5563;cursor:pointer;';
      skip.textContent = '跳过 >';
      skip.addEventListener('click', () => ctx.navigate('home'));
      topBar.appendChild(skip);
    }

    const routes = ['onboarding-01', 'onboarding-02', 'onboarding-03'];
    const dotsEl = root.querySelector('.pager-dots');
    dotsEl?.querySelectorAll('.dot').forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        if (!routes[idx] || idx + 1 === step) return;
        window.__gudaObAnim = idx + 1 < step ? 'prev' : 'next';
        ctx.navigate(routes[idx]);
      });
    });

    if (dotsEl && !dotsEl.parentElement?.classList.contains('ob-pager-group')) {
      const group = document.createElement('div');
      group.className = 'ob-pager-group';
      dotsEl.before(group);
      const hint = document.createElement('div');
      hint.className = 'ob-swipe-hint';
      hint.textContent = step === 1 ? '左滑或点击下方进入下一步' : step === 2 ? '右滑返回上一步 · 左滑进入下一步' : '右滑可返回上一步';
      group.append(dotsEl, hint);
    }
  };

  setupTopAndDots();

  let didSwipeAt = 0;
  const goPrevStep = () => {
    if (step <= 1) return false;
    window.__gudaObAnim = 'prev';
    ctx.navigate(step === 3 ? 'onboarding-02' : 'onboarding-01');
    return true;
  };
  let tryGoNextStep = () => false;

  if (step === 1) {
    const skipBtn = root.querySelector('.skip-btn');
    if (skipBtn) {
      skipBtn.style.opacity = '0.58';
      skipBtn.style.fontSize = '12px';
    }
    skipBtn?.addEventListener('click', () => {
      sessionStorage.setItem('guda_demo_entry_done', '1');
      ctx.navigate('home');
    });
    const savedRole = getState().user.role;
    const roleCards = [...root.querySelectorAll('.role-card')];
    const hasExactRole = roleCards.some((c) => c.querySelector('.role-name')?.textContent?.trim() === savedRole);
    if (hasExactRole) {
      roleCards.forEach((c) => {
        const match = c.querySelector('.role-name')?.textContent?.trim() === savedRole;
        c.classList.toggle('active', match);
        const chk = c.querySelector('.role-check');
        if (chk) chk.innerHTML = match ? checkSvg : '';
      });
    }
    roleCards.forEach((card) => {
      card.addEventListener('click', () => {
        if (Date.now() - didSwipeAt < 260) return;
        roleCards.forEach((c) => {
          c.classList.remove('active');
          const chk = c.querySelector('.role-check');
          if (chk) chk.innerHTML = '';
        });
        card.classList.add('active');
        const chk = card.querySelector('.role-check');
        if (chk) chk.innerHTML = checkSvg;
        const role = card.querySelector('.role-name')?.textContent?.trim();
        if (role) updateUserProfile({ role });
      });
    });
    tryGoNextStep = () => {
      window.__gudaObAnim = 'next';
      ctx.navigate('onboarding-02');
      return true;
    };
    root.querySelector('.btn-next')?.addEventListener('click', tryGoNextStep);
  } else if (step === 2) {
    const skipBtn = root.querySelector('.skip-btn');
    if (skipBtn) {
      skipBtn.style.opacity = '0.58';
      skipBtn.style.fontSize = '12px';
    }
    skipBtn?.addEventListener('click', () => {
      sessionStorage.setItem('guda_demo_entry_done', '1');
      ctx.navigate('home');
    });
    const countEl = root.querySelector('#selCount');
    const topicCards = [...root.querySelectorAll('.topic-card')];
    const savedTopics = Array.isArray(getState().user.topics) ? getState().user.topics : [];
    const cardTitles = topicCards.map((c) => c.querySelector('.topic-title')?.textContent?.trim()).filter(Boolean);
    const hasExactTopics = savedTopics.some((t) => cardTitles.includes(t));

    if (hasExactTopics) {
      topicCards.forEach((card) => {
        const title = card.querySelector('.topic-title')?.textContent?.trim();
        const isSel = savedTopics.includes(title);
        card.classList.toggle('selected', isSel);
        const chk = card.querySelector('.topic-check');
        if (chk) chk.innerHTML = isSel ? checkSvg : '';
      });
    }

    const syncTopics = (shouldPersist = true) => {
      const selected = topicCards
        .filter((card) => card.classList.contains('selected'))
        .map((card) => card.querySelector('.topic-title')?.textContent?.trim())
        .filter(Boolean);
      if (countEl) {
        countEl.textContent = String(selected.length);
      } else {
        const subTitleEl = root.querySelector('.sub-title');
        if (subTitleEl) {
          subTitleEl.innerHTML = `可自由多选（已选 <strong id="selCount">${selected.length}</strong> / ${topicCards.length}），随时可在频道内调整`;
        }
      }
      if (shouldPersist) {
        updateUserProfile({ topics: selected });
      }
      return selected;
    };

    syncTopics(false);

    topicCards.forEach((card) => {
      card.addEventListener('click', () => {
        if (Date.now() - didSwipeAt < 260) return;
        card.classList.toggle('selected');
        const chk = card.querySelector('.topic-check');
        if (chk) chk.innerHTML = card.classList.contains('selected') ? checkSvg : '';
        syncTopics(true);
      });
    });
    tryGoNextStep = () => {
      const selected = syncTopics(false);
      if (!selected.length) {
        ctx.toast('请至少选择 1 个感兴趣的话题');
        return false;
      }
      window.__gudaObAnim = 'next';
      ctx.navigate('onboarding-03');
      return true;
    };
    root.querySelector('.btn-next')?.addEventListener('click', tryGoNextStep);
  } else {
    const skipBtn = root.querySelector('.skip-btn');
    if (skipBtn) {
      skipBtn.style.opacity = '0.58';
      skipBtn.style.fontSize = '12px';
    }
    skipBtn?.addEventListener('click', () => {
      sessionStorage.setItem('guda_demo_entry_done', '1');
      ctx.navigate('home');
    });
    root.querySelector('.btn-start')?.addEventListener('click', () => {
      sessionStorage.setItem('guda_demo_entry_done', '1');
      ctx.toast('已为您定制专属情报流');
      ctx.navigate('home');
    });
  }

  // 全屏跟手左右滑动（右滑回上一步，左滑进下一步）
  let dragStartX = 0;
  let dragStartY = 0;
  let dragLastX = 0;
  let isTracking = false;
  let isHorizontal = false;
  let lastTouchAt = 0;

  const beginSwipe = (x, y) => {
    dragStartX = x;
    dragStartY = y;
    dragLastX = x;
    isTracking = true;
    isHorizontal = false;
    root.style.transition = 'none';
  };

  const moveSwipe = (x, y) => {
    if (!isTracking) return;
    const dx = x - dragStartX;
    const dy = y - dragStartY;
    dragLastX = x;
    if (!isHorizontal) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        isHorizontal = true;
      } else if (Math.abs(dy) > 12) {
        isTracking = false;
        return;
      } else {
        return;
      }
    }
    const clamped = Math.max(-44, Math.min(44, dx * 0.28));
    root.style.transform = `translateX(${clamped.toFixed(1)}px)`;
  };

  const endSwipe = () => {
    if (!isTracking) return;
    const dx = dragLastX - dragStartX;
    const wasHorizontal = isHorizontal;
    isTracking = false;
    isHorizontal = false;
    root.style.transition = 'transform 0.18s ease';
    root.style.transform = '';
    if (!wasHorizontal && Math.abs(dx) < 48) return;
    didSwipeAt = Date.now();
    if (dx > 48) {
      goPrevStep();
    } else if (dx < -48) {
      tryGoNextStep();
    }
  };

  root.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      lastTouchAt = Date.now();
      beginSwipe(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  root.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 1) return;
      moveSwipe(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  root.addEventListener('touchend', endSwipe, { passive: true });
  root.addEventListener('touchcancel', endSwipe, { passive: true });

  root.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || Date.now() - lastTouchAt < 500) return;
    if (e.target.closest('button, input, textarea, .skip-btn, .dot')) return;
    beginSwipe(e.clientX, e.clientY);
  });
  root.addEventListener('mousemove', (e) => {
    if (!isTracking || Date.now() - lastTouchAt < 500) return;
    moveSwipe(e.clientX, e.clientY);
  });
  root.addEventListener('mouseup', () => {
    if (Date.now() - lastTouchAt < 500) return;
    endSwipe();
  });
}

/* ------------------------------------------------------------------ */
/* 14. 登录欢迎页 & 登录表单（验证码切换、密码显隐、协议、忘记密码）        */
/* ------------------------------------------------------------------ */

function bindSplash(root, ctx) {
  let done = false;
  const goNext = () => {
    if (done || !root.isConnected) return;
    done = true;
    clearTimeout(timer);
    ctx.navigate('login-welcome');
  };
  const timer = window.setTimeout(goNext, 1500);
  root.querySelector('#splashSkipBtn')?.addEventListener('click', goNext);
}

function bindLogin(root, ctx, mode) {
  const afterLoginRoute = !sessionStorage.getItem('guda_demo_entry_done') ? 'onboarding-01' : 'home';
  if (mode === 'welcome') {
    root.querySelector('.top-feedback')?.addEventListener('click', () => ctx.navigate('survey-feedback'));

    const st = getState();
    const rem = st.reminders || {};
    const sloganEl = root.querySelector('.brand-slogan');
    if (sloganEl) {
      if (rem.enabled) {
        const freqPrefix =
          rem.frequency === '仅工作日' ? '工作日' : rem.frequency === '自定义' ? '定时' : '每日';
        sloganEl.textContent = `${freqPrefix} ${rem.time || '08:00'} · 逐条核验`;
      } else {
        sloganEl.textContent = '定时提醒已暂停 · 逐条核验';
      }
    }


    const agreeRow = root.querySelector('.agree-row');
    if (agreeRow && !agreeRow.querySelector('.welcome-agree-dot')) {
      const dot = document.createElement('span');
      dot.className = 'welcome-agree-dot';
      dot.textContent = '✓';
      agreeRow.prepend(dot);
    }
    agreeRow?.querySelectorAll('strong').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.stopPropagation();
        openLegalAgreementSheet(ctx, link.textContent.includes('隐私') ? 'privacy' : 'user');
      });
    });
    agreeRow?.addEventListener('click', (e) => {
      if (e.target.closest('strong')) return;
      agreeRow.classList.toggle('unchecked');
    });

    const checkAgreed = () => {
      if (agreeRow?.classList.contains('unchecked')) {
        ctx.toast('请先阅读并勾选《用户协议》和《隐私政策》');
        return false;
      }
      return true;
    };

    root.querySelector('.btn-primary')?.addEventListener('click', () => {
      if (!checkAgreed()) return;
      ctx.toast('微信一键演示登录成功，开始定制你的情报偏好');
      ctx.navigate(afterLoginRoute);
    });
    root.querySelector('.btn-secondary')?.addEventListener('click', () => {
      if (!checkAgreed()) return;
      ctx.navigate('login-form');
    });
    root.querySelector('.other-login')?.addEventListener('click', () => ctx.navigate('login-form'));
  } else {
    if (!root.querySelector('.login-back-btn')) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'login-back-btn';
      backBtn.setAttribute('aria-label', '返回');
      backBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
      backBtn.addEventListener('click', () => ctx.goBack());
      root.prepend(backBtn);
    }

    const fieldGroups = root.querySelectorAll('.field-group');
    const accountGroup = fieldGroups[0];
    const secretGroup = fieldGroups[1];
    const accountLabel = accountGroup?.querySelector('.field-label span');
    const accountInput = accountGroup?.querySelector('.field-input');
    const secretLabel = secretGroup?.querySelector('.field-label span');
    const secretWrap = secretGroup?.querySelector('.field-input-wrap');
    const tabs = root.querySelectorAll('.st-tab');
    const subLinks = root.querySelectorAll('.sub-link-item');

    let isSmsMode = false;
    let isEmailMode = false;
    let showPwd = false;
    let countdownTimer = null;
    let countdownSec = 0;

    const syncLoginModeUI = () => {
      // 顶部左侧 Tab 随「密码登录 / 邮箱登录」同步更新，右侧 Tab 固定为「手机号登录」
      if (tabs[0]) {
        tabs[0].textContent = isEmailMode ? '邮箱登录' : '密码登录';
        tabs[0].classList.toggle('active', !isSmsMode);
      }
      if (tabs[1]) {
        tabs[1].textContent = '手机号登录';
        tabs[1].classList.toggle('active', isSmsMode);
      }

      if (accountLabel && accountInput) {
        if (isSmsMode) {
          accountLabel.textContent = '手机号';
          accountInput.type = 'tel';
          accountInput.placeholder = '请输入您的手机号';
        } else if (isEmailMode) {
          accountLabel.textContent = '邮箱地址';
          accountInput.type = 'email';
          accountInput.placeholder = '请输入您的邮箱地址';
        } else {
          accountLabel.textContent = '用户名/手机号';
          accountInput.type = 'text';
          accountInput.placeholder = '请输入您的用户名或手机号';
        }
      }

      const switchSpan = subLinks[0]?.querySelector('span');
      if (switchSpan) {
        switchSpan.textContent = isEmailMode ? '密码登录' : '邮箱登录';
      }
    };

    if (accountGroup && !root.querySelector('.demo-login-banner')) {
      const demoBar = document.createElement('div');
      demoBar.className = 'demo-login-banner';
      demoBar.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;margin-bottom:14px;border-radius:10px;background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:12px;line-height:1.45;';
      demoBar.innerHTML = `
        <span>演示环境 · 无需真实手机号，可任意输入或一键填入体验</span>
        <button type="button" id="fillDemoAccountBtn" style="flex-shrink:0;padding:5px 10px;border-radius:7px;border:none;background:#10B981;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">一键填入</button>
      `;
      accountGroup.before(demoBar);
      demoBar.querySelector('#fillDemoAccountBtn')?.addEventListener('click', () => {
        if (accountInput) {
          accountInput.value = isSmsMode
            ? '13800138000'
            : isEmailMode
              ? 'zhiyuan.lin@guda.demo'
              : '林知远';
        }
        const secInput = root.querySelector('#loginSecretInput');
        if (secInput) secInput.value = isSmsMode ? '884210' : 'guda2026';
        root.querySelector('.agree-row')?.classList.remove('unchecked');
        ctx.toast('已填入演示体验账号，点击登录即可继续');
      });
    }

    const renderSecretField = () => {
      if (!secretWrap || !secretLabel) return;
      if (isSmsMode) {
        secretLabel.textContent = '短信验证码';
        secretWrap.innerHTML = `
          <input class="field-input" id="loginSecretInput" type="text" maxlength="6" placeholder="请输入 6 位验证码" />
          <button type="button" class="login-code-btn" id="sendSmsCodeBtn">${countdownSec > 0 ? `${countdownSec}s 后重发` : '获取验证码'}</button>`;
        const codeBtn = secretWrap.querySelector('#sendSmsCodeBtn');
        codeBtn?.addEventListener('click', () => {
          if (countdownSec > 0) return;
          countdownSec = 60;
          codeBtn.disabled = true;
          codeBtn.textContent = '60s 后重发';
          ctx.toast('已自动填入演示验证码：884210');
          const secInput = root.querySelector('#loginSecretInput');
          if (secInput) secInput.value = '884210';
          if (countdownTimer) clearInterval(countdownTimer);
          countdownTimer = window.setInterval(() => {
            if (!root.isConnected) {
              clearInterval(countdownTimer);
              return;
            }
            countdownSec -= 1;
            const btn = root.querySelector('#sendSmsCodeBtn');
            if (!btn) return;
            if (countdownSec <= 0) {
              clearInterval(countdownTimer);
              btn.disabled = false;
              btn.textContent = '获取验证码';
            } else {
              btn.textContent = `${countdownSec}s 后重发`;
            }
          }, 1000);
        });
      } else {
        secretLabel.textContent = '密码';
        secretWrap.innerHTML = `
          <input class="field-input" id="loginSecretInput" type="${showPwd ? 'text' : 'password'}" placeholder="请输入您的密码" />
          <button type="button" class="login-eye-btn" id="togglePwdEye" aria-label="切换密码显示">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8F9E96" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
              ${showPwd ? '' : '<line x1="3" y1="3" x2="21" y2="21"/>'}
            </svg>
          </button>`;
        secretWrap.querySelector('#togglePwdEye')?.addEventListener('click', () => {
          const curVal = secretWrap.querySelector('#loginSecretInput')?.value || '';
          showPwd = !showPwd;
          renderSecretField();
          const newInput = secretWrap.querySelector('#loginSecretInput');
          if (newInput) newInput.value = curVal;
        });
      }
    };
    renderSecretField();
    syncLoginModeUI();

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        isSmsMode = idx === 1;
        syncLoginModeUI();
        renderSecretField();
      });
    });

    subLinks[0]?.addEventListener('click', () => {
      isEmailMode = !isEmailMode;
      isSmsMode = false; // 点击邮箱登录/密码登录时同步切回左侧表单并更新顶部标签
      syncLoginModeUI();
      renderSecretField();
    });
    subLinks[1]?.addEventListener('click', () => {
      ctx.openSheet({
        title: '重置登录密码（演示）',
        bodyHtml: `
          <input class="guda-input" id="resetPhone" placeholder="请输入注册手机号" />
          <input class="guda-input" id="resetNewPwd" type="password" placeholder="请输入新密码（至少 6 位）" />
          <button type="button" class="guda-primary-btn" id="confirmResetPwd">确认重置密码</button>`,
        onBind: (sheet) => {
          sheet.querySelector('#confirmResetPwd')?.addEventListener('click', () => {
            const p = sheet.querySelector('#resetPhone')?.value?.trim();
            const np = sheet.querySelector('#resetNewPwd')?.value?.trim();
            if (!p || !np) {
              ctx.toast('请填写手机号和新密码');
              return;
            }
            ctx.closeSheet();
            ctx.toast('密码已重置（演示环境），请使用新密码登录');
          });
        }
      });
    });

    const agreeRow = root.querySelector('.agree-row');
    agreeRow?.querySelectorAll('strong').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.stopPropagation();
        openLegalAgreementSheet(ctx, link.textContent.includes('隐私') ? 'privacy' : 'user');
      });
    });
    agreeRow?.addEventListener('click', (e) => {
      if (e.target.closest('strong')) return;
      agreeRow.classList.toggle('unchecked');
    });

    root.querySelector('.btn-submit')?.addEventListener('click', () => {
      if (agreeRow?.classList.contains('unchecked')) {
        ctx.toast('请先勾选同意《用户协议》和《隐私政策》');
        return;
      }
      const val = accountInput?.value?.trim();
      const secretVal = root.querySelector('#loginSecretInput')?.value?.trim();
      if (!val) {
        ctx.toast('请输入手机号或用户名（演示环境任意内容即可）');
        return;
      }
      if (!secretVal) {
        ctx.toast(isSmsMode ? '请输入验证码（可点击右侧获取演示码）' : '请输入登录密码');
        return;
      }
      if (!/^\d+$/.test(val)) {
        updateUserProfile({ name: val });
      }
      ctx.toast('登录成功，开始定制你的情报偏好');
      ctx.navigate(afterLoginRoute);
    });

    root.querySelector('.btn-wechat')?.addEventListener('click', () => {
      if (agreeRow?.classList.contains('unchecked')) {
        ctx.toast('请先勾选同意《用户协议》和《隐私政策》');
        return;
      }
      ctx.toast('微信一键登录成功，开始定制你的情报偏好');
      ctx.navigate(afterLoginRoute);
    });
    root.querySelector('.other-login')?.addEventListener('click', () => ctx.navigate('login-welcome'));
  }
}

/* ------------------------------------------------------------------ */
/* 公共弹窗抽屉集合                                                    */
/* ------------------------------------------------------------------ */

function openOfflineCacheSheet(ctx, onUpdated) {
  const renderSheetContent = () => {
    const ids = getState().user.offlineIds || [];
    const items = ids.map((id) => getReportById(id));
    return `
      <div class="guda-noti-list">
        ${
          items.length
            ? items
                .map(
                  (it) => `
              <div class="guda-kv-row">
                <div class="offline-open" data-rid="${escapeHtml(it.id)}" style="flex:1;min-width:0;cursor:pointer;">
                  <div style="font-weight:700;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.shortTitle || it.title)}</div>
                  <div style="font-size:11px;color:#6B7280;margin-top:2px;">${escapeHtml(it.shortSource || it.source)} · 已离线缓存</div>
                </div>
                <button type="button" class="guda-pill-btn offline-del" data-rid="${escapeHtml(it.id)}" style="background:#FEE2E2;color:#DC2626;">移除</button>
              </div>`
                )
                .join('')
            : `<div style="padding:18px;text-align:center;color:#6B7280;font-size:12.5px;">暂无离线缓存研报</div>`
        }
      </div>
      <div style="display:flex;gap:10px;">
        <button type="button" class="guda-secondary-btn" id="clearCacheBtn" style="flex:1;">清空缓存</button>
        <button type="button" class="guda-primary-btn" id="syncCacheBtn" style="flex:1;">一键同步早八离线</button>
      </div>`;
  };

  ctx.openSheet({
    title: '离线下载与本地缓存',
    bodyHtml: renderSheetContent(),
    onBind: (sheet) => {
      const bindEvents = () => {
        sheet.querySelectorAll('.offline-open').forEach((row) => {
          row.addEventListener('click', () => {
            ctx.closeSheet();
            ctx.navigate('report-detail', { id: row.getAttribute('data-rid') });
          });
        });
        sheet.querySelectorAll('.offline-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            toggleOfflineCache(btn.getAttribute('data-rid'));
            ctx.toast('已从离线缓存移除');
            ctx.closeSheet();
            onUpdated?.();
          });
        });
        sheet.querySelector('#clearCacheBtn')?.addEventListener('click', () => {
          clearOfflineCache();
          ctx.closeSheet();
          ctx.toast('已清空离线研报缓存');
          onUpdated?.();
        });
        sheet.querySelector('#syncCacheBtn')?.addEventListener('click', () => {
          ['intel-nvda-next', 'intel-pboc-liquidity', 'intel-eu-ev', 'intel-cowos-hbm'].forEach((rid) => {
            if (!getState().user.offlineIds.includes(rid)) toggleOfflineCache(rid);
          });
          ctx.closeSheet();
          ctx.toast('已离线同步今日 4 份核心研报');
          onUpdated?.();
        });
      };
      bindEvents();
    }
  });
}

function openCouponSheet(ctx, onUpdated) {
  ctx.openSheet({
    title: '兑换码与研报额度券',
    bodyHtml: `
      <input class="guda-input" id="couponCodeInput" placeholder="输入兑换码（如 GUDA2026 或 GUDAPRO7）" />
      <div class="guda-chip-grid">
        <button type="button" class="guda-chip-opt" data-fill-code="GUDA2026">演示券：GUDA2026（+3 额度）</button>
        <button type="button" class="guda-chip-opt" data-fill-code="GUDAPRO7">演示券：GUDAPRO7（7天 Pro）</button>
      </div>
      <button type="button" class="guda-primary-btn" id="redeemCouponBtn">立即兑换</button>`,
    onBind: (sheet) => {
      const input = sheet.querySelector('#couponCodeInput');
      sheet.querySelectorAll('[data-fill-code]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (input) input.value = btn.getAttribute('data-fill-code');
        });
      });
      sheet.querySelector('#redeemCouponBtn')?.addEventListener('click', () => {
        const res = redeemCouponDemo(input?.value || 'GUDA2026');
        ctx.toast(res.message);
        if (res.ok) {
          ctx.closeSheet();
          onUpdated?.();
        }
      });
    }
  });
}

/* ------------------------------------------------------------------ */
/* 15. 个人中心 5 个高定独立二级页面绑定                                  */
/* ------------------------------------------------------------------ */

function bindRealNameAuth(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const formView = root.querySelector('#authFormView');
  const doneView = root.querySelector('#authDoneView');
  const nameInput = root.querySelector('#rnName');
  const idTypeHidden = root.querySelector('#rnIdType');
  const idNumInput = root.querySelector('#rnIdNum');
  const idModeTip = root.querySelector('#rnIdModeTip');
  const idHintEl = root.querySelector('#rnIdHint');
  const phoneInput = root.querySelector('#rnPhone');
  const uploadFront = root.querySelector('#rnUploadFront');
  const uploadBack = root.querySelector('#rnUploadBack');
  const frontTxt = root.querySelector('#rnFrontTxt');
  const backTxt = root.querySelector('#rnBackTxt');
  const agreeBox = root.querySelector('#rnAgreeBox');

  let frontDone = false;
  let backDone = false;

  const syncModeUi = () => {
    const auth = getState().user.realNameAuth;
    const isVerified = Boolean(auth?.verified);
    formView?.classList.toggle('is-hidden', isVerified);
    doneView?.classList.toggle('is-hidden', !isVerified);
    if (isVerified) {
      const setTxt = (sel, val) => {
        const el = root.querySelector(sel);
        if (el) el.textContent = val;
      };
      setTxt('#rnCertNo', `CERT NO. ${auth.certNo || 'GD804926'}`);
      setTxt('#rnDoneName', auth.maskedName || auth.realName || '林*');
      setTxt('#rnDoneType', auth.idType || '居民身份证');
      setTxt('#rnDoneId', auth.maskedId || '3101**********2318');
      setTxt('#rnDonePhone', auth.phone || '138****8000');
      setTxt('#rnDoneTime', `认证时间：${auth.verifiedAt || '刚刚'}`);
    }
  };

  const syncIdHint = () => {
    if (!idHintEl || !idNumInput) return;
    const val = idNumInput.value.trim().toUpperCase();
    const t = idTypeHidden?.value || '居民身份证';
    idHintEl.classList.remove('is-ok', 'is-err');
    if (!val) {
      idHintEl.textContent = t === '居民身份证' ? '系统将校验出生年月与末尾校验位格式' : '请输入 6–20 位有效证件号码';
      return;
    }
    const ok =
      t === '居民身份证'
        ? /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dX]$/.test(val)
        : /^[A-Z0-9]{6,20}$/.test(val);
    idHintEl.classList.add(ok ? 'is-ok' : 'is-err');
    idHintEl.textContent = ok
      ? '✓ 证件号码格式校验通过'
      : t === '居民身份证'
      ? '✕ 请输入规范的 18 位居民身份证号码'
      : '✕ 请输入 6–20 位字母或数字证件号';
  };

  root.querySelectorAll('#rnTypeGroup .rn-type-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#rnTypeGroup .rn-type-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const nextType = btn.getAttribute('data-id-type') || '居民身份证';
      if (idTypeHidden) idTypeHidden.value = nextType;
      if (idModeTip) idModeTip.textContent = nextType === '居民身份证' ? '18 位身份证号' : `${nextType}号码`;
      if (idNumInput) {
        idNumInput.placeholder = nextType === '居民身份证' ? '请输入 18 位居民身份证号码' : `请输入${nextType}号码`;
      }
      syncIdHint();
    });
  });

  idNumInput?.addEventListener('input', syncIdHint);

  uploadFront?.addEventListener('click', () => {
    frontDone = !frontDone;
    uploadFront.classList.toggle('is-uploaded', frontDone);
    if (frontTxt) frontTxt.textContent = frontDone ? '✓ 已上传人像面（已脱敏）' : '点击拍摄 / 选图';
  });

  uploadBack?.addEventListener('click', () => {
    backDone = !backDone;
    uploadBack.classList.toggle('is-uploaded', backDone);
    if (backTxt) backTxt.textContent = backDone ? '✓ 已上传国徽面（已脱敏）' : '点击拍摄 / 选图';
  });

  root.querySelector('#rnAgreeRow')?.addEventListener('click', (e) => {
    const legalLink = e.target.closest('[data-legal]');
    if (legalLink) {
      e.stopPropagation();
      openLegalAgreementSheet(ctx, 'privacy');
      return;
    }
    agreeBox?.classList.toggle('checked');
  });

  root.querySelector('#rnFillDemo')?.addEventListener('click', () => {
    if (nameInput) nameInput.value = '林知远';
    root.querySelector('#rnTypeGroup .rn-type-btn[data-id-type="居民身份证"]')?.click();
    if (idNumInput) idNumInput.value = '310101199805122318';
    if (phoneInput) phoneInput.value = '13800138000';
    frontDone = true;
    backDone = true;
    uploadFront?.classList.add('is-uploaded');
    uploadBack?.classList.add('is-uploaded');
    if (frontTxt) frontTxt.textContent = '✓ 已上传人像面（已脱敏）';
    if (backTxt) backTxt.textContent = '✓ 已上传国徽面（已脱敏）';
    agreeBox?.classList.add('checked');
    syncIdHint();
    ctx.toast('已填入测试身份信息，可直接点击提交体验');
  });

  root.querySelector('#rnSubmitBtn')?.addEventListener('click', () => {
    if (!agreeBox?.classList.contains('checked')) {
      ctx.toast('请先阅读并勾选《实名认证隐私协议》');
      return;
    }
    const res = submitRealNameAuth({
      realName: nameInput?.value || '',
      idType: idTypeHidden?.value || '居民身份证',
      idNumber: idNumInput?.value || '',
      phone: phoneInput?.value || '',
      idCardFrontUploaded: frontDone,
      idCardBackUploaded: backDone
    });
    if (!res.ok) {
      ctx.toast(res.message);
      if (res.field === 'realName') nameInput?.focus();
      else if (res.field === 'idNumber') {
        idNumInput?.focus();
        syncIdHint();
      } else if (res.field === 'phone') phoneInput?.focus();
      return;
    }
    ctx.toast(res.newlyVerified ? '实名认证成功！+1 研报额度已到账' : '实名认证信息已更新');
    syncModeUi();
  });

  root.querySelector('#rnResetBtn')?.addEventListener('click', () => {
    resetRealNameAuth();
    if (nameInput) nameInput.value = '';
    if (idNumInput) idNumInput.value = '';
    if (phoneInput) phoneInput.value = '';
    frontDone = false;
    backDone = false;
    uploadFront?.classList.remove('is-uploaded');
    uploadBack?.classList.remove('is-uploaded');
    if (frontTxt) frontTxt.textContent = '点击拍摄 / 选图';
    if (backTxt) backTxt.textContent = '点击拍摄 / 选图';
    agreeBox?.classList.remove('checked');
    syncIdHint();
    syncModeUi();
    ctx.toast('已解除实名认证状态，可重新填报测试');
  });

  syncModeUi();
}

function bindSurveyFeedback(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const STAR_LABELS = ['', '1分 很不满意', '2分 不太满意', '3分 一般', '4分 比较满意', '5分 非常满意'];
  const STAR_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.9 5.88 6.49.94-4.7 4.58 1.11 6.47L12 17.42 6.2 20.47l1.11-6.47-4.7-4.58 6.49-.94L12 2.6z"/></svg>';

  const saved = getState().survey || {};
  const draft = {
    q1: saved.answers?.q1 || '',
    q2: saved.answers?.q2 || '',
    q3: Array.isArray(saved.answers?.q3) ? [...saved.answers.q3] : [],
    ratings: {
      morning: Number(saved.answers?.ratings?.morning || 0),
      vane: Number(saved.answers?.ratings?.vane || 0),
      search: Number(saved.answers?.ratings?.search || 0),
      ui: Number(saved.answers?.ratings?.ui || 0)
    },
    q4: Array.isArray(saved.answers?.q4) ? [...saved.answers.q4] : [],
    q5: saved.answers?.q5 || '',
    q6: saved.answers?.q6 || '功能建议',
    comment: saved.answers?.comment || '',
    contact: saved.answers?.contact || ''
  };

  const formView = root.querySelector('#surveyFormView');
  const receiptView = root.querySelector('#surveyReceiptView');
  const progressPill = root.querySelector('#surveyProgressPill');
  const barFill = root.querySelector('#surveyBarFill');
  const rewardBadge = root.querySelector('#surveyRewardBadge');
  const commentEl = root.querySelector('#surveyComment');
  const contactEl = root.querySelector('#surveyContact');
  const charCountEl = root.querySelector('#surveyCharCount');

  const syncProgress = () => {
    const p1 = Boolean(draft.q1 && draft.q2 && draft.q3.length > 0);
    const p2 = Object.values(draft.ratings).every((v) => v > 0);
    const p3 = Boolean(draft.q4.length > 0 && draft.q5);
    const p4 = Boolean((draft.comment || '').trim().length > 0 || (draft.contact || '').trim().length > 0);
    const done = [p1, p2, p3, p4].filter(Boolean).length;
    if (progressPill) progressPill.textContent = `完成 ${done}/4 部分`;
    if (barFill) barFill.style.width = `${done * 25}%`;
    if (rewardBadge && getState().survey?.rewardClaimed) {
      rewardBadge.textContent = '✓ 已领 +1 研报额度奖励';
    }
  };

  const bindSingleGroup = (groupSel, key) => {
    const group = root.querySelector(groupSel);
    if (!group) return;
    const syncBtns = () => {
      group.querySelectorAll('.sv-opt-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-val') === draft[key]);
      });
    };
    syncBtns();
    group.querySelectorAll('.sv-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft[key] = btn.getAttribute('data-val') || '';
        syncBtns();
        syncProgress();
      });
    });
  };

  const bindMultiGroup = (groupSel, key, maxLimit = 0) => {
    const group = root.querySelector(groupSel);
    if (!group) return;
    const syncBtns = () => {
      const set = new Set(draft[key]);
      group.querySelectorAll('.sv-opt-btn').forEach((btn) => {
        btn.classList.toggle('active', set.has(btn.getAttribute('data-val')));
      });
    };
    syncBtns();
    group.querySelectorAll('.sv-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-val') || '';
        const list = draft[key];
        const idx = list.indexOf(val);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          if (maxLimit > 0 && list.length >= maxLimit) {
            ctx.toast(`最多可选择 ${maxLimit} 个赛道`);
            return;
          }
          list.push(val);
        }
        syncBtns();
        syncProgress();
      });
    });
  };

  bindSingleGroup('#sq1Group', 'q1');
  bindSingleGroup('#sq2Group', 'q2');
  bindMultiGroup('#sq3Group', 'q3', 0);
  bindMultiGroup('#sq4Group', 'q4', 3);
  bindSingleGroup('#sq5Group', 'q5');
  bindSingleGroup('#sq6Group', 'q6');

  root.querySelectorAll('.sv-rate-row').forEach((row) => {
    const rKey = row.getAttribute('data-rate-key');
    const starsBox = row.querySelector('.sv-stars');
    const lblEl = row.querySelector('.sv-rate-label');
    if (!starsBox || !rKey) return;
    starsBox.innerHTML = [1, 2, 3, 4, 5]
      .map((s) => `<button type="button" class="sv-star-btn" data-star="${s}" aria-label="${s}星">${STAR_SVG}</button>`)
      .join('');

    const syncRow = () => {
      const cur = Number(draft.ratings[rKey] || 0);
      starsBox.querySelectorAll('.sv-star-btn').forEach((b) => {
        const val = Number(b.getAttribute('data-star'));
        b.classList.toggle('active', val <= cur);
      });
      if (lblEl) lblEl.textContent = cur ? STAR_LABELS[cur] : '请点击评分';
    };
    syncRow();

    starsBox.querySelectorAll('.sv-star-btn').forEach((b) => {
      b.addEventListener('click', () => {
        draft.ratings[rKey] = Number(b.getAttribute('data-star'));
        syncRow();
        syncProgress();
      });
    });
  });

  if (commentEl) {
    commentEl.value = draft.comment;
    if (charCountEl) charCountEl.textContent = `${draft.comment.length} / 300`;
    commentEl.addEventListener('input', () => {
      draft.comment = commentEl.value;
      if (charCountEl) charCountEl.textContent = `${draft.comment.length} / 300`;
      syncProgress();
    });
  }
  if (contactEl) {
    contactEl.value = draft.contact;
    contactEl.addEventListener('input', () => {
      draft.contact = contactEl.value;
      syncProgress();
    });
  }

  const showReceipt = (surveyRecord) => {
    formView?.classList.add('is-hidden');
    receiptView?.classList.remove('is-hidden');
    if (progressPill) progressPill.textContent = '已完成 4/4';
    if (barFill) barFill.style.width = '100%';
    const ans = surveyRecord?.answers || draft;
    const avg = (
      (Number(ans.ratings?.morning || 5) +
        Number(ans.ratings?.vane || 5) +
        Number(ans.ratings?.search || 5) +
        Number(ans.ratings?.ui || 5)) /
      4
    ).toFixed(1);
    const doneTime = root.querySelector('#surveyDoneTime');
    if (doneTime) doneTime.textContent = surveyRecord?.submittedAt || '刚刚';
    const summaryEl = root.querySelector('#surveySummaryList');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="sv-summary-row"><span>第一部分 · 身份频次</span><strong>${escapeHtml(ans.q1)} · ${escapeHtml(ans.q2)}</strong></div>
        <div class="sv-summary-row"><span>第一部分 · 使用场景</span><strong>${escapeHtml((ans.q3 || []).join('、'))}</strong></div>
        <div class="sv-summary-row"><span>第二部分 · 功能综合评分</span><strong style="color:#059669;">${avg} / 5.0 分</strong></div>
        <div class="sv-summary-row"><span>第三部分 · 最想增补赛道</span><strong>${escapeHtml((ans.q4 || []).join('、'))}</strong></div>
        <div class="sv-summary-row"><span>第三部分 · 期待功能</span><strong>${escapeHtml(ans.q5)}</strong></div>
        <div class="sv-summary-row"><span>第四部分 · 反馈与建议</span><strong>[${escapeHtml(ans.q6)}] ${escapeHtml((ans.comment || '').trim() || '暂无额外文字说明')}</strong></div>
      `;
    }
  };

  root.querySelector('#surveySubmitBtn')?.addEventListener('click', () => {
    const focusSection = (secNum, msg) => {
      root.querySelector(`[data-section="${secNum}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ctx.toast(msg);
    };
    if (!draft.q1) return focusSection(1, '请在第一部分选择您的职业/身份');
    if (!draft.q2) return focusSection(1, '请在第一部分选择每周阅读频次');
    if (!draft.q3.length) return focusSection(1, '请在第一部分至少勾选 1 个常用场景');
    if (!Object.values(draft.ratings).every((v) => v > 0)) {
      return focusSection(2, '请完成第二部分全部 4 项核心功能的星级评价');
    }
    if (!draft.q4.length) return focusSection(3, '请在第三部分至少选择 1 个期待新增信源的赛道');
    if (!draft.q5) return focusSection(3, '请在第三部分选择下版本最期待的功能');

    const res = submitSurveyFeedback(draft);
    ctx.toast(res.firstReward ? '感谢参与调研！+1 研报原件额度已发放到账户' : '调研问卷已更新存档');
    showReceipt(res.survey);
  });

  root.querySelector('#surveyBackProfileBtn')?.addEventListener('click', () => ctx.navigate('profile'));
  root.querySelector('#surveyEditBtn')?.addEventListener('click', () => {
    receiptView?.classList.add('is-hidden');
    formView?.classList.remove('is-hidden');
    syncProgress();
  });

  if (saved.submitted && saved.answers) {
    showReceipt(saved);
  } else {
    syncProgress();
  }
}

function bindMyPerks(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const PERK_ITEMS = [
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
      bg: '#DCFCE7',
      title: '研报原件解锁',
      desc: '行业一手深度原件全文精读',
      route: 'report-detail',
      proOnly: false
    },
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284C7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
      bg: '#E0F2FE',
      title: '早八语音全集',
      desc: '通勤倍速听简报与每日回溯',
      route: 'morning-brief',
      proOnly: false
    },
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
      bg: '#FEF3C7',
      title: '风向标往期复盘',
      desc: '查看历期定论与核验员佐证',
      route: 'vane-history',
      proOnly: false
    },
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2" fill="#EDE9FE"/><circle cx="15" cy="12" r="2" fill="#EDE9FE"/><circle cx="10" cy="17" r="2" fill="#EDE9FE"/></svg>',
      bg: '#EDE9FE',
      title: '高级多维筛选',
      desc: '按赛道/核验状态交叉检索',
      route: 'search-filter',
      proOnly: false
    },
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DB2777" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.5" fill="#DB2777"/></svg>',
      bg: '#FCE7F3',
      title: '无限 RSS 信源',
      desc: '导入外部机构信源早八直推',
      route: 'source-manage',
      proOnly: true
    },
    {
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
      bg: '#E0E7FF',
      title: '专属专题收藏夹',
      desc: '结构化沉淀跟踪脉络与批注',
      route: 'collections',
      proOnly: false
    }
  ];

  const renderPerks = () => {
    const st = getState();
    const heroCard = root.querySelector('#pkHeroCard');
    const tierPill = root.querySelector('#pkTierPill');
    const cardNo = root.querySelector('#pkCardNo');
    const bigTitle = root.querySelector('#pkBigTitle');
    const bigSub = root.querySelector('#pkBigSub');
    const heroCta = root.querySelector('#pkHeroCta');

    if (heroCard) {
      heroCard.classList.toggle('is-pro', Boolean(st.user.isPro));
      heroCard.classList.toggle('is-free', !st.user.isPro);
    }
    if (tierPill) tierPill.textContent = st.user.isPro ? 'GUDA PRO · 尊享畅读卡' : `${st.user.level} 研究员权益卡`;
    if (cardNo) cardNo.textContent = `NO. GD2026 ${st.user.uid}`;
    if (bigTitle) bigTitle.textContent = st.user.isPro ? '无限畅读全站原件' : `可用 ${st.user.credits} 份研报额度`;
    if (bigSub) {
      bigSub.textContent = st.user.isPro
        ? `当前套餐：${st.user.proPlan || 'Pro 会员'} · 全站特权已激活`
        : '打卡、实名核验或调研均可免费领额度';
    }
    if (heroCta) heroCta.textContent = st.user.isPro ? '管理会员' : '升级 Pro';

    const setTxt = (sel, txt) => {
      const el = root.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setTxt('#pkStatCredits', st.user.isPro ? '无限次' : `${st.user.credits} 份`);
    setTxt('#pkStatVane', `${st.user.verifiedCount} 期 · ${st.user.verifyAccuracy}`);
    setTxt('#pkStatPerks', `${st.user.isPro ? 6 : 5} / 6 项`);

    const matrixEl = root.querySelector('#pkMatrix');
    if (matrixEl) {
      matrixEl.innerHTML = PERK_ITEMS.map((item) => {
        const unlocked = !item.proOnly || st.user.isPro;
        return `
          <button type="button" class="pk-item-card" data-go="${escapeHtml(item.route)}">
            <div class="pk-item-top">
              <span class="pk-ico" style="background:${item.bg};">${item.svg}</span>
              <span class="pk-badge ${unlocked ? 'is-on' : 'is-lock'}">${unlocked ? '已生效' : 'Pro 畅享'}</span>
            </div>
            <div class="pk-item-name">${escapeHtml(item.title)}</div>
            <div class="pk-item-desc">${escapeHtml(item.desc)}</div>
          </button>`;
      }).join('');
      matrixEl.querySelectorAll('[data-go]').forEach((btn) => {
        btn.addEventListener('click', () => ctx.navigate(btn.getAttribute('data-go')));
      });
    }

    const tasks = [
      {
        id: 'signin',
        title: '每日早读签到打卡',
        sub: st.user.signedInToday ? `今日已打卡 · 连续 ${st.user.streakDays} 天` : '奖励 +2 份研报额度（点击立即打卡）',
        done: Boolean(st.user.signedInToday),
        btnText: st.user.signedInToday ? '✓ 已完成' : '立即打卡'
      },
      {
        id: 'auth',
        title: '完成个人实名认证',
        sub: st.user.realNameAuth?.verified ? '已通过加密实名核验 (+1 份已领)' : '认证即赠 +1 研报额度与风向标标识',
        done: Boolean(st.user.realNameAuth?.verified || st.user.verifiedAnalyst),
        btnText: st.user.realNameAuth?.verified || st.user.verifiedAnalyst ? '已认证' : '去认证'
      },
      {
        id: 'vane',
        title: '参与本期风向标表态',
        sub: st.vaneVotes?.userChoice ? '本期已表态，等待到期定论发奖' : '参与核验并佐证可获 +1 研报额度',
        done: st.vaneVotes?.userChoice !== null,
        btnText: st.vaneVotes?.userChoice !== null ? '✓ 已表态' : '去表态'
      },
      {
        id: 'survey',
        title: '完成 4 部分体验调研问卷',
        sub: st.survey?.rewardClaimed ? '已完成调研并领取 +1 研报额度' : '约 2 分钟完成全部 4 部分即可领 +1 份',
        done: Boolean(st.survey?.rewardClaimed),
        btnText: st.survey?.rewardClaimed ? '✓ 已领奖' : '去填写'
      }
    ];

    const taskList = root.querySelector('#pkTaskList');
    if (taskList) {
      taskList.innerHTML = tasks
        .map(
          (t) => `
          <div class="pk-task-row">
            <div>
              <div class="pk-task-title">${escapeHtml(t.title)}</div>
              <div class="pk-task-sub">${escapeHtml(t.sub)}</div>
            </div>
            <button type="button" class="pk-task-btn ${t.done ? 'done' : 'go'}" data-task="${t.id}">${escapeHtml(t.btnText)}</button>
          </div>`
        )
        .join('');
      taskList.querySelectorAll('[data-task]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tid = btn.getAttribute('data-task');
          if (tid === 'signin') {
            if (signInDaily()) {
              ctx.toast('早读签到成功！+2 研报额度已入账');
              renderPerks();
            } else {
              ctx.toast('今日已签到打卡');
            }
          } else if (tid === 'auth') {
            ctx.navigate('realname-auth');
          } else if (tid === 'vane') {
            ctx.navigate('vane-verify');
          } else if (tid === 'survey') {
            ctx.navigate('survey-feedback');
          }
        });
      });
    }

    const logs = st.user.creditLogs || [];
    setTxt('#pkLogCount', `共 ${logs.length} 条`);
    const logList = root.querySelector('#pkLogList');
    if (logList) {
      logList.innerHTML = logs.length
        ? logs
            .map(
              (l) => `
          <div class="pk-log-row">
            <div>
              <div class="pk-log-title">${escapeHtml(l.title)}</div>
              <div class="pk-log-time">${escapeHtml(l.time)}</div>
            </div>
            <span class="pk-log-delta ${l.type === 'spend' ? 'minus' : 'plus'}">${escapeHtml(l.delta)}</span>
          </div>`
            )
            .join('')
        : '<div style="text-align:center;color:#9CA3AF;font-size:12px;padding:12px;">暂无变动明细</div>';
    }
  };

  root.querySelector('#pkHeroCta')?.addEventListener('click', () => ctx.navigate('vip-pro'));
  root.querySelector('#perksCouponBtn')?.addEventListener('click', () => openCouponSheet(ctx, renderPerks));
  renderPerks();
}

function bindMyNotes(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const composer = root.querySelector('#noteComposerCard');
  const repSelect = root.querySelector('#noteReportSelect');
  const repPickerBtn = root.querySelector('#noteReportPicker');
  const quoteInput = root.querySelector('#noteQuoteInput');
  const bodyInput = root.querySelector('#noteBodyInput');
  const filterRow = root.querySelector('#notesFilterRow');
  const listEl = root.querySelector('#notesList');
  const emptyEl = root.querySelector('#notesEmptyCard');

  const allReports = getState().intelItems || [];
  let selectedReportId = allReports[0]?.id || '';

  const renderSelectedReportCard = () => {
    const rep = allReports.find((r) => r.id === selectedReportId) || allReports[0];
    if (!rep) return;
    selectedReportId = rep.id;
    if (repSelect) repSelect.value = rep.id;
    if (repPickerBtn) {
      repPickerBtn.innerHTML = `
        <div class="nt-rep-picker-top">
          <span class="nt-rep-picker-cat">${escapeHtml(rep.category || '精选研报')}</span>
          <span class="nt-rep-picker-change">更换研报 ›</span>
        </div>
        <div class="nt-rep-picker-title">${escapeHtml(rep.shortTitle || rep.title)}</div>
        <div class="nt-rep-picker-meta">${escapeHtml(rep.shortSource || rep.source || '咕哒智库')} · ${escapeHtml(rep.timeLabel || '今日')}</div>`;
    }
  };
  renderSelectedReportCard();

  repPickerBtn?.addEventListener('click', () => {
    const reports = getState().intelItems || [];
    const cats = ['全部', ...Array.from(new Set(reports.map((r) => r.category).filter(Boolean)))];
    let pickerCat = '全部';
    let pickerKw = '';

    ctx.openSheet({
      title: '选择关联研报',
      bodyHtml: `
        <input type="search" class="guda-rep-search" id="repPickerSearch" placeholder="搜索研报标题或机构信源..." />
        <div class="guda-rep-cats" id="repPickerCats"></div>
        <div class="guda-rep-list" id="repPickerList"></div>`,
      onBind: (sheet) => {
        const searchEl = sheet.querySelector('#repPickerSearch');
        const catsEl = sheet.querySelector('#repPickerCats');
        const listWrap = sheet.querySelector('#repPickerList');

        const drawPicker = () => {
          if (catsEl) {
            catsEl.innerHTML = cats
              .map((c) => `<button type="button" class="guda-rep-cat ${c === pickerCat ? 'is-active' : ''}" data-pick-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
              .join('');
            catsEl.querySelectorAll('[data-pick-cat]').forEach((btn) => {
              btn.addEventListener('click', () => {
                pickerCat = btn.getAttribute('data-pick-cat') || '全部';
                drawPicker();
              });
            });
          }

          const kw = pickerKw.trim().toLowerCase();
          const filteredReps = reports.filter((r) => {
            if (pickerCat !== '全部' && r.category !== pickerCat) return false;
            if (!kw) return true;
            const hay = `${r.title} ${r.shortTitle || ''} ${r.source || ''} ${r.shortSource || ''} ${r.category || ''}`.toLowerCase();
            return hay.includes(kw);
          });

          if (!listWrap) return;
          if (!filteredReps.length) {
            listWrap.innerHTML = '<div class="guda-rep-empty">未找到匹配研报，换个关键词试试</div>';
            return;
          }
          listWrap.innerHTML = filteredReps
            .map((r) => {
              const isSel = r.id === selectedReportId;
              return `
                <button type="button" class="guda-rep-opt ${isSel ? 'is-selected' : ''}" data-pick-rid="${escapeHtml(r.id)}">
                  <div class="guda-rep-opt-main">
                    <div class="guda-rep-opt-top">
                      <span class="guda-rep-opt-tag">${escapeHtml(r.category || '研报')}</span>
                      <span class="guda-rep-opt-meta">${escapeHtml(r.shortSource || r.source || '')} · ${escapeHtml(r.timeLabel || '')}</span>
                    </div>
                    <div class="guda-rep-opt-title">${escapeHtml(r.shortTitle || r.title)}</div>
                  </div>
                  <span class="guda-rep-check">${isSel ? '✓' : ''}</span>
                </button>`;
            })
            .join('');

          listWrap.querySelectorAll('[data-pick-rid]').forEach((opt) => {
            opt.addEventListener('click', () => {
              selectedReportId = opt.getAttribute('data-pick-rid') || selectedReportId;
              renderSelectedReportCard();
              ctx.closeSheet();
            });
          });
        };

        searchEl?.addEventListener('input', () => {
          pickerKw = searchEl.value || '';
          drawPicker();
        });
        drawPicker();
      }
    });
  });

  let activeCat = '全部';

  const openComposer = (show = true) => {
    composer?.classList.toggle('is-hidden', !show);
    if (show) {
      renderSelectedReportCard();
      bodyInput?.focus();
    }
  };

  const renderNotes = () => {
    const allNotes = getAllNotesFlat();
    const reportIds = new Set(allNotes.map((n) => n.reportId));
    const totalEl = root.querySelector('#ntTotalCount');
    const repCntEl = root.querySelector('#ntReportCount');
    const latestEl = root.querySelector('#ntLatestTime');
    if (totalEl) totalEl.textContent = `${allNotes.length} 条`;
    if (repCntEl) repCntEl.textContent = `${reportIds.size} 篇`;
    if (latestEl) latestEl.textContent = allNotes[0]?.time || '暂无';

    const cats = ['全部', ...Array.from(new Set(allNotes.map((n) => n.category)))];
    if (!cats.includes(activeCat)) activeCat = '全部';
    if (filterRow) {
      filterRow.classList.toggle('is-hidden', allNotes.length === 0);
      filterRow.innerHTML = cats
        .map((c) => `<button type="button" class="nt-chip ${c === activeCat ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        .join('');
      filterRow.querySelectorAll('.nt-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCat = btn.getAttribute('data-cat') || '全部';
          renderNotes();
        });
      });
    }

    const filtered = activeCat === '全部' ? allNotes : allNotes.filter((n) => n.category === activeCat);
    if (emptyEl) emptyEl.classList.toggle('is-hidden', filtered.length > 0);
    if (listEl) {
      listEl.classList.toggle('is-hidden', filtered.length === 0);
      listEl.innerHTML = filtered
        .map(
          (n) => `
          <article class="nt-card">
            <div class="nt-card-top">
              <div class="nt-rep-title">${escapeHtml(n.reportTitle)}</div>
              <span class="nt-cat-pill">${escapeHtml(n.category)}</span>
            </div>
            ${n.quote ? `<div class="nt-quote">“${escapeHtml(n.quote)}”</div>` : ''}
            <div class="nt-body">${escapeHtml(n.text)}</div>
            <div class="nt-foot">
              <span>${escapeHtml(n.time)}</span>
              <div class="nt-actions">
                <button type="button" class="nt-act-btn go" data-go-rid="${escapeHtml(n.reportId)}">查看原研报</button>
                <button type="button" class="nt-act-btn" data-copy-text="${escapeHtml(n.text)}">复制</button>
                <button type="button" class="nt-act-btn del" data-del-rid="${escapeHtml(n.reportId)}" data-del-nid="${escapeHtml(n.noteId)}">删除</button>
              </div>
            </div>
          </article>`
        )
        .join('');

      listEl.querySelectorAll('[data-go-rid]').forEach((btn) => {
        btn.addEventListener('click', () => ctx.navigate('report-detail', { id: btn.getAttribute('data-go-rid') }));
      });
      listEl.querySelectorAll('[data-copy-text]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = btn.getAttribute('data-copy-text') || '';
          try {
            navigator.clipboard?.writeText(t);
          } catch {
            /* 忽略 */
          }
          ctx.toast('已复制批注内容');
        });
      });
      listEl.querySelectorAll('[data-del-nid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-del-rid');
          const nid = btn.getAttribute('data-del-nid');
          if (deleteReportNote(rid, nid)) {
            ctx.toast('已删除该条批注');
            renderNotes();
          }
        });
      });
    }
  };

  root.querySelector('#notesToggleComposeBtn')?.addEventListener('click', () => {
    openComposer(composer?.classList.contains('is-hidden'));
  });
  root.querySelector('#noteCancelCompose')?.addEventListener('click', () => openComposer(false));
  root.querySelector('#ntEmptyWriteBtn')?.addEventListener('click', () => openComposer(true));
  root.querySelector('#ntEmptyBrowseBtn')?.addEventListener('click', () => ctx.navigate('home'));

  root.querySelector('#noteSaveBtn')?.addEventListener('click', () => {
    const rid = repSelect?.value || getState().intelItems[0]?.id;
    const text = bodyInput?.value?.trim() || '';
    const quote = quoteInput?.value?.trim() || '';
    if (!text) {
      ctx.toast('请先填写批注内容');
      bodyInput?.focus();
      return;
    }
    if (addReportNote(rid, text, quote)) {
      if (bodyInput) bodyInput.value = '';
      if (quoteInput) quoteInput.value = '';
      openComposer(false);
      activeCat = '全部';
      renderNotes();
      ctx.toast('已保存到我的研报批注');
    }
  });

  renderNotes();
}

function bindAboutGuda(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  root.querySelector('#abCheckVer')?.addEventListener('click', () => {
    ctx.toast('当前安装版本 v1.2.0（Build 20261213）');
  });
  root.querySelector('#abStorageRow')?.addEventListener('click', () => {
    ctx.toast('收藏与笔记保存在当前设备，清理应用数据会移除这些内容');
  });
  root.querySelectorAll('[data-ab-legal]').forEach((row) => {
    row.addEventListener('click', () => {
      openLegalAgreementSheet(ctx, row.getAttribute('data-ab-legal') || 'user');
    });
  });
  root.querySelector('#aboutResetBtn')?.addEventListener('click', () => {
    ctx.openSheet({
      title: '恢复初始状态？',
      bodyHtml: `<p>本机保存的收藏、笔记、搜索记录和提醒设置将被清除，无法撤销。</p>
        <button class="guda-primary-btn" type="button" id="confirmLocalReset" style="background:#b42318;margin-top:16px">确认清除并重置</button>
        <button class="guda-pill-btn" type="button" id="cancelLocalReset">取消</button>`,
      onBind(sheet) {
        sheet.querySelector('#cancelLocalReset').onclick = ctx.closeSheet;
        sheet.querySelector('#confirmLocalReset').onclick = () => {
          resetDemoData();
          ctx.toast('已恢复默认演示数据');
          ctx.navigate('home', {}, { replace: true });
        };
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/* 行业雷达独立页（industry-radar）                                     */
/* ------------------------------------------------------------------ */

const RADAR_SECTORS = [
  {
    name: 'AI 算力',
    sub: '液冷 · 光模块 · 代工扩产',
    heat: '92.4',
    delta: '+8.6%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 94 },
      { label: '订单能见度', value: 91 },
      { label: '资金热度', value: 96 },
      { label: '产能紧度', value: 89 },
      { label: '政策催化', value: 78 },
      { label: '海外联动', value: 95 }
    ],
    signals: [
      {
        tag: '液冷渗透',
        time: '12 分钟前',
        title: 'GB300 单机柜功耗突破 135kW，全冷板+CDU 架构锁定',
        desc: '头部 ODM 厂证实明年 Q2 液冷模组排单已满至年底，快接头与泵阀国产份额抬升。',
        strength: 94,
        isDown: false,
        reportId: 'intel-nvda-next'
      },
      {
        tag: '封装排期',
        time: '38 分钟前',
        title: 'CoWoS-L 先进封装 2026 年产能上修 18% 至月产 8.5 万片',
        desc: '台系代工新增机台交期提前两个月，HBM4 接口测试同步在云端客户验证中。',
        strength: 89,
        isDown: false,
        reportId: 'intel-cowos-hbm'
      },
      {
        tag: '功耗约束',
        time: '1 小时前',
        title: '北美数据中心电网接入排队延长，高压直流 HVDC 招标提速',
        desc: '部分二线机房推迟交付，资金转向具备自备变电站与高能效电源方案供应商。',
        strength: 76,
        isDown: true,
        reportId: 'intel-nvda-next'
      }
    ],
    ranks: [
      { name: 'GB300液冷', heat: 96, delta: '+11.2%', down: false },
      { name: '1.6T光模块', heat: 93, delta: '+9.4%', down: false },
      { name: 'CoWoS封装', heat: 91, delta: '+7.8%', down: false },
      { name: 'HVDC电源', heat: 86, delta: '+5.1%', down: false },
      { name: '铜缆背板', heat: 81, delta: '-1.6%', down: true }
    ]
  },
  {
    name: '半导体',
    sub: '先进封装 · HBM · 设备国产化',
    heat: '88.7',
    delta: '+6.2%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 90 },
      { label: '订单能见度', value: 87 },
      { label: '资金热度', value: 89 },
      { label: '产能紧度', value: 93 },
      { label: '政策催化', value: 91 },
      { label: '海外联动', value: 84 }
    ],
    signals: [
      {
        tag: '产能爬坡',
        time: '24 分钟前',
        title: 'HBM3E 12 层良率跨过 75% 门槛，晶圆级键合设备需求放量',
        desc: '韩系存储厂上调全年资本开支指引，混合键合与临时键合机台迎密集交付窗。',
        strength: 91,
        isDown: false,
        reportId: 'intel-cowos-hbm'
      },
      {
        tag: '本土替换',
        time: '1 小时前',
        title: '头部晶圆厂新一轮量测与涂胶显影招标落地，国产占比达 42%',
        desc: '关键工艺验证周期缩短，零部件与高纯石英耗材随稼动率回升率先兑现业绩。',
        strength: 85,
        isDown: false,
        reportId: 'intel-cowos-hbm'
      },
      {
        tag: '成熟制程',
        time: '2 小时前',
        title: '消费级 MCU 与功率器件价格仍处磨底区间，补库节奏分化',
        desc: '工业自动化复苏慢于预期，渠道库存去化延后至明年一季度。',
        strength: 68,
        isDown: true,
        reportId: 'intel-foreign-flow'
      }
    ],
    ranks: [
      { name: 'HBM存储', heat: 94, delta: '+9.8%', down: false },
      { name: '混合键合', heat: 89, delta: '+7.5%', down: false },
      { name: '刻蚀设备', heat: 86, delta: '+4.9%', down: false },
      { name: '先进封装', heat: 84, delta: '+4.2%', down: false },
      { name: '模拟芯片', heat: 72, delta: '-2.3%', down: true }
    ]
  },
  {
    name: '新能源',
    sub: '欧洲本地化 · 储能出海 · 固态电池',
    heat: '83.5',
    delta: '+4.1%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 85 },
      { label: '订单能见度', value: 82 },
      { label: '资金热度', value: 79 },
      { label: '产能紧度', value: 76 },
      { label: '政策催化', value: 88 },
      { label: '海外联动', value: 92 }
    ],
    signals: [
      {
        tag: '政策落地',
        time: '31 分钟前',
        title: '欧洲 CKD 散件本地总装细则明确，东欧电池模组产线迎加速验收',
        desc: '匈牙利与波兰园区本地增值率认证通过，多家主机厂调整 Q1 欧盟供货路径。',
        strength: 88,
        isDown: false,
        reportId: 'intel-eu-ev'
      },
      {
        tag: '大储放量',
        time: '1 小时前',
        title: '中东与拉美吉瓦级构网型储能招标落地，直流侧系统报价企稳',
        desc: '海外电网消纳压力驱动配储刚需，具备当地售后运维团队的集成商份额扩大。',
        strength: 83,
        isDown: false,
        reportId: 'intel-eu-ev'
      },
      {
        tag: '价格波动',
        time: '3 小时前',
        title: '碳酸锂现货反弹受阻，二三线正极材料厂稼动率维持 60% 左右',
        desc: '行业出清仍需时间，高镍与磷酸锰铁锂差异化配方毛利表现明显占优。',
        strength: 64,
        isDown: true,
        reportId: 'intel-foreign-flow'
      }
    ],
    ranks: [
      { name: '构网储能', heat: 90, delta: '+8.1%', down: false },
      { name: '东欧本地化', heat: 87, delta: '+6.7%', down: false },
      { name: '固态电解质', heat: 83, delta: '+5.4%', down: false },
      { name: '高压快充', heat: 78, delta: '+2.3%', down: false },
      { name: '组件辅材', heat: 69, delta: '-1.9%', down: true }
    ]
  },
  {
    name: '全球宏观',
    sub: '央行流动性 · 汇率 · 跨境资金',
    heat: '86.2',
    delta: '+3.4%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 92 },
      { label: '订单能见度', value: 74 },
      { label: '资金热度', value: 88 },
      { label: '产能紧度', value: 70 },
      { label: '政策催化', value: 95 },
      { label: '海外联动', value: 94 }
    ],
    signals: [
      {
        tag: '货币工具',
        time: '18 分钟前',
        title: '央行买断式逆回购连续加量，银行间跨年隔夜资金中枢下移 12bp',
        desc: '国债买卖与结构性再贷款形成合力，中长端利率债配置买盘稳步回流。',
        strength: 92,
        isDown: false,
        reportId: 'intel-pboc-liquidity'
      },
      {
        tag: '外资动向',
        time: '52 分钟前',
        title: '主权与长线配置型基金连续三周净流入亚太高股息及科技硬件龙头',
        desc: '美元指数高位震荡放缓，离岸人民币隐含波动率回落改善风险偏好。',
        strength: 84,
        isDown: false,
        reportId: 'intel-foreign-flow'
      },
      {
        tag: '美债承压',
        time: '2 小时前',
        title: '美国核心服务通胀黏性高于预期，10 年期美债收益率重返 4.35%',
        desc: '降息节奏分歧加大，全球大宗商品及新兴市场汇市短期波动率抬升。',
        strength: 75,
        isDown: true,
        reportId: 'intel-foreign-flow'
      }
    ],
    ranks: [
      { name: '央行流动性', heat: 93, delta: '+7.4%', down: false },
      { name: '亚太外资流', heat: 88, delta: '+5.2%', down: false },
      { name: '黄金储备', heat: 85, delta: '+4.6%', down: false },
      { name: '离岸汇率', heat: 80, delta: '+1.8%', down: false },
      { name: '长端美债', heat: 76, delta: '-2.1%', down: true }
    ]
  },
  {
    name: '大模型',
    sub: '推理降本 · Agent 工作流 · 端侧',
    heat: '90.1',
    delta: '+7.3%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 93 },
      { label: '订单能见度', value: 84 },
      { label: '资金热度', value: 92 },
      { label: '产能紧度', value: 82 },
      { label: '政策催化', value: 80 },
      { label: '海外联动', value: 96 }
    ],
    signals: [
      {
        tag: '推理降本',
        time: '20 分钟前',
        title: '新一代推理模型每百万 Token 成本再降 55%，企业级 Agent API 调用翻倍',
        desc: '长上下文缓存与投机解码广泛落地，金融、编程与客服自动化率先突破 ROI 临界点。',
        strength: 93,
        isDown: false,
        reportId: 'intel-claude-next'
      },
      {
        tag: '多模态生态',
        time: '45 分钟前',
        title: '原生音视频实时交互接口上线，端侧 3B 量化模型适配主流旗舰芯片',
        desc: '手机厂商加速将系统级意图框架向第三方应用开放，端云协同推理比重提高。',
        strength: 87,
        isDown: false,
        reportId: 'intel-gemini-bf'
      },
      {
        tag: '付费转化',
        time: '2 小时前',
        title: '通用对话 C 端订阅留存增速趋缓，B 端工作流定制成为收入核心增量',
        desc: '模型厂商竞争重心由单纯刷榜转向工具调用稳定性与私有知识库检索精度。',
        strength: 73,
        isDown: true,
        reportId: 'intel-claude-next'
      }
    ],
    ranks: [
      { name: '推理API', heat: 95, delta: '+10.5%', down: false },
      { name: '编程Agent', heat: 92, delta: '+8.9%', down: false },
      { name: '端侧模型', heat: 88, delta: '+6.4%', down: false },
      { name: '多模态交互', heat: 85, delta: '+5.1%', down: false },
      { name: '通用对话', heat: 74, delta: '-1.4%', down: true }
    ]
  },
  {
    name: '生物医药',
    sub: '创新药出海 · ADC · 医疗器械',
    heat: '79.8',
    delta: '+2.9%',
    deltaDown: false,
    dims: [
      { label: '信源覆盖', value: 81 },
      { label: '订单能见度', value: 78 },
      { label: '资金热度', value: 76 },
      { label: '产能紧度', value: 73 },
      { label: '政策催化', value: 87 },
      { label: '海外联动', value: 85 }
    ],
    signals: [
      {
        tag: 'License-out',
        time: '42 分钟前',
        title: '双抗 ADC 临床 II 期数据优效达成，海外大药企首付款刷新今年纪录',
        desc: '肿瘤联用与自免长效制剂成为跨国药企专利悬崖期重点补强管线。',
        strength: 86,
        isDown: false,
        reportId: 'intel-foreign-flow'
      },
      {
        tag: '院内集采',
        time: '1 小时前',
        title: '医保商保多元支付试点目录扩容，高值耗材创新通道审批提速',
        desc: '神经介入与电生理国产龙头临床放量加快，院内招标环比改善。',
        strength: 80,
        isDown: false,
        reportId: 'intel-pboc-liquidity'
      },
      {
        tag: 'CXO订单',
        time: '3 小时前',
        title: '海外早期临床前 CRO 询盘回暖，但大分子 CDMO 产能利用率仍在修复',
        desc: '生物安全法案落地节奏与海外投融资回暖斜率仍是板块估值核心锚点。',
        strength: 66,
        isDown: true,
        reportId: 'intel-foreign-flow'
      }
    ],
    ranks: [
      { name: '双抗ADC', heat: 89, delta: '+7.2%', down: false },
      { name: 'GLP-1口服', heat: 85, delta: '+5.6%', down: false },
      { name: '电生理耗材', heat: 81, delta: '+3.9%', down: false },
      { name: 'AI制药', heat: 77, delta: '+2.8%', down: false },
      { name: '早期CRO', heat: 70, delta: '-1.2%', down: true }
    ]
  }
];

function buildRadarSvgMarkup(dims) {
  const cx = 134;
  const cy = 134;
  const r = 72;
  const labelR = 88;
  const levels = [0.25, 0.5, 0.75, 1.0];
  const n = dims.length;

  const pointAt = (idx, radius) => {
    const angle = ((-90 + (360 / n) * idx) * Math.PI) / 180;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };

  const rings = levels
    .map((lv, li) => {
      const pts = dims.map((_, i) => pointAt(i, r * lv).map((v) => v.toFixed(1)).join(',')).join(' ');
      const stroke = li === levels.length - 1 ? '#C7DED3' : '#E4EEE9';
      return `<polygon points="${pts}" fill="${li % 2 === 0 ? 'rgba(244,250,247,0.55)' : 'none'}" stroke="${stroke}" stroke-width="1"/>`;
    })
    .join('');

  const axes = dims
    .map((_, i) => {
      const [x2, y2] = pointAt(i, r);
      return `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#E4EEE9" stroke-width="1"/>`;
    })
    .join('');

  const dataCoords = dims.map((d, i) => pointAt(i, (Math.max(18, Math.min(100, d.value)) / 100) * r));
  const dataPointsStr = dataCoords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const dots = dataCoords
    .map(
      ([x, y]) =>
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#FFFFFF" stroke="#0E9F6E" stroke-width="2.2"/>`
    )
    .join('');

  const labels = dims
    .map((d, i) => {
      const angleDeg = -90 + (360 / n) * i;
      const [lx, ly] = pointAt(i, labelR);
      let anchor = 'middle';
      let dy = 3;
      if (angleDeg === -90) dy = -6;
      else if (angleDeg === 90) dy = 11;
      else if (Math.cos((angleDeg * Math.PI) / 180) > 0.2) anchor = 'start';
      else if (Math.cos((angleDeg * Math.PI) / 180) < -0.2) anchor = 'end';
      return `<text class="ir-axis-lbl" x="${lx.toFixed(1)}" y="${(ly + dy).toFixed(1)}" text-anchor="${anchor}">${escapeHtml(d.label)}</text>`;
    })
    .join('');

  return `
    <defs>
      <linearGradient id="irPolyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#34D399" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#0E9F6E" stop-opacity="0.14"/>
      </linearGradient>
    </defs>
    ${rings}
    ${axes}
    <polygon points="${dataPointsStr}" fill="url(#irPolyGrad)" stroke="#0E9F6E" stroke-width="2.2" stroke-linejoin="round"/>
    ${dots}
    ${labels}`;
}

function bindIndustryRadar(root, ctx) {
  root.querySelector('[data-ir-back]')?.addEventListener('click', () => ctx.goBack());

  const userTopics = getState().user.topics || [];
  const orderedSectors = [...RADAR_SECTORS].sort((a, b) => {
    const aFav = userTopics.includes(a.name) ? 0 : 1;
    const bFav = userTopics.includes(b.name) ? 0 : 1;
    return aFav - bFav;
  });

  const requested = ctx.route?.params?.sector || '';
  let activeName =
    orderedSectors.find((s) => s.name === requested)?.name || orderedSectors[0]?.name || 'AI 算力';

  const chipsEl = root.querySelector('#irChips');
  const totalHeatEl = root.querySelector('#irTotalHeat');
  const sectorNameEl = root.querySelector('#irSectorName');
  const sectorSubEl = root.querySelector('#irSectorSub');
  const sectorDeltaEl = root.querySelector('#irSectorDelta');
  const radarSvgEl = root.querySelector('#irRadarSvg');
  const legendEl = root.querySelector('#irLegend');
  const signalsEl = root.querySelector('#irSignals');
  const rankScopeEl = root.querySelector('#irRankScope');
  const ranksEl = root.querySelector('#irRanks');
  const subBtnEl = root.querySelector('#irSubscribe');

  const syncSubscribeBtn = (sectorName) => {
    if (!subBtnEl) return;
    const isSubscribed = (getState().user.radarSubscribedSectors || []).includes(sectorName);
    subBtnEl.classList.toggle('is-on', isSubscribed);
    subBtnEl.textContent = isSubscribed
      ? `✓ 已订阅「${sectorName}」异动提醒`
      : `订阅「${sectorName}」异动提醒`;
  };

  const renderSector = () => {
    const sec = orderedSectors.find((s) => s.name === activeName) || orderedSectors[0];
    if (!sec) return;
    activeName = sec.name;

    if (chipsEl) {
      chipsEl.innerHTML = orderedSectors
        .map(
          (s) =>
            `<button type="button" class="ir-chip ${s.name === activeName ? 'active' : ''}" data-ir-sector="${escapeHtml(s.name)}">${escapeHtml(s.name)}</button>`
        )
        .join('');
      chipsEl.querySelectorAll('[data-ir-sector]').forEach((chip) => {
        chip.addEventListener('click', () => {
          activeName = chip.getAttribute('data-ir-sector') || activeName;
          renderSector();
        });
      });
    }

    if (totalHeatEl) totalHeatEl.textContent = sec.heat;
    if (sectorNameEl) sectorNameEl.textContent = sec.name;
    if (sectorSubEl) sectorSubEl.textContent = sec.sub;
    if (sectorDeltaEl) {
      sectorDeltaEl.textContent = sec.delta;
      sectorDeltaEl.classList.toggle('up', !sec.deltaDown);
      sectorDeltaEl.classList.toggle('down', Boolean(sec.deltaDown));
    }
    if (radarSvgEl) {
      radarSvgEl.innerHTML = buildRadarSvgMarkup(sec.dims);
    }
    if (legendEl) {
      legendEl.innerHTML = sec.dims
        .map((d) => `<span class="ir-legend-item">${escapeHtml(d.label)}<b>${d.value}</b></span>`)
        .join('');
    }
    if (signalsEl) {
      signalsEl.innerHTML = sec.signals
        .map(
          (sig) => `
          <article class="ir-signal ${sig.isDown ? 'is-down' : ''}" data-ir-rid="${escapeHtml(sig.reportId)}">
            <div class="ir-signal-head">
              <span class="ir-sig-tag">${escapeHtml(sig.tag)}</span>
              <span class="ir-sig-time">${escapeHtml(sig.time)}</span>
            </div>
            <div class="ir-sig-title">${escapeHtml(sig.title)}</div>
            <div class="ir-sig-desc">${escapeHtml(sig.desc)}</div>
            <div class="ir-sig-bar">
              <div class="ir-sig-track"><div class="ir-sig-fill" style="width:${sig.strength}%"></div></div>
              <span class="ir-sig-strength">强度 ${sig.strength}</span>
            </div>
          </article>`
        )
        .join('');
      signalsEl.querySelectorAll('[data-ir-rid]').forEach((card) => {
        card.addEventListener('click', () => {
          ctx.navigate('report-detail', { id: card.getAttribute('data-ir-rid') });
        });
      });
    }
    if (rankScopeEl) rankScopeEl.textContent = `${sec.name} · TOP 5`;
    if (ranksEl) {
      ranksEl.innerHTML = sec.ranks
        .map(
          (r, i) => `
          <div class="ir-rank" data-ir-q="${escapeHtml(r.name)}">
            <span class="ir-rank-no">${i + 1}</span>
            <span class="ir-rank-name">${escapeHtml(r.name)}</span>
            <div class="ir-rank-track"><div class="ir-rank-fill" style="width:${r.heat}%"></div></div>
            <span class="ir-rank-heat">${r.heat}</span>
            <span class="ir-rank-delta ${r.down ? 'down' : ''}">${escapeHtml(r.delta)}</span>
          </div>`
        )
        .join('');
      ranksEl.querySelectorAll('[data-ir-q]').forEach((row) => {
        row.addEventListener('click', () => {
          ctx.navigate('search-results', { q: row.getAttribute('data-ir-q') });
        });
      });
    }
    syncSubscribeBtn(sec.name);
  };

  root.querySelector('#irSignalMore')?.addEventListener('click', () => {
    ctx.navigate('search-results', { q: activeName });
  });

  subBtnEl?.addEventListener('click', () => {
    const res = toggleRadarSectorSubscribe(activeName);
    syncSubscribeBtn(activeName);
    ctx.toast(res.subscribed ? `已开启「${activeName}」异动早报推送` : `已取消「${activeName}」异动订阅`);
  });

  renderSector();
}

/* ------------------------------------------------------------------ */
/* 编辑个人资料独立页（edit-profile）                                   */
/* ------------------------------------------------------------------ */

const PRESET_AVATARS = [
  { label: '默认研究员', src: 'assets/media/user_avatar_real.png' },
  { label: '机构投研', src: 'assets/icons/role_invest.png' },
  { label: '科技极客', src: 'assets/icons/role_tech.png' },
  { label: '产业创立者', src: 'assets/icons/role_founder.png' },
  { label: '产品策略', src: 'assets/icons/role_product.png' },
  { label: '财经媒体', src: 'assets/icons/role_media.png' }
];

function compressAvatarFile(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const c2d = canvas.getContext('2d');
        if (!c2d) {
          resolve(String(reader.result || ''));
          return;
        }
        c2d.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = reject;
      img.src = String(reader.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function bindEditProfile(root, ctx) {
  root.querySelector('[data-ep-back]')?.addEventListener('click', () => ctx.goBack());

  const u = getState().user;
  const draft = {
    name: u.name || '林知远',
    avatar: u.avatar || '',
    gender: u.gender || '男',
    region: u.region || '上海',
    bio: u.bio ?? '',
    role: u.role || '行业研究员',
    org: u.org ?? '',
    jobTitle: u.jobTitle ?? '',
    topics: Array.isArray(u.topics) && u.topics.length ? [...u.topics] : ['AI 算力', '半导体'],
    phone: u.phone ?? '',
    email: u.email ?? ''
  };
  let pwdLabel = '已设置';

  const avatarImg = root.querySelector('#epAvatar');
  const uidPill = root.querySelector('#epUidPill');
  const vUid = root.querySelector('#epVUid');
  const vPwd = root.querySelector('#epVPwd');
  const vNickname = root.querySelector('#epVNickname');
  const vGender = root.querySelector('#epVGender');
  const vRegion = root.querySelector('#epVRegion');
  const vBio = root.querySelector('#epVBio');
  const vRole = root.querySelector('#epVRole');
  const vOrg = root.querySelector('#epVOrg');
  const vJobTitle = root.querySelector('#epVJobTitle');
  const vTopics = root.querySelector('#epVTopics');
  const vPhone = root.querySelector('#epVPhone');
  const vEmail = root.querySelector('#epVEmail');

  const syncView = () => {
    if (avatarImg) avatarImg.src = draft.avatar || 'assets/media/user_avatar_real.png';
    if (uidPill) uidPill.textContent = `UID: ${u.uid} · ${u.isPro ? 'PRO' : u.level || 'LV.3'}`;
    if (vUid) vUid.textContent = u.uid;
    if (vPwd) vPwd.textContent = pwdLabel;
    if (vNickname) vNickname.textContent = draft.name;
    if (vGender) vGender.textContent = draft.gender || '保密';
    if (vRegion) vRegion.textContent = draft.region || '上海';
    if (vBio) {
      const hasBio = Boolean(String(draft.bio || '').trim());
      vBio.textContent = hasBio ? draft.bio : '一句话介绍你的研究方向';
      vBio.classList.toggle('is-empty', !hasBio);
    }
    if (vRole) vRole.textContent = draft.role || '行业研究员';
    if (vOrg) {
      const hasOrg = Boolean(String(draft.org || '').trim());
      vOrg.textContent = hasOrg ? draft.org : '未填写';
      vOrg.classList.toggle('is-empty', !hasOrg);
    }
    if (vJobTitle) {
      const hasJob = Boolean(String(draft.jobTitle || '').trim());
      vJobTitle.textContent = hasJob ? draft.jobTitle : '未填写';
      vJobTitle.classList.toggle('is-empty', !hasJob);
    }
    if (vTopics) {
      vTopics.innerHTML = draft.topics.length
        ? draft.topics.map((t) => `<span class="ep-tag">${escapeHtml(t)}</span>`).join('')
        : '<span class="ep-row-v is-empty">请选择关注方向</span>';
    }
    if (vPhone) {
      const hasPhone = Boolean(String(draft.phone || '').trim());
      vPhone.textContent = hasPhone ? draft.phone : '未绑定';
      vPhone.classList.toggle('is-empty', !hasPhone);
    }
    if (vEmail) {
      const hasEmail = Boolean(String(draft.email || '').trim());
      vEmail.textContent = hasEmail ? draft.email : '未绑定';
      vEmail.classList.toggle('is-empty', !hasEmail);
    }
  };

  const openChipPickerSheet = ({ title, options, current, onConfirm }) => {
    let picked = current;
    ctx.openSheet({
      title,
      bodyHtml: `
        <div class="guda-chip-grid" id="epChipGrid">
          ${options.map((o) => `<button type="button" class="guda-chip-opt ${o === picked ? 'active' : ''}" data-ep-opt="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}
        </div>
        <button type="button" class="guda-primary-btn" id="epChipOk">确定</button>`,
      onBind: (sheet) => {
        sheet.querySelectorAll('[data-ep-opt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            sheet.querySelectorAll('[data-ep-opt]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            picked = btn.getAttribute('data-ep-opt') || picked;
          });
        });
        sheet.querySelector('#epChipOk')?.addEventListener('click', () => {
          onConfirm(picked);
          syncView();
          ctx.closeSheet();
        });
      }
    });
  };

  const openTextFieldSheet = ({
    title,
    value = '',
    placeholder = '',
    maxLength = 40,
    multiline = false,
    validate,
    onConfirm
  }) => {
    ctx.openSheet({
      title,
      bodyHtml: `
        ${
          multiline
            ? `<textarea class="guda-textarea" id="epTextInput" maxlength="${maxLength}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(value)}</textarea>
               <div style="text-align:right;font-size:11px;color:#808a94;" id="epCharCount">${String(value || '').length} / ${maxLength}</div>`
            : `<input class="guda-input" id="epTextInput" value="${escapeHtml(value)}" maxlength="${maxLength}" placeholder="${escapeHtml(placeholder)}" />`
        }
        <button type="button" class="guda-primary-btn" id="epTextOk">确定</button>`,
      onBind: (sheet) => {
        const inputEl = sheet.querySelector('#epTextInput');
        const countEl = sheet.querySelector('#epCharCount');
        if (multiline && inputEl && countEl) {
          inputEl.addEventListener('input', () => {
            countEl.textContent = `${inputEl.value.length} / ${maxLength}`;
          });
        }
        inputEl?.focus();
        sheet.querySelector('#epTextOk')?.addEventListener('click', () => {
          const val = String(inputEl?.value || '').trim();
          const err = validate ? validate(val) : '';
          if (err) {
            ctx.toast(err);
            return;
          }
          onConfirm(val);
          syncView();
          ctx.closeSheet();
        });
      }
    });
  };

  root.querySelector('#epAvatarCard')?.addEventListener('click', () => {
    const currentSrc = draft.avatar || 'assets/media/user_avatar_real.png';
    ctx.openSheet({
      title: '更换头像',
      bodyHtml: `
        <div class="ep-avatar-grid">
          ${PRESET_AVATARS.map(
            (av) => `
            <button type="button" class="ep-avatar-opt ${currentSrc === av.src ? 'is-active' : ''}" data-av-src="${escapeHtml(av.src)}">
              <img src="${escapeHtml(av.src)}" alt="${escapeHtml(av.label)}" />
              <span>${escapeHtml(av.label)}</span>
            </button>`
          ).join('')}
        </div>
        <label class="ep-upload-btn" for="epAvatarUpload">从本地相册选择图片</label>
        <input type="file" id="epAvatarUpload" accept="image/*" style="display:none;" />`,
      onBind: (sheet) => {
        sheet.querySelectorAll('[data-av-src]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const src = btn.getAttribute('data-av-src') || '';
            draft.avatar = src === 'assets/media/user_avatar_real.png' ? '' : src;
            syncView();
            ctx.closeSheet();
            ctx.toast('头像已选定，点击保存后生效');
          });
        });
        sheet.querySelector('#epAvatarUpload')?.addEventListener('change', async (e) => {
          const file = e.target?.files?.[0];
          if (!file) return;
          try {
            draft.avatar = await compressAvatarFile(file, 256);
            syncView();
            ctx.closeSheet();
            ctx.toast('已载入新头像，点击保存后生效');
          } catch {
            ctx.toast('图片读取失败，请换一张再试');
          }
        });
      }
    });
  });

  const rowHandlers = {
    nickname: () =>
      openTextFieldSheet({
        title: '修改昵称',
        value: draft.name,
        placeholder: '2–16 个字符',
        maxLength: 16,
        validate: (v) => (v.length < 2 ? '昵称至少需要 2 个字' : ''),
        onConfirm: (v) => {
          draft.name = v;
        }
      }),
    gender: () =>
      openChipPickerSheet({
        title: '选择性别',
        options: ['男', '女', '保密'],
        current: draft.gender,
        onConfirm: (v) => {
          draft.gender = v;
        }
      }),
    region: () => {
      const cities = ['上海', '北京', '深圳', '杭州', '香港', '新加坡'];
      ctx.openSheet({
        title: '选择所在地',
        bodyHtml: `
          <div class="guda-chip-grid" id="epCityGrid">
            ${cities.map((c) => `<button type="button" class="guda-chip-opt ${c === draft.region ? 'active' : ''}" data-ep-city="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
          </div>
          <input class="guda-input" id="epCityCustom" value="${escapeHtml(draft.region)}" maxlength="20" placeholder="或输入其他城市/地区" />
          <button type="button" class="guda-primary-btn" id="epCityOk">确定</button>`,
        onBind: (sheet) => {
          const customInput = sheet.querySelector('#epCityCustom');
          sheet.querySelectorAll('[data-ep-city]').forEach((btn) => {
            btn.addEventListener('click', () => {
              sheet.querySelectorAll('[data-ep-city]').forEach((b) => b.classList.remove('active'));
              btn.classList.add('active');
              if (customInput) customInput.value = btn.getAttribute('data-ep-city') || '';
            });
          });
          sheet.querySelector('#epCityOk')?.addEventListener('click', () => {
            const val = String(customInput?.value || '').trim();
            if (!val) {
              ctx.toast('请输入所在地');
              return;
            }
            draft.region = val;
            syncView();
            ctx.closeSheet();
          });
        }
      });
    },
    bio: () =>
      openTextFieldSheet({
        title: '编辑个性签名',
        value: draft.bio,
        placeholder: '介绍一下你关注的产业链与研究偏好（最多 80 字）',
        maxLength: 80,
        multiline: true,
        onConfirm: (v) => {
          draft.bio = v;
        }
      }),
    role: () =>
      openChipPickerSheet({
        title: '选择研究身份',
        options: ['行业研究员', '投资经理', '战略与产业分析', '技术研发专家', '创始人与高管'],
        current: draft.role,
        onConfirm: (v) => {
          draft.role = v;
        }
      }),
    org: () =>
      openTextFieldSheet({
        title: '所属机构',
        value: draft.org,
        placeholder: '如：咕哒研究院 / 某公募投研部',
        maxLength: 24,
        onConfirm: (v) => {
          draft.org = v;
        }
      }),
    jobTitle: () =>
      openTextFieldSheet({
        title: '职位头衔',
        value: draft.jobTitle,
        placeholder: '如：资深行业研究员',
        maxLength: 24,
        onConfirm: (v) => {
          draft.jobTitle = v;
        }
      }),
    topics: () => {
      const allTopics = ['AI 算力', '半导体', '新能源', '全球宏观', '大模型', '生物医药'];
      const picked = new Set(draft.topics);
      ctx.openSheet({
        title: '选择关注方向（至少 1 项）',
        bodyHtml: `
          <div class="guda-chip-grid" id="epTopicGrid">
            ${allTopics.map((t) => `<button type="button" class="guda-chip-opt ${picked.has(t) ? 'active' : ''}" data-ep-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
          </div>
          <button type="button" class="guda-primary-btn" id="epTopicsOk">保存关注方向</button>`,
        onBind: (sheet) => {
          sheet.querySelectorAll('[data-ep-topic]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const t = btn.getAttribute('data-ep-topic');
              if (!t) return;
              if (picked.has(t)) {
                if (picked.size <= 1) {
                  ctx.toast('请至少保留 1 个关注方向');
                  return;
                }
                picked.delete(t);
                btn.classList.remove('active');
              } else {
                picked.add(t);
                btn.classList.add('active');
              }
            });
          });
          sheet.querySelector('#epTopicsOk')?.addEventListener('click', () => {
            draft.topics = allTopics.filter((t) => picked.has(t));
            syncView();
            ctx.closeSheet();
          });
        }
      });
    },
    phone: () =>
      openTextFieldSheet({
        title: '更换绑定手机号',
        value: '',
        placeholder: '请输入 11 位中国大陆手机号',
        maxLength: 11,
        validate: (v) => (/^1[3-9]\d{9}$/.test(v) ? '' : '请输入有效的 11 位手机号'),
        onConfirm: (v) => {
          draft.phone = `${v.slice(0, 3)}****${v.slice(-4)}`;
        }
      }),
    email: () =>
      openTextFieldSheet({
        title: '绑定工作邮箱',
        value: draft.email,
        placeholder: '输入邮箱地址，留空则解除绑定',
        maxLength: 50,
        validate: (v) => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : '请输入格式正确的邮箱地址'),
        onConfirm: (v) => {
          draft.email = v;
        }
      }),
    password: () => {
      ctx.openSheet({
        title: '修改登录密码',
        bodyHtml: `
          <input class="guda-input" id="epNewPwd" type="password" placeholder="请输入新密码（至少 6 位）" maxlength="32" />
          <input class="guda-input" id="epNewPwd2" type="password" placeholder="请再次确认新密码" maxlength="32" />
          <button type="button" class="guda-primary-btn" id="epPwdOk">确认修改</button>`,
        onBind: (sheet) => {
          sheet.querySelector('#epPwdOk')?.addEventListener('click', () => {
            const p1 = String(sheet.querySelector('#epNewPwd')?.value || '');
            const p2 = String(sheet.querySelector('#epNewPwd2')?.value || '');
            if (p1.length < 6) {
              ctx.toast('新密码至少需要 6 位');
              return;
            }
            if (p1 !== p2) {
              ctx.toast('两次输入的密码不一致');
              return;
            }
            pwdLabel = '刚刚更新';
            syncView();
            ctx.closeSheet();
            ctx.toast('登录密码已更新（演示模式本地生效）');
          });
        }
      });
    },
    uid: () => {
      navigator.clipboard?.writeText(String(u.uid)).catch(() => {});
      ctx.toast(`已复制咕哒 UID：${u.uid}`);
    }
  };

  root.querySelectorAll('.ep-row[data-ep]').forEach((row) => {
    row.addEventListener('click', () => {
      const key = row.getAttribute('data-ep');
      rowHandlers[key]?.();
    });
  });

  const commitSave = () => {
    updateUserProfile(draft);
    ctx.toast('个人资料已保存');
    ctx.goBack();
  };

  root.querySelector('#epSaveTop')?.addEventListener('click', commitSave);
  root.querySelector('#epSave')?.addEventListener('click', commitSave);

  syncView();
}

/* ------------------------------------------------------------------ */
/* 第 2 批新增 3 个独立页：topic-hub / weekly-report / report-quota     */
/* ------------------------------------------------------------------ */

function bindTopicHub(root, ctx) {
  root.querySelector('[data-th-back]')?.addEventListener('click', () => ctx.goBack());
  root.querySelector('#thCreateBtn')?.addEventListener('click', () => openCreateFolderSheet(ctx));

  let activeFilter = '全部';
  const countPillEl = root.querySelector('#thCountPill');
  const heroCardEl = root.querySelector('#thHeroCard');
  const filterRowEl = root.querySelector('#thFilterRow');
  const listEl = root.querySelector('#thList');

  const renderTopicHub = () => {
    const st = getState();
    const folders = st.folders || [];
    const followedSet = new Set(st.user.followedTopicIds || []);

    if (countPillEl) countPillEl.textContent = `共 ${folders.length} 个专题`;

    const featured = folders.find((f) => f.id === 'ai-chip') || folders[0];
    if (heroCardEl && featured) {
      const fCount = getFolderItems(featured.id).length || featured.count || 0;
      const heroCover =
        featured.id === 'ai-chip'
          ? 'assets/media/topic_cover_datacenter.png'
          : featured.cover || 'assets/media/topic_cover_datacenter.png';
      heroCardEl.innerHTML = `
        <div class="th-hero-top">
          <div class="th-hero-main">
            <span class="th-hero-kicker">今日主推 · ${escapeHtml(featured.tag || '深度专题')}</span>
            <h2 class="th-hero-title">${escapeHtml(featured.name)}</h2>
            <p class="th-hero-desc">${escapeHtml(featured.desc || '')}</p>
          </div>
          <div class="th-hero-thumb">
            <img src="${escapeHtml(heroCover)}" alt="${escapeHtml(featured.name)}" />
          </div>
        </div>
        <div class="th-hero-foot">
          <span class="th-hero-meta">收录 ${fCount} 篇深度研报 · ${escapeHtml(featured.updated || '今日更新')}</span>
          <span class="th-hero-cta">进入专题 ›</span>
        </div>`;
      heroCardEl.onclick = () => ctx.navigate('folder-detail', { id: featured.id });
    }

    const dynamicTags = [...new Set(folders.map((f) => f.tag).filter(Boolean))];
    const filterKeys = ['全部', '今日更新', '已追更', ...dynamicTags];
    if (!filterKeys.includes(activeFilter)) activeFilter = '全部';

    if (filterRowEl) {
      filterRowEl.innerHTML = filterKeys
        .map(
          (k) =>
            `<button type="button" class="th-chip ${k === activeFilter ? 'active' : ''}" data-th-chip="${escapeHtml(k)}">${escapeHtml(k)}</button>`
        )
        .join('');
      filterRowEl.querySelectorAll('[data-th-chip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeFilter = btn.getAttribute('data-th-chip') || '全部';
          renderTopicHub();
        });
      });
    }

    const orderedFolders =
      activeFilter === '全部'
        ? [
            ...folders.filter((f) => f.id === 'semi-chain'),
            ...folders.filter((f) => f.id !== 'semi-chain' && f.id !== featured?.id),
            ...folders.filter((f) => f.id === featured?.id)
          ]
        : folders;

    const filtered = orderedFolders.filter((f) => {
      if (activeFilter === '全部') return true;
      if (activeFilter === '今日更新') return String(f.updated || '').includes('今日');
      if (activeFilter === '已追更') return followedSet.has(f.id);
      return f.tag === activeFilter;
    });

    if (listEl) {
      listEl.innerHTML = filtered.length
        ? filtered
            .map((f) => {
              const cnt = getFolderItems(f.id).length || f.count || 0;
              const isFollowed = followedSet.has(f.id);
              const cover = f.cover || 'assets/media/topic_cover_datacenter.png';
              return `
                <article class="th-card" data-th-id="${escapeHtml(f.id)}">
                  <div class="th-cover-wrap">
                    <img src="${escapeHtml(cover)}" alt="${escapeHtml(f.name)}" />
                    <span class="th-cover-tag">${escapeHtml(f.tag || '专题')}</span>
                  </div>
                  <div class="th-card-body">
                    <div class="th-card-title">${escapeHtml(f.name)}</div>
                    <div class="th-card-desc">${escapeHtml(f.desc || '')}</div>
                    <div class="th-card-foot">
                      <span class="th-card-meta">收录 ${cnt} 篇 · ${escapeHtml(f.updated || '近期更新')}</span>
                      <button type="button" class="th-follow-btn ${isFollowed ? 'is-on' : ''}" data-th-follow="${escapeHtml(f.id)}">${isFollowed ? '✓ 已追更' : '+ 追更'}</button>
                    </div>
                  </div>
                </article>`;
            })
            .join('')
        : '<div class="th-empty">当前筛选下暂无专题，可切换「全部」或新建专题</div>';

      listEl.querySelectorAll('[data-th-follow]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const fid = btn.getAttribute('data-th-follow');
          if (!fid) return;
          const target = folders.find((f) => f.id === fid);
          const res = toggleFollowTopic(fid);
          ctx.toast(res.followed ? `已追更「${target?.name || '专题'}」` : `已取消追更「${target?.name || '专题'}」`);
          renderTopicHub();
        });
      });

      listEl.querySelectorAll('.th-card[data-th-id]').forEach((card) => {
        card.addEventListener('click', () => {
          const fid = card.getAttribute('data-th-id');
          if (fid) ctx.navigate('folder-detail', { id: fid });
        });
      });
    }
  };

  renderTopicHub();
}

function bindWeeklyReport(root, ctx) {
  root.querySelector('[data-wr-back]')?.addEventListener('click', () => ctx.goBack());

  const subBtnEl = root.querySelector('#wrSubBtn');
  const heroEl = root.querySelector('#wrHero');
  const filterRowEl = root.querySelector('#wrFilterRow');
  const listEl = root.querySelector('#wrList');

  let activeFilter = '全部';
  let heroExpanded = false;
  const expandedArchiveIds = new Set();

  const renderWeekly = () => {
    const st = getState();
    const issues = st.weeklyIssues || [];
    const cachedSet = new Set(st.user.weeklyCachedIds || []);
    const subOn = st.user.weeklySubscribed !== false;

    if (subBtnEl) {
      subBtnEl.textContent = subOn ? '✓ 周五自动发' : '开启周五推送';
      subBtnEl.classList.toggle('is-off', !subOn);
    }

    const latest = issues[0];
    if (heroEl && latest) {
      const isCached = cachedSet.has(latest.id);
      const topBullets = (latest.highlights || []).slice(0, 2);
      const relChips = (latest.relatedReportIds || [])
        .map((rid) => {
          const rep = getReportById(rid);
          return `<button type="button" class="wr-rel-chip" data-wr-rid="${escapeHtml(rid)}">精读：${escapeHtml(rep?.shortTitle || rep?.title || rid)} ›</button>`;
        })
        .join('');

      heroEl.innerHTML = `
        <span class="wr-hero-wm" aria-hidden="true">VOL.${latest.issueNo}</span>
        <div class="wr-hero-top">
          <span class="wr-issue-pill">Vol.${latest.issueNo} · 本周最新</span>
          <span class="wr-date">${escapeHtml(latest.publishDate || latest.dateRange || '')}</span>
        </div>
        <div class="wr-hero-mid">
          <div class="wr-hero-text">
            <h2 class="wr-hero-title">${escapeHtml(latest.title)}</h2>
            <ul class="wr-hero-bullets">
              ${topBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ul>
          </div>
          <div class="wr-mag-cover">
            <img src="${escapeHtml(latest.cover || 'assets/media/topic_cover_datacenter.png')}" alt="Vol.${latest.issueNo}" />
            <span class="wr-mag-badge">${latest.readMinutes || 6}分钟</span>
          </div>
        </div>
        <div class="wr-hero-actions">
          <button type="button" class="wr-btn-light" id="wrHeroExpandBtn">${heroExpanded ? '收起精读摘要 ▴' : '展开精读摘要 ▾'}</button>
          <button type="button" class="wr-btn-ghost ${isCached ? 'is-cached' : ''}" id="wrHeroCacheBtn">${isCached ? '✓ 已缓存离线' : '缓存离线阅读'}</button>
        </div>
        <div class="wr-hero-expand" id="wrHeroBody" ${heroExpanded ? '' : 'hidden'}>
          ${(latest.highlights || []).map((hl, idx) => `<div class="wr-hl-card">${idx + 1}. ${escapeHtml(hl)}</div>`).join('')}
          ${relChips ? `<div class="wr-rel-row">${relChips}</div>` : ''}
        </div>`;

      heroEl.querySelector('#wrHeroExpandBtn')?.addEventListener('click', () => {
        heroExpanded = !heroExpanded;
        renderWeekly();
      });
      heroEl.querySelector('#wrHeroCacheBtn')?.addEventListener('click', () => {
        const res = toggleWeeklyCache(latest.id);
        ctx.toast(res.cached ? `Vol.${latest.issueNo} 已保存至离线缓存` : `已移除 Vol.${latest.issueNo} 离线缓存`);
        renderWeekly();
      });
      heroEl.querySelectorAll('[data-wr-rid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-wr-rid');
          if (rid) ctx.navigate('report-detail', { id: rid });
        });
      });
    }

    const dynamicTags = [...new Set(issues.map((i) => i.tag).filter(Boolean))];
    const filterKeys = ['全部', '已缓存', ...dynamicTags];
    if (!filterKeys.includes(activeFilter)) activeFilter = '全部';

    if (filterRowEl) {
      filterRowEl.innerHTML = filterKeys
        .map((k) => {
          const label = k === '全部' ? `全部 ${issues.length} 期` : k;
          return `<button type="button" class="wr-chip ${k === activeFilter ? 'active' : ''}" data-wr-chip="${escapeHtml(k)}">${escapeHtml(label)}</button>`;
        })
        .join('');
      filterRowEl.querySelectorAll('[data-wr-chip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeFilter = btn.getAttribute('data-wr-chip') || '全部';
          renderWeekly();
        });
      });
    }

    const archiveList =
      activeFilter === '全部'
        ? issues.slice(1)
        : issues.filter((item) => {
            if (activeFilter === '已缓存') return cachedSet.has(item.id);
            return item.tag === activeFilter;
          });

    if (listEl) {
      listEl.innerHTML = archiveList.length
        ? archiveList
            .map((item) => {
              const isCached = cachedSet.has(item.id);
              const isExp = expandedArchiveIds.has(item.id);
              const relLinks = (item.relatedReportIds || [])
                .map((rid) => {
                  const rep = getReportById(rid);
                  return `<button type="button" class="wr-detail-link" data-wr-rid="${escapeHtml(rid)}">${escapeHtml(rep?.shortTitle || rep?.title || rid)} ›</button>`;
                })
                .join('');
              return `
                <article class="wr-card" data-wr-id="${escapeHtml(item.id)}">
                  <div class="wr-card-main">
                    <div class="wr-cover-sm">
                      <img src="${escapeHtml(item.cover || 'assets/media/topic_cover_datacenter.png')}" alt="Vol.${item.issueNo}" />
                      <span class="wr-vol-tag">Vol.${item.issueNo}</span>
                    </div>
                    <div class="wr-card-info">
                      <div class="wr-card-meta-top">
                        <span class="wr-tag">${escapeHtml(item.tag || '周报')}</span>
                        <span class="wr-pub-date">${escapeHtml(item.publishDate || item.dateRange || '')}</span>
                      </div>
                      <div class="wr-card-title">${escapeHtml(item.title)}</div>
                      <div class="wr-card-foot">
                        <span class="wr-len">${escapeHtml(item.wordCount || '3.8千字')} · ${item.readMinutes || 5}分钟</span>
                        <div class="wr-card-btns">
                          <button type="button" class="wr-sm-btn ${isExp ? 'is-on' : ''}" data-wr-exp="${escapeHtml(item.id)}">${isExp ? '收起 ▴' : '精读摘要 ▾'}</button>
                          <button type="button" class="wr-sm-btn ${isCached ? 'is-on' : ''}" data-wr-cache="${escapeHtml(item.id)}">${isCached ? '✓ 已缓存' : '离线缓存'}</button>
                        </div>
                      </div>
                    </div>
                  </div>
                  ${
                    isExp
                      ? `<div class="wr-card-detail">
                          ${(item.highlights || []).map((hl, idx) => `<div class="wr-detail-item">${idx + 1}. ${escapeHtml(hl)}</div>`).join('')}
                          ${relLinks ? `<div class="wr-detail-rel">${relLinks}</div>` : ''}
                        </div>`
                      : ''
                  }
                </article>`;
            })
            .join('')
        : '<div style="text-align:center;color:#9CA3AF;font-size:12px;padding:22px;background:#fff;border-radius:16px;">当前筛选下暂无对应期号周报</div>';

      listEl.querySelectorAll('[data-wr-exp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-wr-exp');
          if (!id) return;
          if (expandedArchiveIds.has(id)) expandedArchiveIds.delete(id);
          else expandedArchiveIds.add(id);
          renderWeekly();
        });
      });

      listEl.querySelectorAll('[data-wr-cache]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-wr-cache');
          const target = issues.find((i) => i.id === id);
          if (!id) return;
          const res = toggleWeeklyCache(id);
          ctx.toast(res.cached ? `Vol.${target?.issueNo || ''} 已缓存至离线阅读` : `已取消 Vol.${target?.issueNo || ''} 缓存`);
          renderWeekly();
        });
      });

      listEl.querySelectorAll('[data-wr-rid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-wr-rid');
          if (rid) ctx.navigate('report-detail', { id: rid });
        });
      });
    }
  };

  subBtnEl?.addEventListener('click', () => {
    const nextOn = toggleWeeklySubscribe();
    ctx.toast(nextOn ? '已开启每周五专属周报推送' : '已暂停周五周报自动推送');
    renderWeekly();
  });

  renderWeekly();
}

function bindReportQuota(root, ctx) {
  root.querySelector('[data-rq-back]')?.addEventListener('click', () => ctx.goBack());
  root.querySelector('#rqGoPerks')?.addEventListener('click', () => ctx.navigate('my-perks'));
  root.querySelector('#rqProBar')?.addEventListener('click', () => ctx.navigate('vip-pro'));

  const ringArcEl = root.querySelector('#rqRingArc');
  const ringNumEl = root.querySelector('#rqRingNum');
  const ringLblEl = root.querySelector('#rqRingLbl');
  const heroTitleEl = root.querySelector('#rqHeroTitle');
  const totalInEl = root.querySelector('#rqTotalIn');
  const totalOutEl = root.querySelector('#rqTotalOut');
  const proTxtEl = root.querySelector('#rqProTxt');
  const proGoEl = root.querySelector('#rqProGo');
  const codeInputEl = root.querySelector('#rqCodeInput');
  const redeemBtnEl = root.querySelector('#rqRedeemBtn');
  const taskListEl = root.querySelector('#rqTaskList');
  const logFilterEl = root.querySelector('#rqLogFilter');
  const logListEl = root.querySelector('#rqLogList');

  let activeLogTab = 'all';

  const parseQuotaCount = (deltaStr) => {
    const m = String(deltaStr || '').match(/([+-]?\d+)\s*份/);
    return m ? Math.abs(Number(m[1])) : 0;
  };

  const renderQuota = () => {
    const st = getState();
    const u = st.user;
    const logs = u.creditLogs || [];

    let sumIn = 0;
    let sumOut = 0;
    logs.forEach((l) => {
      const n = parseQuotaCount(l.delta);
      if (l.type === 'spend') sumOut += n;
      else sumIn += n;
    });

    const circumference = 251.33;
    const isPro = Boolean(u.isPro);
    const totalBase = Math.max(1, sumIn || ((u.credits || 0) + sumOut) || 10);
    const pct = isPro ? 1 : Math.min(1, Math.max(0.08, (u.credits || 0) / totalBase));
    if (ringArcEl) ringArcEl.setAttribute('stroke-dashoffset', (circumference * (1 - pct)).toFixed(1));
    if (ringNumEl) ringNumEl.textContent = isPro ? '∞' : String(u.credits ?? 0);
    if (ringLblEl) ringLblEl.textContent = isPro ? 'Pro畅读' : '可用份数';
    if (heroTitleEl) heroTitleEl.textContent = isPro ? 'Pro 会员无限畅读中' : '本月研报解锁额度';
    if (totalInEl) totalInEl.textContent = `+${sumIn} 份`;
    if (totalOutEl) totalOutEl.textContent = `-${sumOut} 份`;
    if (proTxtEl) {
      proTxtEl.textContent = isPro
        ? `已激活 ${u.proPlan || 'Pro 会员'} · 全站原件免额精读`
        : '升级 Pro 享无限研报与深度附表';
    }
    if (proGoEl) proGoEl.textContent = isPro ? '管理会员 ›' : '查看特权 ›';

    const tasks = [
      {
        id: 'signin',
        svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4"/></svg>',
        name: '每日早读签到打卡',
        desc: u.signedInToday ? `今日已打卡 · 连续 ${u.streakDays} 天` : '立即打卡即可领取 +2 份研报额度',
        done: Boolean(u.signedInToday),
        btnText: u.signedInToday ? '今日已领' : '去打卡 +2'
      },
      {
        id: 'auth',
        svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9.5 12.5l1.8 1.8 3.5-3.8"/></svg>',
        name: '完成个人实名认证',
        desc: u.realNameAuth?.verified || u.verifiedAnalyst ? '已完成脱敏实名认证，+1 份研报额度已到账' : '身份核验通过即赠 +1 份研报额度',
        done: Boolean(u.realNameAuth?.verified || u.verifiedAnalyst),
        btnText: u.realNameAuth?.verified || u.verifiedAnalyst ? '已到账' : '去认证 +1'
      },
      {
        id: 'survey',
        svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>',
        name: '填写产品体验调研问卷',
        desc: st.survey?.rewardClaimed ? '感谢参与调研，+1 份研报额度已到账' : '完成 4 部分轻问卷即可额外获赠 +1 份研报额度',
        done: Boolean(st.survey?.rewardClaimed),
        btnText: st.survey?.rewardClaimed ? '已到账' : '去填写 +1'
      }
    ];

    if (taskListEl) {
      taskListEl.innerHTML = tasks
        .map(
          (t) => `
          <div class="rq-task-row">
            <div class="rq-task-left">
              <span class="rq-task-ico">${t.svg}</span>
              <div class="rq-task-info">
                <div class="rq-task-name">${escapeHtml(t.name)}</div>
                <div class="rq-task-desc">${escapeHtml(t.desc)}</div>
              </div>
            </div>
            <button type="button" class="rq-task-btn ${t.done ? 'done' : 'go'}" data-rq-task="${t.id}">${escapeHtml(t.btnText)}</button>
          </div>`
        )
        .join('');

      taskListEl.querySelectorAll('[data-rq-task]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tid = btn.getAttribute('data-rq-task');
          if (tid === 'signin') {
            if (signInDaily()) {
              ctx.toast('早读签到成功！+2 份研报额度已到账');
              renderQuota();
            } else {
              ctx.toast('今日已完成打卡');
            }
          } else if (tid === 'auth') {
            ctx.navigate('realname-auth');
          } else if (tid === 'survey') {
            ctx.navigate('survey-feedback');
          }
        });
      });
    }

    if (logFilterEl) {
      logFilterEl.querySelectorAll('[data-rq-tab]').forEach((tab) => {
        tab.classList.toggle('active', tab.getAttribute('data-rq-tab') === activeLogTab);
      });
    }

    const filteredLogs = logs.filter((l) => {
      if (activeLogTab === 'reward') return l.type !== 'spend';
      if (activeLogTab === 'spend') return l.type === 'spend';
      return true;
    });

    if (logListEl) {
      logListEl.innerHTML = filteredLogs.length
        ? filteredLogs
            .map(
              (l) => `
              <div class="rq-log-row">
                <div>
                  <div class="rq-log-title">${escapeHtml(l.title)}</div>
                  <div class="rq-log-time">${escapeHtml(l.time)}</div>
                </div>
                <span class="rq-log-delta ${l.type === 'spend' ? 'minus' : 'plus'}">${escapeHtml(l.delta)}</span>
              </div>`
            )
            .join('')
        : '<div style="text-align:center;color:#9CA3AF;font-size:12px;padding:16px;">暂无该类型额度流水</div>';
    }
  };

  root.querySelectorAll('[data-rq-fill]').forEach((pill) => {
    pill.addEventListener('click', () => {
      const code = pill.getAttribute('data-rq-fill') || '';
      if (codeInputEl) {
        codeInputEl.value = code;
        codeInputEl.focus();
      }
    });
  });

  redeemBtnEl?.addEventListener('click', () => {
    const raw = String(codeInputEl?.value || '').trim();
    if (!raw) {
      ctx.toast('请输入或点击下方演示兑换码');
      return;
    }
    const res = redeemCouponDemo(raw);
    ctx.toast(res.message);
    if (res.ok && codeInputEl) codeInputEl.value = '';
    renderQuota();
  });

  logFilterEl?.querySelectorAll('[data-rq-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeLogTab = tab.getAttribute('data-rq-tab') || 'all';
      renderQuota();
    });
  });

  renderQuota();
}

/* ------------------------------------------------------------------ */
/* 12. 第 3 批新独立页面交互（industry-prefs / search-campaign / trend-board） */
/* ------------------------------------------------------------------ */

function bindIndustryPrefs(root, ctx) {
  root.querySelector('#ipBackBtn')?.addEventListener('click', () => ctx.goBack());

  const PREF_SECTORS = [
    { key: 'AI 算力', name: 'AI 算力', sub: '芯片 · 液冷 · 大模型', icon: 'assets/icons/topic_ai.png', color: '#059669', aliases: ['AI 算力', 'AI 算力与大模型', 'AI前沿'] },
    { key: '半导体', name: '半导体', sub: 'CoWoS · HBM · 设备', icon: 'assets/icons/topic_chip.png', color: '#4F46E5', aliases: ['半导体', '半导体与硬科技'] },
    { key: '新能源', name: '新能源', sub: '出海 · 电池 · 电网', icon: 'assets/icons/topic_ev.png', color: '#D97706', aliases: ['新能源', '新能源与智造'] },
    { key: '全球宏观', name: '全球宏观', sub: '央行 · 利率 · 外资', icon: 'assets/icons/topic_finance.png', color: '#0284C7', aliases: ['全球宏观', '宏观与金融市场'] },
    { key: '生物医药', name: '生物医药', sub: '创新药 · 出海 · 器械', icon: 'assets/icons/topic_bio.png', color: '#E11D48', aliases: ['生物医药', '生物医药与科研'] },
    { key: '消费与出海', name: '消费与出海', sub: '动销 · 渠道 · 跨境', icon: 'assets/icons/topic_global.png', color: '#7C3AED', aliases: ['消费与出海', '商业消费与出海', '商业消费'] }
  ];

  const DEFAULT_SELECTED = ['AI 算力', '半导体', '新能源', '全球宏观'];
  const DEFAULT_WEIGHTS = {
    'AI 算力': 5,
    '半导体': 4,
    '新能源': 3,
    '全球宏观': 3,
    '生物医药': 2,
    '消费与出海': 2
  };

  const normalizeTopicKey = (raw) => {
    const clean = String(raw || '').trim();
    const found = PREF_SECTORS.find((s) => s.key === clean || s.aliases.includes(clean));
    return found ? found.key : null;
  };

  const stUser = getState().user || {};
  const mappedInitial = (Array.isArray(stUser.topics) ? stUser.topics : [])
    .map(normalizeTopicKey)
    .filter(Boolean);
  let selectedSet = new Set(mappedInitial.length ? mappedInitial : DEFAULT_SELECTED);
  let weights = { ...DEFAULT_WEIGHTS, ...(stUser.industryWeights || {}) };
  let flags = {
    verifiedFirst: stUser.prefFlags?.verifiedFirst !== false,
    muteUnfollowedAlerts: Boolean(stUser.prefFlags?.muteUnfollowedAlerts)
  };
  let isDirty = false;

  const countBadgeEl = root.querySelector('#ipCountBadge');
  const allocBarEl = root.querySelector('#ipAllocBar');
  const allocLegendEl = root.querySelector('#ipAllocLegend');
  const gridEl = root.querySelector('#ipGrid');
  const weightListEl = root.querySelector('#ipWeightList');
  const flagVerBtn = root.querySelector('#ipFlagVerified');
  const flagMuteBtn = root.querySelector('#ipFlagMute');
  const dirtyHintEl = root.querySelector('#ipDirtyHint');
  const saveBtnEl = root.querySelector('#ipSaveBtn');

  const syncFlagsUi = () => {
    if (flagVerBtn) {
      flagVerBtn.classList.toggle('is-on', flags.verifiedFirst);
      flagVerBtn.setAttribute('aria-checked', String(flags.verifiedFirst));
    }
    if (flagMuteBtn) {
      flagMuteBtn.classList.toggle('is-on', flags.muteUnfollowedAlerts);
      flagMuteBtn.setAttribute('aria-checked', String(flags.muteUnfollowedAlerts));
    }
  };

  const syncFooterUi = () => {
    if (dirtyHintEl) {
      dirtyHintEl.textContent = isDirty ? '配比已微调，点击右侧立即生效' : `当前共 ${selectedSet.size} 个赛道参与首页推荐`;
    }
    if (saveBtnEl) {
      saveBtnEl.classList.toggle('is-dirty', isDirty);
    }
  };

  const renderAllocation = () => {
    const activeList = PREF_SECTORS.filter((s) => selectedSet.has(s.key));
    const totalW = Math.max(
      1,
      activeList.reduce((acc, s) => acc + Math.max(1, Number(weights[s.key] || 3)), 0)
    );
    if (countBadgeEl) countBadgeEl.textContent = `已选 ${activeList.length} / ${PREF_SECTORS.length}`;
    if (allocBarEl) {
      allocBarEl.innerHTML = activeList
        .map((s) => {
          const w = Math.max(1, Number(weights[s.key] || 3));
          const pct = (w / totalW) * 100;
          return `<div class="ip-alloc-seg" style="width:${pct.toFixed(1)}%;background:${s.color};" title="${escapeHtml(s.name)}"></div>`;
        })
        .join('');
    }
    if (allocLegendEl) {
      allocLegendEl.innerHTML = activeList
        .map((s) => {
          const w = Math.max(1, Number(weights[s.key] || 3));
          const pct = Math.round((w / totalW) * 100);
          return `<span class="ip-leg-item"><span class="ip-leg-dot" style="background:${s.color};"></span>${escapeHtml(s.name)} ${pct}%</span>`;
        })
        .join('');
    }
  };

  const renderGrid = () => {
    if (!gridEl) return;
    gridEl.innerHTML = PREF_SECTORS.map((s) => {
      const sel = selectedSet.has(s.key);
      return `
        <button type="button" class="ip-sector-card ${sel ? 'is-selected' : ''}" data-ip-sector="${escapeHtml(s.key)}">
          <div class="ip-sector-ico"><img src="${escapeHtml(s.icon)}" alt="${escapeHtml(s.name)}" /></div>
          <div class="ip-sector-meta">
            <div class="ip-sector-name">${escapeHtml(s.name)}</div>
            <div class="ip-sector-sub">${escapeHtml(s.sub)}</div>
          </div>
          <span class="ip-check-badge">${sel ? '✓' : ''}</span>
        </button>`;
    }).join('');

    gridEl.querySelectorAll('[data-ip-sector]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-ip-sector');
        if (!key) return;
        if (selectedSet.has(key)) {
          if (selectedSet.size <= 1) {
            ctx.toast('请至少保留 1 个关注赛道');
            return;
          }
          selectedSet.delete(key);
        } else {
          selectedSet.add(key);
        }
        isDirty = true;
        renderAll();
      });
    });
  };

  const renderWeights = () => {
    if (!weightListEl) return;
    const activeList = PREF_SECTORS.filter((s) => selectedSet.has(s.key));
    const totalW = Math.max(
      1,
      activeList.reduce((acc, s) => acc + Math.max(1, Number(weights[s.key] || 3)), 0)
    );
    weightListEl.innerHTML = activeList
      .map((s) => {
        const w = Math.min(5, Math.max(1, Number(weights[s.key] || 3)));
        const pct = Math.round((w / totalW) * 100);
        const tierLabel = w >= 4 ? '重点推送' : w === 3 ? '常规占比' : '精简关注';
        return `
          <div class="ip-weight-row" data-ip-wrow="${escapeHtml(s.key)}">
            <div class="ip-weight-top">
              <span class="ip-weight-name"><span class="ip-leg-dot" style="background:${s.color};"></span>${escapeHtml(s.name)}</span>
              <span class="ip-weight-right">
                <span class="ip-pct-txt">${pct}%</span>
                <span class="ip-tier-pill ${w >= 4 ? 'is-high' : ''}">${tierLabel}</span>
              </span>
            </div>
            <input type="range" class="ip-range" min="1" max="5" step="1" value="${w}" data-ip-range="${escapeHtml(s.key)}" />
          </div>`;
      })
      .join('');

    weightListEl.querySelectorAll('[data-ip-range]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const key = slider.getAttribute('data-ip-range');
        if (!key) return;
        weights[key] = Number(slider.value || 3);
        isDirty = true;
        renderAllocation();
        syncFooterUi();
        const curActive = PREF_SECTORS.filter((x) => selectedSet.has(x.key));
        const curTotal = Math.max(1, curActive.reduce((acc, x) => acc + Math.max(1, Number(weights[x.key] || 3)), 0));
        curActive.forEach((sec) => {
          const row = weightListEl.querySelector(`[data-ip-wrow="${sec.key}"]`);
          if (!row) return;
          const v = Math.min(5, Math.max(1, Number(weights[sec.key] || 3)));
          const pct = Math.round((v / curTotal) * 100);
          const pctEl = row.querySelector('.ip-pct-txt');
          const tierEl = row.querySelector('.ip-tier-pill');
          if (pctEl) pctEl.textContent = `${pct}%`;
          if (tierEl) {
            tierEl.textContent = v >= 4 ? '重点推送' : v === 3 ? '常规占比' : '精简关注';
            tierEl.classList.toggle('is-high', v >= 4);
          }
        });
      });
    });
  };

  const renderAll = () => {
    renderAllocation();
    renderGrid();
    renderWeights();
    syncFlagsUi();
    syncFooterUi();
  };

  flagVerBtn?.addEventListener('click', () => {
    flags.verifiedFirst = !flags.verifiedFirst;
    isDirty = true;
    syncFlagsUi();
    syncFooterUi();
  });

  flagMuteBtn?.addEventListener('click', () => {
    flags.muteUnfollowedAlerts = !flags.muteUnfollowedAlerts;
    isDirty = true;
    syncFlagsUi();
    syncFooterUi();
  });

  root.querySelector('#ipResetBtn')?.addEventListener('click', () => {
    selectedSet = new Set(DEFAULT_SELECTED);
    weights = { ...DEFAULT_WEIGHTS };
    flags = { verifiedFirst: true, muteUnfollowedAlerts: false };
    isDirty = true;
    renderAll();
    ctx.toast('已恢复默认推荐配比，请点击保存');
  });

  saveBtnEl?.addEventListener('click', () => {
    const orderedTopics = PREF_SECTORS.filter((s) => selectedSet.has(s.key)).map((s) => s.key);
    const res = saveIndustryPrefs({
      topics: orderedTopics,
      industryWeights: weights,
      prefFlags: flags
    });
    if (!res.ok) {
      ctx.toast(res.message);
      return;
    }
    isDirty = false;
    syncFooterUi();
    ctx.toast('行业偏好已保存并同步到信息流');
  });

  renderAll();
}

function bindSearchCampaign(root, ctx) {
  root.querySelector('#scBackBtn')?.addEventListener('click', () => ctx.goBack());

  const claimBtn = root.querySelector('#scClaimBtn');
  const balanceHint = root.querySelector('#scBalanceHint');
  const featuredEl = root.querySelector('#scFeaturedList');

  const syncCampaignUi = () => {
    const u = getState().user || {};
    const claimed = Boolean(u.campaignClaimed);
    if (claimBtn) {
      claimBtn.textContent = claimed ? '已领取 ✓' : '一键领取';
      claimBtn.classList.toggle('is-claimed', claimed);
    }
    if (balanceHint) {
      balanceHint.textContent = `${u.credits ?? 6} 份`;
    }
  };

  claimBtn?.addEventListener('click', () => {
    const res = claimSearchCampaignReward();
    ctx.toast(res.message);
    syncCampaignUi();
  });

  root.querySelectorAll('[data-sc-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-sc-go');
      if (target === 'morning') ctx.navigate('morning-brief', { focus: 'player' });
      else if (target === 'vane') ctx.navigate('vane-history');
      else if (target === 'topics') ctx.navigate('topic-hub');
    });
  });

  if (featuredEl) {
    const ids = ['intel-pboc-liquidity', 'intel-nvda-next'];
    const reports = ids.map((id) => getReportById(id)).filter(Boolean);
    const list = reports.length ? reports : (getState().intelItems || []).slice(0, 2);
    featuredEl.innerHTML = list
      .map(
        (r) => `
        <button type="button" class="sc-feat-card" data-sc-report="${escapeHtml(r.id)}">
          <img class="sc-feat-thumb" src="${escapeHtml(r.thumb || 'assets/extracted/img_eeadb9f6b4e0.jpg')}" alt="${escapeHtml(r.title)}" />
          <div class="sc-feat-info">
            <div class="sc-feat-title">${escapeHtml(r.title)}</div>
            <div class="sc-feat-meta">${escapeHtml(r.source || '咕哒智库')} · ${escapeHtml(r.timeLabel || '今日更新')}</div>
          </div>
        </button>`
      )
      .join('');

    featuredEl.querySelectorAll('[data-sc-report]').forEach((card) => {
      card.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: card.getAttribute('data-sc-report') });
      });
    });
  }

  syncCampaignUi();
}

function bindTrendBoard(root, ctx) {
  root.querySelector('#tbBackBtn')?.addEventListener('click', () => ctx.goBack());

  const HOT_ITEMS = [
    { rank: 1, title: '央行最新流动性工具落地解读', desc: '十余家券商固收团队深度拆解', heat: '612w', pct: 98, badge: '爆', thumb: 'assets/extracted/img_bf8fd8bd73b2.jpg', reportId: 'intel-pboc-liquidity' },
    { rank: 2, title: '欧洲新能源车关税新政落地', desc: '头部车企本地化建厂进度追踪', heat: '538w', pct: 88, badge: '专题', thumb: 'assets/extracted/img_199a2b3fe678.jpg', reportId: 'intel-eu-ev' },
    { rank: 3, title: '三季度消费龙头渠道库存调研', desc: '白酒与家电终端动销一手数据', heat: '476w', pct: 79, badge: '热', thumb: 'assets/extracted/img_4ea18a7dacb3.jpg', reportId: 'intel-foreign-flow' },
    { rank: 4, title: '商业航天低轨卫星组网提速', tag: '硬科技', heat: '420w', kw: '商业航天' },
    { rank: 5, title: '创新药海外授权首付款创新高', tag: '生物医药', heat: '387w', kw: '创新药' },
    { rank: 6, title: '人形机器人灵巧手降本方案', tag: '具身智能', heat: '295w', kw: '机器人' },
    { rank: 7, title: '国内电网特高压招标规模超预期', tag: '新基建', heat: '218w', kw: '特高压' },
    { rank: 8, title: '东南亚跨境电商税改正式实施', tag: '新', tagHot: true, heat: '164w', kw: '跨境电商' },
    { rank: 9, title: 'CoWoS-L 封装产能排期更新', tag: '半导体', heat: '129w', reportId: 'intel-cowos-hbm' },
    { rank: 10, title: '北美云厂液冷招标指引上修', tag: 'AI 算力', heat: '98w', reportId: 'intel-nvda-next' }
  ];

  const IND_ITEMS = [
    { rank: 1, sector: 'AI 算力', title: '北美云厂液冷机柜招标提速', desc: 'GB300 单卡功耗突破带动液冷翻倍', heat: '584w', pct: 96, badge: '↗', thumb: 'assets/extracted/img_eeadb9f6b4e0.jpg', reportId: 'intel-nvda-next' },
    { rank: 2, sector: '半导体', title: '台积电 CoWoS 先进封装追踪', desc: 'HBM4 堆叠良率与设备交付周期', heat: '510w', pct: 86, badge: '赛道', thumb: 'assets/media/chip-photo.jpg', reportId: 'intel-cowos-hbm' },
    { rank: 3, sector: '宏观消费', title: '外资基金加仓特高压红利龙头', desc: '电网出海订单能见度延至 2027', heat: '442w', pct: 76, badge: '热', thumb: 'assets/extracted/img_d4c2b9735901.jpg', reportId: 'intel-foreign-flow' },
    { rank: 4, sector: '新能源', title: '特高压设备出海订单排期', tag: '新能源', heat: '368w', kw: '特高压设备出海' },
    { rank: 5, sector: '宏观消费', title: '银发经济消费趋势与商超动销', tag: '消费', heat: '294w', kw: '银发经济消费趋势' },
    { rank: 6, sector: '宏观消费', title: '2027 宏观利率与流动性展望', tag: '宏观', heat: '238w', reportId: 'intel-pboc-liquidity' },
    { rank: 7, sector: '新能源', title: '汽车智能化高阶智驾渗透率', tag: '新能源', heat: '156w', reportId: 'intel-eu-ev' },
    { rank: 8, sector: '宏观消费', title: '医疗器械集采出清与出海增量', tag: '新', heat: '112w', kw: '医疗器械集采出清' },
    { rank: 9, sector: 'AI 算力', title: '新一代多模态模型推理降本', tag: 'AI 算力', heat: '94w', reportId: 'intel-claude-next' },
    { rank: 10, sector: '半导体', title: 'HBM4 混合键合设备交付周期', tag: '半导体', heat: '86w', kw: 'HBM4' }
  ];

  const SECTORS = ['全部', 'AI 算力', '半导体', '新能源', '宏观消费'];
  let activeTab = ctx.route.params.tab === 'industry' ? 'industry' : 'hot';
  let activeSector = '全部';

  const segBtns = root.querySelectorAll('[data-tb-tab]');
  const liveTxtEl = root.querySelector('#tbLiveTxt');
  const sectorFilterEl = root.querySelector('#tbSectorFilter');
  const top3El = root.querySelector('#tbTop3');
  const restEl = root.querySelector('#tbRestList');

  const navigateItem = (item) => {
    if (item.reportId) {
      ctx.navigate('report-detail', { id: item.reportId });
      return;
    }
    if (item.kw) {
      addSearchHistory(item.kw);
      ctx.navigate('search-results', { q: item.kw });
    }
  };

  const renderBoard = () => {
    root.setAttribute('data-tb-mode', activeTab);
    segBtns.forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-tb-tab') === activeTab);
    });
    if (liveTxtEl) {
      liveTxtEl.textContent = activeTab === 'industry' ? '六大重点赛道景气度排行 · 实时更新' : '全站综合热度追踪 · 刚刚更新';
    }

    if (sectorFilterEl) {
      if (activeTab === 'industry') {
        sectorFilterEl.style.display = 'flex';
        sectorFilterEl.innerHTML = SECTORS.map(
          (sec) => `<button type="button" class="tb-sec-pill ${activeSector === sec ? 'is-active' : ''}" data-tb-sec="${sec}">${sec}</button>`
        ).join('');
        sectorFilterEl.querySelectorAll('[data-tb-sec]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeSector = btn.getAttribute('data-tb-sec') || '全部';
            renderBoard();
          });
        });
      } else {
        sectorFilterEl.style.display = 'none';
      }
    }

    const sourceList = activeTab === 'industry' ? IND_ITEMS : HOT_ITEMS;
    const filtered =
      activeTab === 'industry' && activeSector !== '全部'
        ? sourceList.filter((it) => it.sector === activeSector)
        : sourceList;

    const topItems = filtered.slice(0, 3);
    const restItems = filtered.slice(3);

    if (top3El) {
      top3El.innerHTML = topItems
        .map((it, idx) => {
          const rankNo = idx + 1;
          const rankClass = activeTab === 'industry' ? `ind-${rankNo}` : `hot-${rankNo}`;
          const pct = it.pct || Math.max(48, 86 - idx * 14);
          const thumb = it.thumb || 'assets/extracted/img_eeadb9f6b4e0.jpg';
          return `
            <button type="button" class="tb-top-card" data-tb-idx="${idx}">
              <div class="tb-top-left">
                <div class="tb-top-head">
                  <span class="tb-rank-tag ${rankClass}">${it.rank}</span>
                  <span class="tb-top-title">${escapeHtml(it.title)}</span>
                </div>
                <div class="tb-top-desc">${escapeHtml(it.desc || (it.tag ? `${it.tag}热门追踪` : '多方信源交叉跟踪中'))}</div>
                <div class="tb-heat-row">
                  <div class="tb-heat-bar"><div class="tb-heat-fill" style="width:${pct}%"></div></div>
                  <span class="tb-heat-txt">${escapeHtml(it.heat)}热度</span>
                  ${it.badge || it.tag ? `<span class="tb-top-badge">${escapeHtml(it.badge || it.tag)}</span>` : ''}
                </div>
              </div>
              <img class="tb-top-thumb" src="${escapeHtml(thumb)}" alt="${escapeHtml(it.title)}" />
            </button>`;
        })
        .join('');

      top3El.querySelectorAll('[data-tb-idx]').forEach((card) => {
        card.addEventListener('click', () => {
          const idx = Number(card.getAttribute('data-tb-idx'));
          if (topItems[idx]) navigateItem(topItems[idx]);
        });
      });
    }

    if (restEl) {
      if (!restItems.length) {
        restEl.style.display = 'none';
      } else {
        restEl.style.display = 'block';
        restEl.innerHTML = restItems
          .map(
            (it, idx) => `
            <div class="tb-rest-row" data-tb-rest="${idx}">
              <div class="tb-rest-left">
                <span class="tb-rest-num">${it.rank}</span>
                <span class="tb-rest-title">${escapeHtml(it.title)}</span>
                ${it.tag ? `<span class="tb-rest-tag ${it.tagHot ? 'is-hot' : ''}">${escapeHtml(it.tag)}</span>` : ''}
              </div>
              <span class="tb-rest-right">${escapeHtml(it.heat)}</span>
            </div>`
          )
          .join('');

        restEl.querySelectorAll('[data-tb-rest]').forEach((row) => {
          row.addEventListener('click', () => {
            const idx = Number(row.getAttribute('data-tb-rest'));
            if (restItems[idx]) navigateItem(restItems[idx]);
          });
        });
      }
    }
  };

  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tb-tab') || 'hot';
      activeSector = '全部';
      renderBoard();
    });
  });

  root.querySelector('#tbRefreshBtn')?.addEventListener('click', () => {
    renderBoard();
    ctx.toast(`已刷新${activeTab === 'industry' ? '行业热榜' : '今日热搜'}实时热度`);
  });

  root.querySelector('#tbGoRadarBtn')?.addEventListener('click', () => {
    ctx.navigate('industry-radar');
  });

  renderBoard();
}

function openLegalAgreementSheet(ctx, docType = 'user') {
  const titles = {
    user: '咕哒情报《用户服务协议》',
    privacy: '咕哒情报《隐私保护政策》',
    vip: '《咕哒会员服务协议与自动续费说明》'
  };
  const bodies = {
    user: '欢迎使用「咕哒情报」。本版本为产品交互与体验演示版，平台提供的行业简报、风向标核验观点及研报摘要仅供信息研究参考，不构成任何投资建议。您的收藏、批注、订阅设置均安全存储在本地设备中。',
    privacy: '偏好、收藏、笔记和搜索记录保存在本机。在线检索会向相关信源发送检索词，AI 问答会向 Cloudflare 服务提交问题和筛选后的公开资料。请勿输入敏感信息。',
    vip: '咕哒 Pro 会员包含无限畅读原件、早八完整语音播报、AI 深度拆解与离线导出 4 大核心权益。当前演示版本中点击开通或兑换码均仅做本地状态演示，不会产生任何真实扣费。'
  };
  ctx.openSheet({
    title: titles[docType] || titles.user,
    bodyHtml: `
      <div class="guda-legal-body">${bodies[docType] || bodies.user}</div>
      <button type="button" class="guda-primary-btn" id="legalConfirmBtn">我已阅读并了解</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#legalConfirmBtn')?.addEventListener('click', () => ctx.closeSheet());
    }
  });
}

function openNotificationsSheet(ctx, onChanged) {
  const list = getState().notifications;
  ctx.openSheet({
    title: '早八消息与预警通知',
    headerActionHtml: '<button type="button" class="guda-pill-btn" id="markAllReadBtn">全部标为已读</button>',
    bodyHtml: `
      <div class="guda-noti-list">
        ${list
          .map(
            (n) => `
          <div class="guda-noti-item ${n.unread ? 'is-unread' : ''}" role="button" tabindex="0" data-noti-id="${escapeHtml(n.id)}">
            <div class="guda-noti-top">
              <span>${escapeHtml(n.title)}</span>
              ${n.unread ? '<span class="guda-noti-dot"></span>' : ''}
            </div>
            <div class="guda-noti-desc">${escapeHtml(n.desc)}</div>
            <div class="guda-noti-time" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span>${escapeHtml(n.time)}</span>
              ${n.query ? `<button type="button" class="guda-pill-btn" data-noti-query="${escapeHtml(n.query)}" style="padding:2px 8px;font-size:10.5px;">搜「${escapeHtml(n.query)}」</button>` : ''}
            </div>
          </div>`
          )
          .join('')}
      </div>`,
    onBind: (sheet) => {
      sheet.querySelector('#markAllReadBtn')?.addEventListener('click', () => {
        markAllNotificationsRead();
        sheet.querySelectorAll('.guda-noti-item').forEach((el) => el.classList.remove('is-unread'));
        sheet.querySelectorAll('.guda-noti-dot').forEach((el) => el.remove());
        onChanged?.();
        ctx.toast('已将全部通知标为已读');
      });
      sheet.querySelectorAll('[data-noti-query]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const card = btn.closest('.guda-noti-item');
          const nid = card?.getAttribute('data-noti-id');
          if (nid) markNotificationRead(nid);
          onChanged?.();
          const q = btn.getAttribute('data-noti-query') || '';
          ctx.closeSheet();
          if (q) {
            addSearchHistory(q);
            ctx.navigate('search-results', { q });
          }
        });
      });
      sheet.querySelectorAll('.guda-noti-item').forEach((item) => {
        const openItem = () => {
          const nid = item.getAttribute('data-noti-id');
          const target = getState().notifications.find((n) => n.id === nid);
          if (nid) markNotificationRead(nid);
          onChanged?.();
          ctx.closeSheet();
          if (target?.reportPayload && target.reportId) {
            registerLiveIntelItems([target.reportPayload]);
            ctx.navigate('report-detail', { id: target.reportId });
            return;
          }
          if (target?.reportId) {
            ctx.navigate('report-detail', { id: target.reportId });
            return;
          }
          if (target?.query) {
            addSearchHistory(target.query);
            ctx.navigate('search-results', { q: target.query });
            return;
          }
          ctx.navigate('reminder-settings');
        };
        item.addEventListener('click', openItem);
        item.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openItem();
          }
        });
      });
    }
  });
}

function openCreateFolderSheet(ctx) {
  ctx.openSheet({
    title: '新建专题收藏夹',
    bodyHtml: `
      <input class="guda-input" id="newFolderName" placeholder="专题名称，如：具身智能供应链" />
      <input class="guda-input" id="newFolderDesc" placeholder="一句话说明关注方向（选填）" />
      <button type="button" class="guda-primary-btn" id="confirmNewFolder">创建收藏夹</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#confirmNewFolder')?.addEventListener('click', () => {
        const name = sheet.querySelector('#newFolderName')?.value;
        const desc = sheet.querySelector('#newFolderDesc')?.value;
        const created = createFolder(name, desc);
        if (created) {
          ctx.closeSheet();
          ctx.toast(`已新建专题夹「${created.name}」`);
          ctx.navigate('folder-detail', { id: created.id });
        } else {
          ctx.toast('请输入专题夹名称');
        }
      });
    }
  });
}

function openHistorySheet(ctx) {
  const items = getState().intelItems.slice(0, 4);
  ctx.openSheet({
    title: '最近浏览历史',
    bodyHtml: `
      <div class="guda-noti-list">
        ${items
          .map(
            (i) => `
          <button type="button" class="guda-noti-item" data-report-id="${escapeHtml(i.id)}">
            <div class="guda-noti-top"><span>${escapeHtml(i.shortTitle || i.title)}</span></div>
            <div class="guda-noti-time">${escapeHtml(i.shortSource || i.source)} · ${escapeHtml(i.timeLabel)}</div>
          </button>`
          )
          .join('')}
      </div>`,
    onBind: (sheet) => {
      sheet.querySelectorAll('.guda-noti-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctx.closeSheet();
          ctx.navigate('report-detail', { id: btn.getAttribute('data-report-id') });
        });
      });
    }
  });
}

function openSettingsSheet(ctx) {
  ctx.openSheet({
    title: '通用设置与演示体验入口',
    bodyHtml: `
      <div class="guda-menu-grid">
        <button type="button" class="guda-menu-tile" data-go="onboarding-01">
          <strong>3 步新手引导</strong>
          <span>身份与关注赛道定制</span>
        </button>
        <button type="button" class="guda-menu-tile" data-go="login-welcome">
          <strong>登录欢迎页</strong>
          <span>体验完整登录流程</span>
        </button>
        <button type="button" class="guda-menu-tile" data-go="empty-topics">
          <strong>空关注引导页</strong>
          <span>查看缺省态视觉</span>
        </button>
        <button type="button" class="guda-menu-tile" data-go="empty-network">
          <strong>无网络缺省页</strong>
          <span>查看断网抢修态</span>
        </button>
      </div>
      <button type="button" class="guda-secondary-btn" id="resetDemoBtn">重置全部演示数据</button>`,
    onBind: (sheet) => {
      sheet.querySelectorAll('[data-go]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctx.closeSheet();
          ctx.navigate(btn.getAttribute('data-go'));
        });
      });
      sheet.querySelector('#resetDemoBtn')?.addEventListener('click', () => {
        resetDemoData();
        ctx.closeSheet();
        ctx.toast('已重置全部演示数据');
        ctx.navigate('home', {}, { replace: true });
      });
    }
  });
}

/* ------------------------------------------------------------------ */
/* 主调度入口                                                          */
/* ------------------------------------------------------------------ */

export function resolveEffectivePageId(route) {
  if (route.name === 'collections' && getFavoriteItems('全部').length === 0) {
    return 'empty-favorites';
  }
  return route.name;
}

export function bindPageInteractions(effectivePageId, rootEl, ctx) {
  rootEl.addEventListener('error', ({ target }) => {
    const cover = target.dataset?.storyCover;
    if (cover && target.getAttribute('src') !== cover) {
      target.alt = '配图';
      target.src = cover;
    }
  }, true);
  switch (effectivePageId) {
    case 'home':
      bindHome(rootEl, ctx);
      break;
    case 'search':
      bindSearchDiscover(rootEl, ctx);
      break;
    case 'collections':
      bindCollections(rootEl, ctx, false);
      break;
    case 'empty-favorites':
      bindCollections(rootEl, ctx, true);
      break;
    case 'profile':
      bindProfile(rootEl, ctx);
      break;
    case 'realname-auth':
      bindRealNameAuth(rootEl, ctx);
      break;
    case 'survey-feedback':
      bindSurveyFeedback(rootEl, ctx);
      break;
    case 'my-perks':
      bindMyPerks(rootEl, ctx);
      break;
    case 'my-notes':
      bindMyNotes(rootEl, ctx);
      break;
    case 'about-guda':
      bindAboutGuda(rootEl, ctx);
      break;
    case 'industry-radar':
      bindIndustryRadar(rootEl, ctx);
      break;
    case 'edit-profile':
      bindEditProfile(rootEl, ctx);
      break;
    case 'topic-hub':
      bindTopicHub(rootEl, ctx);
      break;
    case 'weekly-report':
      bindWeeklyReport(rootEl, ctx);
      break;
    case 'report-quota':
      bindReportQuota(rootEl, ctx);
      break;
    case 'industry-prefs':
      bindIndustryPrefs(rootEl, ctx);
      break;
    case 'search-campaign':
      bindSearchCampaign(rootEl, ctx);
      break;
    case 'trend-board':
      bindTrendBoard(rootEl, ctx);
      break;
    case 'search-input':
      bindSearchInput(rootEl, ctx);
      break;
    case 'search-results':
      bindSearchResults(rootEl, ctx, false);
      break;
    case 'empty-search':
      bindSearchResults(rootEl, ctx, true);
      break;
    case 'report-detail':
      bindReportDetail(rootEl, ctx);
      break;
    case 'morning-brief':
      bindMorningBrief(rootEl, ctx);
      break;
    case 'search-filter':
      bindSearchFilter(rootEl, ctx);
      break;
    case 'folder-detail':
      bindFolderDetail(rootEl, ctx);
      break;
    case 'vip-pro':
      bindVipPro(rootEl, ctx);
      break;
    case 'vane-verify':
      bindVaneVerify(rootEl, ctx);
      break;
    case 'vane-history':
      bindVaneHistory(rootEl, ctx);
      break;
    case 'vane-detail':
      bindVaneDetail(rootEl, ctx);
      break;
    case 'source-manage':
      bindSourceManage(rootEl, ctx);
      break;
    case 'reminder-settings':
      bindReminderSettings(rootEl, ctx);
      break;
    case 'splash':
      bindSplash(rootEl, ctx);
      break;
    case 'onboarding-01':
      bindOnboarding(rootEl, ctx, 1);
      break;
    case 'onboarding-02':
      bindOnboarding(rootEl, ctx, 2);
      break;
    case 'onboarding-03':
      bindOnboarding(rootEl, ctx, 3);
      break;
    case 'login-welcome':
      bindLogin(rootEl, ctx, 'welcome');
      break;
    case 'login-form':
      bindLogin(rootEl, ctx, 'form');
      break;
    case 'empty-topics':
      bindHeroHeaderShell(rootEl, ctx);
      rootEl.querySelector('.empty-cta-btn')?.addEventListener('click', () => ctx.navigate('onboarding-02'));
      break;
    case 'empty-network':
      rootEl.querySelector('.empty-cta-btn')?.addEventListener('click', () => {
        ctx.toast(navigator.onLine === false ? '当前离线，返回首页查看本地内容' : '正在重新加载首页');
        ctx.navigate('home');
      });
      break;
    default:
      break;
  }
}
