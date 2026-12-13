/**
 * 咕哒情报 v2 持久化数据中心（LocalStorage: guda_true_v2_state）
 * 统一管理用户资料、咕哒风向标投票、结构化情报库、收藏夹、搜索历史、通知、信源开关与提醒设置。
 */

const STORAGE_KEY = 'guda_true_v2_state';
const listeners = new Set();
const liveIntelMap = new Map();
const RECENT_REPORTS = 'guda_recent_reports';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function createInitialState() {
  return {
    user: {
      name: '林知远',
      uid: '804926',
      role: '行业研究员',
      level: 'LV.3',
      avatar: '',
      gender: '男',
      region: '上海',
      org: '咕哒研究院',
      jobTitle: '资深行业研究员',
      bio: '跟踪 AI 算力与半导体供应链，偏好订单能见度与产能瓶颈的交叉点。',
      phone: '138****6621',
      email: '',
      topics: ['AI 算力', '半导体', '新能源', '全球宏观'],
      industryWeights: {
        'AI 算力': 5,
        '半导体': 4,
        '新能源': 3,
        '全球宏观': 3,
        '生物医药': 2,
        '消费与出海': 2
      },
      prefFlags: {
        verifiedFirst: true,
        muteUnfollowedAlerts: false
      },
      campaignClaimed: false,
      radarSubscribedSectors: ['AI 算力'],
      followedTopicIds: ['ai-chip', 'semi-chain'],
      weeklySubscribed: true,
      weeklyCachedIds: ['wk-49'],
      isPro: false,
      proPlan: null,
      signedInToday: false,
      streakDays: 14,
      credits: 6,
      verifiedCount: 12,
      verifyAccuracy: '83%',
      verifiedAnalyst: false,
      verifyOrg: '',
      verifyFocus: '',
      offlineIds: ['intel-nvda-next', 'intel-pboc-liquidity', 'intel-eu-ev'],
      followedSources: ['SemiAnalysis', '中金电子组', '硅谷观察社'],
      redeemedCoupons: [],
      realNameAuth: {
        verified: false,
        realName: '',
        idType: '居民身份证',
        maskedName: '',
        maskedId: '',
        phone: '',
        idCardFrontUploaded: false,
        idCardBackUploaded: false,
        verifiedAt: '',
        certNo: ''
      },
      creditLogs: [
        { id: 'log-init-3', title: '解锁研报原件《GB300 液冷机柜拆解》', delta: '-1 份', time: '12-08 21:15', type: 'spend' },
        { id: 'log-init-2', title: '连续早读打卡奖励', delta: '+2 份', time: '12-08 08:05', type: 'reward' },
        { id: 'log-init-1', title: '新手研究员注册礼包', delta: '+5 份', time: '12-01 10:00', type: 'reward' }
      ]
    },
    vaneVotes: {
      yesCount: 1488,
      noCount: 912,
      userChoice: null, // 'yes' | 'no' | null
      evidences: []
    },
    pastVanes: [
      {
        id: 'vane-47',
        issueNo: 47,
        dateLabel: '11-28',
        expiredAt: '2026-11-28 20:00',
        title: '欧洲新能源关税细则是否豁免本地组装线？',
        desc: '围绕欧盟反补贴终裁细则，追踪匈牙利、波兰等地 CKD 散件本地总装模式是否适用豁免条款。',
        yesLabel: '支持成立',
        noLabel: '存疑待证',
        yesPct: 71,
        noPct: 29,
        totalVoters: 2180,
        finalVerdict: '成立',
        userChoice: 'yes',
        hit: true,
        rewardLabel: '已定论 · 命中 (+1 额度)',
        conclusionSummary: '欧盟贸易委员会补充解释函确认：满足当地增值率与本地电池模组/结构件装配比例的产线按本土产能认定，免征整车反补贴惩罚性关税。东欧本地组装厂 Q1 投产确定性显著提升。',
        evidences: [
          {
            author: '陈致远 · 汽车首席',
            roleTag: '一手产地调研',
            summary: '匈牙利塞格德基地已完成 CKD 焊装与总装联调，本地采购清单占比已达细则门槛。',
            time: '11-26 14:20'
          },
          {
            author: '出海供应链周刊',
            roleTag: '法规原文比对',
            summary: '援引欧盟官方公报第 14 条附属条款，半散件本地总装并搭配区内电芯不适用附加关税税号。',
            time: '11-27 09:45'
          }
        ],
        relatedReportId: 'intel-eu-ev'
      },
      {
        id: 'vane-46',
        issueNo: 46,
        dateLabel: '11-21',
        expiredAt: '2026-11-21 20:00',
        title: '北美主要云厂商 Q4 资本开支指引是否继续上修？',
        desc: '核验微软、谷歌、Meta 与亚马逊财报及供应链机柜排产变化，判断全年 Capex 指引方向。',
        yesLabel: '支持成立',
        noLabel: '存疑待证',
        yesPct: 68,
        noPct: 32,
        totalVoters: 2640,
        finalVerdict: '成立',
        userChoice: 'yes',
        hit: true,
        rewardLabel: '已定论 · 命中',
        conclusionSummary: '北美四大云厂 Q4 Capex 合计指引上调至同比 +44%，液冷 AI 集群与自定义 ASIC 服务器排产同步前移，验证算力基建需求持续高于市场一致预期。',
        evidences: [
          {
            author: '硅谷观察社',
            roleTag: '财报纪要拆解',
            summary: '四大云厂管理层电话会均明确明年上半年数据中心投建维持高位，电网与散热配套优先保障。',
            time: '11-19 22:10'
          },
          {
            author: '中金电子组',
            roleTag: '供应链交叉印证',
            summary: '高速铜缆与 800G 光模块 Q4 急单环比增长约 19%，支撑上修判断。',
            time: '11-20 11:30'
          }
        ],
        relatedReportId: 'intel-nvda-next'
      },
      {
        id: 'vane-45',
        issueNo: 45,
        dateLabel: '11-14',
        expiredAt: '2026-11-14 20:00',
        title: '台积电 CoWoS 先进封装年底前能否完全缓解供需缺口？',
        desc: '结合嘉义 AP7 装机节奏与 OSAT 外溢订单分配，判断年底前先进封装产能是否进入宽松状态。',
        yesLabel: '支持成立',
        noLabel: '存疑待证',
        yesPct: 34,
        noPct: 66,
        totalVoters: 1930,
        finalVerdict: '不成立',
        userChoice: 'yes',
        hit: false,
        rewardLabel: '已定论 · 未命中',
        conclusionSummary: '尽管扩产提前半个季度，但下一代高功耗加速卡晶圆封装面积翻倍并叠加 HBM4 测试耗时上升，年内 CoWoS-L 产能仍维持紧平衡，紧缺延续至明年二季度。',
        evidences: [
          {
            author: '半导体前沿',
            roleTag: '设备交付追踪',
            summary: '晶圆级键合机台验收周期仍在 14 周左右，难以在年内彻底释放溢出需求。',
            time: '11-12 16:05'
          },
          {
            author: 'SemiAnalysis',
            roleTag: '排产测算',
            summary: 'CoWoS-L 单片晶圆吞吐效率低于早期 CoWoS-S，实际有效算力面积增量受限。',
            time: '11-13 08:40'
          }
        ],
        relatedReportId: 'intel-cowos-hbm'
      },
      {
        id: 'vane-44',
        issueNo: 44,
        dateLabel: '11-07',
        expiredAt: '2026-11-07 20:00',
        title: '央行买断式逆回购操作频率是否会月内提升？',
        desc: '追踪缴税期与政府债发行高峰阶段的公开市场操作工具组合，研判流动性投放节奏。',
        yesLabel: '支持成立',
        noLabel: '存疑待证',
        yesPct: 76,
        noPct: 24,
        totalVoters: 1850,
        finalVerdict: '成立',
        userChoice: 'yes',
        hit: true,
        rewardLabel: '已定论 · 命中 (+1 额度)',
        conclusionSummary: '央行连续通过 3 个月与 6 个月期买断式逆回购平抑跨月资金波动，搭配国债净买入，银行间短端资金利率波动中枢显著收窄。',
        evidences: [
          {
            author: '中金宏观研究组',
            roleTag: '公开市场追踪',
            summary: 'MLF 缩量续作背景下，买断式逆回购成为调节中短期流动性最核心工具。',
            time: '11-05 18:00'
          },
          {
            author: '沪上财经眼',
            roleTag: '固收联席纪要',
            summary: '大型国有行资金出借意愿回升，DR007 维持在政策利率附近窄幅波动。',
            time: '11-06 10:15'
          }
        ],
        relatedReportId: 'intel-pboc-liquidity'
      },
      {
        id: 'vane-43',
        issueNo: 43,
        dateLabel: '10-31',
        expiredAt: '2026-10-31 20:00',
        title: '推理侧大模型按 Token 降价潮是否冲击传统按席位 SaaS？',
        desc: '观察开源蒸馏与长上下文缓存降价后，企业研发与客服自动化工具的计费模式变化。',
        yesLabel: '支持成立',
        noLabel: '存疑待证',
        yesPct: 79,
        noPct: 21,
        totalVoters: 1720,
        finalVerdict: '成立',
        userChoice: null,
        hit: null,
        rewardLabel: '已过期 · 未参与',
        conclusionSummary: '多家海内外协同办公与研发辅助 SaaS 在 10 月末财季交流中承认新增席位增速放缓，开始试水「基础席位 + Agent 任务结果计费」混合模式。',
        evidences: [
          {
            author: '极客前线',
            roleTag: '开发者价格对比',
            summary: '批处理与 Prompt 缓存使得百万级上下文调用单价跌破传统人力分钟计费阈值。',
            time: '10-29 19:30'
          }
        ],
        relatedReportId: 'intel-claude-next'
      }
    ],
    homeTab: 'left', // 'left' (今日简报) | 'right' (一手信源库)
    homeCategory: '全部',
    intelItems: [
      {
        id: 'intel-nvda-next',
        title: '英伟达下一代架构功耗与液冷渗透率追踪：供应链一季度订单拆解',
        shortTitle: '英伟达下一代架构传闻流出，算力芯片功耗再成焦点',
        summary: '随着单卡 TDP 迈过千瓦关口，冷板式与浸没式液冷方案排产环比提升 42%，北美四大云厂 Q1 液冷机柜招标占比已升至 58%。',
        category: 'AI 算力',
        subCategories: ['AI 算力', '半导体'],
        tagLabel: 'AI 前沿',
        badgeTop: 'AI 算力',
        badgeBottom: '一手源',
        source: '硅谷观察社 · SemiAnalysis',
        shortSource: '硅谷观察社',
        sourceCount: 3,
        timeLabel: '今天 09:12',
        rankTag: '# AI 前沿榜 NO.1',
        verified: true,
        isBrief: true,
        isSourceDoc: true,
        isReport: true,
        folderId: 'ai-chip',
        folderName: 'AI 算力与芯片追踪',
        thumb: 'assets/extracted/img_eeadb9f6b4e0.jpg',
        sourceAvatar: 'assets/extracted/img_0a96c0e98fcc.png',
        sourceDots: [
          'assets/extracted/img_0a96c0e98fcc.png',
          'assets/extracted/img_557e6bdaffd1.png',
          'assets/extracted/img_14e29c112de3.png'
        ],
        likes: 128,
        liked: true,
        favorite: true,
        readTime: '约需 4 分钟',
        wordCount: '6,840 字',
        bullets: [
          '机柜热设计功耗突破临界点，冷板式与浸没式液冷方案排产同比显著提升。',
          '核心铜缆背板与高速光模块交付周期缩短至 6 周以内，爬坡加速。',
          '头部代工厂资本开支上修，二季度验证节点临近。'
        ],
        metrics: [
          { value: '+42%', label: '液冷排产同比' },
          { value: '1,200W', label: '单卡功耗上限' },
          { value: '94%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、机柜散热方案切换时间表与产能瓶颈',
            text: '随着单卡 TDP 迈过千瓦关口，风冷机柜已无法满足高密度集群散热需求。调研显示北美四大云厂 Q1 液冷机柜招标占比已升至 58%，快接头与 CDU 分配单元成为核心瓶颈。'
          },
          {
            heading: '二、交叉信源与风向标核验',
            text: '中金电子与硅谷观察社同日纪要亦印证了 Q2 液冷模组排产上修趋势，点击底部可参与本期风向标核验。'
          }
        ]
      },
      {
        id: 'intel-pboc-liquidity',
        title: '央行最新流动性工具落地解读，十余家券商固收团队深度拆解',
        shortTitle: '央行最新流动性工具落地解读，十余家券商固收团队深度拆解',
        summary: '中长期资金投放机制微调，短端利率波动区间进一步收敛，国债买卖与买断式逆回购协同发力。',
        category: '全球宏观',
        subCategories: ['全球宏观', '宏观金融'],
        tagLabel: '宏观金融',
        badgeTop: '宏观金融',
        badgeBottom: '一手源',
        source: '央行公告 · 固收联席组',
        shortSource: '中金宏观研究组',
        sourceCount: 3,
        timeLabel: '08:02 更新',
        rankTag: '# 今日焦点榜 NO.1',
        verified: true,
        isBrief: true,
        isSourceDoc: true,
        isReport: true,
        folderId: 'macro-finance',
        folderName: '全球宏观与央行',
        thumb: 'assets/extracted/img_bf8fd8bd73b2.jpg',
        sourceAvatar: 'assets/extracted/img_557e6bdaffd1.png',
        sourceDots: [
          'assets/extracted/img_0a96c0e98fcc.png',
          'assets/extracted/img_557e6bdaffd1.png',
          'assets/extracted/img_14e29c112de3.png'
        ],
        likes: 96,
        liked: false,
        favorite: true,
        readTime: '约需 3 分钟',
        wordCount: '4,520 字',
        bullets: [
          '买断式逆回购操作频率提升，平滑跨月与缴税期流动性扰动。',
          '短端资金利率中枢保持平稳，长端收益率曲线斜率温和修复。',
          '十余家头部券商固收团队预计年内降准仍有空间。'
        ],
        metrics: [
          { value: '10+', label: '交叉研报机构' },
          { value: '01:05', label: '早八语音时长' },
          { value: '96%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、工具箱协同机制与操作节奏',
            text: '本次流动性工具设计更注重期限搭配，3 个月与 6 个月期买断式逆回购有效填补了 MLF 缩量后的中长期资金缺口。'
          },
          {
            heading: '二、债市定价与机构配置偏好',
            text: '多家大行与城农商行近期明显增配中短期限利率债及高等级信用债，杠杆率维持在合理中性区间。'
          }
        ]
      },
      {
        id: 'intel-eu-ev',
        title: '欧洲新能源车关税新政落地，头部车企本地化建厂进度追踪',
        shortTitle: '欧洲新能源关税新政落地，车企本土建厂进度追踪',
        summary: '东欧组装基地明年一季度投产，CKD 散件出口与本地电芯配套并行，单车成本影响可控。',
        category: '新能源',
        subCategories: ['新能源', '产业出海'],
        tagLabel: '新能源',
        badgeTop: '新能源',
        badgeBottom: '已核验',
        source: '出海产业研究 · 汽车组',
        shortSource: '出海供应链周刊',
        sourceCount: 4,
        timeLabel: '07:45 更新',
        rankTag: '# 出海产业榜 NO.2',
        verified: true,
        isBrief: true,
        isSourceDoc: false,
        isReport: true,
        folderId: 'ev-overseas',
        folderName: '新能源出海台账',
        thumb: 'assets/extracted/img_199a2b3fe678.jpg',
        sourceAvatar: 'assets/extracted/img_8a84581c752b.png',
        sourceDots: [
          'assets/extracted/img_8a84581c752b.png',
          'assets/extracted/img_c68ebbbfb812.png',
          'assets/extracted/img_faa2a5978be6.png'
        ],
        likes: 84,
        liked: false,
        favorite: true,
        readTime: '约需 4 分钟',
        wordCount: '5,180 字',
        bullets: [
          '匈牙利与波兰基地总装线已完成设备联调，明年 Q1 正式爬坡。',
          '插混车型不在本轮反补贴附加税覆盖范围，出口结构快速切换。',
          '配套锂电与结构件厂商同步跟进本地化认证。'
        ],
        metrics: [
          { value: 'Q1', label: '东欧产线投产' },
          { value: '4 个', label: '一手信源交叉' },
          { value: '91%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、欧盟终裁税率下的产能重构',
            text: '面对差异化关税税率，国内头部整车厂加速向匈牙利、西班牙及土耳其等区域转移总装环节，规避整车直接进口壁垒。'
          },
          {
            heading: '二、供应链跟随出海的利润弹性',
            text: '热管理阀件、轻量化压铸件及高压线束厂凭借海外本地交付能力，毛利率较国内同业高出 4-6 个百分点。'
          }
        ]
      },
      {
        id: 'intel-cowos-hbm',
        title: 'CoWoS 先进封装产能排期更新：明年二季度供需缺口测算',
        shortTitle: 'CoWoS 先进封装产能排期更新：明年二季度供需缺口测算',
        summary: '台积电 CoWoS 2027 产能指引上修 28%，HBM4 堆叠良率突破，存储原厂资本开支显著向先进封装倾斜。',
        category: '半导体',
        subCategories: ['半导体', 'AI 算力'],
        tagLabel: '硬核芯片',
        badgeTop: '半导体',
        badgeBottom: '一手源',
        source: '半导体前沿 · 中金电子组',
        shortSource: '半导体前沿',
        sourceCount: 3,
        timeLabel: '昨天',
        rankTag: '# 芯片产业榜 NO.3',
        verified: true,
        isBrief: true,
        isSourceDoc: true,
        isReport: true,
        folderId: 'ai-chip',
        folderName: 'AI 算力与芯片追踪',
        thumb: 'assets/media/chip-photo.jpg',
        sourceAvatar: 'assets/media/avatar_cicc_semi.png',
        sourceDots: [
          'assets/extracted/img_0a96c0e98fcc.png',
          'assets/extracted/img_557e6bdaffd1.png'
        ],
        likes: 73,
        liked: false,
        favorite: false,
        readTime: '约需 5 分钟',
        wordCount: '7,200 字',
        bullets: [
          'CoWoS-L 成为新一代 AI 加速器主流方案，晶圆级封装面积扩大 2.5 倍。',
          'HBM4 12 层堆叠混合键合良率突破关键门槛，下半年进入送样期。',
          'OSAT 封测大厂加速承接溢出产能，设备交付周期维持紧平衡。'
        ],
        metrics: [
          { value: '+28%', label: '产能指引上修' },
          { value: '12 层', label: 'HBM4 堆叠进展' },
          { value: '93%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、晶圆代工与封测产能扩建节奏',
            text: '嘉义与南科新厂设备装机进度提前约 1 个季度，主要满足北美大客户下一代 GPU 与自研 ASIC 芯片流片需求。'
          },
          {
            heading: '二、国产先进封装与测试设备替代窗口',
            text: '减薄机、临时键合与晶圆级测试分选机订单环比增长明显，本土供应链验证节奏持续加快。'
          }
        ]
      },
      {
        id: 'intel-claude-next',
        title: 'Claude 推出新一代模型，实测表现令开发者震惊瘫坐',
        shortTitle: 'Claude 推出新一代模型，实测表现令开发者震惊瘫坐',
        summary: '复杂代码重构、多文件调试与长上下文推理延迟显著下降，开源推理模型成本同步下探，端侧 Agent 商业化加速。',
        category: 'AI 算力',
        subCategories: ['AI 算力', '大模型'],
        tagLabel: '大模型热议',
        badgeTop: '大模型',
        badgeBottom: '未核验',
        source: '极客前线',
        shortSource: '极客前线',
        sourceCount: 2,
        timeLabel: '昨天',
        rankTag: '# 大模型热议',
        verified: false,
        isBrief: true,
        isSourceDoc: false,
        isReport: false,
        folderId: 'ai-chip',
        folderName: 'AI 算力与芯片追踪',
        thumb: 'assets/extracted/img_f2dbafff3d4c.jpg',
        sourceAvatar: 'assets/extracted/img_557e6bdaffd1.png',
        sourceDots: [
          'assets/extracted/img_557e6bdaffd1.png',
          'assets/extracted/img_0a96c0e98fcc.png'
        ],
        likes: 2305,
        liked: false,
        favorite: true,
        readTime: '约需 3 分钟',
        wordCount: '3,980 字',
        bullets: [
          'SWE-bench 复杂工程任务一次性通过率刷新行业纪录。',
          '工具调用稳定度提升，适合长时间自主执行的多步骤研发任务。',
          '端侧轻量化蒸馏模型推动本地 IDE 补全成本大幅下降。'
        ],
        metrics: [
          { value: '1/10', label: '推理成本降幅' },
          { value: '200K', label: '稳定上下文' },
          { value: '82%', label: '交叉验证度' }
        ],
        bodySections: [
          {
            heading: '一、工程编码与多 Agent 协作实测',
            text: '在真实开源项目重构测试中，新模型在跨模块依赖识别、测试自愈与边界条件校验上的表现远超上一代版本。'
          },
          {
            heading: '二、推理成本曲线与企业 SaaS 定价冲击',
            text: '按 Token 计费的软件自动化工作流正加速替代传统按席位收费的辅助工具。'
          }
        ]
      },
      {
        id: 'intel-gemini-bf',
        title: 'Gemini 黑色星期五开启，算力与会员权益限时直降',
        shortTitle: 'Gemini 黑色星期五开启，算力与会员权益限时直降',
        summary: 'API 批处理与长上下文缓存折扣叠加开发者订阅优惠，多模态理解调用成本进入普惠区间。',
        category: 'AI 算力',
        subCategories: ['AI 算力', '消费前沿'],
        tagLabel: '黑五情报',
        badgeTop: 'AI 算力',
        badgeBottom: '简报',
        source: 'AI 消费指南',
        shortSource: 'AI 消费指南',
        sourceCount: 2,
        timeLabel: '2天前',
        rankTag: '# 开发者关注',
        verified: true,
        isBrief: true,
        isSourceDoc: false,
        isReport: false,
        folderId: 'ai-chip',
        folderName: 'AI 算力与芯片追踪',
        thumb: 'assets/extracted/img_1adcfece5872.jpg',
        sourceAvatar: 'assets/extracted/img_8a84581c752b.png',
        sourceDots: ['assets/extracted/img_8a84581c752b.png'],
        likes: 1480,
        liked: false,
        favorite: false,
        readTime: '约需 2 分钟',
        wordCount: '2,400 字',
        bullets: [
          '多模态视频与长文档解析额度翻倍，适合批量研报抽取场景。',
          '企业级合规配额支持跨区域路由与稳定 QPS 保障。'
        ],
        metrics: [
          { value: '-50%', label: '批处理成本' },
          { value: '2M', label: '上下文窗口' },
          { value: '89%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、开发者生态价格战持续深化',
            text: '主流云厂商通过上下文缓存与批处理优惠锁定重度 AI 应用流量，高并发知识库检索性价比大幅提高。'
          }
        ]
      },
      {
        id: 'intel-foreign-flow',
        title: '外资机构密集调研核心资产，这些赛道成加仓重点',
        shortTitle: '外资机构密集调研核心资产，这些赛道成加仓重点',
        summary: '亚太主权基金与长线多头近两周调研频次环比翻倍，电网设备出海、高股息红利与国产算力链获重点关注。',
        category: '全球宏观',
        subCategories: ['全球宏观', '宏观金融'],
        tagLabel: '全球视野',
        badgeTop: '全球宏观',
        badgeBottom: '已核验',
        source: '沪上财经眼',
        shortSource: '沪上财经眼',
        sourceCount: 4,
        timeLabel: '2天前',
        rankTag: '# 机构风向榜',
        verified: true,
        isBrief: false,
        isSourceDoc: true,
        isReport: true,
        folderId: 'macro-finance',
        folderName: '全球宏观与央行',
        thumb: 'assets/extracted/img_d4c2b9735901.jpg',
        sourceAvatar: 'assets/extracted/img_14e29c112de3.png',
        sourceDots: [
          'assets/extracted/img_14e29c112de3.png',
          'assets/extracted/img_557e6bdaffd1.png'
        ],
        likes: 892,
        liked: false,
        favorite: false,
        readTime: '约需 3 分钟',
        wordCount: '4,100 字',
        bullets: [
          '特高压与变压器出海企业海外订单能见度延伸至 2027 年。',
          '自由现金流充沛的现金牛龙头继续获得外资低波配置青睐。'
        ],
        metrics: [
          { value: '2.1x', label: '调研频次环比' },
          { value: '4 个', label: '机构交叉印证' },
          { value: '90%', label: '信源可信度' }
        ],
        bodySections: [
          {
            heading: '一、长线外资持仓偏好迁移',
            text: '调研纪要显示，海外长线资金更加看重资本开支自律、分红回购率及海外产能本地化抗风险能力。'
          }
        ]
      }
    ],
    folders: [
      { id: 'ai-chip', name: 'AI 算力与芯片追踪', tag: '硬核芯片', theme: 'folder-red', cover: 'assets/extracted/img_eeadb9f6b4e0.jpg', count: 4, updated: '今日更新', desc: '聚焦算力芯片、先进封装与液冷散热供应链一线情报。' },
      { id: 'ev-overseas', name: '新能源出海台账', tag: '产业出海', theme: 'folder-orange', cover: 'assets/extracted/img_82b2f0f2ce64.jpg', count: 1, updated: '3天前', desc: '追踪欧洲与东南亚整车出海及本地建厂。' },
      { id: 'macro-finance', name: '全球宏观与央行', tag: '宏观金融', theme: 'folder-blue', cover: 'assets/extracted/img_d4c2b9735901.jpg', count: 2, updated: '上周', desc: '汇集各国央行流动性工具、汇率与固收纪要。' },
      { id: 'consumer-channel', name: '消费龙头渠道调研', tag: '消费动销', theme: 'folder-rose', cover: 'assets/extracted/img_4ea18a7dacb3.jpg', count: 2, updated: '2天前', desc: '跟踪白酒、家电与商超终端动销及库存拐点。' },
      { id: 'aerospace-frontier', name: '商业航天与机器人', tag: '硬核前沿', theme: 'folder-indigo', cover: 'assets/extracted/img_eeadb9f6b4e0.jpg', count: 3, updated: '昨日更新', desc: '聚焦低轨卫星、具身机器人与算力基建。' },
      { id: 'semi-chain', name: '先进封装与供应链', tag: '半导体链', theme: 'folder-emerald', cover: 'assets/media/chip-photo.jpg', count: 2, updated: '今日更新', desc: '深入拆解 CoWoS-L、HBM4 测试良率与晶圆设备交付节奏。' }
    ],
    weeklyIssues: [
      {
        id: 'wk-49',
        issueNo: 49,
        dateRange: '12.02 – 12.06',
        publishDate: '12-06 周五',
        tag: 'AI 算力',
        title: 'GB300 液冷机柜招标加速与北美云厂 CapEx 复盘',
        cover: 'assets/extracted/img_eeadb9f6b4e0.jpg',
        readMinutes: 6,
        wordCount: '4.2千字',
        highlights: [
          '北美四大云厂 Q1 液冷招标占比升至 58%，单柜价值量上行约 26%。',
          '微软与 Meta 上修明年整柜交付指引，铜缆与电源排产持续趋紧。',
          '国内冷板验证节点前移至 1 月，头部模组厂海外认证壁垒走高。'
        ],
        relatedReportIds: ['intel-nvda-next', 'intel-cowos-hbm']
      },
      {
        id: 'wk-48',
        issueNo: 48,
        dateRange: '11.25 – 11.29',
        publishDate: '11-29 周五',
        tag: '宏观政策',
        title: '央行新流动性工具落地后的债市与外资回流拆解',
        cover: 'assets/extracted/img_bf8fd8bd73b2.jpg',
        readMinutes: 5,
        wordCount: '3.6千字',
        highlights: [
          '新设买断式逆回购平抑跨月资金波动，隔夜利率锚定在 1.65% 附近震荡收敛。',
          '长久期国债供给节奏已被险资与银行自营平稳承接，信用利差继续收窄。',
          '东南亚及中东主权长线资金连续三周净流入中国现金牛与出海工业龙头。'
        ],
        relatedReportIds: ['intel-pboc-liquidity', 'intel-foreign-flow']
      },
      {
        id: 'wk-47',
        issueNo: 47,
        dateRange: '11.18 – 11.22',
        publishDate: '11-22 周五',
        tag: '产业出海',
        title: '欧洲新能源关税终裁与东欧 CKD 本土建厂账本',
        cover: 'assets/extracted/img_199a2b3fe678.jpg',
        readMinutes: 7,
        wordCount: '4.8千字',
        highlights: [
          '欧盟确认满足本土装配增值率的东欧 CKD 产线适用豁免规则，单车净利弹性回升。',
          '匈牙利与波兰工业园本土电芯配套提速，明年 Q2 起欧洲市场份额有望迎来二次爬坡。',
          '整车厂与上游结构件企业开启联合出海定价，摊薄跨境物流与人工成本。'
        ],
        relatedReportIds: ['intel-eu-ev']
      },
      {
        id: 'wk-46',
        issueNo: 46,
        dateRange: '11.11 – 11.15',
        publishDate: '11-15 周五',
        tag: 'AI 算力',
        title: 'CoWoS-L 良率拐点与 HBM4 供应格局',
        cover: 'assets/media/chip-photo.jpg',
        readMinutes: 6,
        wordCount: '3.9千字',
        highlights: [
          '台积电嘉义新厂装机进度超预期半个月，CoWoS-L 封装良率稳定跨过 91% 商业线。',
          'HBM4 12 层堆叠混合键合测试耗时明显增加，上游量测与贴片机台交期维持高位。',
          'OSAT 外溢订单持续分流至头部封测厂，基板与载板稼动率环比改善 11 个百分点。'
        ],
        relatedReportIds: ['intel-cowos-hbm', 'intel-claude-next']
      },
      {
        id: 'wk-45',
        issueNo: 45,
        dateRange: '11.04 – 11.08',
        publishDate: '11-08 周五',
        tag: '硬核前沿',
        title: '头部模型多模态推理降本与端侧部署实测',
        cover: 'assets/extracted/img_f2dbafff3d4c.jpg',
        readMinutes: 5,
        wordCount: '3.4千字',
        highlights: [
          '新一代推理模型通过投机采样与 KV-Cache 压缩，百万 token 综合推理成本再降 38%。',
          '端侧 Agent 在办公长文档、多图对比与代码审查场景调用频次环比增长 2.4 倍。',
          '算力中心从纯预训练集群转向「预训练 + 低延迟推理集群」双轨 CapEx 分配。'
        ],
        relatedReportIds: ['intel-gemini-bf', 'intel-claude-next']
      }
    ],
    folderItemMap: {
      'ai-chip': ['intel-nvda-next', 'intel-cowos-hbm', 'intel-claude-next', 'intel-gemini-bf'],
      'ev-overseas': ['intel-eu-ev'],
      'macro-finance': ['intel-pboc-liquidity', 'intel-foreign-flow'],
      'consumer-channel': ['intel-foreign-flow', 'intel-eu-ev'],
      'aerospace-frontier': ['intel-claude-next', 'intel-gemini-bf', 'intel-nvda-next'],
      'semi-chain': ['intel-cowos-hbm', 'intel-nvda-next']
    },
    searchHistory: ['美联储降息', '新能源出海', '消费电子备货', '光伏产能出清', '创新药BD交易', '低空经济'],
    lastSearchQuery: '',
    notifications: [
      {
        id: 'noti-1',
        title: '早八速递已送达：今日 6 条结构化简报已就绪',
        desc: '央行流动性工具、英伟达液冷排产与欧洲关税新政已完成交叉核验。',
        time: '08:00',
        unread: true,
        reportId: 'intel-pboc-liquidity'
      },
      {
        id: 'noti-2',
        title: 'SemiAnalysis 发布突发更新：单卡 TDP 与液冷招标追踪',
        desc: '北美四大云厂 Q1 液冷机柜招标占比升至 58%，点击细读原文。',
        time: '09:12',
        unread: true,
        reportId: 'intel-nvda-next'
      },
      {
        id: 'noti-3',
        title: '风向标第 47 期已定论：核验命中奖励 +1 研报额度',
        desc: '您参与的欧洲新能源关税议题核验已结算，额度已发放到账户。',
        time: '昨天',
        unread: false,
        reportId: 'intel-eu-ev'
      }
    ],
    sources: [
      { id: 'src-semi', name: 'SemiAnalysis', tag: '一手机构', desc: '日更 2-3 篇 · 今日已更新', subscribed: true, morningPush: true },
      { id: 'src-cicc', name: '中金电子组', tag: '券商研报', desc: '实时推送 · 2小时前更新', subscribed: true, morningPush: true },
      { id: 'src-sv', name: '硅谷观察社', tag: '海外快讯', desc: '周更 4 篇 · 昨天更新', subscribed: true, morningPush: true },
      { id: 'src-geek', name: '极客前线', tag: '行业媒体', desc: '已暂停早八推送', subscribed: true, morningPush: false },
      { id: 'src-semi-ledger', name: '半导体产业台账', tag: '推荐信源', desc: '聚焦封装与设备验证', subscribed: false, morningPush: false },
      { id: 'src-overseas-weekly', name: '出海供应链周刊', tag: '推荐信源', desc: '欧洲/东南亚建厂追踪', subscribed: false, morningPush: false }
    ],
    reminders: {
      enabled: true,
      time: '08:00',
      frequency: '每天', // '每天' | '仅工作日' | '自定义'
      customDays: ['周一', '周二', '周三', '周四', '周五'],
      breakingPush: true,
      vanePush: true,
      autoPlayVoice: false,
      quietHours: '22:30 - 07:30',
      summaryStyle: '详细摘要',
      browserNotifyEnabled: false,
      trackedKeywords: [],
      lastTriggeredDate: '',
      suppressDateKey: '',
      pendingQuietDelivery: null,
      seenItemKeys: [],
      lastCheckAt: '',
      lastCheckSummary: ''
    },
    survey: {
      submitted: false,
      submittedAt: '',
      rewardClaimed: false,
      answers: null
    },
    notes: {} // reportId -> { id, text, quote, time }[]
  };
}

