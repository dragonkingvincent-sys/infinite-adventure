        // 完整 5 章剧情关卡 ID（全难度剧情成就必须通关全部 5 章才可解锁）
        const ALL_STORY_STAGE_IDS = ['story_1', 'story_2', 'story_3', 'story_4', 'story_5'];
        const BASIC_CLASS_IDS = ['freelancer', 'mage', 'archer', 'warrior', 'tank', 'priest', 'assassin', 'qigong', 'swordsman', 'sniper'];

        const ACHIEVEMENT_CATEGORIES = [
            { id: 'all', name: '全部' },
            { id: 'chapter', name: '单章成就' },
            { id: 'story_all', name: '全剧情通关' },
            { id: 'epic', name: '史诗成就' },
            { id: 'spec', name: '专精转换' },
            { id: 'rank', name: '排行称号' },
            { id: 'legend', name: '炫彩与传奇' }
        ];

        const ACHIEVEMENTS = [
            // === 单章成就：新手教程（白/绿/蓝/紫/金） ===
            { id: 'ach_tut_easy', cat: 'chapter', name: '最初的开始', tier: 'white', cond: '完成新手关卡简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_tut_normal', cat: 'chapter', name: '初涉险途', tier: 'green', cond: '完成新手关卡普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_tut_hard', cat: 'chapter', name: '崭露头角', tier: 'blue', cond: '完成新手关卡困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_tut_challenge', cat: 'chapter', name: '试炼新星', tier: 'purple', cond: '完成新手关卡挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_tut_hell', cat: 'chapter', name: '重生之我是新手', tier: 'gold', cond: '完成新手关卡地狱模式', bonusText: '攻击力+5，生命+100，解锁高阶职业转职', stats: { atk: 5, hp: 100 } },

            // === 单章成就：剧情～1 ===
            { id: 'ach_s1_easy', cat: 'chapter', name: '林间学徒', tier: 'white', cond: '完成剧情关卡～1简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_s1_normal', cat: 'chapter', name: '碎骨行者', tier: 'green', cond: '完成剧情关卡～1普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_s1_hard', cat: 'chapter', name: '王座讨伐者', tier: 'blue', cond: '完成剧情关卡～1困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_s1_challenge', cat: 'chapter', name: '白骨克星', tier: 'purple', cond: '完成剧情关卡～1挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_s1_hell', cat: 'chapter', name: '骸骨终结者', tier: 'gold', cond: '完成剧情关卡～1地狱模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },

            // === 单章成就：剧情～2 ===
            { id: 'ach_s2_easy', cat: 'chapter', name: '踏入迷沼', tier: 'white', cond: '完成剧情关卡～2简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_s2_normal', cat: 'chapter', name: '毒雾穿行', tier: 'green', cond: '完成剧情关卡～2普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_s2_hard', cat: 'chapter', name: '破魔旅人', tier: 'blue', cond: '完成剧情关卡～2困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_s2_challenge', cat: 'chapter', name: '禁咒粉碎者', tier: 'purple', cond: '完成剧情关卡～2挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_s2_hell', cat: 'chapter', name: '魔导裁决者', tier: 'gold', cond: '完成剧情关卡～2地狱模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },

            // === 单章成就：剧情～3 ===
            { id: 'ach_s3_easy', cat: 'chapter', name: '守墓微光', tier: 'white', cond: '完成剧情关卡～3简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_s3_normal', cat: 'chapter', name: '安魂行者', tier: 'green', cond: '完成剧情关卡～3普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_s3_hard', cat: 'chapter', name: '幽冥破晓', tier: 'blue', cond: '完成剧情关卡～3困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_s3_challenge', cat: 'chapter', name: '镇魂专家', tier: 'purple', cond: '完成剧情关卡～3挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_s3_hell', cat: 'chapter', name: '噬魂主宰', tier: 'gold', cond: '完成剧情关卡～3地狱模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },

            // === 单章成就：剧情～4 ===
            { id: 'ach_s4_easy', cat: 'chapter', name: '异界访客', tier: 'white', cond: '完成剧情关卡～4简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_s4_normal', cat: 'chapter', name: '维度行者', tier: 'green', cond: '完成剧情关卡～4普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_s4_hard', cat: 'chapter', name: '规律破壁者', tier: 'blue', cond: '完成剧情关卡～4困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_s4_challenge', cat: 'chapter', name: '位面征服者', tier: 'purple', cond: '完成剧情关卡～4挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_s4_hell', cat: 'chapter', name: '逆天改命', tier: 'gold', cond: '完成剧情关卡～4地狱模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },

            // === 单章成就：剧情～5 ===
            { id: 'ach_s5_easy', cat: 'chapter', name: '末地先驱', tier: 'white', cond: '完成剧情关卡～5简单模式', bonusText: '攻击力+1', stats: { atk: 1 } },
            { id: 'ach_s5_normal', cat: 'chapter', name: '虚空行者', tier: 'green', cond: '完成剧情关卡～5普通模式', bonusText: '攻击力+2', stats: { atk: 2 } },
            { id: 'ach_s5_hard', cat: 'chapter', name: '破晓曙光', tier: 'blue', cond: '完成剧情关卡～5困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_s5_challenge', cat: 'chapter', name: '终焉抗衡者', tier: 'purple', cond: '完成剧情关卡～5挑战模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_s5_hell', cat: 'chapter', name: '最终结局', tier: 'gold', cond: '完成剧情关卡～5地狱模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },

            // === 史诗剧情成就（困难/挑战=蓝，地狱=紫，非人=金，超越=红；除炫彩外全品级属性完全统一） ===
            { id: 'ach_epic1_hard', cat: 'epic', name: '史诗的开始', tier: 'blue', cond: '通关史诗剧情～1困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic1_challenge', cat: 'epic', name: '时光试炼者', tier: 'blue', cond: '通关史诗剧情～1挑战模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic1_hell', cat: 'epic', name: '时序破晓', tier: 'purple', cond: '通关史诗剧情～1地狱模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_epic1_inhuman', cat: 'epic', name: '人神共愤', tier: 'gold', cond: '通关史诗剧情～1非人（人祸）模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },
            { id: 'ach_epic1_transcend', cat: 'epic', name: '天神陨落', tier: 'red', cond: '通关史诗剧情～1超越（天灾）模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_epic2_hard', cat: 'epic', name: '猩红教堂', tier: 'blue', cond: '通关史诗剧情～2困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic2_challenge', cat: 'epic', name: '血夜挑战者', tier: 'blue', cond: '通关史诗剧情～2挑战模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic2_hell', cat: 'epic', name: '血族终焉', tier: 'purple', cond: '通关史诗剧情～2地狱模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_epic2_inhuman', cat: 'epic', name: '破除盲从', tier: 'gold', cond: '通关史诗剧情～2非人（人祸）模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },
            { id: 'ach_epic2_transcend', cat: 'epic', name: '热寂支配者', tier: 'red', cond: '通关史诗剧情～2超越（天灾）模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_epic3_hard', cat: 'epic', name: '初入魔界', tier: 'blue', cond: '通关史诗剧情～3困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic3_challenge', cat: 'epic', name: '元素试炼者', tier: 'blue', cond: '通关史诗剧情～3挑战模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic3_hell', cat: 'epic', name: '五行破晓', tier: 'purple', cond: '通关史诗剧情～3地狱模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_epic3_inhuman', cat: 'epic', name: '止戈为武', tier: 'gold', cond: '通关史诗剧情～3非人（人祸）模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },
            { id: 'ach_epic3_transcend', cat: 'epic', name: '板块支配者', tier: 'red', cond: '通关史诗剧情～3超越（天灾）模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_epic4_hard', cat: 'epic', name: '迷雾寻踪', tier: 'blue', cond: '通关史诗剧情～4困难模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic4_challenge', cat: 'epic', name: '破雾前行', tier: 'blue', cond: '通关史诗剧情～4挑战模式', bonusText: '攻击力+3', stats: { atk: 3 } },
            { id: 'ach_epic4_hell', cat: 'epic', name: '雾兽终结', tier: 'purple', cond: '通关史诗剧情～4地狱模式', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_epic4_inhuman', cat: 'epic', name: '破茧而出', tier: 'gold', cond: '通关史诗剧情～4非人（人祸）模式', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 } },
            { id: 'ach_epic4_transcend', cat: 'epic', name: '引力主宰', tier: 'red', cond: '通关史诗剧情～4超越（天灾）模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_epic_all_inhuman', cat: 'epic', name: '祸乱终结者', tier: 'red', cond: '通关所有史诗剧情关卡（史诗1-5）非人模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 }, multiEpic: 'inhuman' },
            { id: 'ach_epic_all_transcend', cat: 'epic', name: '万劫不灭', tier: 'rainbow', cond: '通关所有史诗剧情关卡（史诗1-5）超越模式', bonusText: '攻/速/防/精+150，生命/蓝量+10000，命中/闪避+200，每回合行动次数+1', stats: { atk: 150, spd: 150, def: 150, spi: 150, hp: 10000, mp: 10000, hit: 200, eva: 200, bonusActions: 1 }, multiEpic: 'transcend' },

            // === 全剧情通关成就（颜色不变，套用品级属性） ===
            { id: 'ach_all_easy', cat: 'story_all', name: '虐菜', tier: 'white', cond: '通关所有简单难度剧情关卡（剧情～1至剧情～5）', bonusText: '攻击力+1', stats: { atk: 1 }, multiStory: 'easy' },
            { id: 'ach_all_normal', cat: 'story_all', name: '普普通通', tier: 'green', cond: '通关所有普通难度剧情关卡（剧情～1至剧情～5）', bonusText: '攻击力+2', stats: { atk: 2 }, multiStory: 'normal' },
            { id: 'ach_all_hard', cat: 'story_all', name: '勇于挑战', tier: 'purple', cond: '通关所有困难难度剧情关卡（剧情～1至剧情～5）', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 }, multiStory: 'hard' },
            { id: 'ach_all_challenge', cat: 'story_all', name: '战斗爽！！！', tier: 'gold', cond: '通关所有挑战难度剧情关卡（剧情～1至剧情～5）', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 }, multiStory: 'challenge' },
            { id: 'ach_all_story', cat: 'story_all', name: '忠实玩家', tier: 'gold', cond: '完成所有剧情关卡（剧情～1至剧情～5任意难度）', bonusText: '攻击力+5，生命+100', stats: { atk: 5, hp: 100 }, multiStory: 'any' },
            { id: 'ach_true_player', cat: 'story_all', name: '真正的玩家', tier: 'rainbow', cond: '通关所有地狱难度剧情关卡（剧情～1至剧情～5地狱难度）', bonusText: '攻/速/防/精+100，血/蓝+10000，命/闪+200', stats: { atk: 100, spd: 100, def: 100, spi: 100, hp: 10000, mp: 10000, hit: 200, eva: 200 }, multiStory: 'hell' },

            // === 功能型专精转换成就（不加固定属性） ===
            { id: 'ach_spec_spi', cat: 'spec', name: '精神专精', tier: 'green', isSpec: true, cond: '成功转职进阶法师/牧师职业', bonusText: '把成就总攻击力 1:1 转换成精神强度（可开关）', stats: {} },
            { id: 'ach_spec_def', cat: 'spec', name: '防御专精', tier: 'green', isSpec: true, cond: '成功转职进阶坦克职业', bonusText: '把成就总攻击力 1:1 转换成防御力（可开关）', stats: {} },
            { id: 'ach_spec_vit', cat: 'spec', name: '体质专精', tier: 'green', isSpec: true, cond: '成功转职进阶剑客/气功师职业', bonusText: '把成就总攻击力 1:10 转换成蓝量（可开关）', stats: {} },
            { id: 'ach_spec_spd', cat: 'spec', name: '速度专精', tier: 'green', isSpec: true, cond: '成功转职进阶刺客/射手职业', bonusText: '把成就总攻击力 1:1 转换成速度（可开关）', stats: {} },
            { id: 'ach_spec_hit', cat: 'spec', name: '命中专精', tier: 'green', isSpec: true, cond: '成功转职狙击手进阶职业', bonusText: '把成就总攻击力 1:2 转换成命中（可开关）', stats: {} },

            // === 排行榜榜首成就（纯称号不加属性） ===
            { id: 'ach_rank_endless', cat: 'rank', name: '世界第一', tier: 'gold_glow', cond: '无限模式排名世界第一', bonusText: '无限榜首专属发光称号', stats: {} },
            { id: 'ach_rank_damage', cat: 'rank', name: '爆星战力', tier: 'gold', cond: '输出挑战排名世界第一', bonusText: '输出榜首专属称号', stats: {} },
            { id: 'ach_rank_survival', cat: 'rank', name: '不死传说', tier: 'gold', cond: '生存挑战排名世界第一', bonusText: '生存榜首专属称号', stats: {} },

            // === 炫彩与传奇挑战成就 ===
            { id: 'ach_god_slayer', cat: 'legend', name: '英雄特攻', tier: 'purple', cond: '在关卡有英雄的情况下成功通关', bonusText: '攻击力+4，速度+1', stats: { atk: 4, spd: 1 } },
            { id: 'ach_calamity_slayer', cat: 'legend', name: '弑神', tier: 'red', cond: '遭遇【人祸】的情况下通关，或在无限模式遭遇人祸并击败', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_man_conquers_heaven', cat: 'legend', name: '人定胜天', tier: 'rainbow', cond: '遭遇【天灾】的情况下通关，或在无限模式遭遇天灾并击败', bonusText: '攻/速/防/精+50，生命/蓝量+5000，命中/闪避+100', stats: { atk: 50, spd: 50, def: 50, spi: 50, hp: 5000, mp: 5000, hit: 100, eva: 100 } },
            { id: 'ach_genius', cat: 'legend', name: '难道你真的是天才？', tier: 'red', cond: '使用初阶职业成功通关地狱模式', bonusText: '攻击力+10，速度+10，生命+200', stats: { atk: 10, spd: 10, hp: 200 } },
            { id: 'ach_beyond_limit', cat: 'legend', name: '超越极限', tier: 'rainbow', cond: '在没通关后续关卡（或本局全程关闭成就属性）的情况下，使用初阶职业通关剧情关卡～1地狱模式', bonusText: '攻击力+20，速度+20，生命+500', stats: { atk: 20, spd: 20, hp: 500 } },
            { id: 'ach_cheater', cat: 'legend', name: '开挂了不起啊？', tier: 'rainbow', cond: '使用散人通关地狱模式', bonusText: '攻/速/防/精+20，血/蓝+2000，命/闪+40', stats: { atk: 20, spd: 20, def: 20, spi: 20, hp: 2000, mp: 2000, hit: 40, eva: 40 } },
            { id: 'ach_insider', cat: 'legend', name: '内部玩家', tier: 'rainbow', hidden: true, isInsiderToggle: true, cond: '通过专属福利兑换码解锁', bonusText: '角色全属性 ×10（可随时开关；开启期间挑战/无限排行榜不记录成绩）', stats: {} }
        ];

        const state = {
            selectedStageId: null,
            homeTab: 'stages',
            storyExpanded: false,
            medals: 0,
            medalClaimed: {},
            skillBestiaryStatus: {},
            skillBestiaryFilter: 'all',
            skillProficiency: {},
            classProficiency: {},
            customTitles: [],
            selectedDifficultyId: 'easy',
            userAccount: null,
            registeredAccounts: {},
            unlockedClasses: { freelancer: true },
            unlockedAchievements: {},
            stageClearRecords: {}, // 记录每个章节各难度的通关状态
            challengeRecords: {
                damage: { maxDamage: 0, bestRounds: 0, maxStage: 0 },
                survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0 }
            },
            equippedAchievementId: null,
            achievementStatsEnabled: true,
            activeSpecConversion: null,
            seenChangelogVersion: null,
            customStagePreset: null,
            homeNavTab: 'stages',
            epicStagesExpanded: false, // 'ach_spec_spi' | 'ach_spec_def' | 'ach_spec_vit' | 'ach_spec_spd' | 'ach_spec_hit' | null
            achievementCatFilter: 'all',
            unlockedAwakenedClasses: {},
            selectedAwakenedStart: false,
            highTierClassUnlocked: false,
            lastDefeatClassId: null,
            adTrialLastUsedAt: 0,
            adFreePurchased: false,
            adMedalDateStr: '',
            adMedalCountToday: 0,
            adMedalLastUsedAt: 0,
            insiderBuffEnabled: false,
            settings: { bgm: true, sfx: true, shake: true },
            bestiaryStatus: {},
            roadBestiaryStatus: {},
            infoCocoonFirstMeetDone: false,
            bestiaryTab: 'monster',
            selectedMonsterId: null,
            prepStep: 1,
            selectedClassId: 'freelancer',
            selectedTalentId: 'double_reward',
            bagSelectBookMode: null,
            run: null
        };

        MONSTER_BESTIARY.forEach(m => {
            state.bestiaryStatus[m.id] = 'unmet';
        });

        function getAchievementTierStyle(tier) {
            if (tier === 'white') return { textClass: 'text-slate-100', badgeClass: 'bg-slate-800 text-slate-200 border-slate-600', tag: '白' };
            if (tier === 'green') return { textClass: 'text-emerald-400', badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-600/50', tag: '绿' };
            if (tier === 'blue') return { textClass: 'text-sky-400', badgeClass: 'bg-sky-950 text-sky-300 border-sky-600/50', tag: '蓝' };
            if (tier === 'purple') return { textClass: 'text-purple-400', badgeClass: 'bg-purple-950 text-purple-300 border-purple-600/50', tag: '紫' };
            if (tier === 'red') return { textClass: 'ach-red-glow', badgeClass: 'ach-red-box text-rose-100 border-rose-400', tag: '红·炽耀' };
            if (tier === 'gold') return { textClass: 'text-amber-400 font-black', badgeClass: 'bg-amber-950 text-amber-300 border-amber-500/60', tag: '金' };
            if (tier === 'gold_glow') return { textClass: 'ach-gold-glow', badgeClass: 'bg-amber-950 text-amber-300 border-amber-400 shadow-md shadow-amber-500/30', tag: '金·发光' };
            return { textClass: 'ach-rainbow', badgeClass: 'ach-rainbow-box text-pink-300', tag: '炫彩特效' };
        }

        function getEquippedAchievementHtml() {
            if (!state.equippedAchievementId) return '';
            if (String(state.equippedAchievementId).startsWith('custom:')) {
                const parts = String(state.equippedAchievementId).split(':');
                const tier = parts[1] || 'white';
                const txt = parts.slice(2).join(':');
                const st = getAchievementTierStyle(tier);
                return `<span class="inline-block whitespace-nowrap text-[10px] px-2 py-0.5 rounded-md border ${st.badgeClass}"><span class="${st.textClass}">【${txt}】</span></span>`;
            }
            const ach = ACHIEVEMENTS.find(a => a.id === state.equippedAchievementId);
            if (!ach) return '';
            const st = getAchievementTierStyle(ach.tier);
            return `<span class="inline-block whitespace-nowrap text-[10px] px-2 py-0.5 rounded-md border ${st.badgeClass}"><span class="${st.textClass}">【${ach.name}】</span></span>`;
        }

        function getAchievementBonusStats() {
            const bonus = { hp: 0, mp: 0, atk: 0, def: 0, spd: 0, spi: 0, hit: 0, eva: 0, bonusActions: 0 };
            if (!state.achievementStatsEnabled) return bonus;

            ACHIEVEMENTS.forEach(ach => {
                if (state.unlockedAchievements[ach.id] && ach.stats) {
                    if (ach.stats.hp) bonus.hp += ach.stats.hp;
                    if (ach.stats.mp) bonus.mp += ach.stats.mp;
                    if (ach.stats.atk) bonus.atk += ach.stats.atk;
                    if (ach.stats.def) bonus.def += ach.stats.def;
                    if (ach.stats.spd) bonus.spd += ach.stats.spd;
                    if (ach.stats.spi) bonus.spi += ach.stats.spi;
                    if (ach.stats.hit) bonus.hit += ach.stats.hit;
                    if (ach.stats.eva) bonus.eva += ach.stats.eva;
                    if (ach.stats.bonusActions) bonus.bonusActions += ach.stats.bonusActions;
                }
            });

            // 四大专精转换开关生效
            if (state.activeSpecConversion && state.unlockedAchievements[state.activeSpecConversion] && bonus.atk > 0) {
                const convertedAtk = bonus.atk;
                bonus.atk = 0;
                if (state.activeSpecConversion === 'ach_spec_spi') bonus.spi += convertedAtk;
                else if (state.activeSpecConversion === 'ach_spec_def') bonus.def += convertedAtk;
                else if (state.activeSpecConversion === 'ach_spec_vit') bonus.mp += convertedAtk * 10;
                else if (state.activeSpecConversion === 'ach_spec_spd') bonus.spd += convertedAtk;
                else if (state.activeSpecConversion === 'ach_spec_hit') bonus.hit += convertedAtk * 2;
            }
            return bonus;
        }

        function resetPlayerProgressState() {
            state.unlockedClasses = { freelancer: true };
            MONSTER_BESTIARY.forEach(m => {
                state.bestiaryStatus[m.id] = 'unmet';
            });
            state.unlockedAchievements = {};
            state.stageClearRecords = {};
            state.challengeRecords = {
                damage: { maxDamage: 0, bestRounds: 0, maxStage: 0 },
                survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0 }
            };
            state.equippedAchievementId = null;
            state.achievementStatsEnabled = true;
            state.activeSpecConversion = null;
            state.highTierClassUnlocked = false;
            state.lastDefeatClassId = null;
            state.adTrialLastUsedAt = 0;
            state.adFreePurchased = false;
            state.adMedalDateStr = '';
            state.adMedalCountToday = 0;
            state.adMedalLastUsedAt = 0;
            state.insiderBuffEnabled = false;
            state.roadBestiaryStatus = {};
            state.infoCocoonFirstMeetDone = false;
            state.medals = 0;
            state.medalClaimed = {};
            state.skillBestiaryStatus = {};
            state.skillProficiency = {};
            state.classProficiency = {};
            state.customTitles = [];
        }

        function getAccountStorageKey(accName) {
            return accName ? ('RG_ACC_DATA_' + encodeURIComponent(accName)) : 'RG_GUEST_DATA';
        }
        function getSavedRunStorageKey() {
            return state.userAccount
                ? ('RG_ACTIVE_RUN_' + encodeURIComponent(state.userAccount))
                : 'RG_ACTIVE_RUN_GUEST';
        }

        function saveActiveRunSnapshot() {
            try {
                const key = getSavedRunStorageKey();
                if (!state.run || state.run.isCustomSandbox || ['completed', 'defeated', 'challenge_finished'].includes(state.run.phase)) {
                    localStorage.removeItem(key);
                    return;
                }
                const payload = {
                    savedAt: Date.now(),
                    selectedStageId: state.selectedStageId,
                    selectedDifficultyId: state.selectedDifficultyId,
                    run: state.run
                };
                localStorage.setItem(key, JSON.stringify(payload));
            } catch (e) {}
        }

        function clearActiveRunSnapshot() {
            try {
                localStorage.removeItem(getSavedRunStorageKey());
            } catch (e) {}
        }

        function loadActiveRunSnapshot() {
            try {
                const raw = localStorage.getItem(getSavedRunStorageKey());
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (!parsed || !parsed.run || !parsed.run.player) return null;
                if (['completed', 'defeated', 'challenge_finished'].includes(parsed.run.phase)) return null;
                return parsed;
            } catch (e) {
                return null;
            }
        }
        function loadPersistedGameData() {
            try {
                const accMapStr = localStorage.getItem('RG_ACCOUNTS_MAP');
                if (accMapStr) {
                    Object.assign(state.registeredAccounts, JSON.parse(accMapStr));
                }
                const savedUser = localStorage.getItem('RG_CURRENT_USER');
                state.userAccount = (savedUser && savedUser !== 'null') ? savedUser : null;
            } catch (e) {}

            loadSpecificAccountProgress(state.userAccount);
        }

        function loadSpecificAccountProgress(accName) {
            resetPlayerProgressState();
            try {
                const key = getAccountStorageKey(accName);
                const raw = localStorage.getItem(key);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed.unlockedClasses) Object.assign(state.unlockedClasses, parsed.unlockedClasses);
                    if (parsed.bestiaryStatus) Object.assign(state.bestiaryStatus, parsed.bestiaryStatus);
                MONSTER_BESTIARY.forEach(m => { if (!state.bestiaryStatus[m.id]) state.bestiaryStatus[m.id] = 'unmet'; });
                    if (parsed.roadBestiaryStatus) Object.assign(state.roadBestiaryStatus, parsed.roadBestiaryStatus);
                    if (parsed.infoCocoonFirstMeetDone) state.infoCocoonFirstMeetDone = true;
                    if (parsed.unlockedAchievements) Object.assign(state.unlockedAchievements, parsed.unlockedAchievements);
                    if (parsed.stageClearRecords) Object.assign(state.stageClearRecords, parsed.stageClearRecords);
                    if (parsed.challengeRecords) Object.assign(state.challengeRecords, parsed.challengeRecords);
                    if (parsed.equippedAchievementId !== undefined) state.equippedAchievementId = parsed.equippedAchievementId;
                    if (parsed.achievementStatsEnabled !== undefined) state.achievementStatsEnabled = parsed.achievementStatsEnabled;
                    if (parsed.activeSpecConversion !== undefined) state.activeSpecConversion = parsed.activeSpecConversion;
                    if (parsed.highTierClassUnlocked !== undefined) state.highTierClassUnlocked = parsed.highTierClassUnlocked;
                    if (parsed.lastDefeatClassId !== undefined) state.lastDefeatClassId = parsed.lastDefeatClassId;
                    if (typeof parsed.adTrialLastUsedAt === 'number') state.adTrialLastUsedAt = parsed.adTrialLastUsedAt;
                    if (parsed.adFreePurchased !== undefined) state.adFreePurchased = !!parsed.adFreePurchased;
                    if (typeof parsed.adMedalDateStr === 'string') state.adMedalDateStr = parsed.adMedalDateStr;
                    if (typeof parsed.adMedalCountToday === 'number') state.adMedalCountToday = parsed.adMedalCountToday;
                    if (typeof parsed.adMedalLastUsedAt === 'number') state.adMedalLastUsedAt = parsed.adMedalLastUsedAt;
                    if (parsed.insiderBuffEnabled !== undefined) state.insiderBuffEnabled = parsed.insiderBuffEnabled;
                    if (typeof parsed.medals === 'number') state.medals = parsed.medals;
                    if (parsed.medalClaimed) state.medalClaimed = { ...parsed.medalClaimed };
                    if (parsed.skillBestiaryStatus) Object.assign(state.skillBestiaryStatus, parsed.skillBestiaryStatus);
                    if (parsed.skillProficiency) Object.assign(state.skillProficiency, parsed.skillProficiency);
                    if (parsed.classProficiency) Object.assign(state.classProficiency, parsed.classProficiency);
                    if (Array.isArray(parsed.customTitles)) state.customTitles = parsed.customTitles;
                }
            } catch (e) {}
        }

        function savePersistedGameData(skipCloud = false) {
            try {
                localStorage.setItem('RG_ACCOUNTS_MAP', JSON.stringify(state.registeredAccounts));
                localStorage.setItem('RG_CURRENT_USER', state.userAccount || '');

                const payload = {
                    unlockedClasses: state.unlockedClasses,
                    bestiaryStatus: state.bestiaryStatus,
                    roadBestiaryStatus: state.roadBestiaryStatus,
                    infoCocoonFirstMeetDone: !!state.infoCocoonFirstMeetDone,
                    unlockedAchievements: state.unlockedAchievements,
                    stageClearRecords: state.stageClearRecords,
                    challengeRecords: state.challengeRecords,
                    equippedAchievementId: state.equippedAchievementId,
                    achievementStatsEnabled: state.achievementStatsEnabled,
                    activeSpecConversion: state.activeSpecConversion,
                    highTierClassUnlocked: state.highTierClassUnlocked,
                    lastDefeatClassId: state.lastDefeatClassId || null,
                    adTrialLastUsedAt: state.adTrialLastUsedAt || 0,
                    adFreePurchased: !!state.adFreePurchased,
                    adMedalDateStr: state.adMedalDateStr || '',
                    adMedalCountToday: state.adMedalCountToday || 0,
                    adMedalLastUsedAt: state.adMedalLastUsedAt || 0,
                unlockedAwakenedClasses: state.unlockedAwakenedClasses || {},
                    insiderBuffEnabled: state.insiderBuffEnabled,
                    medals: state.medals || 0,
                    medalClaimed: state.medalClaimed || {},
                    skillBestiaryStatus: state.skillBestiaryStatus || {},
                    skillProficiency: state.skillProficiency || {},
                    classProficiency: state.classProficiency || {},
                    customTitles: state.customTitles || [],
                    userAccount: state.userAccount
                };
                const key = getAccountStorageKey(state.userAccount);
                localStorage.setItem(key, JSON.stringify(payload));

                if (!skipCloud && typeof window.__syncToCloud === 'function') {
                    window.__syncToCloud(payload);
                }
            } catch (e) {}
        }


        // =========================================================================
        // 第二个大改版核心引擎：勋章系统 / 公共技能熟练度 / 职业三星 / 勋章商店
        // =========================================================================
        const SKILL_PROF_TIERS = [
            { level: 0, min: 0, label: '未入门', mult: 1.0, badge: 'bg-slate-800 text-slate-400 border-slate-700' },
            { level: 1, min: 10, label: '生疏', mult: 1.1, badge: 'bg-emerald-950 text-emerald-300 border-emerald-500/40' },
            { level: 2, min: 100, label: '熟练', mult: 1.3, badge: 'bg-sky-950 text-sky-300 border-sky-500/40' },
            { level: 3, min: 1000, label: '大成', mult: 1.5, badge: 'bg-purple-950 text-purple-300 border-purple-500/40' },
            { level: 4, min: 10000, label: '出神入化', mult: 2.0, badge: 'bg-amber-950 text-amber-300 border-amber-400 font-black' }
        ];

        const CLASS_PROF_TIERS = [
            { stars: 0, min: 0, label: '0星' },
            { stars: 1, min: 1000, label: '★1星' },
            { stars: 2, min: 10000, label: '★★2星' },
            { stars: 3, min: 50000, label: '★★★3星' }
        ];

        const CUSTOM_TITLE_TIERS = [
            { tier: 'white', name: '白色', cost: 1 },
            { tier: 'green', name: '绿色', cost: 3 },
            { tier: 'blue', name: '蓝色', cost: 5 },
            { tier: 'purple', name: '紫色', cost: 7 },
            { tier: 'gold', name: '金色', cost: 10 },
            { tier: 'rainbow', name: '炫彩', cost: 15 }
        ];

        function grantMedalOnce(claimKey, reasonText = '', silent = false) {
            if (!claimKey) return false;
            if (!state.medalClaimed) state.medalClaimed = {};
            if (state.medalClaimed[claimKey]) return false;
            state.medalClaimed[claimKey] = true;
            state.medals = (state.medals || 0) + 1;
            updateHomeMedalBadge();
            if (!silent && reasonText) {
                showToast(`🏅 获得 1 枚勋章（${reasonText}）！当前勋章：${state.medals}`);
            }
            return true;
        }

        function updateHomeMedalBadge() {
            const el = document.getElementById('home-nav-medal-badge');
            if (el) el.textContent = `🏅${state.medals || 0}`;
        }

        function getPublicSkillProfInfo(skId) {
            if (state.run && state.run.isCustomSandbox && state.run.customFullProf) {
                const top = SKILL_PROF_TIERS[SKILL_PROF_TIERS.length - 1];
                return { count: top.min, level: top.level, label: top.label, mult: top.mult, badge: top.badge, nextMin: 10000, exclusiveUnlocked: true };
            }
            const cnt = (state.skillProficiency && state.skillProficiency[skId]) || 0;
            let cur = SKILL_PROF_TIERS[0];
            let nextMin = 10;
            for (let i = SKILL_PROF_TIERS.length - 1; i >= 0; i--) {
                if (cnt >= SKILL_PROF_TIERS[i].min) {
                    cur = SKILL_PROF_TIERS[i];
                    nextMin = SKILL_PROF_TIERS[i + 1] ? SKILL_PROF_TIERS[i + 1].min : 10000;
                    break;
                }
            }
            return {
                count: cnt,
                level: cur.level,
                label: cur.label,
                mult: cur.mult,
                badge: cur.badge,
                nextMin,
                exclusiveUnlocked: cur.level >= 4
            };
        }

        function isSkillExclusiveActive(p, skId, targetClassId) {
            if (!p || !hasPlayerClassPassive(p, targetClassId)) return false;
            const cfg = ALL_SKILLS[skId];
            if (!cfg || !cfg.isPublic) return true;
            return getPublicSkillProfInfo(skId).exclusiveUnlocked;
        }

        function addPublicSkillProficiency(skId, delta = 1) {
            if (state.run && state.run.isCustomSandbox) return;
            const cfg = ALL_SKILLS[skId];
            if (!cfg || !cfg.isPublic) return;
            if (!state.skillProficiency) state.skillProficiency = {};
            const before = getPublicSkillProfInfo(skId);
            state.skillProficiency[skId] = (state.skillProficiency[skId] || 0) + delta;
            const after = getPublicSkillProfInfo(skId);
            if (after.level > before.level) {
                showToast(`📘 【${cfg.name}】熟练度晋升至【${after.label}】（数值+${Math.round((after.mult - 1) * 100)}%${after.exclusiveUnlocked ? '，解锁职业专属效果' : ''}）！`);
                if (after.level >= 4) {
                    grantMedalOnce(`skill_max_${skId}`, `技能【${cfg.name}】出神入化`);
                }
                savePersistedGameData(true);
            }
        }

        function getClassProfInfo(classId) {
            if (state.run && state.run.isCustomSandbox && state.run.customFullProf) {
                const top = CLASS_PROF_TIERS[CLASS_PROF_TIERS.length - 1];
                return { count: top.min, stars: top.stars, label: top.label, nextMin: 50000 };
            }
            const cnt = (state.classProficiency && state.classProficiency[classId]) || 0;
            let cur = CLASS_PROF_TIERS[0];
            let nextMin = 1000;
            for (let i = CLASS_PROF_TIERS.length - 1; i >= 0; i--) {
                if (cnt >= CLASS_PROF_TIERS[i].min) {
                    cur = CLASS_PROF_TIERS[i];
                    nextMin = CLASS_PROF_TIERS[i + 1] ? CLASS_PROF_TIERS[i + 1].min : 50000;
                    break;
                }
            }
            return { count: cnt, stars: cur.stars, label: cur.label, nextMin };
        }

        function addClassProficiency(classId, delta = 1) {
            if (state.run && state.run.isCustomSandbox) return;
            if (!classId) return;
            const cls = getClassConfig(classId);
            if (!cls || cls.isHighTier) return;
            if (!state.classProficiency) state.classProficiency = {};
            const before = getClassProfInfo(classId);
            state.classProficiency[classId] = (state.classProficiency[classId] || 0) + delta;
            const after = getClassProfInfo(classId);
            if (after.stars > before.stars) {
                showToast(`⭐ 职业【${cls.name}】熟练度升至【${after.label}】！`);
                if (after.stars >= 3) {
                    grantMedalOnce(`class_max_${classId}`, `职业【${cls.name}】满3星`);
                }
                savePersistedGameData(true);
            }
        }

        function getClassAllowedStartLevels(classId) {
            const cls = getClassConfig(classId);
            if (!cls || cls.id === 'freelancer') return [1];
            if (cls.isHighTier) return [1, 10];
            const stars = getClassProfInfo(classId).stars;
            if (cls.isAdvanced) {
                if (stars >= 3) return [1, 3, 5, 7, 10];
                if (stars === 2) return [1, 3, 5, 7];
                if (stars === 1) return [1, 3, 5];
                return [1, 3];
            }
            if (stars >= 3) return [1, 3, 5];
            if (stars === 2) return [1, 3];
            return [1];
        }

        function getRoadCompletionInfo(road) {
            const unlockedMap = (state.roadBestiaryStatus && state.roadBestiaryStatus[road.id]) || {};
            const reqEvents = road.events || [];
            const totalSlots = reqEvents.length;
            let doneSlots = 0;
            reqEvents.forEach(e => { if (unlockedMap[e.key]) doneSlots += 1; });
            const isFull = totalSlots > 0 && doneSlots >= totalSlots;
            const pct = totalSlots > 0 ? Math.floor((doneSlots / totalSlots) * 100) : 0;
            return { totalSlots, doneSlots, isFull, pct, unlockedMap };
        }

        function syncAllMilestoneMedals(silent = false) {
            let gained = 0;
            // 1. 关卡 5 难度勋章补发
            Object.entries(state.stageClearRecords || {}).forEach(([stgId, diffs]) => {
                if (!diffs) return;
                Object.entries(diffs).forEach(([diffId, cleared]) => {
                    const stgObj = STAGES.find(s => s.id === stgId);
                    const diffObj = DIFFICULTIES.find(d => d.id === diffId);
                    const stgLabel = stgObj ? stgObj.name.split('（')[0] : stgId;
                    const diffLabel = diffObj ? diffObj.shortName : diffId;
                    if (cleared && grantMedalOnce(`stage_${stgId}_${diffId}`, `通关${stgLabel}（${diffLabel}）`, silent)) gained++;
                });
            });
            // 2. 怪物图鉴每 10% 给 1 勋章
            const killedCnt = MONSTER_BESTIARY.filter(m => state.bestiaryStatus && state.bestiaryStatus[m.id] === 'killed').length;
            const monPct = Math.floor((killedCnt / Math.max(1, MONSTER_BESTIARY.length)) * 100);
            for (let step = 10; step <= monPct; step += 10) {
                if (grantMedalOnce(`monster_pct_${step}`, `怪物图鉴达到${step}%`, silent)) gained++;
            }
            // 3. 道路图鉴每 100% 解锁 1 条道路给 1 勋章
            if (typeof ROAD_BESTIARY_CONFIG !== 'undefined') {
                ROAD_BESTIARY_CONFIG.forEach(r => {
                    if (getRoadCompletionInfo(r).isFull) {
                        if (grantMedalOnce(`road_full_${r.id}`, `道路【${r.name || r.id}】100%解锁`, silent)) gained++;
                    }
                });
            }
            // 4. 技能出神入化 & 职业 3 星补发
            Object.keys(PUBLIC_SKILLS).forEach(skId => {
                if (getPublicSkillProfInfo(skId).level >= 4) {
                    if (grantMedalOnce(`skill_max_${skId}`, `技能【${PUBLIC_SKILLS[skId].name}】出神入化`, silent)) gained++;
                }
            });
            CLASSES.forEach(c => {
                if (!c.isHighTier && getClassProfInfo(c.id).stars >= 3) {
                    if (grantMedalOnce(`class_max_${c.id}`, `职业【${c.name}】满3星`, silent)) gained++;
                }
            });
            // 5. 金色及以上成就（金/闪金/红/炫彩）每个补发 1 枚勋章
            const goldPlusTiers = ['gold', 'gold_glow', 'red', 'rainbow'];
            ACHIEVEMENTS.forEach(a => {
                if (!a.isInsiderToggle && goldPlusTiers.includes(a.tier) && state.unlockedAchievements && state.unlockedAchievements[a.id]) {
                    if (grantMedalOnce(`ach_medal_${a.id}`, `金色以上成就【${a.name}】`, silent)) gained++;
                }
            });
            updateHomeMedalBadge();
            if (gained > 0) savePersistedGameData(true);
            return gained;
        }

        function recordSkillBestiary(skillId, silent = false) {
            if (!skillId || !ALL_SKILLS[skillId]) return;
            if (!state.skillBestiaryStatus) state.skillBestiaryStatus = {};
            if (!state.skillBestiaryStatus[skillId]) {
                state.skillBestiaryStatus[skillId] = true;
                savePersistedGameData(true);
                const sk = ALL_SKILLS[skillId];
                if (sk && !silent) {
                    showToast(`📘 解锁技能图鉴：【${sk.name}】！`);
                }
            }
        }

        function switchHomeTab(tab) {
            const validTabs = ['stages', 'challenge', 'online', 'shop'];
            const normTab = validTabs.includes(tab) ? tab : 'stages';
            state.homeNavTab = normTab;
            state.homeTab = normTab === 'shop' ? 'shop' : 'stages';
            const stageList = document.getElementById('stage-scroll-list');
            const shopPanel = document.getElementById('home-shop-panel');
            const diffPanel = document.getElementById('home-difficulty-panel');
            const titleH1 = document.querySelector('#view-home h1');
            const titleP = titleH1 ? titleH1.nextElementSibling : null;

            const navBtns = {
                stages: document.getElementById('btn-home-nav-stages'),
                challenge: document.getElementById('btn-home-nav-challenge'),
                online: document.getElementById('btn-home-nav-online'),
                shop: document.getElementById('btn-home-nav-shop')
            };
            Object.entries(navBtns).forEach(([k, btn]) => {
                if (!btn) return;
                btn.className = (k === normTab)
                    ? 'py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow transition flex items-center justify-center gap-1'
                    : 'py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-black text-xs transition flex items-center justify-center gap-1';
            });

            if (normTab === 'shop') {
                if (stageList) stageList.classList.add('hidden');
                if (diffPanel) diffPanel.classList.add('hidden');
                if (shopPanel) shopPanel.classList.remove('hidden');
                if (titleH1) titleH1.textContent = '勋章商店';
                if (titleP) titleP.textContent = '消耗局外勋章提升技能/职业熟练度，或定制专属称号';
                renderMedalShopPanel();
            } else {
                if (stageList) stageList.classList.remove('hidden');
                if (shopPanel) shopPanel.classList.add('hidden');
                if (diffPanel) {
                    if (normTab === 'online') diffPanel.classList.add('hidden');
                    else diffPanel.classList.remove('hidden');
                }
                const titles = {
                    stages: ['关卡选择', '教程、剧情、史诗与训练营'],
                    challenge: ['挑战模式', '每日挑战、伤害挑战、生存挑战与挑战无限'],
                    online: ['联机大厅', '实时 PvP 对战、史诗多人联机与全服排行榜']
                };
                if (titleH1) titleH1.textContent = titles[normTab][0];
                if (titleP) titleP.textContent = titles[normTab][1];
                if (normTab === 'challenge' && state.selectedStageId && !['daily', 'damage', 'survival', 'endless'].includes(state.selectedStageId)) {
                    state.selectedStageId = null;
                } else if (normTab === 'stages' && state.selectedStageId && ['daily', 'damage', 'survival', 'endless'].includes(state.selectedStageId)) {
                    state.selectedStageId = null;
                }
                if (typeof renderDifficultySection === 'function') renderDifficultySection();
            }
            updateHomeMedalBadge();
        }

        function openMedalSourcesModal() {
            let modal = document.getElementById('medal-sources-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'medal-sources-modal';
                modal.className = 'fixed inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4';
                document.body.appendChild(modal);
            }
            const dNowM = new Date();
            const todayKeyM = `${dNowM.getFullYear()}-${String(dNowM.getMonth() + 1).padStart(2, '0')}-${String(dNowM.getDate()).padStart(2, '0')}`;
            const usedTodayM = (state.adMedalDateStr === todayKeyM) ? (state.adMedalCountToday || 0) : 0;
            const remainTodayM = Math.max(0, 24 - usedTodayM);
            const adFreeM = (typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege());
            const cdLeftM = adFreeM ? 0 : Math.max(0, (state.adMedalLastUsedAt || 0) + 3600000 - Date.now());
            const adMedalDesc = adFreeM
                ? `免广告/内部玩家特权：每日可一键领取全部 24🏅（今日已领 ${usedTodayM}/24）`
                : `观看 1 次激励广告 +1🏅（每小时限 1 次 · 每日限 24 次，今日 ${usedTodayM}/24）${cdLeftM > 0 && remainTodayM > 0 ? ` · ⏳冷却还剩 ${Math.ceil(cdLeftM / 60000)} 分钟` : ''}`;
            const adMedalBtnText = remainTodayM <= 0
                ? '今日已领完'
                : (adFreeM ? `一键领${remainTodayM}🏅` : (cdLeftM > 0 ? `${Math.ceil(cdLeftM / 60000)}分后` : '观看+1🏅'));

            const sources = [
                { icon: '🏰', title: '关卡首通奖励', desc: '每章剧情/史诗关卡的每个难度首次通关 +1🏅', action: 'stages' },
                { icon: '🏆', title: '金色及以上成就', desc: '解锁任意金色、闪金、红色或炫彩成就 +1🏅', action: 'achievements' },
                { icon: '👾', title: '怪物图鉴进度', desc: '怪物图鉴击败解锁每达 10% 进度 +1🏅', action: 'bestiary_monster' },
                { icon: '🗺️', title: '道路图鉴 100%', desc: '任意一条道路探索度达到 100% +1🏅', action: 'bestiary_road' },
                { icon: '📘', title: '公共技能【出神入化】', desc: '任意公共技能熟练度达到【出神入化】 +1🏅', action: 'bestiary_skill' },
                { icon: '🧙', title: '初/进阶职业满 3 星', desc: '任意初阶或进阶职业熟练度达到满 3 星 +1🏅', action: 'bestiary_class' },
                { icon: adFreeM ? '👑' : '📺', title: adFreeM ? '免广告每日领勋章' : '看广告领勋章', desc: adMedalDesc, action: 'watch_ad_medal', btnText: adMedalBtnText, disabled: remainTodayM <= 0 || (!adFreeM && cdLeftM > 0) }
            ];
            modal.innerHTML = `
                <div class="w-full max-w-sm bg-slate-900 border border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden">
                    <div class="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
                        <div>
                            <h3 class="text-sm font-black text-amber-400">🏅 勋章获取途径</h3>
                            <p class="text-[10px] text-slate-400 mt-0.5">当前余额：🏅 ${state.medals || 0}</p>
                        </div>
                        <button id="btn-close-medal-sources" type="button" class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">✕</button>
                    </div>
                    <div class="p-3.5 space-y-2 max-h-[68vh] overflow-y-auto scroll-container">
                        ${sources.map(s => `
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2.5">
                                <div class="min-w-0">
                                    <div class="text-xs font-black text-slate-100">${s.icon} ${s.title}</div>
                                    <div class="text-[10px] text-slate-400 mt-0.5 leading-snug">${s.desc}</div>
                                </div>
                                <button type="button" data-medal-go="${s.action}" class="btn-medal-go px-3 py-1.5 rounded-lg ${s.disabled ? 'bg-slate-800 text-slate-400' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'} font-black text-[11px] flex-shrink-0 shadow transition">${s.btnText || '前往'}</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            modal.classList.remove('hidden');
            modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
            const closeBtn = modal.querySelector('#btn-close-medal-sources');
            if (closeBtn) closeBtn.onclick = () => { playClickSfx(); modal.classList.add('hidden'); };
            modal.querySelectorAll('.btn-medal-go').forEach(btn => {
                btn.onclick = async () => {
                    playClickSfx();
                    const act = btn.getAttribute('data-medal-go');
                    if (act === 'watch_ad_medal') {
                        const dNow = new Date();
                        const todayKey = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;
                        if (state.adMedalDateStr !== todayKey) {
                            state.adMedalDateStr = todayKey;
                            state.adMedalCountToday = 0;
                        }
                        if ((state.adMedalCountToday || 0) >= 24) {
                            showToast('🏅 今日勋章领取次数已达上限（24/24），明天再来吧！');
                            return;
                        }
                        const isAdFreeNow = (typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege());
                        if (isAdFreeNow) {
                            const gain = 24 - (state.adMedalCountToday || 0);
                            state.adMedalCountToday = 24;
                            state.medals = (state.medals || 0) + gain;
                            savePersistedGameData();
                            if (typeof updateHomeMedalBadge === 'function') updateHomeMedalBadge();
                            renderMedalShopPanel();
                            openMedalSourcesModal();
                            showToast(`👑 免广告特权生效：一次性领取今日剩余 ${gain} 枚勋章（24/24）！`);
                            return;
                        }
                        const cdLeft = Math.max(0, (state.adMedalLastUsedAt || 0) + 3600000 - Date.now());
                        if (cdLeft > 0) {
                            showToast(`⏳ 每小时限领 1 次，还需等待 ${Math.ceil(cdLeft / 60000)} 分钟！`);
                            return;
                        }
                        btn.disabled = true;
                        const ok = await showRewardedAd('领取 1 枚勋章');
                        btn.disabled = false;
                        if (!ok) return;
                        state.adMedalCountToday = (state.adMedalCountToday || 0) + 1;
                        state.adMedalLastUsedAt = Date.now();
                        state.medals = (state.medals || 0) + 1;
                        savePersistedGameData();
                        if (typeof updateHomeMedalBadge === 'function') updateHomeMedalBadge();
                        renderMedalShopPanel();
                        openMedalSourcesModal();
                        showToast(`🏅 领取成功！勋章 +1（今日 ${state.adMedalCountToday}/24）`);
                        return;
                    }
                    modal.classList.add('hidden');
                    if (act === 'stages') {
                        if (typeof switchHomeTab === 'function') switchHomeTab('stages');
                    } else if (act === 'achievements') {
                        if (typeof renderAchievementModal === 'function') renderAchievementModal();
                        const m = document.getElementById('achievement-modal');
                        if (m) m.classList.remove('hidden');
                    } else if (act.startsWith('bestiary_')) {
                        state.bestiaryTab = act.replace('bestiary_', '');
                        if (typeof renderBestiaryModal === 'function') renderBestiaryModal();
                        const m = document.getElementById('bestiary-modal');
                        if (m) m.classList.remove('hidden');
                    }
                };
            });
        }

        function renderMedalShopPanel() {
            const box = document.getElementById('home-shop-panel');
            if (!box) return;
            syncAllMilestoneMedals(true);

            const unlockedPubSkills = Object.values(PUBLIC_SKILLS).filter(sk => state.skillBestiaryStatus && state.skillBestiaryStatus[sk.id]);
            const unlockedTrainableClasses = CLASSES.filter(c => !c.isHighTier && (c.unlockedDefault || (state.unlockedClasses && state.unlockedClasses[c.id])));
            const customList = state.customTitles || [];
            const selTier = state.shopCustomTitleTier || 'white';

            box.innerHTML = `
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/50 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <div class="text-xs font-black text-amber-400">🏅 我的勋章余额</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">点击右侧「+」查看全部获取途径并一键前往</div>
                    </div>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                        <div class="px-2.5 py-1 rounded-xl bg-slate-950 border border-amber-500/40 text-lg font-black text-amber-300">🏅 ${state.medals || 0}</div>
                        <button id="btn-medal-sources" type="button" title="勋章获取途径" class="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg flex items-center justify-center shadow active:scale-95 transition">＋</button>
                    </div>
                </div>

                <!-- 0. 👑 免广告特权（购买赠【内部玩家】称号；拥有【内部玩家】亦可免广告） -->
                <div class="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/75 via-slate-900 to-amber-950/50 border border-amber-500/55 space-y-2 text-xs">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-black text-amber-300">👑 免广告特权 · 赠【内部玩家】</span>
                        <span class="text-[10px] px-2 py-0.5 rounded font-black ${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'}">${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? '已激活 ✓' : '永久特权'}</span>
                    </div>
                    <p class="text-[11px] text-slate-300 leading-relaxed">
                        ${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege())
                            ? '✅ 已激活免广告特权！全游戏看广告（战败复活 / 体验下阶职业 / 领勋章）均自动跳过直领，且已解锁炫彩成就【内部玩家】（可在【🏆 成就】随时开关 ×10 属性）。'
                            : '购买后永久免除全游戏激励广告（复活、临时体验下阶职业、领勋章全部直接秒领），并立即解锁炫彩成就【内部玩家】！拥有【内部玩家】称号也可直接免广告。'}
                    </p>
                    <div class="grid ${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? 'grid-cols-1' : 'grid-cols-2'} gap-2">
                        ${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? '' : `
                            <button id="btn-buy-remove-ads" type="button" class="py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow transition active:scale-95">
                                🛒 购买免广告特权
                            </button>
                        `}
                        <button id="btn-restore-remove-ads" type="button" class="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs transition active:scale-95">
                            🔄 恢复购买
                        </button>
                    </div>
                </div>

                <!-- 1. 自定义专属称号 -->
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-pink-500/40 space-y-2.5 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-pink-300">✨ 定制专属称号（全服排行榜 & PvP 可见）</span>
                    </div>
                    <input id="input-custom-title" type="text" maxlength="20" value="${(state._draftCustomTitle || '').replace(/"/g, '&quot;')}" placeholder="输入称号（中文限8字 / 英文限16字符）" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500">
                    <div class="grid grid-cols-3 gap-1.5">
                        ${CUSTOM_TITLE_TIERS.map(t => {
                            const st = getAchievementTierStyle(t.tier);
                            const active = selTier === t.tier;
                            return `<button type="button" data-ct-tier="${t.tier}" class="btn-pick-ct-tier py-1.5 px-2 rounded-xl border text-[11px] font-black transition ${active ? 'ring-2 ring-amber-400 ' + st.badgeClass : 'bg-slate-950 border-slate-800 text-slate-300'}"><span class="${st.textClass}">${t.name}</span> (${t.cost}🏅)</button>`;
                        }).join('')}
                    </div>
                    <button id="btn-buy-custom-title" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 font-black text-xs shadow">
                        ✨ 消耗勋章定制并立即佩戴
                    </button>
                    ${customList.length > 0 ? `
                        <div class="pt-2 border-t border-slate-800 space-y-1.5">
                            <div class="text-[11px] text-slate-400 font-bold">已定制的专属称号（点击切换佩戴）：</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${customList.map(ct => {
                                    const key = `custom:${ct.tier}:${ct.text}`;
                                    const isEq = state.equippedAchievementId === key;
                                    const st = getAchievementTierStyle(ct.tier);
                                    return `<button type="button" data-equip-ct="${key}" class="btn-equip-custom-title px-2.5 py-1 rounded-lg border text-[11px] ${st.badgeClass} ${isEq ? 'ring-2 ring-amber-400' : 'opacity-80'}"><span class="${st.textClass}">【${ct.text}】</span>${isEq ? ' ✓' : ''}</button>`;
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>

                <!-- 2. 10 勋章升级公共技能熟练度 -->
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-sky-400">📘 公共技能熟练度直升（10 🏅 / 级）</span>
                        <span class="text-[10px] text-slate-400">生疏→熟练→大成→出神入化</span>
                    </div>
                    ${unlockedPubSkills.length === 0 ? '<p class="text-[11px] text-slate-500">局内先通过技能书解锁公共技能后，即可在此直升熟练度。</p>' : `
                        <div class="space-y-1.5 max-h-56 overflow-y-auto scroll-container pr-1">
                            ${unlockedPubSkills.map(sk => {
                                const info = getPublicSkillProfInfo(sk.id);
                                const isMax = info.level >= 4;
                                return `
                                    <div class="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                                        <div class="min-w-0">
                                            <div class="flex items-center space-x-1.5">
                                                <span class="font-black text-amber-300 truncate">【${sk.name}】</span>
                                                <span class="text-[10px] px-1.5 py-0.2 rounded border ${info.badge}">${info.label}</span>
                                            </div>
                                            <div class="text-[10px] text-slate-400 mt-0.5">熟练度：${info.count} / ${info.nextMin} · 加成 +${Math.round((info.mult - 1) * 100)}%</div>
                                        </div>
                                        <button type="button" data-shop-sk="${sk.id}" class="btn-shop-upg-skill px-2.5 py-1.5 rounded-lg text-[11px] font-black flex-shrink-0 ${isMax ? 'bg-slate-800 text-emerald-400 cursor-default' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'}">
                                            ${isMax ? '已满级 ✓' : '升1级 (10🏅)'}
                                        </button>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>

                <!-- 3. 30 勋章升级职业熟练星级 -->
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-purple-500/40 space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-purple-300">🎓 职业熟练度直升（30 🏅 / 星）</span>
                        <span class="text-[10px] text-slate-400">1星 / 2星 / 3星满星特权</span>
                    </div>
                    <div class="space-y-1.5 max-h-56 overflow-y-auto scroll-container pr-1">
                        ${unlockedTrainableClasses.map(cls => {
                            const info = getClassProfInfo(cls.id);
                            const isMax = info.stars >= 3;
                            return `
                                <div class="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                                    <div class="min-w-0">
                                        <div class="flex items-center space-x-1.5">
                                            <span class="font-black text-amber-400">【${cls.name}】</span>
                                            <span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/40">${info.label}</span>
                                        </div>
                                        <div class="text-[10px] text-slate-400 mt-0.5">熟练度：${info.count} / ${info.nextMin}</div>
                                    </div>
                                    <button type="button" data-shop-cls="${cls.id}" class="btn-shop-upg-class px-2.5 py-1.5 rounded-lg text-[11px] font-black flex-shrink-0 ${isMax ? 'bg-slate-800 text-emerald-400 cursor-default' : 'bg-purple-500 hover:bg-purple-400 text-slate-950'}">
                                        ${isMax ? '已3星 ✓' : '升1星 (30🏅)'}
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;

            const buyAdFreeBtn = box.querySelector('#btn-buy-remove-ads');
            if (buyAdFreeBtn) {
                buyAdFreeBtn.onclick = async () => {
                    playClickSfx();
                    buyAdFreeBtn.disabled = true;
                    if (typeof buyRemoveAds === 'function') await buyRemoveAds();
                    buyAdFreeBtn.disabled = false;
                };
            }
            const restoreAdFreeBtn = box.querySelector('#btn-restore-remove-ads');
            if (restoreAdFreeBtn) {
                restoreAdFreeBtn.onclick = async () => {
                    playClickSfx();
                    restoreAdFreeBtn.disabled = true;
                    if (typeof restoreRemoveAds === 'function') await restoreRemoveAds();
                    restoreAdFreeBtn.disabled = false;
                };
            }
            const medalSrcBtn = box.querySelector('#btn-medal-sources');
            if (medalSrcBtn) {
                medalSrcBtn.onclick = () => {
                    playClickSfx();
                    openMedalSourcesModal();
                };
            }
            box.querySelectorAll('.btn-pick-ct-tier').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const curInp = document.getElementById('input-custom-title');
                    if (curInp) state._draftCustomTitle = curInp.value;
                    state.shopCustomTitleTier = btn.getAttribute('data-ct-tier');
                    renderMedalShopPanel();
                };
            });

            const buyCtBtn = document.getElementById('btn-buy-custom-title');
            if (buyCtBtn) {
                buyCtBtn.onclick = () => {
                    const inp = document.getElementById('input-custom-title');
                    const txt = (inp ? inp.value : '').trim().replace(/:/g, '');
                    if (!txt) return showToast('请先输入你想定制的称号文字！');
                    let weightLen = 0;
                    for (const ch of txt) weightLen += /[一-龥]/.test(ch) ? 2 : 1;
                    if (weightLen > 16) return showToast('称号太长啦！中文最多 8 个字（英文最多 16 字符）');

                    const tierCfg = CUSTOM_TITLE_TIERS.find(t => t.tier === (state.shopCustomTitleTier || 'white')) || CUSTOM_TITLE_TIERS[0];
                    if (!Array.isArray(state.customTitles)) state.customTitles = [];
                    if (state.customTitles.some(x => x.tier === tierCfg.tier && x.text === txt)) {
                        state.equippedAchievementId = `custom:${tierCfg.tier}:${txt}`;
                        state._draftCustomTitle = '';
                        savePersistedGameData(false);
                        renderAccountUI();
                        renderMedalShopPanel();
                        return showToast(`✨ 你已拥有该${tierCfg.name}称号【${txt}】，已直接免费切换佩戴！`);
                    }
                    if ((state.medals || 0) < tierCfg.cost) return showToast(`勋章不足！定制【${tierCfg.name}】称号需要 ${tierCfg.cost} 枚勋章`);

                    playBattleSfx('levelup');
                    state.medals -= tierCfg.cost;
                    state.customTitles.push({ tier: tierCfg.tier, text: txt });
                    state._draftCustomTitle = '';
                    state.equippedAchievementId = `custom:${tierCfg.tier}:${txt}`;
                    savePersistedGameData(false);
                    renderAccountUI();
                    renderMedalShopPanel();
                    updateHomeMedalBadge();
                    showToast(`✨ 成功定制并佩戴${tierCfg.name}专属称号【${txt}】！`);
                };
            }

            box.querySelectorAll('.btn-equip-custom-title').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const key = btn.getAttribute('data-equip-ct');
                    state.equippedAchievementId = state.equippedAchievementId === key ? null : key;
                    savePersistedGameData(false);
                    renderAccountUI();
                    renderMedalShopPanel();
                };
            });

            box.querySelectorAll('.btn-shop-upg-skill').forEach(btn => {
                btn.onclick = () => {
                    const skId = btn.getAttribute('data-shop-sk');
                    const info = getPublicSkillProfInfo(skId);
                    if (info.level >= 4) return;
                    if ((state.medals || 0) < 10) return showToast('勋章不足 10 枚！');
                    playBattleSfx('levelup');
                    state.medals -= 10;
                    const nextTier = SKILL_PROF_TIERS[info.level + 1];
                    if (!state.skillProficiency) state.skillProficiency = {};
                    state.skillProficiency[skId] = Math.max(state.skillProficiency[skId] || 0, nextTier.min);
                    if (nextTier.level >= 4) {
                        grantMedalOnce(`skill_max_${skId}`, `技能【${PUBLIC_SKILLS[skId].name}】出神入化`);
                    }
                    savePersistedGameData(true);
                    renderMedalShopPanel();
                    updateHomeMedalBadge();
                    showToast(`📘 【${PUBLIC_SKILLS[skId].name}】熟练度已直升至【${nextTier.label}】！`);
                };
            });

            box.querySelectorAll('.btn-shop-upg-class').forEach(btn => {
                btn.onclick = () => {
                    const cid = btn.getAttribute('data-shop-cls');
                    const info = getClassProfInfo(cid);
                    if (info.stars >= 3) return;
                    if ((state.medals || 0) < 30) return showToast('勋章不足 30 枚！');
                    playBattleSfx('levelup');
                    state.medals -= 30;
                    const nextTier = CLASS_PROF_TIERS[info.stars + 1];
                    if (!state.classProficiency) state.classProficiency = {};
                    state.classProficiency[cid] = Math.max(state.classProficiency[cid] || 0, nextTier.min);
                    if (nextTier.stars >= 3) {
                        grantMedalOnce(`class_max_${cid}`, `职业【${getClassConfig(cid).name}】满3星`);
                    }
                    savePersistedGameData(true);
                    renderMedalShopPanel();
                    updateHomeMedalBadge();
                    showToast(`⭐ 职业【${getClassConfig(cid).name}】熟练度已直升至【${nextTier.label}】！`);
                };
            });
        }

        loadPersistedGameData();
        setTimeout(() => syncAllMilestoneMedals(true), 200);
        
