/**
 * 全页真实交互挂载中心：bindPageInteractions(effectivePageId, rootEl, ctx)
 * 为全部 25 个页面绑定真实状态同步、路由跳转、投票/收藏/筛选/开关/播放器/弹窗抽屉等交互，不留死按钮。
 */
import {
  getState,
  getVaneStats,
  voteVane,
  addVaneEvidence,
  getPastVanes,
  getPastVaneById,
  getReportById,
  filterHomeItems,
  toggleFavorite,
  clearAllFavorites,
  getFavoriteItems,
  toggleLikeReport,
  addReportNote,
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
  completeAnalystVerify,
  redeemCouponDemo,
  addCustomSource,
  updateReminders,
  resetDemoData
} from '../data/gudaStore.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function renderHomeNewsItemHtml(item) {
  const dots = (item.sourceDots || [])
    .slice(0, 3)
    .map((src) => `<img class="src-dot-img" src="${escapeHtml(src)}" alt="源" />`)
    .join('');
  return `
    <article class="news-item" data-report-id="${escapeHtml(item.id)}">
      <div class="news-thumb-wrap">
        <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.shortTitle || item.title)}" />
        <span class="thumb-tag-top">${escapeHtml(item.badgeTop)}</span>
        <span class="thumb-tag-bottom">${escapeHtml(item.badgeBottom)}</span>
      </div>
      <div class="news-body">
        <div>
          <div class="news-title">${escapeHtml(item.shortTitle || item.title)}</div>
          <span class="news-rank-tag">${escapeHtml(item.rankTag)}</span>
        </div>
        <div class="news-footer">
          <div class="source-group">
            <div class="source-dots">${dots}</div>
            <span>${item.sourceCount} 个信源 · ${escapeHtml(item.timeLabel)}</span>
          </div>
          <span class="read-btn">细读原文</span>
        </div>
      </div>
    </article>`;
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
        <img class="card-thumb-img" src="${escapeHtml(item.thumb)}" alt="" />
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

  root.querySelector('.v9-btn-white')?.addEventListener('click', () => ctx.navigate('morning-brief'));

  const kkRoutes = [
    ['morning-brief', {}],
    ['folder-detail', { id: 'ai-chip' }],
    ['vane-verify', {}],
    ['search', {}]
  ];
  root.querySelectorAll('.kingkong-item').forEach((item, idx) => {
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

  // 今日简报 / 一手信源库 双 Tab + 分类胶囊过滤
  const stage = root.querySelector('#v17DualTabs');
  const newsList = root.querySelector('.news-list');
  const modBody = root.querySelector('.v10-mod-body');
  let sourceLinkBar = null;

  const renderNewsFeed = () => {
    const curState = getState();
    const items = filterHomeItems(curState.homeCategory, curState.homeTab);
    if (!newsList) return;
    if (!items.length) {
      newsList.innerHTML = `<div style="padding:20px 10px;text-align:center;color:#7C8782;font-size:12.5px;">该分类下暂无更多快讯，点击「全部」查看全部内容</div>`;
    } else {
      newsList.innerHTML = items.map(renderHomeNewsItemHtml).join('');
      newsList.querySelectorAll('.news-item').forEach((card) => {
        card.addEventListener('click', () => {
          ctx.navigate('report-detail', { id: card.dataset.reportId });
        });
      });
    }

    if (modBody) {
      if (!sourceLinkBar) {
        sourceLinkBar = document.createElement('div');
        sourceLinkBar.style.cssText = 'display:none;margin-top:10px;padding:9px 12px;border-radius:12px;background:#ECFDF5;color:#059669;font-size:12px;font-weight:700;align-items:center;justify-content:space-between;cursor:pointer;';
        sourceLinkBar.innerHTML = '<span>已按一手财报与机构原件筛选</span><span>管理全部订阅信源 ›</span>';
        sourceLinkBar.addEventListener('click', () => ctx.navigate('source-manage'));
        modBody.appendChild(sourceLinkBar);
      }
      sourceLinkBar.style.display = curState.homeTab === 'right' ? 'flex' : 'none';
    }
  };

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

  root.querySelector('.banner-slot')?.addEventListener('click', () => ctx.navigate('morning-brief'));

  const rankMap = ['intel-pboc-liquidity', 'intel-eu-ev', 'intel-foreign-flow', 'intel-nvda-next', 'intel-claude-next'];
  root.querySelectorAll('.top-rank-item, .plain-rank-item').forEach((row, idx) => {
    row.addEventListener('click', () => {
      ctx.navigate('report-detail', { id: rankMap[idx % rankMap.length] });
    });
  });

  root.querySelector('.board-more, .board-card-top .more-link')?.addEventListener('click', () => {
    ctx.navigate('search-results', { q: '今日热搜' });
  });

  root.querySelector('.board-card-green .board-card-top')?.addEventListener('click', () => {
    ctx.navigate('search-results', { q: '行业热榜' });
  });

  root.querySelectorAll('.board-card-green .peek-line').forEach((line) => {
    line.addEventListener('click', () => {
      const kw = line.textContent.trim();
      addSearchHistory(kw);
      ctx.navigate('search-results', { q: kw });
    });
  });

  const miniCards = root.querySelectorAll('.mini-feature-card');
  miniCards[0]?.addEventListener('click', () => ctx.navigate('vip-pro'));
  miniCards[1]?.addEventListener('click', () => ctx.navigate('source-manage'));
}

function bindSearchInput(root, ctx) {
  root.querySelector('.back-btn')?.addEventListener('click', () => ctx.goBack());

  let activeMode = ctx.route.params.mode === 'ai' ? 'ai' : 'all';
  const modeTabs = root.querySelectorAll('.mode-tab');
  const input = root.querySelector('#searchInput');

  const syncModeUi = () => {
    modeTabs.forEach((t, idx) => t.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0)));
    if (input) {
      input.placeholder = activeMode === 'ai' ? '输入研究问题，AI 跨库综述回答...' : '猜你想搜：英伟达算力芯片';
    }
  };
  syncModeUi();

  modeTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      activeMode = idx === 1 ? 'ai' : 'all';
      syncModeUi();
    });
  });

  const goSearch = (q) => {
    const query = String(q || '').trim() || 'AI 算力';
    addSearchHistory(query);
    ctx.navigate('search-results', { q: query, mode: activeMode === 'ai' ? 'ai' : undefined });
  };

  const suggestList = root.querySelector('#suggestList');
  const feedbackWrap = suggestList?.querySelector('.feedback-wrap');
  const defaultSuggests = [
    'AI算力 芯片最新功耗对比',
    'AI算力 租赁价格走势分析',
    'AI算力 龙头股财报解读',
    'AI算力 数据中心建设进度',
    'AI算力 国产替代核心厂商',
    'AI算力 液冷散热技术方案',
    'AI算力 2026资本开支预测',
    'AI算力 光模块需求爆发',
    'AI算力 服务器供应链名单',
    'AI算力 电力能源配套缺口',
    'AI算力 头部云厂采购清单',
    'AI算力 一手研报深度汇总'
  ];

  const renderSuggests = (keyword) => {
    if (!suggestList) return;
    const q = String(keyword || '').trim();
    const intelCandidates = getState().intelItems.map((i) => i.shortTitle || i.title);
    const pool = [...new Set([...defaultSuggests, ...intelCandidates])];
    const matched = q
      ? pool.filter((s) => s.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
      : defaultSuggests;
    const rows = matched.length ? matched : [`${q} 一手研报汇总`, `${q} 供应链纪要核验`];

    const iconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9AA3AE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`;
    const arrowSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#B0B8C1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="17" x2="7" y2="7"/><polyline points="7 16 7 7 16 7"/></svg>`;

    const itemsHtml = rows
      .map((text) => {
        const hlToken = q || 'AI算力';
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

  renderSuggests('');

  if (input) {
    input.focus();
    input.addEventListener('input', () => renderSuggests(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        goSearch(input.value);
      }
    });
  }

  root.querySelector('.search-submit-btn')?.addEventListener('click', () => {
    goSearch(input ? input.value : 'AI 算力');
  });

  root.querySelector('.scan-btn')?.addEventListener('click', () => {
    openScanMockSheet(ctx, {
      onRecognized: (_id, label) => {
        if (input) {
          input.value = label;
          renderSuggests(label);
        }
        goSearch(label);
      }
    });
  });

  root.querySelector('.feedback-btn')?.addEventListener('click', () => openFeedbackSheet(ctx));
}

function bindSearchResults(root, ctx, isEmptyMode = false) {
  const query = String(ctx.route.params.q || getState().lastSearchQuery || 'AI 算力').trim();
  let activeMode = ctx.route.params.mode === 'ai' ? 'ai' : 'all';
  const input = root.querySelector('#searchInput');
  const clearBtn = root.querySelector('.search-clear-btn');
  const barRow = root.querySelector('.search-bar-row');

  if (barRow && !barRow.querySelector('.sr-back-btn')) {
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'sr-back-btn';
    backBtn.setAttribute('aria-label', '返回上一页');
    backBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
    backBtn.addEventListener('click', () => ctx.goBack());
    barRow.prepend(backBtn);
  }

  const navigateWithQuery = (nextQ) => {
    const clean = String(nextQ || '').trim() || 'AI 算力';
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
      if (input) {
        input.value = '';
        input.style.width = '140px';
        input.focus();
      }
      clearBtn.style.display = 'none';
    });
  }

  root.querySelector('.search-btn')?.addEventListener('click', () => {
    navigateWithQuery(input ? input.value : query);
  });

  root.querySelector('.filter-icons, .filter-funnel-wrap')?.addEventListener('click', () => {
    ctx.navigate('search-filter', { q: query });
  });

  root.querySelectorAll('.sub-pill').forEach((el) => {
    const label = el.textContent.trim();
    el.classList.toggle('active', label === query || (label === '全部' && !['AI 算力', '半导体', '光模块', '云厂开支', '液冷芯片'].includes(query)));
    el.addEventListener('click', () => {
      root.querySelectorAll('.sub-pill').forEach((t) => t.classList.remove('active'));
      el.classList.add('active');
      navigateWithQuery(label === '全部' ? 'AI 算力' : label);
    });
  });

  if (isEmptyMode) {
    root.querySelectorAll('.mode-tab').forEach((el, idx) => {
      el.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0));
      el.addEventListener('click', () => {
        activeMode = idx === 1 ? 'ai' : 'all';
        root.querySelectorAll('.mode-tab').forEach((t, ti) => t.classList.toggle('active', ti === idx));
      });
    });
    root.querySelector('.empty-cta-dark, .empty-cta-btn')?.addEventListener('click', () => {
      addCustomSource(`${query} 专题追踪`);
      ctx.toast(`已新建「${query}」主题追踪，将为您持续监测`);
      ctx.navigate('source-manage');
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

  // AI 问情报 DeepSearch 综合答复面板
  const syncDeepSearchPanel = () => {
    if (!feedFlow) return;
    const existing = feedFlow.querySelector('.deepsearch-panel');
    if (activeMode !== 'ai') {
      existing?.remove();
      return;
    }
    if (existing) return;
    const top = matchedItems.slice(0, 3);
    const panel = document.createElement('section');
    panel.className = 'deepsearch-panel';
    panel.innerHTML = `
      <div class="deepsearch-head">
        <span class="deepsearch-title">AI 问情报 · 「${escapeHtml(query)}」跨库综述</span>
        <span class="deepsearch-badge">DeepSearch 已引用 ${top.length} 份原件</span>
      </div>
      <div class="deepsearch-points">
        ${top
          .map(
            (it, idx) =>
              `<div><strong>${idx + 1}. ${escapeHtml(it.tagLabel || it.category)}：</strong>${escapeHtml(
                (it.bullets && it.bullets[0]) || it.summary
              )}</div>`
          )
          .join('')}
      </div>
      <div class="deepsearch-cite-row">
        ${top
          .map(
            (it) =>
              `<button type="button" class="deepsearch-cite" data-report-id="${escapeHtml(it.id)}">引文：${escapeHtml(
                it.shortSource || it.source
              )} ›</button>`
          )
          .join('')}
      </div>`;
    panel.querySelectorAll('.deepsearch-cite').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: btn.getAttribute('data-report-id') });
      });
    });
    feedFlow.prepend(panel);
  };

  root.querySelectorAll('.mode-tab').forEach((el, idx) => {
    el.classList.toggle('active', idx === (activeMode === 'ai' ? 1 : 0));
    el.addEventListener('click', () => {
      activeMode = idx === 1 ? 'ai' : 'all';
      root.querySelectorAll('.mode-tab').forEach((t, ti) => t.classList.toggle('active', ti === idx));
      syncDeepSearchPanel();
    });
  });
  syncDeepSearchPanel();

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

  root.querySelectorAll('.primary-tab').forEach((el) => {
    el.addEventListener('click', () => {
      root.querySelectorAll('.primary-tab').forEach((t) => t.classList.remove('active'));
      el.classList.add('active');
      const tabLabel = el.textContent.trim();
      showVaneTabCard(tabLabel === '风向');
      if (tabLabel === '综合') {
        if (rankCard) rankCard.style.display = '';
        if (dualGrid) dualGrid.style.display = '';
        if (sourceCard) sourceCard.style.display = '';
        if (topicCard) topicCard.style.display = '';
        renderRankList(matchedItems);
      } else if (tabLabel === '早八简报') {
        if (rankCard) rankCard.style.display = '';
        if (dualGrid) dualGrid.style.display = '';
        if (sourceCard) sourceCard.style.display = 'none';
        if (topicCard) topicCard.style.display = 'none';
        renderRankList(matchedItems.filter((i) => i.isBrief));
      } else if (tabLabel === '研报') {
        if (rankCard) rankCard.style.display = '';
        if (dualGrid) dualGrid.style.display = 'none';
        if (sourceCard) sourceCard.style.display = 'none';
        if (topicCard) topicCard.style.display = '';
        renderRankList(matchedItems);
      } else if (tabLabel === '信源') {
        if (rankCard) rankCard.style.display = 'none';
        if (dualGrid) dualGrid.style.display = 'none';
        if (sourceCard) sourceCard.style.display = '';
        if (topicCard) topicCard.style.display = 'none';
      } else if (tabLabel === '风向') {
        if (rankCard) rankCard.style.display = 'none';
        if (dualGrid) dualGrid.style.display = 'none';
        if (sourceCard) sourceCard.style.display = 'none';
        if (topicCard) topicCard.style.display = 'none';
      } else if (tabLabel === '专题') {
        if (rankCard) rankCard.style.display = 'none';
        if (dualGrid) dualGrid.style.display = '';
        if (sourceCard) sourceCard.style.display = 'none';
        if (topicCard) topicCard.style.display = '';
      }
    });
  });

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
  const sortModes = [
    { key: 'time', label: '按收藏时间 ▾' },
    { key: 'sources', label: '按信源最多 ▴' },
    { key: 'likes', label: '按热度优先 ▴' }
  ];
  let sortIdx = 0;

  const tabs = root.querySelectorAll('.col-tab');
  tabs.forEach((tab) => {
    const label = tab.textContent.replace(/\s*\d+$/, '').trim();
    if (counts[label] !== undefined) {
      tab.textContent = `${label} ${counts[label]}`;
    }
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = label;
      if (!isEmptyMode) renderFavCards();
    });
  });

  root.querySelector('.search-capsule')?.addEventListener('click', () => ctx.navigate('search-input'));
  root.querySelector('.col-filter-btn')?.addEventListener('click', () => ctx.navigate('search-filter'));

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

  const folderIds = ['ai-chip', 'ev-overseas', 'macro-finance'];
  root.querySelectorAll('.folder-card').forEach((card, idx) => {
    card.addEventListener('click', () => {
      const f = st.folders[idx];
      ctx.navigate('folder-detail', { id: (f && f.id) || folderIds[idx] || 'ai-chip' });
    });
  });
  root.querySelector('.sec-more')?.addEventListener('click', () => ctx.navigate('folder-detail', { id: 'ai-chip' }));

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
  const renderFavCards = () => {
    if (!cardsList) return;
    let items = [...getFavoriteItems(activeFilter)];
    if (verifiedOnly) items = items.filter((i) => i.verified);

    const sortKey = sortModes[sortIdx].key;
    if (sortKey === 'sources') {
      items.sort((a, b) => (b.sourceCount || 0) - (a.sourceCount || 0));
    } else if (sortKey === 'likes') {
      items.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }

    if (!items.length) {
      cardsList.innerHTML = `<div style="padding:24px 12px;text-align:center;color:#7C8782;font-size:12.5px;">该筛选条件下暂无收藏内容</div>`;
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
  if (nameEl) nameEl.textContent = st.user.name;
  if (lvlEl) {
    lvlEl.textContent = st.user.isPro ? 'PRO' : st.user.level;
    if (st.user.isPro) {
      lvlEl.style.background = 'linear-gradient(135deg,#FFA370,#F36C4F)';
      lvlEl.style.color = '#FFFFFF';
    }
  }
  if (uidEl) uidEl.textContent = `UID: ${st.user.uid}`;

  // 头部用户资料卡点击编辑
  root.querySelector('.user-left')?.addEventListener('click', () => {
    openProfileEditSheet(ctx, () => ctx.rerender());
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

  root.querySelector('.notice-bar')?.addEventListener('click', () => ctx.navigate('morning-brief'));

  // 金刚位 5 项
  const kkItems = root.querySelectorAll('.kk-item');
  kkItems[0]?.addEventListener('click', () => openHistorySheet(ctx));
  kkItems[1]?.addEventListener('click', () => ctx.navigate('vane-verify'));
  kkItems[2]?.addEventListener('click', () => ctx.navigate('source-manage'));
  kkItems[3]?.addEventListener('click', () => ctx.navigate('reminder-settings'));
  kkItems[4]?.addEventListener('click', () => openSettingsSheet(ctx));

  // 右上角 扫码 & 设置
  const topBtns = root.querySelectorAll('.icon-btn');
  topBtns[0]?.addEventListener('click', () => {
    openScanMockSheet(ctx, {
      onRecognized: (id) => ctx.navigate('report-detail', { id })
    });
  });
  topBtns[1]?.addEventListener('click', () => openSettingsSheet(ctx));

  // 横幅条（[0] 风向标兑换，[1] 认证福利）
  const subStrips = root.querySelectorAll('.sub-strip');
  subStrips[0]?.addEventListener('click', () => ctx.navigate('vane-verify'));
  subStrips[1]?.addEventListener('click', () => openAnalystVerifySheet(ctx, () => ctx.rerender()));

  // 我的福利 4 格动态数字 + 更多福利
  const subs = root.querySelectorAll('.welfare-card .wf-sub');
  if (subs[0]) subs[0].textContent = `连续${st.user.streakDays}天`;
  if (subs[1]) subs[1].textContent = st.user.isPro ? '无限畅读' : `本月余${st.user.credits}份`;
  root.querySelector('.sec-more')?.addEventListener('click', () => openWelfareSummarySheet(ctx));

  const welfareCards = root.querySelectorAll('.welfare-card');
  welfareCards[0]?.addEventListener('click', () => ctx.navigate('morning-brief'));
  welfareCards[1]?.addEventListener('click', () => ctx.navigate('vip-pro'));
  welfareCards[2]?.addEventListener('click', () => ctx.navigate('vane-verify'));
  welfareCards[3]?.addEventListener('click', () => ctx.navigate('folder-detail', { id: 'ai-chip' }));

  // 实名认证 & 更多功能 5 格
  const verifyBtn = root.querySelector('.more-b-btn');
  if (verifyBtn) {
    if (st.user.verifiedAnalyst) {
      verifyBtn.classList.add('is-verified');
      verifyBtn.textContent = '✓ 已认证';
    }
    verifyBtn.addEventListener('click', () => openAnalystVerifySheet(ctx, () => ctx.rerender()));
  }
  const moreItems = root.querySelectorAll('.more-item');
  moreItems[0]?.addEventListener('click', () => openNotesOverviewSheet(ctx));
  moreItems[1]?.addEventListener('click', () => openPerksCardSheet(ctx));
  moreItems[2]?.addEventListener('click', () => ctx.navigate('onboarding-02'));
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
  menuRows[3]?.addEventListener('click', () => openAboutGudaSheet(ctx));

  root.querySelector('.feedback-banner')?.addEventListener('click', () => openFeedbackSheet(ctx));
}

/* ------------------------------------------------------------------ */
/* 5. 研报详情                                                          */
/* ------------------------------------------------------------------ */

function bindReportDetail(root, ctx) {
  const id = ctx.route.params.id || 'intel-nvda-next';
  const item = getReportById(id);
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
  if (navSourceImg && item.sourceAvatar) navSourceImg.src = item.sourceAvatar;
  if (tagSource) tagSource.textContent = item.isSourceDoc ? '一手信源' : '深度简报';
  if (tagTopic) tagTopic.textContent = item.category;
  if (tagVerify) tagVerify.textContent = item.verified ? `已交叉核验 · ${item.sourceCount || 3} 个信源` : '待交叉核验';
  if (titleEl) titleEl.textContent = item.title;
  if (metaSpans[0]) metaSpans[0].textContent = `${item.timeLabel} · ${item.readTime || '约需 4 分钟'}`;
  if (metaSpans[1]) metaSpans[1].textContent = `原文 ${item.wordCount || '5,200 字'}`;

  const bullets = item.bullets || [];
  const aiBadge = root.querySelector('.ai-badge');
  if (aiBadge) aiBadge.textContent = `${bullets.length} 条核心结论`;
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
    ctx.share({ title: item.title, text: item.summary });
  });
}

/* ------------------------------------------------------------------ */
/* 6. 早八速递（播放器 + 倍速/定时 + 日期条 + 真实简报切换）             */
/* ------------------------------------------------------------------ */

function bindMorningBrief(root, ctx) {
  const st = getState();
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const datePill = root.querySelector('.date-pill');
  datePill?.addEventListener('click', () => ctx.navigate('reminder-settings'));

  const streakPill = root.querySelector('.streak-pill');
  if (streakPill) {
    streakPill.textContent = `早读 ${st.user.streakDays} 天`;
    streakPill.addEventListener('click', () => {
      ctx.toast(`已连续早读 ${getState().user.streakDays} 天，保持每日洞察习惯`);
    });
  }

  const playCircle = root.querySelector('.play-circle');
  const ctrlTxts = root.querySelectorAll('.player-controls .ctrl-txt');
  const speedBtn = ctrlTxts[0];
  const timerBtn = ctrlTxts[1];
  const progressTrack = root.querySelector('.progress-track');
  const progressFill = root.querySelector('.progress-fill');
  const timeSpans = root.querySelectorAll('.progress-times span');
  const playerSub = root.querySelector('.player-sub');
  const secTitle = root.querySelector('.sec-title');
  const briefList = root.querySelector('.brief-list');

  const playSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
  const pauseSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;

  const totalSec = 364; // 06:04
  let elapsedSec = 138; // 02:18
  let playing = false;
  let speedIdx = 1;
  const speeds = [
    { label: '1.0x', rate: 1 },
    { label: '1.25x', rate: 1.25 },
    { label: '1.5x', rate: 1.5 },
    { label: '2.0x', rate: 2 }
  ];
  let timerIdx = 0;
  const timers = ['定时', '15分钟', '30分钟', '播完本集'];
  let playInterval = null;
  let activeBriefIdx = 0;

  const dayPlans = {
    '11.29': { pill: '11月29日 · 周日', ids: ['intel-cowos-hbm', 'intel-foreign-flow', 'intel-eu-ev'] },
    '11.30': { pill: '11月30日 · 周一', ids: ['intel-eu-ev', 'intel-nvda-next', 'intel-gemini-bf'] },
    '12.01': { pill: '12月01日 · 周二', ids: ['intel-claude-next', 'intel-cowos-hbm', 'intel-pboc-liquidity'] },
    '12.02': { pill: '12月02日 · 周三', ids: ['intel-nvda-next', 'intel-eu-ev', 'intel-foreign-flow', 'intel-claude-next'] },
    '今日': { pill: '12月03日 · 周四', ids: ['intel-pboc-liquidity', 'intel-nvda-next', 'intel-eu-ev', 'intel-claude-next'] }
  };
  let currentDay = '今日';

  const syncProgressUi = () => {
    const pct = Math.min(100, Math.max(0, (elapsedSec / totalSec) * 100));
    if (progressFill) progressFill.style.width = `${pct.toFixed(1)}%`;
    if (timeSpans[0]) timeSpans[0].textContent = formatClock(elapsedSec);
    if (timeSpans[1]) timeSpans[1].textContent = formatClock(totalSec);
  };

  const syncPlayUi = () => {
    if (!playCircle) return;
    playCircle.innerHTML = playing ? pauseSvg : playSvg;
    playCircle.style.background = playing ? '#0E9F4B' : '';
    playCircle.setAttribute('aria-label', playing ? '暂停语音' : '播放语音');
  };

  const stopTimer = () => {
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    playInterval = window.setInterval(() => {
      if (!root.isConnected) {
        stopTimer();
        return;
      }
      if (!playing) return;
      elapsedSec += speeds[speedIdx].rate;
      if (elapsedSec >= totalSec) {
        elapsedSec = 0;
        playing = false;
        stopTimer();
        syncPlayUi();
        ctx.toast('本期早八语音已播报完毕');
      }
      syncProgressUi();
    }, 1000);
  };

  const tagClassOf = (cat = '') => {
    if (cat.includes('宏观')) return 'bt-amber';
    if (cat.includes('新能源')) return 'bt-green';
    if (cat.includes('大模型')) return 'bt-purple';
    return 'bt-blue';
  };

  const getCurrentBriefItems = () => {
    const plan = dayPlans[currentDay] || dayPlans['今日'];
    return plan.ids.map((id) => getReportById(id));
  };

  const renderBriefList = () => {
    const items = getCurrentBriefItems();
    const plan = dayPlans[currentDay] || dayPlans['今日'];
    if (datePill) datePill.textContent = plan.pill;
    if (secTitle) {
      secTitle.textContent = `${currentDay === '今日' ? '今日' : currentDay}精简必读 (${items.length})`;
    }
    if (activeBriefIdx >= items.length) activeBriefIdx = 0;
    const activeItem = items[activeBriefIdx];
    if (playerSub && activeItem) {
      playerSub.textContent = `${playing ? '正在播报' : '已就绪'}：0${activeBriefIdx + 1} ${activeItem.shortTitle || activeItem.title}`;
    }

    if (!briefList) return;
    briefList.innerHTML = items
      .map((item, idx) => {
        const isCur = idx === activeBriefIdx;
        const num = String(idx + 1).padStart(2, '0');
        return `
          <div class="brief-card${isCur ? ' playing' : ''}" data-brief-idx="${idx}" data-report-id="${escapeHtml(item.id)}">
            <div class="brief-top">
              <div class="brief-idx"><span class="idx-box">${num}</span><span>${isCur ? (playing ? '播报中' : '当前选中') : '待播报'}</span></div>
              <span class="brief-tag ${tagClassOf(item.tagLabel || item.category)}">${escapeHtml(item.tagLabel || item.category)}</span>
            </div>
            <div class="brief-title">${escapeHtml(item.shortTitle || item.title)}</div>
            <div class="brief-desc">一句话要点：${escapeHtml(item.summary)}</div>
            <div class="brief-foot">
              <span>时长 01:0${(idx % 3) + 2} · ${item.sourceCount || 3} 个信源</span>
              <span class="foot-link">查看全文 &gt;</span>
            </div>
          </div>`;
      })
      .join('');

    briefList.querySelectorAll('.brief-card').forEach((card) => {
      const idx = Number(card.getAttribute('data-brief-idx'));
      const reportId = card.getAttribute('data-report-id');
      card.querySelector('.brief-top')?.addEventListener('click', (e) => {
        e.stopPropagation();
        activeBriefIdx = idx;
        playing = true;
        elapsedSec = 0;
        syncPlayUi();
        syncProgressUi();
        startTimer();
        renderBriefList();
      });
      card.addEventListener('click', () => {
        ctx.navigate('report-detail', { id: reportId });
      });
    });
  };

  syncProgressUi();
  syncPlayUi();
  renderBriefList();

  playCircle?.addEventListener('click', () => {
    playing = !playing;
    syncPlayUi();
    if (playing) {
      startTimer();
      ctx.toast('正在播报早八速递语音合辑');
    } else {
      stopTimer();
      ctx.toast('已暂停语音播报');
    }
    renderBriefList();
  });

  // 上一条 / 下一条控制按钮
  const navCtrlSvgs = [...root.querySelectorAll('.player-controls > svg')];
  navCtrlSvgs[0]?.addEventListener('click', () => {
    const len = getCurrentBriefItems().length;
    activeBriefIdx = (activeBriefIdx - 1 + len) % len;
    elapsedSec = 0;
    syncProgressUi();
    renderBriefList();
    ctx.toast(`已切换至第 0${activeBriefIdx + 1} 条简报`);
  });
  navCtrlSvgs[1]?.addEventListener('click', () => {
    const len = getCurrentBriefItems().length;
    activeBriefIdx = (activeBriefIdx + 1) % len;
    elapsedSec = 0;
    syncProgressUi();
    renderBriefList();
    ctx.toast(`已切换至第 0${activeBriefIdx + 1} 条简报`);
  });

  progressTrack?.addEventListener('click', (e) => {
    const rect = progressTrack.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    elapsedSec = Math.round(ratio * totalSec);
    syncProgressUi();
  });

  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      speedIdx = (speedIdx + 1) % speeds.length;
      speedBtn.textContent = speeds[speedIdx].label;
      ctx.toast(`播报倍速已切换为 ${speeds[speedIdx].label}`);
    });
  }
  if (timerBtn) {
    timerBtn.addEventListener('click', () => {
      timerIdx = (timerIdx + 1) % timers.length;
      timerBtn.textContent = timers[timerIdx];
      timerBtn.classList.toggle('is-timer-on', timerIdx !== 0);
      ctx.toast(timerIdx === 0 ? '已关闭定时关闭' : `已设置定时关闭：${timers[timerIdx]}`);
    });
  }

  root.querySelectorAll('.date-strip .day-cell').forEach((cell) => {
    cell.addEventListener('click', () => {
      root.querySelectorAll('.date-strip .day-cell').forEach((c) => c.classList.remove('active'));
      cell.classList.add('active');
      currentDay = cell.textContent.trim();
      activeBriefIdx = 0;
      elapsedSec = 0;
      syncProgressUi();
      renderBriefList();
      ctx.toast(`已切换至 ${currentDay} 早八简报`);
    });
  });
}