let state = loadState();

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    const mergedUser = { ...base.user, ...(parsed.user || {}) };
    if (!Array.isArray(mergedUser.offlineIds)) mergedUser.offlineIds = base.user.offlineIds;
    if (!Array.isArray(mergedUser.followedSources)) mergedUser.followedSources = base.user.followedSources;
    if (!Array.isArray(mergedUser.redeemedCoupons)) mergedUser.redeemedCoupons = [];
    if (!Array.isArray(mergedUser.topics) || !mergedUser.topics.length) mergedUser.topics = base.user.topics;
    mergedUser.industryWeights =
      parsed.user?.industryWeights && typeof parsed.user.industryWeights === 'object'
        ? { ...base.user.industryWeights, ...parsed.user.industryWeights }
        : { ...base.user.industryWeights };
    mergedUser.prefFlags =
      parsed.user?.prefFlags && typeof parsed.user.prefFlags === 'object'
        ? { ...base.user.prefFlags, ...parsed.user.prefFlags }
        : { ...base.user.prefFlags };
    if (typeof mergedUser.campaignClaimed !== 'boolean') {
      mergedUser.campaignClaimed = base.user.campaignClaimed;
    }
    if (!Array.isArray(mergedUser.radarSubscribedSectors)) {
      mergedUser.radarSubscribedSectors = base.user.radarSubscribedSectors;
    }
    if (!Array.isArray(mergedUser.followedTopicIds)) {
      mergedUser.followedTopicIds = base.user.followedTopicIds;
    }
    if (typeof mergedUser.weeklySubscribed !== 'boolean') {
      mergedUser.weeklySubscribed = base.user.weeklySubscribed;
    }
    if (!Array.isArray(mergedUser.weeklyCachedIds)) {
      mergedUser.weeklyCachedIds = base.user.weeklyCachedIds;
    }
    mergedUser.realNameAuth =
      parsed.user?.realNameAuth && typeof parsed.user.realNameAuth === 'object'
        ? { ...base.user.realNameAuth, ...parsed.user.realNameAuth }
        : base.user.realNameAuth;
    if (!Array.isArray(mergedUser.creditLogs) || !mergedUser.creditLogs.length) {
      mergedUser.creditLogs = base.user.creditLogs;
    }
    const mergedSurvey =
      parsed.survey && typeof parsed.survey === 'object'
        ? { ...base.survey, ...parsed.survey }
        : base.survey;
    const mergedReminders = { ...base.reminders, ...(parsed.reminders || {}) };
    if (!Array.isArray(mergedReminders.customDays) || !mergedReminders.customDays.length) {
      mergedReminders.customDays = base.reminders.customDays;
    }
    if (!Array.isArray(mergedReminders.trackedKeywords)) {
      mergedReminders.trackedKeywords = [];
    }
    if (!Array.isArray(mergedReminders.seenItemKeys)) {
      mergedReminders.seenItemKeys = [];
    }
    mergedReminders.browserNotifyEnabled = Boolean(mergedReminders.browserNotifyEnabled);
    const baseMap = base.folderItemMap || {};
    const parsedMap = parsed.folderItemMap && typeof parsed.folderItemMap === 'object' ? parsed.folderItemMap : {};
    const mergedFolderMap = { ...baseMap, ...parsedMap };
    const baseFolderById = new Map((base.folders || []).map((f) => [f.id, f]));
    let mergedFolders = base.folders;
    if (Array.isArray(parsed.folders) && parsed.folders.length) {
      const enriched = parsed.folders.map((f) => {
        const def = baseFolderById.get(f.id);
        return def ? { ...def, ...f, cover: f.cover || def.cover, theme: f.theme || def.theme } : f;
      });
      const existingIds = new Set(enriched.map((f) => f.id));
      const extras = (base.folders || []).filter((f) => !existingIds.has(f.id));
      mergedFolders = [...enriched, ...extras];
    }
    const baseIntelById = new Map((base.intelItems || []).map((item) => [item.id, item]));
    let mergedIntelItems = base.intelItems;
    if (Array.isArray(parsed.intelItems) && parsed.intelItems.length) {
      const enrichedIntel = parsed.intelItems.map((item) => {
        const def = baseIntelById.get(item.id);
        return def
          ? {
              ...def,
              ...item,
              isReport: def.isReport,
              isBrief: def.isBrief,
              isSourceDoc: def.isSourceDoc,
              badgeBottom: def.badgeBottom
            }
          : item;
      });
      const existingIntelIds = new Set(enrichedIntel.map((i) => i.id));
      const extraIntel = (base.intelItems || []).filter((i) => !existingIntelIds.has(i.id));
      mergedIntelItems = [...enrichedIntel, ...extraIntel];
    }
    return {
      ...base,
      ...parsed,
      user: mergedUser,
      survey: mergedSurvey,
      vaneVotes: { ...base.vaneVotes, ...(parsed.vaneVotes || {}) },
      pastVanes: Array.isArray(parsed.pastVanes) && parsed.pastVanes.length ? parsed.pastVanes : base.pastVanes,
      reminders: mergedReminders,
      intelItems: mergedIntelItems,
      folders: mergedFolders,
      weeklyIssues: Array.isArray(parsed.weeklyIssues) && parsed.weeklyIssues.length ? parsed.weeklyIssues : base.weeklyIssues,
      folderItemMap: mergedFolderMap,
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : base.searchHistory,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      sources: Array.isArray(parsed.sources) && parsed.sources.length ? parsed.sources : base.sources
    };
  } catch {
    return createInitialState();
  }
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 忽略配额限制 */
  }
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {
      /* 忽略订阅方错误 */
    }
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function resetDemoData() {
  try { sessionStorage.removeItem(RECENT_REPORTS); } catch { /* unavailable in private mode */ }
  liveIntelMap.clear();
  state = createInitialState();
  persist();
  return state;
}

function formatNowTime(withYear = false) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withYear ? `${d.getFullYear()}-${md}` : md;
}

function appendCreditLog(title, delta, type = 'reward') {
  if (!Array.isArray(state.user.creditLogs)) state.user.creditLogs = [];
  state.user.creditLogs = [
    {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      delta,
      time: formatNowTime(false),
      type
    },
    ...state.user.creditLogs
  ].slice(0, 30);
}

/* ------------------------------------------------------------------ */
/* 风向标投票                                                          */
/* ------------------------------------------------------------------ */

export function getVaneStats() {
  const { yesCount, noCount, userChoice } = state.vaneVotes;
  const total = Math.max(1, yesCount + noCount);
  const yesPct = Math.round((yesCount / total) * 100);
  const noPct = 100 - yesPct;
  const totalLabel = total >= 1000 ? `${(total / 1000).toFixed(1)}k` : String(total);
  return { yesCount, noCount, total, totalLabel, yesPct, noPct, userChoice };
}

export function voteVane(choice) {
  if (choice !== 'yes' && choice !== 'no') return { ...getVaneStats(), alreadyVoted: false };
  const prev = state.vaneVotes.userChoice;
  if (prev !== null) {
    return { ...getVaneStats(), alreadyVoted: true };
  }
  if (choice === 'yes') state.vaneVotes.yesCount += 1;
  else state.vaneVotes.noCount += 1;
  state.vaneVotes.userChoice = choice;
  state.user.verifiedCount += 1;
  persist();
  return { ...getVaneStats(), alreadyVoted: false };
}