/* ------------------------------------------------------------------ */
/* 7. 高级筛选（真实 Tab/条件/抽屉联动）                                  */
/* ------------------------------------------------------------------ */

function bindSearchFilter(root, ctx) {
  const query = String(ctx.route.params.q || 'AI 算力液冷').trim();
  const boxSpan = root.querySelector('.search-box span');
  if (boxSpan) boxSpan.textContent = query;

  root.querySelector('.back-btn')?.addEventListener('click', () => ctx.goBack());
  root.querySelector('.search-box')?.addEventListener('click', () => ctx.navigate('search-input'));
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
  const matched = query === 'AI 算力液冷' ? allItems : searchIntel(query);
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
                <img class="rc-mini-av" src="${escapeHtml(item.sourceAvatar)}" alt="" />
                <span class="rc-badge ${badgeCls}">${escapeHtml(item.badgeBottom)}</span>
                <span>${escapeHtml(item.shortSource || item.source)} · ${escapeHtml(item.timeLabel)}</span>
              </div>
              <div class="rc-title">${escapeHtml(item.shortTitle || item.title)}</div>
              <div class="rc-snippet">${escapeHtml(item.summary)}</div>
            </div>
            <img class="rc-thumb" src="${escapeHtml(item.thumb)}" alt="" />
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
  if (titleEl && folder) titleEl.textContent = folder.name;
  if (descEl && folder) descEl.textContent = folder.desc;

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
    const reports = allItems.filter((i) => !i.isBrief || i.isSourceDoc);
    const sourceDocs = allItems.filter((i) => i.isSourceDoc);

    if (metaEl) metaEl.textContent = `${allItems.length} 条内容 · ${folder.updated || '今日更新'} · 公开`;
    if (chips[0]) chips[0].textContent = `全部 ${allItems.length}`;
    if (chips[1]) chips[1].textContent = `研报 ${reports.length}`;
    if (chips[2]) chips[2].textContent = `一手信源 ${sourceDocs.length}`;

    let list = allItems;
    if (activeChip === 'report') list = reports;
    else if (activeChip === 'source') list = sourceDocs;

    if (!contentEl) return;
    if (!list.length) {
      contentEl.innerHTML = `<div style="padding:28px 12px;text-align:center;color:#6B7280;font-size:12.5px;background:#fff;border-radius:14px;">该专题下暂无内容，点击右下角「+ 添加新情报」收录</div>`;
      syncSolidBtn();
      return;
    }

    contentEl.innerHTML = list
      .map((item) => {
        const tagCls = item.isSourceDoc ? 't-green' : item.isBrief ? 't-amber' : 't-blue';
        const isSel = selectedIds.has(item.id);
        return `
          <div class="item-card${batchMode ? ' is-batch-mode' : ''}${isSel ? ' is-selected' : ''}" data-report-id="${escapeHtml(item.id)}">
            ${batchMode ? `<span class="item-check-dot">${isSel ? '✓' : ''}</span>` : ''}
            <div class="item-left">
              <span class="item-tag ${tagCls}">${escapeHtml(item.badgeBottom)}</span>
              <div class="item-title">${escapeHtml(item.shortTitle || item.title)}</div>
              <div class="item-meta">
                <img class="mini-av" src="${escapeHtml(item.sourceAvatar)}" alt="" />
                <span>${escapeHtml(item.shortSource || item.source)} · ${escapeHtml(item.timeLabel)}</span>
              </div>
            </div>
            <img class="item-thumb" src="${escapeHtml(item.thumb)}" alt="" />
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
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeChip = keys[idx] || 'all';
      renderItems();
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
  const avatarColors = [
    'linear-gradient(135deg,#059669,#047857)',
    'linear-gradient(135deg,#2563EB,#1D4ED8)',
    'linear-gradient(135deg,#1E293B,#0F172A)',
    'linear-gradient(135deg,#4F46E5,#3730A3)'
  ];

  const syncCount = () => {
    const count = getState().sources.filter((s) => s.subscribed).length;
    if (titleEl) titleEl.textContent = `订阅信源管理 (${count})`;
  };

  const renderSourcesList = () => {
    if (!groupCard) return;
    const subscribedList = getState().sources.filter((s) => s.subscribed);
    if (!subscribedList.length) {
      groupCard.innerHTML = `<div style="padding:20px;text-align:center;color:#6B7280;font-size:12.5px;">暂无已订阅信源，可在下方推荐中点击订阅或导入 RSS</div>`;
      syncCount();
      return;
    }
    groupCard.innerHTML = subscribedList
      .map((src, idx) => {
        const badgeCls = getSourceBadgeClass(src.tag);
        const char = escapeHtml((src.name || '源').slice(0, 1).toUpperCase());
        return `
          <div class="src-row" data-src-id="${escapeHtml(src.id)}">
            <div class="src-left">
              <div class="src-svg-av" style="background:${avatarColors[idx % avatarColors.length]};color:#FFFFFF;font-size:13px;font-weight:800;">${char}</div>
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
      title: '导入 RSS / 自定义信源',
      bodyHtml: `
        <input class="guda-input" id="rssNameInput" placeholder="输入机构名称或 RSS 源地址，如：TrendForce 集邦" />
        <button type="button" class="guda-primary-btn" id="confirmRssBtn">添加并开启追踪</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#confirmRssBtn')?.addEventListener('click', () => {
          const val = sheet.querySelector('#rssNameInput')?.value;
          const added = addCustomSource(val);
          if (added) {
            ctx.closeSheet();
            renderSourcesList();
            ctx.toast(`已成功导入信源「${added.name}」`);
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

  const rem = getState().reminders;
  root.querySelector('.perm-badge')?.addEventListener('click', () => {
    ctx.openSheet({
      title: '系统通知与早八推送状态',
      bodyHtml: `
        <div class="guda-kv-list">
          <div class="guda-kv-row"><span>系统通知权限</span><strong style="color:#059669;">已允许横幅与声音</strong></div>
          <div class="guda-kv-row"><span>每日简报准点送达</span><strong>${escapeHtml(rem.time)} · ${escapeHtml(rem.frequency)}</strong></div>
        </div>
        <button type="button" class="guda-primary-btn" id="sendTestPushBtn">发送一条演示预警测试</button>`,
      onBind: (sheet) => {
        sheet.querySelector('#sendTestPushBtn')?.addEventListener('click', () => {
          ctx.closeSheet();
          ctx.toast('【早八测试】英伟达液冷招标占比升至 58%（本地演示送达）');
        });
      }
    });
  });

  const toggles = root.querySelectorAll('.toggle');
  const keys = ['enabled', 'breakingPush', 'vanePush', 'autoPlayVoice'];
  toggles.forEach((tgl, idx) => {
    const k = keys[idx];
    if (!k) return;
    tgl.classList.toggle('off', !rem[k]);
    tgl.addEventListener('click', () => {
      const next = !getState().reminders[k];
      updateReminders({ [k]: next });
      tgl.classList.toggle('off', !next);
      ctx.toast(next ? '已开启提醒选项' : '已关闭该提醒选项');
    });
  });

  const timeNum = root.querySelector('.time-num');
  if (timeNum) timeNum.textContent = rem.time;
  const timeSlots = ['07:00', '07:30', '08:00', '08:30', '09:00', '12:00', '20:00'];
  root.querySelector('.time-big')?.addEventListener('click', () => {
    const cur = getState().reminders.time;
    ctx.openSheet({
      title: '选择每日早八简报推送时间',
      bodyHtml: `
        <div class="guda-chip-grid" id="remTimeGrid">
          ${timeSlots
            .map(
              (t) =>
                `<button type="button" class="guda-chip-opt ${t === cur ? 'active' : ''}" data-time="${t}">${t}</button>`
            )
            .join('')}
        </div>`,
      onBind: (sheet) => {
        sheet.querySelectorAll('[data-time]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const next = btn.getAttribute('data-time');
            updateReminders({ time: next });
            if (timeNum) timeNum.textContent = next;
            ctx.closeSheet();
            ctx.toast(`早八简报推送时间已调整为 ${next}`);
          });
        });
      }
    });
  });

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
              updateReminders({ frequency: '自定义', customDays: picked });
              root.querySelectorAll('.f-chip').forEach((c) => c.classList.toggle('active', c === chip));
              ctx.closeSheet();
              ctx.toast(`已设置自定义推送：${picked.join('、')}`);
            });
          }
        });
        return;
      }
      root.querySelectorAll('.f-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      updateReminders({ frequency: label });
      ctx.toast(`推送频率已切换为「${label}」`);
    });
  });

  const valArrows = root.querySelectorAll('.val-arrow');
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
              updateReminders({ quietHours: next });
              valArrows[0].textContent = `${next} >`;
              ctx.closeSheet();
              ctx.toast(`免打扰时段已更新为 ${next}`);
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
        title: '选择锁屏推送摘要样式',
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
              ctx.toast(`锁屏摘要样式：${next}`);
            });
          });
        }
      });
    });
  }
}

/* ------------------------------------------------------------------ */
/* 13. 新手引导 1/2/3（补全上一步与圆点跳转，保留第 2 步严格实时计数）   */
/* ------------------------------------------------------------------ */

function bindOnboarding(root, ctx, step) {
  const checkSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const setupTopAndDots = () => {
    const topBar = root.querySelector('.top-bar');
    if (topBar && step > 1 && !topBar.querySelector('.ob-prev-btn')) {
      const stepTag = topBar.querySelector('.step-tag');
      const leftWrap = document.createElement('div');
      leftWrap.className = 'ob-top-left';
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'ob-prev-btn';
      prevBtn.textContent = '‹ 上一步';
      prevBtn.addEventListener('click', () => ctx.navigate(step === 3 ? 'onboarding-02' : 'onboarding-01'));
      if (stepTag) {
        stepTag.before(leftWrap);
        leftWrap.append(prevBtn, stepTag);
      }
      if (step === 3 && !topBar.querySelector('.skip-btn')) {
        const skip = document.createElement('span');
        skip.className = 'skip-btn';
        skip.style.cssText = 'padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.72);font-size:11px;font-weight:700;color:#4B5563;cursor:pointer;';
        skip.textContent = '跳过 >';
        skip.addEventListener('click', () => ctx.navigate('home'));
        topBar.appendChild(skip);
      }
    }
    const routes = ['onboarding-01', 'onboarding-02', 'onboarding-03'];
    root.querySelectorAll('.pager-dots .dot').forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        if (routes[idx]) ctx.navigate(routes[idx]);
      });
    });
  };

  setupTopAndDots();

  if (step === 1) {
    root.querySelector('.skip-btn')?.addEventListener('click', () => ctx.navigate('home'));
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
    root.querySelector('.btn-next')?.addEventListener('click', () => ctx.navigate('onboarding-02'));
  } else if (step === 2) {
    root.querySelector('.skip-btn')?.addEventListener('click', () => ctx.navigate('home'));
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
        card.classList.toggle('selected');
        const chk = card.querySelector('.topic-check');
        if (chk) chk.innerHTML = card.classList.contains('selected') ? checkSvg : '';
        syncTopics(true);
      });
    });
    root.querySelector('.btn-next')?.addEventListener('click', () => {
      const selected = syncTopics(false);
      if (!selected.length) {
        ctx.toast('请至少选择 1 个感兴趣的话题');
        return;
      }
      ctx.navigate('onboarding-03');
    });
  } else {
    root.querySelector('.btn-start')?.addEventListener('click', () => {
      ctx.toast('已为您定制专属情报流');
      ctx.navigate('home');
    });
  }
}

/* ------------------------------------------------------------------ */
/* 14. 登录欢迎页 & 登录表单（验证码切换、密码显隐、协议、忘记密码）        */
/* ------------------------------------------------------------------ */

function bindLogin(root, ctx, mode) {
  if (mode === 'welcome') {
    root.querySelector('.top-feedback')?.addEventListener('click', () => openFeedbackSheet(ctx));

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
      ctx.toast('微信快捷登录成功（演示账号：林知远）');
      ctx.navigate('home');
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

    let isSmsMode = false;
    let isAccountMode = false;
    let showPwd = false;
    let countdownTimer = null;
    let countdownSec = 0;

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
          ctx.toast('演示验证码：884210（输入任意内容即可体验）');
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

    root.querySelectorAll('.st-tab').forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        root.querySelectorAll('.st-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        isSmsMode = idx === 1;
        renderSecretField();
      });
    });

    const subLinks = root.querySelectorAll('.sub-link-item');
    subLinks[0]?.addEventListener('click', () => {
      isAccountMode = !isAccountMode;
      const span = subLinks[0].querySelector('span');
      if (span) span.textContent = isAccountMode ? '手机号登录' : '账号登录';
      if (accountLabel) accountLabel.textContent = isAccountMode ? '咕哒研究员账号' : '用户名/手机号';
      if (accountInput) accountInput.placeholder = isAccountMode ? '请输入研究员账号或昵称' : '请输入您的手机号';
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
      ctx.toast('登录成功，欢迎回来');
      ctx.navigate('home');
    });

    root.querySelector('.btn-wechat')?.addEventListener('click', () => {
      if (agreeRow?.classList.contains('unchecked')) {
        ctx.toast('请先勾选同意《用户协议》和《隐私政策》');
        return;
      }
      ctx.toast('微信一键登录成功');
      ctx.navigate('home');
    });
    root.querySelector('.other-login')?.addEventListener('click', () => ctx.navigate('login-welcome'));
  }
}

/* ------------------------------------------------------------------ */
/* 公共弹窗抽屉集合                                                    */
/* ------------------------------------------------------------------ */

function openProfileEditSheet(ctx, onUpdated) {
  const st = getState();
  const roles = ['行业研究员', '投资经理', '战略/产业分析', '技术研发专家'];
  ctx.openSheet({
    title: '编辑个人资料',
    bodyHtml: `
      <div style="font-size:12px;font-weight:700;color:#4B5563;">昵称</div>
      <input class="guda-input" id="editUserName" value="${escapeHtml(st.user.name)}" maxlength="16" />
      <div style="font-size:12px;font-weight:700;color:#4B5563;">研究身份</div>
      <div class="guda-chip-grid" id="editRoleGrid">
        ${roles.map((r) => `<button type="button" class="guda-chip-opt ${r === st.user.role ? 'active' : ''}" data-role="${escapeHtml(r)}">${escapeHtml(r)}</button>`).join('')}
      </div>
      <button type="button" class="guda-primary-btn" id="saveProfileBtn">保存资料</button>`,
    onBind: (sheet) => {
      let pickedRole = st.user.role;
      sheet.querySelectorAll('[data-role]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sheet.querySelectorAll('[data-role]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          pickedRole = btn.getAttribute('data-role');
        });
      });
      sheet.querySelector('#saveProfileBtn')?.addEventListener('click', () => {
        const nextName = sheet.querySelector('#editUserName')?.value?.trim();
        if (!nextName) {
          ctx.toast('请输入昵称');
          return;
        }
        updateUserProfile({ name: nextName, role: pickedRole });
        ctx.closeSheet();
        ctx.toast('个人资料已更新');
        onUpdated?.();
      });
    }
  });
}

function openScanMockSheet(ctx, { onRecognized } = {}) {
  ctx.openSheet({
    title: '扫码 / 识图搜情报',
    bodyHtml: `
      <div class="guda-scan-box">
        <div class="guda-scan-frame"></div>
        <span>将研报二维码或封面放入框内（演示取景框）</span>
      </div>
      <div style="font-size:12px;font-weight:700;color:#4B5563;">点击模拟识别样本：</div>
      <div class="guda-noti-list">
        <button type="button" class="guda-noti-item" data-scan-id="intel-nvda-next" data-scan-label="CoWoS 液冷">
          <div class="guda-noti-top"><span>识别：英伟达液冷渗透率追踪研报</span><span style="color:#059669;font-size:11px;">直达 ›</span></div>
          <div class="guda-noti-time">SemiAnalysis · 一手供应链原件</div>
        </button>
        <button type="button" class="guda-noti-item" data-scan-id="intel-pboc-liquidity" data-scan-label="央行流动性">
          <div class="guda-noti-top"><span>识别：央行流动性工具落地固收纪要</span><span style="color:#059669;font-size:11px;">直达 ›</span></div>
          <div class="guda-noti-time">中金宏观研究组 · 早八必读</div>
        </button>
      </div>`,
    onBind: (sheet) => {
      sheet.querySelectorAll('[data-scan-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-scan-id');
          const label = btn.getAttribute('data-scan-label');
          ctx.closeSheet();
          ctx.toast(`已识别样本：${label}`);
          onRecognized?.(id, label);
        });
      });
    }
  });
}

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

function openNotesOverviewSheet(ctx) {
  const st = getState();
  const entries = [];
  Object.entries(st.notes || {}).forEach(([rid, list]) => {
    const rep = getReportById(rid);
    (list || []).forEach((n) => {
      entries.push({ rid, reportTitle: rep.shortTitle || rep.title, text: n.text, time: n.time });
    });
  });

  ctx.openSheet({
    title: `我的研报批注笔记 (${entries.length})`,
    bodyHtml: entries.length
      ? `<div class="guda-noti-list">
          ${entries
            .map(
              (e) => `
            <button type="button" class="guda-noti-item" data-rid="${escapeHtml(e.rid)}">
              <div class="guda-noti-top"><span>${escapeHtml(e.text)}</span></div>
              <div class="guda-noti-time">来源：${escapeHtml(e.reportTitle)} · ${escapeHtml(e.time)}</div>
            </button>`
            )
            .join('')}
        </div>`
      : `<div style="padding:16px 8px;text-align:center;color:#6B7280;font-size:12.5px;">暂无批注记录，可在任意研报详情页底部记录划词笔记</div>
         <button type="button" class="guda-primary-btn" id="goWriteNoteBtn">去研报详情记一条笔记</button>`,
    onBind: (sheet) => {
      sheet.querySelectorAll('[data-rid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctx.closeSheet();
          ctx.navigate('report-detail', { id: btn.getAttribute('data-rid') });
        });
      });
      sheet.querySelector('#goWriteNoteBtn')?.addEventListener('click', () => {
        ctx.closeSheet();
        ctx.navigate('report-detail', { id: 'intel-nvda-next' });
      });
    }
  });
}

function openPerksCardSheet(ctx) {
  const st = getState();
  ctx.openSheet({
    title: '我的研报权益卡',
    bodyHtml: `
      <div class="guda-kv-list">
        <div class="guda-kv-row"><span>当前会员等级</span><strong>${st.user.isPro ? 'Pro 会员（畅读）' : `${escapeHtml(st.user.level)} 普通研究员`}</strong></div>
        <div class="guda-kv-row"><span>本月可用研报原件额度</span><strong style="color:#059669;">${st.user.isPro ? '无限次' : `${st.user.credits} 份`}</strong></div>
        <div class="guda-kv-row"><span>累计风向标核验命中</span><strong>${st.user.verifiedCount} 期 · ${escapeHtml(st.user.verifyAccuracy)}</strong></div>
      </div>
      <div style="display:flex;gap:10px;">
        <button type="button" class="guda-secondary-btn" id="goVaneBtn" style="flex:1;">核验赚额度</button>
        <button type="button" class="guda-primary-btn" id="goProBtn" style="flex:1;">升级 Pro 会员</button>
      </div>`,
    onBind: (sheet) => {
      sheet.querySelector('#goVaneBtn')?.addEventListener('click', () => {
        ctx.closeSheet();
        ctx.navigate('vane-verify');
      });
      sheet.querySelector('#goProBtn')?.addEventListener('click', () => {
        ctx.closeSheet();
        ctx.navigate('vip-pro');
      });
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

function openAnalystVerifySheet(ctx, onVerified) {
  const st = getState();
  ctx.openSheet({
    title: '研究员实名与机构核验',
    bodyHtml: st.user.verifiedAnalyst
      ? `
        <div class="guda-kv-list">
          <div class="guda-kv-row"><span>认证状态</span><strong style="color:#059669;">✓ 已通过研究员身份核验</strong></div>
          <div class="guda-kv-row"><span>所属机构/身份</span><strong>${escapeHtml(st.user.verifyOrg || '独立行业研究员')}</strong></div>
          <div class="guda-kv-row"><span>主攻赛道</span><strong>${escapeHtml(st.user.verifyFocus || 'AI 算力与半导体')}</strong></div>
        </div>
        <button type="button" class="guda-primary-btn" id="closeVerifiedBtn">完成</button>`
      : `
        <input class="guda-input" id="verifyOrgInput" placeholder="所属机构/公司名称（如：开源证券研究所）" />
        <input class="guda-input" id="verifyFocusInput" placeholder="擅长追踪赛道（如：AI 算力、新能源出海）" />
        <button type="button" class="guda-primary-btn" id="submitVerifyBtn">提交核验并领取 +1 研报额度</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#closeVerifiedBtn')?.addEventListener('click', () => ctx.closeSheet());
      sheet.querySelector('#submitVerifyBtn')?.addEventListener('click', () => {
        const org = sheet.querySelector('#verifyOrgInput')?.value?.trim() || '独立行业研究员';
        const focus = sheet.querySelector('#verifyFocusInput')?.value?.trim() || 'AI 算力与半导体';
        const res = completeAnalystVerify(org, focus);
        ctx.closeSheet();
        ctx.toast(res.newlyVerified ? '实名认证成功！核验员标识已激活，+1 研报额度到账' : '已更新认证信息');
        onVerified?.();
      });
    }
  });
}