export function getPastVanes() {
  return state.pastVanes || [];
}

export function getPastVaneById(id) {
  const list = getPastVanes();
  return list.find((v) => v.id === id) || list[0] || null;
}

export function addVaneEvidence(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return false;
  state.vaneVotes.evidences = [
    { id: `ev-${Date.now()}`, text: trimmed, time: '刚刚' },
    ...(state.vaneVotes.evidences || [])
  ];
  state.user.credits += 1;
  appendCreditLog('风向标提交佐证奖励', '+1 份', 'reward');
  persist();
  return true;
}

/* ------------------------------------------------------------------ */
/* 情报库、收藏与检索                                                  */
/* ------------------------------------------------------------------ */

export function registerLiveIntelItems(items = []) {
  for (const item of items) {
    if (!item || !item.id) continue;
    const saved = state.intelItems.find((it) => it.id === item.id);
    if (saved) {
      liveIntelMap.set(item.id, saved);
    } else {
      liveIntelMap.set(item.id, item);
    }
  }
}

function ensureIntelItemInState(id) {
  let target = state.intelItems.find((item) => item.id === id);
  if (target) return target;
  const live = liveIntelMap.get(id);
  if (!live) return null;
  target = clone(live);
  state.intelItems.unshift(target);
  liveIntelMap.set(id, target);
  return target;
}

export function getReportById(id) {
  return (
    state.intelItems.find((item) => item.id === id) ||
    liveIntelMap.get(id) ||
    state.intelItems[0]
  );
}

// Keep only opened public stories across reloads. An unknown ID must never
// resolve to the first demo report on the article screen.
export function resolveReportDetail(id) {
  let item = state.intelItems.find(entry => entry.id === id) || liveIntelMap.get(id);
  if (item && !item.isLive) return item;
  try {
    const recent = JSON.parse(sessionStorage.getItem(RECENT_REPORTS) || '[]');
    if (!item) {
      item = recent.find(entry => entry.id === id && entry.isLive);
      if (item) liveIntelMap.set(id, item);
    }
    if (item) {
      const next = [item, ...recent.filter(entry => entry.id !== id)].slice(0, 12);
      sessionStorage.setItem(RECENT_REPORTS, JSON.stringify(next));
    }
  } catch { /* The current session may have storage disabled or full. */ }
  return item || null;
}

export function filterHomeItems(category, tabMode = state.homeTab) {
  const cat = category || '全部';
  return state.intelItems.filter((item) => {
    const matchTab = tabMode === 'right' ? item.isSourceDoc : item.isBrief || item.isSourceDoc;
    if (!matchTab) return false;
    if (cat === '全部') return true;
    return item.category === cat || (item.subCategories || []).includes(cat);
  });
}