function openWelfareSummarySheet(ctx) {
  const st = getState();
  ctx.openSheet({
    title: '我的福利任务清单',
    bodyHtml: `
      <div class="guda-kv-list">
        <div class="guda-kv-row"><span>每日早读连续打卡</span><strong style="color:#059669;">已连续 ${st.user.streakDays} 天</strong></div>
        <div class="guda-kv-row"><span>风向标核验参与</span><strong>${st.user.verifiedCount} 期（准确率 ${escapeHtml(st.user.verifyAccuracy)}）</strong></div>
        <div class="guda-kv-row"><span>研究员身份认证</span><strong>${st.user.verifiedAnalyst ? '已完成 (+1 额度)' : '待完成 (+1 额度)'}</strong></div>
      </div>
      <button type="button" class="guda-primary-btn" id="welfareGoVane">参与本期风向标赚额度</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#welfareGoVane')?.addEventListener('click', () => {
        ctx.closeSheet();
        ctx.navigate('vane-verify');
      });
    }
  });
}

function openAboutGudaSheet(ctx) {
  ctx.openSheet({
    title: '关于咕哒情报 v2.4.0',
    bodyHtml: `
      <div class="guda-kv-list">
        <div class="guda-kv-row"><span>产品定位</span><strong>一手情报 · 交叉核验 · 早八速递</strong></div>
        <div class="guda-kv-row"><span>数据持久化</span><strong>本地 LocalStorage 实时存储</strong></div>
        <div class="guda-kv-row"><span>演示状态</span><strong>全部功能本地离线可体验，无收费扣款</strong></div>
      </div>
      <button type="button" class="guda-secondary-btn" id="aboutResetDemo">恢复默认演示数据</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#aboutResetDemo')?.addEventListener('click', () => {
        resetDemoData();
        ctx.closeSheet();
        ctx.toast('已恢复默认演示数据');
        ctx.navigate('home', {}, { replace: true });
      });
    }
  });
}