export function toggleFavorite(id) {
  const target = ensureIntelItemInState(id);
  if (!target) return false;
  target.favorite = !target.favorite;
  persist();
  return target.favorite;
}

export function clearAllFavorites() {
  state.intelItems.forEach((item) => {
    item.favorite = false;
  });
  persist();
}

export function getFavoriteItems(filterType = '全部') {
  const favs = state.intelItems.filter((item) => item.favorite);
  if (filterType === '全部') return favs;
  if (filterType === '今日简报') return favs.filter((i) => i.isBrief);
  if (filterType === '推荐图文') return favs.filter((i) => !i.isSourceDoc);
  if (filterType === '一手信源') return favs.filter((i) => i.isSourceDoc);
  return favs;
}

export function toggleLikeReport(id) {
  const target = ensureIntelItemInState(id);
  if (!target) return null;
  target.liked = !target.liked;
  target.likes += target.liked ? 1 : -1;
  persist();
  return target;
}

export function addReportNote(id, content, quote = '') {
  const text = String(content || '').trim();
  const cleanQuote = String(quote || '').trim();
  if (!text) return false;
  const list = state.notes[id] || [];
  state.notes[id] = [
    {
      id: `note-${Date.now()}`,
      text,
      quote: cleanQuote,
      time: formatNowTime(false),
      createdAt: Date.now()
    },
    ...list
  ];
  persist();
  return true;
}

export function deleteReportNote(reportId, noteId) {
  const list = state.notes[reportId];
  if (!Array.isArray(list)) return false;
  const next = list.filter((n) => n.id !== noteId);
  if (next.length === list.length) return false;
  if (next.length) state.notes[reportId] = next;
  else delete state.notes[reportId];
  persist();
  return true;
}

export function getAllNotesFlat() {
  const entries = [];
  Object.entries(state.notes || {}).forEach(([rid, list]) => {
    const rep = getReportById(rid);
    (list || []).forEach((n, idx) => {
      entries.push({
        noteId: n.id || `legacy-${rid}-${idx}`,
        reportId: rid,
        reportTitle: rep.shortTitle || rep.title,
        category: rep.category || '精选研报',
        text: n.text || '',
        quote: n.quote || '',
        time: n.time || '刚刚',
        createdAt: n.createdAt || 0
      });
    });
  });
  return entries.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function addSearchHistory(query) {
  const q = String(query || '').trim();
  if (!q) return;
  state.lastSearchQuery = q;
  state.searchHistory = [q, ...state.searchHistory.filter((item) => item !== q)].slice(0, 10);
  persist();
}

export function clearSearchHistory() {
  state.searchHistory = [];
  persist();
}

export function searchIntel(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q || q === '今日热搜' || q === '行业热榜') return state.intelItems;
  // 把常见组合词如 "AI 算力液冷" 拆词匹配，保证中文关键词搜索精确且友好
  const tokens = q.split(/\s+/).filter(Boolean);
  const direct = state.intelItems.filter((item) => {
    const bodyText = (item.bodySections || []).map((s) => `${s.heading} ${s.text}`).join(' ');
    const haystack = [
      item.title,
      item.shortTitle,
      item.summary,
      item.category,
      ...(item.subCategories || []),
      item.tagLabel,
      item.source,
      item.shortSource,
      item.folderName,
      ...(item.bullets || []),
      bodyText
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok)) || haystack.includes(q);
  });
  if (direct.length > 0) return direct;

  // 针对搜索发现/行业热榜预设芯片做轻量语义映射（未命中仍返回 [] 以支持空态）
  const aliasGroups = [
    {
      keys: ['美联储', '降息', '红利', '高股息', '宏观', '策略', '央行', '货币', '消费', '白酒', '家电', '银发'],
      ids: ['intel-pboc-liquidity', 'intel-foreign-flow']
    },
    {
      keys: ['新能源', '光伏', '固态电池', '出海', '特高压', '电网', '汽车', '车企', '建厂', '税改', '东南亚', '欧洲'],
      ids: ['intel-eu-ev', 'intel-foreign-flow']
    },
    {
      keys: ['算力', '芯片', '半导体', 'cowos', 'hbm', '液冷', '光模块', '云厂', '开支', '封装', '消费电子', '中金', 'semianalysis', '国泰'],
      ids: ['intel-nvda-next', 'intel-cowos-hbm']
    },
    {
      keys: ['大模型', 'agent', 'claude', 'gemini', 'ai', '闭门会', '创新药', '医疗', '航天', '低空', '机器人'],
      ids: ['intel-claude-next', 'intel-gemini-bf', 'intel-nvda-next']
    }
  ];
  const matchedIds = new Set();
  for (const grp of aliasGroups) {
    if (grp.keys.some((k) => q.includes(k))) {
      grp.ids.forEach((id) => matchedIds.add(id));
    }
  }
  if (!matchedIds.size) return [];
  return state.intelItems.filter((item) => matchedIds.has(item.id));
}

export function createFolder(name, desc = '') {
  const trimmed = String(name || '').trim();
  if (!trimmed) return null;
  const folder = {
    id: `folder-${Date.now()}`,
    name: trimmed,
    tag: '自定义专题',
    theme: 'folder-emerald',
    cover: 'assets/extracted/img_eeadb9f6b4e0.jpg',
    count: 1,
    updated: '刚刚创建',
    desc: desc || '自定义追踪专题收藏夹。'
  };
  state.folders = [folder, ...state.folders];
  state.folderItemMap = { ...(state.folderItemMap || {}), [folder.id]: ['intel-nvda-next'] };
  persist();
  return folder;
}

export function updateFolder(id, patch = {}) {
  const folder = state.folders.find((f) => f.id === id);
  if (!folder) return null;
  if (typeof patch.name === 'string' && patch.name.trim()) {
    folder.name = patch.name.trim();
  }
  if (typeof patch.desc === 'string') {
    folder.desc = patch.desc.trim() || folder.desc;
  }
  folder.updated = '刚刚更新';
  persist();
  return folder;
}

export function getFolderItems(folderId) {
  const map = state.folderItemMap || {};
  let ids = map[folderId];
  if (!Array.isArray(ids)) {
    ids = state.intelItems.filter((i) => i.folderId === folderId).map((i) => i.id);
  }
  const seen = new Set();
  const list = [];
  ids.forEach((rid) => {
    if (seen.has(rid)) return;
    seen.add(rid);
    const found = state.intelItems.find((i) => i.id === rid);
    if (found) list.push(found);
  });
  return list;
}

export function addItemToFolder(folderId, reportId) {
  const folder = state.folders.find((f) => f.id === folderId);
  const item = state.intelItems.find((i) => i.id === reportId);
  if (!folder || !item) return false;
  if (!state.folderItemMap) state.folderItemMap = {};
  const prev = Array.isArray(state.folderItemMap[folderId]) ? state.folderItemMap[folderId] : [];
  if (prev.includes(reportId)) return false;
  const next = [reportId, ...prev];
  state.folderItemMap[folderId] = next;
  folder.count = next.length;
  folder.updated = '刚刚更新';
  persist();
  return true;
}

export function removeItemsFromFolder(folderId, reportIds = []) {
  const folder = state.folders.find((f) => f.id === folderId);
  if (!folder) return [];
  const removeSet = new Set(reportIds);
  if (!state.folderItemMap) state.folderItemMap = {};
  const prev = Array.isArray(state.folderItemMap[folderId])
    ? state.folderItemMap[folderId]
    : state.intelItems.filter((i) => i.folderId === folderId).map((i) => i.id);
  const next = prev.filter((id) => !removeSet.has(id));
  state.folderItemMap[folderId] = next;
  folder.count = next.length;
  folder.updated = '刚刚更新';
  persist();
  return getFolderItems(folderId);
}

/* ------------------------------------------------------------------ */
/* 用户、Pro 会员、通知、信源与提醒设置                                 */
/* ------------------------------------------------------------------ */

export function setHomeTab(tab) {
  state.homeTab = tab === 'right' ? 'right' : 'left';
  persist();
}

export function setHomeCategory(cat) {
  state.homeCategory = cat || '全部';
  persist();
}

export function updateUserProfile(patch) {
  state.user = { ...state.user, ...patch };
  persist();
}

export function saveIndustryPrefs({ topics, industryWeights, prefFlags } = {}) {
  const cleanTopics = Array.isArray(topics)
    ? [...new Set(topics.map((t) => String(t || '').trim()).filter(Boolean))]
    : state.user.topics;
  if (!cleanTopics.length) {
    return { ok: false, message: '请至少保留 1 个关注赛道' };
  }
  const baseWeights = state.user.industryWeights || createInitialState().user.industryWeights;
  const nextWeights = { ...baseWeights };
  if (industryWeights && typeof industryWeights === 'object') {
    Object.keys(industryWeights).forEach((key) => {
      const val = Number(industryWeights[key]);
      if (Number.isFinite(val)) {
        nextWeights[key] = Math.min(5, Math.max(1, Math.round(val)));
      }
    });
  }
  const baseFlags = state.user.prefFlags || createInitialState().user.prefFlags;
  const nextFlags =
    prefFlags && typeof prefFlags === 'object'
      ? {
          verifiedFirst:
            typeof prefFlags.verifiedFirst === 'boolean' ? prefFlags.verifiedFirst : baseFlags.verifiedFirst,
          muteUnfollowedAlerts:
            typeof prefFlags.muteUnfollowedAlerts === 'boolean'
              ? prefFlags.muteUnfollowedAlerts
              : baseFlags.muteUnfollowedAlerts
        }
      : { ...baseFlags };

  state.user.topics = cleanTopics;
  state.user.industryWeights = nextWeights;
  state.user.prefFlags = nextFlags;
  persist();
  return { ok: true, user: state.user };
}

export function claimSearchCampaignReward() {
  if (state.user.campaignClaimed) {
    return {
      ok: false,
      alreadyClaimed: true,
      credits: state.user.credits,
      message: '活动研报礼包已领取，可在研报额度中查看'
    };
  }
  state.user.campaignClaimed = true;
  state.user.credits += 3;
  appendCreditLog('「看情报 一点就有」活动研报礼包', '+3 份', 'reward');
  persist();
  return {
    ok: true,
    newlyClaimed: true,
    credits: state.user.credits,
    message: '领取成功！+3 份研报额度已存入账户'
  };
}

export function toggleRadarSectorSubscribe(sectorName) {
  const clean = String(sectorName || '').trim();
  if (!clean) return { subscribed: false, list: state.user.radarSubscribedSectors || [] };
  const list = Array.isArray(state.user.radarSubscribedSectors) ? state.user.radarSubscribedSectors : [];
  const exists = list.includes(clean);
  state.user.radarSubscribedSectors = exists ? list.filter((s) => s !== clean) : [clean, ...list];
  persist();
  return { subscribed: !exists, list: state.user.radarSubscribedSectors };
}

export function toggleFollowTopic(folderId) {
  const clean = String(folderId || '').trim();
  if (!clean) return { followed: false, ids: state.user.followedTopicIds || [] };
  const list = Array.isArray(state.user.followedTopicIds) ? state.user.followedTopicIds : [];
  const exists = list.includes(clean);
  state.user.followedTopicIds = exists ? list.filter((id) => id !== clean) : [clean, ...list];
  persist();
  return { followed: !exists, ids: state.user.followedTopicIds };
}

export function toggleWeeklySubscribe() {
  state.user.weeklySubscribed = !Boolean(state.user.weeklySubscribed);
  persist();
  return state.user.weeklySubscribed;
}

export function toggleWeeklyCache(issueId) {
  const clean = String(issueId || '').trim();
  if (!clean) return { cached: false, ids: state.user.weeklyCachedIds || [] };
  const list = Array.isArray(state.user.weeklyCachedIds) ? state.user.weeklyCachedIds : [];
  const exists = list.includes(clean);
  state.user.weeklyCachedIds = exists ? list.filter((id) => id !== clean) : [clean, ...list];
  persist();
  return { cached: !exists, ids: state.user.weeklyCachedIds };
}

export function signInDaily() {
  if (state.user.signedInToday) return false;
  state.user.signedInToday = true;
  state.user.streakDays += 1;
  state.user.credits += 2;
  appendCreditLog('每日早读连续打卡奖励', '+2 份', 'reward');
  persist();
  return true;
}

export function activateProDemo(planName = '连续包年 ¥198') {
  state.user.isPro = true;
  state.user.proPlan = planName;
  persist();
}

export function cancelProDemo() {
  state.user.isPro = false;
  state.user.proPlan = null;
  persist();
}

export function getUnreadNotificationCount() {
  return state.notifications.filter((n) => n.unread).length;
}

export function markNotificationRead(id) {
  const target = state.notifications.find((n) => n.id === id);
  if (target && target.unread) {
    target.unread = false;
    persist();
  }
}

export function markAllNotificationsRead() {
  state.notifications.forEach((n) => {
    n.unread = false;
  });
  persist();
}