function openLegalAgreementSheet(ctx, docType = 'user') {
  const titles = {
    user: '咕哒情报《用户服务协议》',
    privacy: '咕哒情报《隐私保护政策》',
    vip: '《咕哒会员服务协议与自动续费说明》'
  };
  const bodies = {
    user: '欢迎使用「咕哒情报」。本版本为产品交互与体验演示版，平台提供的行业简报、风向标核验观点及研报摘要仅供信息研究参考，不构成任何投资建议。您的收藏、批注、订阅设置均安全存储在本地设备中。',
    privacy: '咕哒情报严格遵循最小必要原则保护您的个人隐私。本演示应用中所有昵称、偏好赛道、浏览历史及本地缓存均只保存在您的浏览器或设备本地存储中，不会向第三方出售或共享您的个人数据。',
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
          <button type="button" class="guda-noti-item ${n.unread ? 'is-unread' : ''}" data-noti-id="${escapeHtml(n.id)}" data-report-id="${escapeHtml(n.reportId)}">
            <div class="guda-noti-top">
              <span>${escapeHtml(n.title)}</span>
              ${n.unread ? '<span class="guda-noti-dot"></span>' : ''}
            </div>
            <div class="guda-noti-desc">${escapeHtml(n.desc)}</div>
            <div class="guda-noti-time">${escapeHtml(n.time)}</div>
          </button>`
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
      sheet.querySelectorAll('.guda-noti-item').forEach((item) => {
        item.addEventListener('click', () => {
          markNotificationRead(item.getAttribute('data-noti-id'));
          onChanged?.();
          ctx.closeSheet();
          ctx.navigate('report-detail', { id: item.getAttribute('data-report-id') });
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

function openFeedbackSheet(ctx) {
  ctx.openSheet({
    title: '意见反馈与产品共创',
    bodyHtml: `
      <textarea class="guda-textarea" id="fbText" placeholder="欢迎告诉我们您希望增加的一手机构信源或功能建议..."></textarea>
      <button type="button" class="guda-primary-btn" id="sendFbBtn">提交反馈</button>`,
    onBind: (sheet) => {
      sheet.querySelector('#sendFbBtn')?.addEventListener('click', () => {
        const val = sheet.querySelector('#fbText')?.value?.trim();
        if (!val) {
          ctx.toast('请填写建议内容');
          return;
        }
        ctx.closeSheet();
        ctx.toast('感谢您的反馈！咕哒团队已收到');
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
  if (route.name === 'search-results') {
    const q = String(route.params.q || getState().lastSearchQuery || '').trim();
    if (q && searchIntel(q).length === 0) {
      return 'empty-search';
    }
  }
  return route.name;
}

export function bindPageInteractions(effectivePageId, rootEl, ctx) {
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
        ctx.toast('网络连接已恢复');
        ctx.navigate('home');
      });
      break;
    default:
      break;
  }
}