export function addNotification(entry = {}) {
  const title = String(entry.title || '').trim();
  if (!title) return { added: false, item: null };
  const dedupeKey = String(entry.dedupeKey || '').trim();
  if (dedupeKey && state.notifications.some((n) => n.dedupeKey === dedupeKey)) {
    return { added: false, item: null };
  }
  const item = {
    id: entry.id || `noti-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    title,
    desc: String(entry.desc || '').trim(),
    time: String(entry.time || formatNowTime(false)),
    unread: entry.unread !== false,
    reportId: entry.reportId ? String(entry.reportId) : '',
    query: entry.query ? String(entry.query) : '',
    sourceUrl: entry.sourceUrl ? String(entry.sourceUrl) : '',
    kind: entry.kind ? String(entry.kind) : 'reminder',
    dedupeKey,
    reportPayload: entry.reportPayload && typeof entry.reportPayload === 'object' ? clone(entry.reportPayload) : null
  };
  state.notifications = [item, ...state.notifications].slice(0, 40);
  persist();
  return { added: true, item };
}

export function toggleSourceMorningPush(id) {
  const src = state.sources.find((s) => s.id === id);
  if (!src) return null;
  src.morningPush = !src.morningPush;
  src.desc = src.morningPush ? '日更追踪 · 已开启早八推送' : '已暂停早八推送';
  persist();
  return src;
}

export function toggleSourceSubscribe(id) {
  const src = state.sources.find((s) => s.id === id);
  if (!src) return null;
  src.subscribed = !src.subscribed;
  if (src.subscribed) {
    src.morningPush = true;
    src.desc = '今日订阅 · 已开启早八推送';
    if (!state.user.followedSources.includes(src.name)) {
      state.user.followedSources = [src.name, ...state.user.followedSources];
    }
  } else {
    state.user.followedSources = state.user.followedSources.filter((n) => n !== src.name);
  }
  persist();
  return src;
}

export function isSourceFollowed(sourceName) {
  const clean = String(sourceName || '').trim();
  if (!clean) return false;
  return (state.user.followedSources || []).includes(clean);
}

export function toggleFollowSourceByName(sourceName) {
  const clean = String(sourceName || '').trim();
  if (!clean) return false;
  const list = Array.isArray(state.user.followedSources) ? state.user.followedSources : [];
  const exists = list.includes(clean);
  state.user.followedSources = exists ? list.filter((n) => n !== clean) : [clean, ...list];
  const matchedSrc = state.sources.find((s) => s.name === clean);
  if (matchedSrc) {
    matchedSrc.subscribed = !exists;
    if (matchedSrc.subscribed) matchedSrc.morningPush = true;
  }
  persist();
  return !exists;
}

export function toggleOfflineCache(reportId) {
  const list = Array.isArray(state.user.offlineIds) ? state.user.offlineIds : [];
  const exists = list.includes(reportId);
  state.user.offlineIds = exists ? list.filter((id) => id !== reportId) : [reportId, ...list];
  persist();
  return { cached: !exists, ids: state.user.offlineIds };
}

export function clearOfflineCache() {
  state.user.offlineIds = [];
  persist();
  return [];
}

export function completeAnalystVerify(org = '', focus = '') {
  const newlyVerified = !state.user.verifiedAnalyst;
  state.user.verifiedAnalyst = true;
  if (org) state.user.verifyOrg = String(org).trim();
  if (focus) state.user.verifyFocus = String(focus).trim();
  if (newlyVerified) {
    state.user.credits += 1;
    appendCreditLog('完成身份核验奖励', '+1 份', 'reward');
  }
  persist();
  return { newlyVerified, user: state.user };
}

function maskChineseName(name) {
  const s = String(name || '').trim();
  if (!s) return '*';
  if (s.length <= 2) return `${s[0]}*`;
  return `${s[0]}${'*'.repeat(s.length - 1)}`;
}

function maskIdCardNumber(idNum) {
  const s = String(idNum || '').trim().toUpperCase();
  if (s.length <= 6) return `${s.slice(0, 2)}****`;
  const keepHead = Math.min(4, Math.floor(s.length / 3));
  const keepTail = Math.min(4, Math.floor(s.length / 3));
  const starLen = Math.max(4, s.length - keepHead - keepTail);
  return `${s.slice(0, keepHead)}${'*'.repeat(starLen)}${s.slice(-keepTail)}`;
}

function maskMobilePhone(phone) {
  const s = String(phone || '').trim();
  if (s.length < 7) return s;
  return `${s.slice(0, 3)}****${s.slice(-4)}`;
}

/**
 * 提交正规身份证/证件实名认证（脱敏存储摘要，不暴露明文证件号）
 */
export function submitRealNameAuth({
  realName = '',
  idType = '居民身份证',
  idNumber = '',
  phone = '',
  idCardFrontUploaded = false,
  idCardBackUploaded = false
} = {}) {
  const cleanName = String(realName || '').trim();
  const cleanType = String(idType || '居民身份证').trim();
  const cleanId = String(idNumber || '').trim().replace(/\s+/g, '').toUpperCase();
  const cleanPhone = String(phone || '').trim().replace(/\s+/g, '');

  if (cleanName.length < 2 || cleanName.length > 12) {
    return { ok: false, field: 'realName', message: '请输入 2–12 位身份证件上的真实姓名' };
  }
  if (cleanType === '居民身份证') {
    const idReg = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dX]$/;
    if (!idReg.test(cleanId)) {
      return { ok: false, field: 'idNumber', message: '请输入规范的 18 位居民身份证号码' };
    }
  } else if (!/^[A-Z0-9]{6,20}$/.test(cleanId)) {
    return { ok: false, field: 'idNumber', message: `请输入有效的${cleanType}号码（6–20 位字母或数字）` };
  }
  if (!/^1[3-9]\d{9}$/.test(cleanPhone)) {
    return { ok: false, field: 'phone', message: '请输入有效的 11 位中国大陆手机号' };
  }

  const prevVerified = Boolean(state.user.realNameAuth?.verified);
  const newlyVerified = !prevVerified && !state.user.verifiedAnalyst;
  const maskedName = maskChineseName(cleanName);
  const maskedId = maskIdCardNumber(cleanId);
  const maskedPhone = maskMobilePhone(cleanPhone);

  state.user.verifiedAnalyst = true;
  state.user.realNameAuth = {
    verified: true,
    realName: maskedName,
    idType: cleanType,
    maskedName,
    maskedId,
    phone: maskedPhone,
    idCardFrontUploaded: Boolean(idCardFrontUploaded),
    idCardBackUploaded: Boolean(idCardBackUploaded),
    verifiedAt: formatNowTime(true),
    certNo: `GD-${String(Date.now()).slice(-8)}`
  };
  if (newlyVerified) {
    state.user.credits += 1;
    appendCreditLog('完成实名认证奖励', '+1 份', 'reward');
  }
  persist();
  return { ok: true, newlyVerified, realNameAuth: state.user.realNameAuth, user: state.user };
}

export function resetRealNameAuth() {
  state.user.verifiedAnalyst = false;
  state.user.realNameAuth = createInitialState().user.realNameAuth;
  persist();
  return state.user.realNameAuth;
}

export function submitSurveyFeedback(answers) {
  const firstReward = !state.survey?.rewardClaimed;
  state.survey = {
    submitted: true,
    submittedAt: formatNowTime(true),
    rewardClaimed: true,
    answers: clone(answers || {})
  };
  if (firstReward) {
    state.user.credits += 1;
    appendCreditLog('完成产品体验调研问卷奖励', '+1 份', 'reward');
  }
  persist();
  return { firstReward, survey: state.survey, user: state.user };
}

export function redeemCouponDemo(code = 'GUDA2026') {
  const normalized = String(code || 'GUDA2026').trim().toUpperCase();
  if (!normalized) return { ok: false, message: '请输入有效兑换码' };
  const used = Array.isArray(state.user.redeemedCoupons) ? state.user.redeemedCoupons : [];
  if (used.includes(normalized)) {
    return { ok: false, alreadyRedeemed: true, message: `兑换码 ${normalized} 已使用过，请勿重复兑换` };
  }
  state.user.redeemedCoupons = [normalized, ...used];
  if (normalized.includes('PRO')) {
    state.user.isPro = true;
    state.user.proPlan = '兑换码 7 天体验 Pro';
    appendCreditLog(`兑换码激活 Pro 权益（${normalized}）`, '7天Pro', 'reward');
    persist();
    return { ok: true, message: '兑换成功！已开启 7 天演示 Pro 会员权益' };
  }
  state.user.credits += 3;
  appendCreditLog(`兑换码兑换额度（${normalized}）`, '+3 份', 'reward');
  persist();
  return { ok: true, message: `兑换成功！+3 份研报解锁额度已到账（当前 ${state.user.credits} 份）` };
}

export function addCustomSource(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return null;
  const item = {
    id: `src-${Date.now()}`,
    name: trimmed,
    tag: 'RSS 订阅',
    desc: '刚导入 · 自动追踪最新更新',
    subscribed: true,
    morningPush: true
  };
  state.sources = [item, ...state.sources];
  if (!state.user.followedSources.includes(trimmed)) {
    state.user.followedSources = [trimmed, ...(state.user.followedSources || [])];
  }
  persist();
  return item;
}

export function updateReminders(patch) {
  state.reminders = { ...state.reminders, ...patch };
  persist();
  return state.reminders;
}

export function addTrackedKeyword(rawKeyword) {
  const keyword = String(rawKeyword || '').replace(/\s+/g, ' ').trim();
  if (!keyword) {
    return { ok: false, message: '请输入要追踪的关键词或主题', list: state.reminders.trackedKeywords || [] };
  }
  if (keyword.length > 24) {
    return { ok: false, message: '关键词长度请控制在 24 字以内', list: state.reminders.trackedKeywords || [] };
  }
  const list = Array.isArray(state.reminders.trackedKeywords) ? [...state.reminders.trackedKeywords] : [];
  if (list.some((k) => k.toLowerCase() === keyword.toLowerCase())) {
    return { ok: false, message: `「${keyword}」已在追踪列表中`, list };
  }
  if (list.length >= 12) {
    return { ok: false, message: '最多同时追踪 12 个自定义关键词，请先移除旧词', list };
  }
  state.reminders.trackedKeywords = [keyword, ...list];
  persist();
  return { ok: true, keyword, list: state.reminders.trackedKeywords, message: `已添加关键词追踪「${keyword}」` };
}

export function removeTrackedKeyword(rawKeyword) {
  const target = String(rawKeyword || '').trim().toLowerCase();
  const list = Array.isArray(state.reminders.trackedKeywords) ? state.reminders.trackedKeywords : [];
  const next = list.filter((k) => k.toLowerCase() !== target);
  if (next.length === list.length) {
    return { ok: false, list };
  }
  state.reminders.trackedKeywords = next;
  persist();
  return { ok: true, list: next };
}

export function exportDemoBackup() {
  return clone(state);
}
