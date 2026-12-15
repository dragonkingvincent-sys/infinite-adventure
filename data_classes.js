        // =========================================================================
        // 一、 核心常量数据：关卡、五大难度、三大初始肉鸽天赋、九大职业、怪物图鉴
        // =========================================================================
        const DAILY_NEGATIVE_POOL = [
            { id: 'lost_talent', name: '【遗失天赋】', desc: '本局不可以使用天赋（若与双重天赋同出则互相抵消）' },
            { id: 'super_speed', name: '【超快移速】', desc: '所有怪物速度 +50%' },
            { id: 'monster_blessing', name: '【怪神庇佑】', desc: '对怪物造成的伤害 -30%' },
            { id: 'swarm', name: '【成群结队】', desc: '怪物数量上限 +3（变为6只），且必定生成满上限怪物' },
            { id: 'well_fed', name: '【吃饱喝足】', desc: '所有怪物生命 +200%' },
            { id: 'weak_legs', name: '【腿软勇者】', desc: '玩家速度 -30%' },
            { id: 'weak_hands', name: '【手软勇者】', desc: '玩家攻击 -30%' },
            { id: 'kidney_deficiency', name: '【肾虚勇者】', desc: '玩家生命上限 -50%，且开局扣除 30% 生命值' },
            { id: 'dizzy', name: '【头昏眼花】', desc: '玩家精神强度 -30%' },
            { id: 'fragile', name: '【脆皮勇者】', desc: '玩家防御 -30%' }
        ];

        const DAILY_POSITIVE_POOL = [
            { id: 'double_talent', name: '【双重天赋】', desc: '开局可同时获得 2 个天赋（若与遗失天赋同出则互相抵消）' },
            { id: 'one_on_one', name: '【单打独斗】', desc: '怪物数量上限 -2（变为1只单挑）' },
            { id: 'starving', name: '【饥肠辘辘】', desc: '所有怪物生命 -50%' },
            { id: 'crippled_limbs', name: '【手残脚断】', desc: '所有怪物速度 -30%' },
            { id: 'hero_blessing', name: '【勇者祝福】', desc: '怪物受到的伤害 +50%' },
            { id: 'strong_power', name: '【有力气】', desc: '玩家攻击力 +30%' },
            { id: 'abundant_blood', name: '【气血足】', desc: '玩家生命上限 +50%，且每次战后额外回复 10% 生命' },
            { id: 'skilled_means', name: '【有手段】', desc: '玩家速度 +30%' },
            { id: 'high_spirit', name: '【有精神】', desc: '玩家精神强度 +30%' },
            { id: 'high_toughness', name: '【有强度】', desc: '玩家防御力 +30%' }
        ];

        // 根据当天日期（YYYY-MM-DD）生成全服一致的每日挑战词条（2负面 + 1正面）
        function getCustomDailyChallengeMods() {
            const cfg = state.dailyCustomConfig || { enabled: false, stageId: 'story_5', modIds: [] };
            const negs = DAILY_NEGATIVE_POOL.filter(m => (cfg.modIds || []).includes(m.id));
            const posList = DAILY_POSITIVE_POOL.filter(m => (cfg.modIds || []).includes(m.id));
            const hasLost = negs.some(m => m.id === 'lost_talent');
            const hasDouble = posList.some(m => m.id === 'double_talent');
            let talentCount = 1;
            if (hasLost && hasDouble) talentCount = 1;
            else if (hasLost) talentCount = 0;
            else if (hasDouble) talentCount = 2;
            return {
                dateStr: 'custom',
                negs,
                pos: posList[0] || { id: 'none', name: '无正面词条', desc: '自定义模式' },
                allIds: [...(cfg.modIds || [])],
                talentCount
            };
        }

        function getDailyChallengeMods() {
            const now = new Date();
            const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            let seed = 0;
            for (let i = 0; i < dateStr.length; i++) {
                seed = (seed * 131 + dateStr.charCodeAt(i)) % 1000003;
            }
            const nextRand = () => {
                seed = (seed * 16807 + 11) % 2147483647;
                return (seed % 10000) / 10000;
            };

            const negIdx1 = Math.floor(nextRand() * DAILY_NEGATIVE_POOL.length);
            let negIdx2 = Math.floor(nextRand() * (DAILY_NEGATIVE_POOL.length - 1));
            if (negIdx2 >= negIdx1) negIdx2 += 1;
            const posIdx = Math.floor(nextRand() * DAILY_POSITIVE_POOL.length);

            const neg1 = DAILY_NEGATIVE_POOL[negIdx1];
            const neg2 = DAILY_NEGATIVE_POOL[negIdx2];
            const pos1 = DAILY_POSITIVE_POOL[posIdx];

            // 若同时抽中【成群结队】与【单打独斗】，则按各自偏移加算（3 + 3 - 2 = 4只）
            const hasLost = neg1.id === 'lost_talent' || neg2.id === 'lost_talent';
            const hasDouble = pos1.id === 'double_talent';
            let talentCount = 1;
            if (hasLost && hasDouble) talentCount = 1; // 互相抵消
            else if (hasLost) talentCount = 0;
            else if (hasDouble) talentCount = 2;

            return {
                dateStr,
                negs: [neg1, neg2],
                pos: pos1,
                allIds: [neg1.id, neg2.id, pos1.id],
                talentCount
            };
        }

        function hasDailyMod(modId) {
            if (!state.run || state.run.mode !== 'daily' || !state.run.dailyMods) return false;
            return state.run.dailyMods.allIds.includes(modId);
        }

        const STAGES = [
            { id: 'tutorial', name: '新手教程（1-10关）', open: true, tag: '已开放', subText: '共 10 关 · 默认简单难度 · 可自由选择已解锁职业 · 通关重置状态' },
            { id: 'story_1', name: '剧情～1（1-20关）', open: true, tag: '已开放', subText: '共 20 关 · 第 10 关首领后进入【村庄】 · 终极首领骷髅王' },
            { id: 'story_2', name: '剧情～2（1-30关）', open: true, reqStage: 'story_1', tag: '需通关剧情1', subText: '共 30 关 · 通关剧情～1解锁 · 10关后解锁【沼泽】 · 终极首领骷髅魔导师' },
            { id: 'story_3', name: '剧情～3（1-40关）', open: true, reqStage: 'story_2', tag: '需通关剧情2', subText: '共 40 关 · 通关剧情～2解锁 · 20关后解锁【墓地】 · 终极首领灵魂沦陷者' },
            { id: 'story_4', name: '剧情～4（1-50关）', open: true, reqStage: 'story_3', tag: '需通关剧情3', subText: '共 50 关 · 30关后解锁【异界】道路 · 第 50 关终极英雄【世界意识】' },
            { id: 'story_5', name: '剧情～5（1-60关）', open: true, reqStage: 'story_4', tag: '需通关剧情4', subText: '共 60 关 · 40关后解锁【末地】道路与末地传送门 · 第 60 关终极英雄【末地终焉】' },
            { id: 'epic_1', name: '史诗～1（1-110关·可联机）', open: true, isEpic: true, reqStage: 'story_5', reqMinDiff: 'hard', tag: '需剧情5困难以上', subText: '共 110 关 · 最低困难难度（非人/超越专属终极首领）· 50关后解锁【时空乱流】· 支持 2-4 人联机！' },
            { id: 'epic_2', name: '史诗～2（1-110关·可联机）', open: true, isEpic: true, reqStage: 'epic_1', reqMinDiff: 'hard', tag: '需史诗1困难以上', subText: '共 110 关 · 80关后解锁【废弃教堂】· 110关终极【血族】/ 非人【盲从】/ 超越【温度失衡】！' },
            { id: 'epic_3', name: '史诗～3（1-110关·可联机）', open: true, isEpic: true, reqStage: 'epic_2', reqMinDiff: 'hard', tag: '需史诗2困难以上', subText: '共 110 关 · 100关后解锁【魔界】· 110关终极【元素生命（五行）】/ 非人【战争】/ 超越【板块运动】！' },
            { id: 'epic_4', name: '史诗～4（1-110关·可联机）', open: true, isEpic: true, reqStage: 'epic_3', reqMinDiff: 'hard', tag: '需史诗3困难以上', subText: '共 110 关 · 90关后解锁【迷雾森林】· 110关终极【雾兽】/ 非人【信息茧房】/ 超越【引力缭乱】！' },
            { id: 'custom', name: '训练营（自由调试）', open: true, isCustom: true, reqStage: 'story_5', noDiffSelect: true, tag: '需通关剧情5', subText: '类似训练营模式：自由选已解锁职业与对手，局内实时升级、无敌、无限蓝、换怪与配招（不计入排行榜与成就）' },
            { id: 'daily', name: '每日挑战（含自定义）', open: true, reqStage: 'story_5', tag: '需通关剧情5', subText: '默认挑战剧情～5（1-60关），也可自选任意已解锁关卡与每日词条（自定义不计入每日榜）' },
            { id: 'damage', name: '伤害挑战（1-4关·无难度）', open: true, reqStage: 'story_5', noDiffSelect: true, tag: '需通关剧情5', subText: '共 4 关（已有第4关记录可直接跳至第4关）· 战斗上限10^20，结算累计上限10^30 · 按职业排行' },
            { id: 'survival', name: '生存挑战（1-4关·无难度）', open: true, reqStage: 'story_5', noDiffSelect: true, tag: '需通关剧情5', subText: '共 4 关（已有第4关记录可直接跳至第4关，第4关每100回全属性+100%）· 按职业排行' },
            { id: 'endless', name: '挑战无限（自动升阶·无难度）', open: true, reqStage: 'story_5', noDiffSelect: true, tag: '需通关剧情5', subText: '1-50普通 / 51-100困难 / 101-500地狱 / 501-1000非人 / 1001+超越 · 支持100层与每千层跳层开打！' }
        ];

        const DIFF_CLEAR_ORDER = ['easy', 'normal', 'hard', 'challenge', 'hell', 'inhuman', 'transcend'];
        // 检查指定章节是否已解锁
        function isStageUnlocked(stage) {
            if (!stage.open) return false;
            if (!stage.reqStage) return true;
            const rec = state.stageClearRecords && state.stageClearRecords[stage.reqStage];
            if (!rec) return false;
            if (stage.reqMinDiff) {
                const minIdx = DIFF_CLEAR_ORDER.indexOf(stage.reqMinDiff);
                return Object.keys(rec).some(k => rec[k] && DIFF_CLEAR_ORDER.indexOf(k) >= minIdx);
            }
            return Object.keys(rec).some(k => rec[k]);
        }

        function isEpicUnlocked() {
            const ep = STAGES.find(s => s.id === 'epic_1');
            return ep ? isStageUnlocked(ep) : false;
        }
        
        const DIFFICULTIES = [
            { id: 'easy', shortName: '简单', fullName: '简单难度（新手教程默认）', desc: '怪物生命值、攻击力只有普通的 70%。', hpMult: 0.7, atkMult: 0.7, spiMult: 0.7, dualMult: 0.7, spdMult: 1.0 },
            { id: 'normal', shortName: '普通', fullName: '普通难度', desc: '标准 100% 怪物生命值与攻击力。', hpMult: 1.0, atkMult: 1.0, spiMult: 1.0, dualMult: 1.0, spdMult: 1.0 },
            { id: 'hard', shortName: '困难', fullName: '困难难度', desc: '怪物生命值 +100%，攻击力 +50%。', hpMult: 2.0, atkMult: 1.5, spiMult: 1.5, dualMult: 1.5, spdMult: 1.0 },
            { id: 'challenge', shortName: '挑战', fullName: '挑战难度', desc: '怪物生命值 +100%，攻击力 +50%，且玩家不会遇到除怪物之外的其他事件。', hpMult: 2.0, atkMult: 1.5, spiMult: 1.5, dualMult: 1.5, spdMult: 1.0 },
            { id: 'hell', shortName: '地狱', fullName: '地狱难度', desc: '怪物生命值 +100%，攻击力 +50%，且所有怪物阶级 +1（普通→精英→首领→英雄）。', hpMult: 2.0, atkMult: 1.5, spiMult: 1.5, dualMult: 1.5, spdMult: 1.0 },
            { id: 'inhuman', shortName: '非人', fullName: '非人难度（史诗/500层+）', desc: '怪物生命 +200%、速度 +50%、攻击或精神 +100%（双修则各 +50%）；首领关 0.1% 遭遇【人祸】！', hpMult: 3.0, atkMult: 2.0, spiMult: 2.0, dualMult: 1.5, spdMult: 1.5 },
            { id: 'transcend', shortName: '超越', fullName: '超越难度（史诗专属）', desc: '同非人属性倍率，且仅生成首领及以上怪物；首领关 0.02% 遭遇【天灾】！', hpMult: 3.0, atkMult: 2.0, spiMult: 2.0, dualMult: 1.5, spdMult: 1.5 }
        ];

        function getEffectiveDifficultyId(runObj = null) {
            const r = runObj || state.run;
            if (!r) return state.selectedDifficultyId || 'normal';
            if (r.mode === 'damage' || r.mode === 'survival') return 'normal';
            if (r.mode === 'endless') {
                const fl = r.floor || 1;
                if (fl <= 50) return 'normal';
                if (fl <= 100) return 'hard';
                if (fl <= 500) return 'hell';
                if (fl <= 1000) return 'inhuman';
                return 'transcend';
            }
            return r.difficultyId || state.selectedDifficultyId || 'normal';
        }

        const TALENTS = [
            {
                id: 'rewind',
                name: '【时光回溯】',
                desc: '10 次闯关以内可使用 3 次。可回溯到上一个关卡刚开始的时候（在领完本关奖励但还没有去下一关时也可以回溯）。回溯过后负面效果消失，已获得的收益保留。'
            },
            {
                id: 'prophet',
                name: '【先知】',
                desc: '初始命中 +50（每经过 10 关额外 +50）；道路选择界面可直接透视前方事件，战斗中可预览所有怪物的具体行动意图。'
            },
            {
                id: 'double_reward',
                name: '【奖励翻倍】',
                desc: '10 次关卡内可选择 5 次关卡的所有奖励翻倍（包括经验、铜币、祝福、技能书等所有收益）。可在同一关重复开启，倍率为线性加算（1→2→3→4倍）。'
            }
        ];

        const CLASSES = [
            {
                id: 'freelancer', name: '散人', energyName: '精力', unlockedDefault: true,
                base: { hp: 100, mp: 50, atk: 4, def: 1, spd: 10, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 2, vit: 2, agi: 2, int: 2, wis: 2 },
                dimDesc: {
                    str: '+10血量、+3攻击、+1速度',
                    vit: '+30血量、+1防御、+10精力',
                    agi: '+3速度、+1攻击、+1命中、+1闪避',
                    int: '+30精力、+1精神强度、+10血量',
                    wis: '+3精神强度、+10精力、+2命中'
                },
                passiveText: '【惜命】战后回10%血；【自由】可学所有职业技能（消耗×1.5）；【无上限】人物与技能等级无上限。',
                exclusiveSkills: [],
                desc: '被动：【惜命】战后回10%血；【自由】可学所有技能（消耗×1.5）；【无上限】人物与技能等级无上限。'
            },
            {
                id: 'mage', name: '法师', energyName: '魔力', unlockedDefault: false,
                base: { hp: 50, mp: 100, atk: 0, def: 0, spd: 8, spi: 7, hit: 0, eva: 0 },
                initDims: { str: 1, vit: 1, agi: 2, int: 2, wis: 4 },
                dimDesc: {
                    str: '+2攻击力、+4命中、+1速度',
                    vit: '+20血量、+20魔力、+1防御',
                    agi: '+3速度、+2命中、+2闪避',
                    int: '+30魔力、+2精神强度',
                    wis: '+4精神强度、+4命中'
                },
                passiveText: '【魔力环境】：每次释放攻击技能，按攻击次数叠加层数（每层精神+20%）；若某回合结束时未使用任何攻击技能则清零。',
                exclusiveSkills: ['mana_shield', 'mana_bomb'],
                desc: '需在村庄职业导师处转职解锁 · 被动【魔力环境】，专属【魔力护盾】【魔力连击】'
            },
            {
                id: 'archer', name: '射手', energyName: '体力', unlockedDefault: false,
                base: { hp: 50, mp: 50, atk: 2, def: 0, spd: 12, spi: 0, hit: 6, eva: 6 },
                initDims: { str: 2, vit: 1, agi: 4, int: 1, wis: 2 },
                dimDesc: {
                    str: '+3攻击、+2速度',
                    vit: '+20生命、+1防御、+4闪避',
                    agi: '+4速度、+1攻击、+1闪避、+1命中',
                    int: '+30体力、+10生命、+1闪避、+1命中',
                    wis: '+3精神强度、+4命中'
                },
                passiveText: '【连发】：每次普攻追加一次普攻。',
                exclusiveSkills: ['piercing_arrow', 'arrow_rain'],
                desc: '需在村庄职业导师处转职解锁 · 被动【连发】，专属【穿甲箭】【箭雨】'
            },
            {
                id: 'warrior', name: '战士', energyName: '斗气', unlockedDefault: false,
                base: { hp: 150, mp: 50, atk: 3, def: 2, spd: 5, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 3, vit: 3, agi: 2, int: 1, wis: 1 },
                dimDesc: {
                    str: '+4攻击、+1速度、+1命中',
                    vit: '+30生命、+2防御、+1闪避',
                    agi: '+3速度、+1攻击、+1命中、+1闪避',
                    int: '+20斗气、+20生命、+1速度',
                    wis: '+2精神强度、+20斗气、+2命中'
                },
                passiveText: '【超限】：吸血超过生命上限的多余数值转换成护盾，攻击附加当前护盾 20% 的伤害（造成伤害时扣除 20% 护盾，每次行动仅扣一次）。',
                exclusiveSkills: ['raging_strike', 'frenzy'],
                desc: '需在村庄职业导师处转职解锁 · 被动【超限】，专属【怒击】【暴怒】'
            },
            {
                id: 'tank', name: '坦克', energyName: '硬气', unlockedDefault: false,
                base: { hp: 180, mp: 30, atk: 1, def: 7, spd: 2, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 2, vit: 3, agi: 1, int: 3, wis: 1 },
                dimDesc: {
                    str: '+2攻击、+1速度、+20血量',
                    vit: '+30血量、+3防御',
                    agi: '+5速度',
                    int: '+20硬气、+20血量、+2闪避',
                    wis: '+2精神强度、+20硬气、+2命中'
                },
                passiveText: '【反击】：每次被攻击都会触发反击，造成 防御力×1 的无视防御、无视闪避伤害。',
                exclusiveSkills: ['hold_shield', 'taunt'],
                desc: '需在村庄职业导师处转职解锁 · 被动【反击】，专属【持盾】【嘲讽】'
            },
            {
                id: 'priest', name: '牧师', energyName: '圣力', unlockedDefault: false,
                base: { hp: 80, mp: 70, atk: 0, def: 0, spd: 7, spi: 8, hit: 0, eva: 0 },
                initDims: { str: 1, vit: 2, agi: 1, int: 2, wis: 4 },
                dimDesc: {
                    str: '+2攻击、+1速度、+10生命、+2命中',
                    vit: '+30生命、+10圣力、+2闪避',
                    agi: '+3速度、+2命中、+2闪避',
                    int: '+30圣力、+1精神强度、+2闪避',
                    wis: '+4精神强度、+10圣力、+2闪避'
                },
                passiveText: '【圣骑士】：开局召唤随牧师等级提升的【圣骑士】（同生共死：死前替牧师承伤，一方未死则另一方2回合后满血复活）。',
                exclusiveSkills: ['group_heal', 'empower'],
                desc: '需在村庄职业导师处转职解锁 · 被动召唤【圣骑士】，专属【群体治疗】【强化】'
            },
            {
                id: 'assassin', name: '刺客', energyName: '影力', unlockedDefault: false,
                base: { hp: 50, mp: 50, atk: 10, def: 0, spd: 10, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 3, vit: 1, agi: 4, int: 1, wis: 1 },
                dimDesc: {
                    str: '+4攻击力、+2命中',
                    vit: '+40生命、+2闪避',
                    agi: '+4速度、+2闪避、+2命中',
                    int: '+30影力、+1精神强度、+2闪避',
                    wis: '+3精神强度、+10影力、+2命中'
                },
                passiveText: '【影袭】：普通攻击不会退出隐身，每次攻击额外附带 速度×1 的伤害。',
                exclusiveSkills: ['stealth', 'assault'],
                desc: '需在村庄职业导师处转职解锁 · 被动【影袭】，专属【强隐】【强袭】'
            },
            {
                id: 'qigong', name: '气功师', energyName: '真气', unlockedDefault: false,
                base: { hp: 50, mp: 200, atk: 0, def: 0, spd: 5, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 1, vit: 2, agi: 2, int: 4, wis: 1 },
                dimDesc: {
                    str: '+2攻击、+20生命、+2命中',
                    vit: '+20生命、+30真气',
                    agi: '+3速度、+2命中、+2闪避',
                    int: '+50真气、+2闪避',
                    wis: '+2精神强度、+20真气、+2命中'
                },
                passiveText: '【血气相连】：生命低于 1 点后扣除同等真气抵消伤害，不会立即死亡；每回合自动回复 10% 真气。',
                exclusiveSkills: ['qigong_wave', 'burn_origin'],
                desc: '需在村庄职业导师处转职解锁 · 被动【血气相连】，专属【气功波】【燃烧本源】'
            },
            {
                id: 'swordsman', name: '剑客', energyName: '剑气', unlockedDefault: false,

                base: { hp: 50, mp: 150, atk: 0, def: 0, spd: 10, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 1, vit: 2, agi: 2, int: 4, wis: 1 },

                dimDesc: {

                    str: '+2攻击力、+20剑气、+1速度',

                    vit: '+30生命、+20剑气',

                    agi: '+5速度',

                    int: '+40剑气、+2命中、+2闪避',

                    wis: '+2精神强度、+20剑气、+2命中'

                },

                passiveText: '【剑印】：当前回合每次造成伤害对自己施加一层 Buff，使伤害 +20%。',

                exclusiveSkills: ['ten_thousand_swords', 'sword_heart'],

                desc: '需在村庄职业导师处转职解锁 · 被动【剑印】，专属【万剑】【剑心】'

            },

            // ==================== 十七大进阶职业（第40关城镇转职，上限80级，专属技能上限6级） ====================

            {

                id: 'berserker', name: '狂战士', isAdvanced: true, baseClassId: 'warrior', energyName: '斗气', unlockedDefault: false,

                base: { hp: 1300, mp: 500, atk: 120, def: 0, spd: 0, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 20, vit: 15, agi: 5, int: 5, wis: 5 },

                dimDesc: {

                    str: '+6攻击力、+2速度、+4命中',

                    vit: '+50生命、+2防御',

                    agi: '+5速度、+2闪避、+2命中',

                    int: '+30斗气、+30生命、+2闪避',

                    wis: '+3精神强度、+20斗气、+4命中'

                },

                passiveText: '【燃血】：每减少1%生命，攻击+2%、速度+1%；技能耗血不足时可将护盾当生命扣除（继承战士【超限】）。',

                exclusiveSkills: ['khorne_rage', 'cleave_sweep', 'wild_chop'],

                desc: '【战士进阶】第40关城镇转职解锁 · 被动【燃血】，专属【恐虐】【横扫】【乱劈】'

            },

            {

                id: 'knight', name: '骑士', isAdvanced: true, baseClassId: 'tank', energyName: '硬气', unlockedDefault: false,

                base: { hp: 2000, mp: 300, atk: 0, def: 70, spd: 0, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 25, agi: 5, int: 10, wis: 5 },

                dimDesc: {

                    str: '+3攻击、+2防御、+20生命',

                    vit: '+70生命、+2防御、+2闪避',

                    agi: '+4速度、+3命中、+3闪避',

                    int: '+30硬气、+20生命、+4闪避',

                    wis: '+5精神强度、+4命中'

                },

                passiveText: '【气血冲天】：每消耗 5% 最大生命使本战生命上限 +5%，每回合回复 5% 最大生命（继承坦克【反击】）。',

                exclusiveSkills: ['blood_shield', 'blood_aura', 'infinite_vitality'],

                desc: '【坦克进阶】第40关城镇转职解锁 · 被动【气血冲天】，专属【血盾】【气血光环】【无限血气】'

            },

            {

                id: 'ballista', name: '弩炮手', isAdvanced: true, baseClassId: 'archer', energyName: '体力', unlockedDefault: false,

                base: { hp: 500, mp: 300, atk: 120, def: 0, spd: 100, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 10, vit: 5, agi: 25, int: 5, wis: 5 },

                dimDesc: {

                    str: '+6攻击力、+2命中',

                    vit: '+40生命、+20体力、+1防御',

                    agi: '+6速度、+2攻击、+2命中、+2闪避',

                    int: '+40体力、+10生命、+4闪避',

                    wis: '+3精神强度、+10体力、+6命中'

                },

                passiveText: '【装弹】：普攻消耗2次行动，所有普攻相关伤害+300%，无视30%防御与30%闪避（继承射手【连发】）。',

                exclusiveSkills: ['slippery_foot', 'rapid_reload', 'charged_shot'],

                desc: '【射手进阶】第40关城镇转职解锁 · 被动【装弹】，专属【脚滑】【快速装填】【蓄力一击】'

            },

            {

                id: 'archmage', name: '大魔导师', isAdvanced: true, baseClassId: 'mage', energyName: '魔力', unlockedDefault: false,

                base: { hp: 500, mp: 1000, atk: 0, def: 0, spd: 0, spi: 150, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 5, agi: 10, int: 10, wis: 20 },

                dimDesc: {

                    str: '+3攻击力、+20生命、+4命中',

                    vit: '+40生命、+10魔力、+1防御、+2闪避',

                    agi: '+6速度、+1命中、+1闪避',

                    int: '+50魔力、+1精神强度、+2闪避',

                    wis: '+6精神强度、+20魔力、+4命中'

                },

                passiveText: '【魔力源泉】：每回合回复【魔力环境】层数×1%蓝量，并提升【魔力环境】层数×1%精神强度（继承法师【魔力环境】）。',

                exclusiveSkills: ['dimension_slash', 'meditation', 'mana_impact'],

                desc: '【法师进阶分支1】第40关城镇转职解锁 · 被动【魔力源泉】，专属【空间斩】【冥想】【魔力冲击】'

            },

            {

                id: 'mind_controller', name: '精神操控师', isAdvanced: true, baseClassId: 'mage', energyName: '魔力', unlockedDefault: false,

                base: { hp: 300, mp: 700, atk: 0, def: 0, spd: 0, spi: 200, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 5, agi: 5, int: 10, wis: 25 },

                dimDesc: {

                    str: '+3攻击力、+3速度、+2命中',

                    vit: '+30生命、+30魔力、+2闪避',

                    agi: '+5速度、+2闪避、+2命中',

                    int: '+40魔力、+2精神强度、+2闪避',

                    wis: '+8精神强度、+4命中'

                },

                passiveText: '【念力】：无视所有闪避，攻击附带对方属性闪避×5伤害；若敌方有额外闪避（如100%技能闪避）则额外提升对应比例伤害（继承法师【魔力环境】）。',

                exclusiveSkills: ['chaos_field', 'mind_blast', 'mind_trauma'],

                desc: '【法师进阶分支2】第40关城镇转职解锁 · 被动【念力】，专属【乱心立场】【精神冲击】【精神创伤】'

            },

            {

                id: 'shadow_assassin', name: '影刺', isAdvanced: true, baseClassId: 'assassin', energyName: '影力', unlockedDefault: false,

                base: { hp: 500, mp: 500, atk: 0, def: 0, spd: 150, spi: 50, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 5, agi: 20, int: 5, wis: 15 },

                dimDesc: {

                    str: '+3攻击力、+20生命、+4命中',

                    vit: '+30生命、+30影力、+2闪避',

                    agi: '+7速度、+3命中、+3闪避',

                    int: '+30影力、+3精神强度、+2闪避',

                    wis: '+5精神强度、+4命中'

                },

                passiveText: '【影子操控】：每持续1回合不退出隐身叠加1层Buff（每层速度+100%），退出隐身清零（继承刺客【影袭】）。',

                exclusiveSkills: ['shadow_flurry', 'shadow_blessing', 'shadow_erase'],

                desc: '【刺客进阶】第40关城镇转职解锁 · 被动【影子操控】，专属【噬主之影】【影子庇佑】【影子抹除】'

            },

            {

                id: 'sword_grandmaster', name: '剑道宗师', isAdvanced: true, baseClassId: 'swordsman', energyName: '剑气', unlockedDefault: false,

                base: { hp: 500, mp: 2000, atk: 0, def: 0, spd: 50, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 5, agi: 15, int: 20, wis: 5 },

                dimDesc: {

                    str: '+3攻击力、+3速度、+2命中',

                    vit: '+40生命、+20剑气、+2闪避',

                    agi: '+5速度、+2命中、+2闪避',

                    int: '+80剑气、+4闪避',

                    wis: '+3精神强度、+30剑气、+2命中'

                },

                passiveText: '【宗师】：所有攻击无视防御，每回合开始自动叠加1层剑心（保留剑客【剑印】）。',

                exclusiveSkills: ['man_sword_unity', 'clear_conscience', 'boundless_sword_qi'],

                desc: '【剑客进阶】第40关城镇转职解锁 · 被动【宗师】，专属【人剑合一】【无愧于心】【无边剑气】'

            },

            {

                id: 'qi_refining', name: '练气期', isAdvanced: true, baseClassId: 'qigong', energyName: '真气', unlockedDefault: false,

                base: { hp: 300, mp: 2000, atk: 0, def: 0, spd: 70, spi: 0, hit: 0, eva: 0 },

                initDims: { str: 5, vit: 5, agi: 10, int: 25, wis: 5 },

                dimDesc: {

                    str: '+3攻击、+2速度、+4命中',

                    vit: '+20血量、+40真气、+2闪避',

                    agi: '+5速度、+2命中、+2闪避',

                    int: '+80真气、+4闪避',

                    wis: '+3精神强度、+30真气、+2命中'

                },

                passiveText: '【气道通神】：每回合生成10%真气护盾，所有护盾附加 真气上限×0.2 防御（保留气功师【血气相连】）。',

                exclusiveSkills: ['micro_control', 'compressed_qi', 'immortal_cultivation'],

                desc: '【气功师进阶】第40关城镇转职解锁 · 被动【气道通神】（继承血气相连），专属【操控入微】【压缩真气】【修仙】'

            },

            {
                id: 'summoner', name: '召唤师', isAdvanced: true, baseClassId: 'priest', energyName: '圣力', unlockedDefault: false,
                base: { hp: 500, mp: 1500, atk: 0, def: 0, spd: 30, spi: 70, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 5, agi: 5, int: 15, wis: 20 },
                dimDesc: {
                    str: '+3攻击力、+20生命、+4命中',
                    vit: '+40生命、+2防御、+2闪避',
                    agi: '+5速度、+2命中、+2闪避',
                    int: '+60圣力、+2闪避',
                    wis: '+8精神强度、+4命中'
                },
                passiveText: '【强化召唤】：所有召唤类技能等级上限+10、初始等级+5，召唤物技能等级+4（继承牧师被动【圣骑士】）。',
                exclusiveSkills: ['enhance_summons', 'summon_fire_spirit', 'summon_stone_spirit'],
                desc: '【牧师进阶】第40关城镇转职解锁 · 被动【强化召唤】，专属【强化召唤物】【召唤火精灵】【召唤石灵】'
            },
            // ==================== 高级职业（无限挑战100层【圣地】转职，基础上限150级（觉醒200级 / 万法300级）） ====================
            {
                id: 'wanfa_tianzun', name: '万法天尊', isHighTier: true, isUniversalHighTier: true, energyName: '万能', unlockedDefault: false,
                base: { hp: 2000, mp: 1000, atk: 50, def: 50, spd: 50, spi: 50, hit: 0, eva: 0 },
                initDims: { str: 20, vit: 20, agi: 20, int: 20, wis: 20 },
                dimDesc: {
                    str: '+6攻击力、+2速度、+20血量',
                    vit: '+60血量、+2防御、+20万能',
                    agi: '+6速度、+2攻击力、+2命中、+2闪避',
                    int: '+60万能、+2精神强度、+20血量',
                    wis: '+6精神强度、+20万能、+4命中'
                },
                passiveText: '【万能】能量消耗-50%，自选技能书可学全职业所有技能与被动；【天尊】所有技能等级+5、上限+5；【习法】熟练度需求减半，角色每10级技能上限+1。',
                exclusiveSkills: ['all_methods', 'contemplate_all'],
                desc: '【高级职业】需解锁成就【重生之我是新手】并在100层【圣地】由任意进阶职业转职 · 基础上限150级（觉醒200级 / 万法300级），每级+10自由点/+2五维(+天尊5级)'
            },
            // ==================== 新增初阶/进阶/高阶职业：狙击手 -> 神枪手 -> 命运我定 ====================
            {
                id: 'sniper', name: '狙击手', energyName: '精准', isPrecisionClass: true, unlockedDefault: false,
                base: { hp: 50, mp: 10, atk: 0, def: 0, spd: 15, spi: 0, hit: 20, eva: 0 },
                initDims: { str: 2, vit: 1, agi: 4, int: 1, wis: 2 },
                dimDesc: {
                    str: '+3攻击力、+1速度、+2命中',
                    vit: '+30生命、+1攻击、+2闪避',
                    agi: '+4速度、+4命中',
                    int: '+3精神强度、+2闪避、+2命中',
                    wis: '+3精神强度、+4命中'
                },
                passiveText: '【精准】：命中加成×2；取消蓝量改为10点精准上限（初始0），每次造成伤害+1精准，每点精准+10%速度，攻击附带速度×1伤害。',
                exclusiveSkills: ['rapid_snipe', 'one_shot_snipe'],
                desc: '需在村庄职业导师处转职解锁 · 被动【精准】，专属【连狙】【一枪秒？是狙！】'
            },
            {
                id: 'gunslinger', name: '神枪手', isAdvanced: true, baseClassId: 'sniper', energyName: '精准', isPrecisionClass: true, unlockedDefault: false,
                base: { hp: 500, mp: 20, atk: 0, def: 0, spd: 50, spi: 0, hit: 400, eva: 0 },
                initDims: { str: 15, vit: 5, agi: 20, int: 5, wis: 5 },
                dimDesc: {
                    str: '+4攻击力、+1速度、+4命中',
                    vit: '+40生命、+1攻击、+4闪避',
                    agi: '+7速度、+6命中',
                    int: '+4精神强度、+4闪避、+2命中',
                    wis: '+3精神强度、+8命中'
                },
                passiveText: '【痛击弱点】：精准上限+10(总20)，攻击有精准×10%几率暴击，每次暴击额外造成精准×20%伤害，命中加成再×2（保留狙击手【精准】）。',
                exclusiveSkills: ['hit_intercept', 'precision_hit', 'occasional_miss'],
                desc: '【狙击手进阶】第40关城镇转职解锁 · 被动【痛击弱点】（继承精准），专属【命中拦截】【精准命中】【偶尔失误】'
            },
            // ==================== 新增 8 个进阶职业（严格 300 基础分 / 50 初始五维 / 定属性 10 + 其余四维各 7） ====================
            {
                id: 'combo_guard', name: '连携卫士', isAdvanced: true, baseClassId: 'warrior', energyName: '斗气', unlockedDefault: false,
                base: { hp: 1100, mp: 500, atk: 100, def: 0, spd: 40, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 18, vit: 12, agi: 10, int: 5, wis: 5 },
                dimDesc: {
                    str: '+7攻击力、+1速度、+4命中',
                    vit: '+50生命、+2防御',
                    agi: '+5速度、+2命中、+2闪避',
                    int: '+30斗气、+30生命、+2闪避',
                    wis: '+3精神强度、+20斗气、+4命中'
                },
                passiveText: '【连绵不绝】：普通攻击可同时携带身上所有激活的 Buff 类额外攻击手段（继承战士【超限】）；专属【应激】【连携】【追击】。',
                exclusiveSkills: ['stress_response', 'synergy_strike', 'pursuit_link'],
                desc: '【战士进阶】第40关城镇转职解锁 · 被动【连绵不绝】，专属【应激】【连携】【追击】'
            },
            {
                id: 'myriad_arrows', name: '万箭', isAdvanced: true, baseClassId: 'archer', energyName: '体力', unlockedDefault: false,
                base: { hp: 500, mp: 400, atk: 60, def: 0, spd: 150, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 5, agi: 30, int: 5, wis: 5 },
                dimDesc: {
                    str: '+5攻击力、+1速度、+2命中',
                    vit: '+40生命、+20体力、+1防御',
                    agi: '+7速度、+1攻击、+2命中、+2闪避',
                    int: '+40体力、+10生命、+4闪避',
                    wis: '+3精神强度、+10体力、+6命中'
                },
                passiveText: '【速度就是力量】：所有攻击额外附加1次 速度×1 无视防御攻击（继承射手【连发】）；专属被动【速射】，专属【万箭齐发】【连发】。',
                exclusiveSkills: ['arrow_barrage', 'rapid_burst', 'rapid_fire_passive'],
                desc: '【射手进阶】第40关城镇转职解锁 · 被动【速度就是力量】【速射】，专属【万箭齐发】【连发】'
            },
            {
                id: 'phantom_shadow', name: '鬼影', isAdvanced: true, baseClassId: 'assassin', energyName: '影力', unlockedDefault: false,
                base: { hp: 400, mp: 400, atk: 50, def: 0, spd: 170, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 10, vit: 5, agi: 25, int: 5, wis: 5 },
                dimDesc: {
                    str: '+4攻击力、+1速度、+4命中',
                    vit: '+30生命、+30影力、+2闪避',
                    agi: '+8速度、+2命中、+2闪避',
                    int: '+40影力、+20生命、+2闪避',
                    wis: '+5精神强度、+4命中'
                },
                passiveText: '【鬼影】：每次退出隐身时下一次攻击额外+200%伤害（若使用技能则全段均+200%伤害，继承刺客【影袭】）；专属【背刺】【虚影】【补刀】。',
                exclusiveSkills: ['phantom_threat', 'phantom_mirage', 'finishing_blow'],
                desc: '【刺客进阶】第40关城镇转职解锁 · 被动【鬼影】，专属【背刺】【虚影】【补刀】'
            },
            {
                id: 'fortress', name: '堡垒', isAdvanced: true, baseClassId: 'tank', energyName: '硬气', unlockedDefault: false,
                base: { hp: 1600, mp: 300, atk: 0, def: 110, spd: 0, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 30, agi: 5, int: 5, wis: 5 },
                dimDesc: {
                    str: '+3攻击、+2防御、+20生命',
                    vit: '+50生命、+5防御',
                    agi: '+4速度、+3命中、+3闪避',
                    int: '+30硬气、+20生命、+4闪避',
                    wis: '+5精神强度、+4命中'
                },
                passiveText: '【堡垒】：防御力 +100%（加法倍率），每回合结束回复 5% 最大生命值（继承坦克【反击】）。',
                exclusiveSkills: ['despair_shield', 'courting_death', 'group_shield'],
                desc: '【坦克进阶】第40关城镇转职解锁 · 被动【堡垒】，专属【绝望之盾】【作死】【群体护盾】'
            },
            {
                id: 'sword_saint', name: '剑圣', isAdvanced: true, baseClassId: 'swordsman', energyName: '剑气', unlockedDefault: false,
                base: { hp: 400, mp: 2100, atk: 0, def: 0, spd: 50, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 5, agi: 10, int: 25, wis: 5 },
                dimDesc: {
                    str: '+3攻击力、+3速度、+2命中',
                    vit: '+40生命、+20剑气、+2闪避',
                    agi: '+5速度、+2命中、+2闪避',
                    int: '+80剑气、+4闪避',
                    wis: '+3精神强度、+30剑气、+2命中'
                },
                passiveText: '【剑意激荡】：每次攻击汲取目标 剑气上限×5% 蓝量（不足转等额真伤，继承剑客【剑印】）；专属【剑意震慑】【我悟了】【万剑合一】。',
                exclusiveSkills: ['sword_awe', 'enlightened', 'myriad_swords_one'],
                desc: '【剑客进阶】第40关城镇转职解锁 · 被动【剑意激荡】，专属【剑意震慑】【我悟了】【万剑合一】'
            },
            {
                id: 'qi_master', name: '掌气者', isAdvanced: true, baseClassId: 'qigong', energyName: '真气', unlockedDefault: false,
                base: { hp: 300, mp: 2200, atk: 0, def: 0, spd: 50, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 5, agi: 5, int: 30, wis: 5 },
                dimDesc: {
                    str: '+3攻击、+2速度、+4命中',
                    vit: '+20血量、+40真气、+2闪避',
                    agi: '+5速度、+2命中、+2闪避',
                    int: '+80真气、+4闪避',
                    wis: '+3精神强度、+30真气、+2命中'
                },
                passiveText: '【气海】：真气上限 +50%，每回合额外回复 5% 真气上限（继承气功师【血气相连】）；专属被动【以形还形】、主动【以气压人】【掌气】。',
                exclusiveSkills: ['qi_mirror', 'qi_pressure', 'palm_qi'],
                desc: '【气功师进阶】第40关城镇转职解锁 · 被动【气海】【以形还形】，专属【以气压人】【掌气】'
            },
            {
                id: 'inquisitor', name: '审判者', isAdvanced: true, baseClassId: 'priest', energyName: '圣力', unlockedDefault: false,
                base: { hp: 400, mp: 1200, atk: 0, def: 0, spd: 30, spi: 110, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 5, agi: 5, int: 10, wis: 25 },
                dimDesc: {
                    str: '+3攻击力、+20生命、+4命中',
                    vit: '+40生命、+2防御、+2闪避',
                    agi: '+5速度、+2命中、+2闪避',
                    int: '+60圣力、+2闪避',
                    wis: '+8精神强度、+4命中'
                },
                passiveText: '【毒奶】：继承【圣骑士】；所有恢复技能释放时可选择对我方或敌方使用（对敌方造成无视防御伤害），并回复 伤害×20% 圣力。',
                exclusiveSkills: ['slow_heal', 'holy_rain'],
                desc: '【牧师进阶】第40关城镇转职解锁 · 被动【毒奶】，专属【缓慢治疗】【圣雨】'
            },
            {
                id: 'rifleman', name: '步枪手', isAdvanced: true, baseClassId: 'sniper', energyName: '精准', isPrecisionClass: true, unlockedDefault: false,
                base: { hp: 400, mp: 40, atk: 0, def: 0, spd: 40, spi: 0, hit: 440, eva: 0 },
                initDims: { str: 10, vit: 5, agi: 20, int: 5, wis: 10 },
                dimDesc: {
                    str: '+4攻击力、+1速度、+4命中',
                    vit: '+40生命、+1攻击、+4闪避',
                    agi: '+7速度、+6命中',
                    int: '+4精神强度、+4闪避、+2命中',
                    wis: '+3精神强度、+8命中'
                },
                passiveText: '【步枪也准】：继承狙击手【精准】，精准上限 +30（总 40），每次攻击额外追加 1 次攻击。',
                exclusiveSkills: ['machine_gun', 'quick_reload'],
                desc: '【狙击手进阶】第40关城镇转职解锁 · 被动【步枪也准】，专属【机关枪】【快速上膛】'
            },
            {
                id: 'destiny_master', name: '命运我定', isHighTier: true, baseClassId: 'sniper', energyName: '精准', isPrecisionClass: true, unlockedDefault: false,
                base: { hp: 1500, mp: 40, atk: 0, def: 0, spd: 150, spi: 0, hit: 400, eva: 0 },
                initDims: { str: 20, vit: 10, agi: 20, int: 10, wis: 40 },
                dimDesc: {
                    str: '+6攻击力、+2速度、+4命中',
                    vit: '+60生命、+2攻击、+4闪避',
                    agi: '+7速度、+6命中',
                    int: '+4精神强度、+6闪避、+6命中',
                    wis: '+4精神强度、+12命中'
                },
                passiveText: '【命运】：命中倍率再×2，精准上限+20(总40)，初始精准+10，几率判定 50% 偏向自己（觉醒后 99%·天衍四九，固定保留1%不利；对自身闪避的偏向为原效果的30%）；【我定】：每次敌方闪避时，对其造成 命中×10 伤害。',
                exclusiveSkills: ['destined_hit', 'roll_dice'],
                desc: '【高级职业】仅限命中体系进阶职业（神枪手/步枪手）在圣地转职解锁 · 被动【命运】【我定】，专属【命中注定】【丢骰子】'
            },
            {
                id: 'war_god_demon', name: '好战神魔', isHighTier: true, baseClassId: 'warrior', energyName: '血气', unlockedDefault: false,
                base: { hp: 2000, mp: 800, atk: 160, def: 20, spd: 40, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 35, vit: 30, agi: 15, int: 10, wis: 10 },
                dimDesc: { str: '+7攻击、+2速度、+2命中', vit: '+60生命、+2防御、+20血气', agi: '+6速度、+2攻击、+2命中、+2闪避', int: '+50血气、+30生命、+2精神', wis: '+4精神、+30血气、+6命中' },
                passiveText: '【好战】：每次被攻击使下回合行动次数+1；【乘胜追击】：开局先动行动+3，否则本回合减伤80%(觉醒95%+100%血盾1回)；单回合每次追击使本回合伤害+30%。',
                exclusiveSkills: ['battle_fervor', 'war_god'],
                desc: '【高级职业】仅限战士进阶职业（狂战士/连携卫士）在圣地转职解锁 · 被动【好战】【乘胜追击】，专属【战意沸腾】【战神】'
            },
            {
                id: 'arrow_sun_moon', name: '箭陨日月', isHighTier: true, baseClassId: 'archer', energyName: '精力', unlockedDefault: false,
                base: { hp: 800, mp: 600, atk: 140, def: 0, spd: 220, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 15, vit: 10, agi: 55, int: 10, wis: 10 },
                dimDesc: { str: '+7攻击、+2速度、+2命中', vit: '+50生命、+20精力、+2防御、+2闪避', agi: '+7速度、+1攻击、+2命中、+2闪避', int: '+50精力、+20生命、+6闪避', wis: '+4精神、+20精力、+8命中' },
                passiveText: '【走位风骚】：敌方每次行动未对你造成伤害则下回合行动+1；【日月同陨】：连发+2次(觉醒+3)/装弹伤害转速度且速+300%并无视50%防闪(觉醒100%)/速度就是力量附带2次(觉醒3次×1.5)。',
                exclusiveSkills: ['arrow_god', 'arrow_swift_motion'],
                desc: '【高级职业】仅限射手进阶职业（弩炮手/万箭）在圣地转职解锁 · 被动【走位风骚】【日月同陨】，专属【箭神】【速动】'
            },
            {
                id: 'holy_angel', name: '神圣天使', isHighTier: true, baseClassId: 'priest', energyName: '圣力', unlockedDefault: false,
                base: { hp: 1000, mp: 1800, atk: 0, def: 0, spd: 60, spi: 160, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 15, agi: 10, int: 30, wis: 40 },
                dimDesc: {
                    str: '+6攻击、+20生命、+4命中',
                    vit: '+60生命、+2防御、+20圣力',
                    agi: '+7速度、+2命中、+4闪避',
                    int: '+70圣力、+2精神强度、+2闪避',
                    wis: '+8精神强度、+10圣力、+2命中'
                },
                passiveText: '【神圣】：Debuff对自己影响-90%，施加的Buff效果+100%（觉醒：伤害与减属性类Debuff效果完全反转）；【天使】：场上每次有人施加Buff/Debuff使下回合行动次数+1（群体与单次多层均计1次）。',
                exclusiveSkills: ['holy_judgment', 'holy_blessing'],
                desc: '【高级职业】仅限牧师进阶职业（召唤师/审判者）在圣地转职解锁 · 被动【神圣】【天使】，专属【神圣审判】【神圣庇佑】'
            },
            {
                id: 'eternal_anchor', name: '永恒锚点', isHighTier: true, baseClassId: 'tank', energyName: '硬气', unlockedDefault: false,
                base: { hp: 2600, mp: 800, atk: 40, def: 180, spd: 40, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 15, vit: 50, agi: 10, int: 15, wis: 10 },
                dimDesc: {
                    str: '+4攻击、+3防御、+2命中',
                    vit: '+80生命、+6防御、+20硬气',
                    agi: '+5速度、+2防御、+4闪避',
                    int: '+50硬气、+30生命、+2防御',
                    wis: '+4精神、+20硬气、+6命中'
                },
                passiveText: '【永恒】：每次回复血量判定（满血亦触发）或血量减少时下回合行动+1；每次完全抵挡伤害时对敌方发动防御×1的无视闪避与防御反击；【锚点】：死后满血复活2次（觉醒+3次，共5次），每次复活无敌1回合。',
                exclusiveSkills: ['shield_bash', 'bright_future'],
                desc: '【高级职业】仅限坦克进阶职业（骑士/堡垒）在圣地转职解锁 · 被动【永恒】【锚点】，专属【盾击】【未来可期】'
            },
            {
                id: 'dual_slayer', name: '双面杀神', isHighTier: true, baseClassId: 'assassin', energyName: '影力', unlockedDefault: false,
                base: { hp: 1000, mp: 800, atk: 120, def: 0, spd: 240, spi: 0, hit: 0, eva: 0 },
                initDims: { str: 15, vit: 10, agi: 55, int: 10, wis: 10 },
                dimDesc: {
                    str: '+6攻击、+2速度、+4命中',
                    vit: '+50生命、+20影力、+4闪避',
                    agi: '+8速度、+2攻击、+4闪避、+2命中',
                    int: '+50影力、+20生命、+6闪避',
                    wis: '+4精神、+20影力、+8命中'
                },
                passiveText: '【双面】：每次破隐下回合行动+3，【影子操控】每层使下回合行动+1（觉醒：同时继承影刺与鬼影全部被动，且刺客/影刺/鬼影三下位被动效果×2）；【杀神】：用攻击技能消耗全部【影子操控】层数造成双倍伤害（击杀反获双倍层数）；破隐后首次攻击额外攻击1次并触发【鬼影】。',
                exclusiveSkills: ['shadow_devour_buff', 'shadow_reap'],
                desc: '【高级职业】仅限刺客进阶职业（影刺/鬼影）在圣地转职解锁 · 被动【双面】【杀神】，专属【噬影】【收割】'
            },
            {
                id: 'fantasy_archgod', name: '幻想法神', isHighTier: true, baseClassId: 'mage', energyName: '魔力', unlockedDefault: false,
                base: { hp: 1000, mp: 2000, atk: 0, def: 0, spd: 60, spi: 200, hit: 0, eva: 0 },
                initDims: { str: 5, vit: 10, agi: 15, int: 25, wis: 45 },
                dimDesc: {
                    str: '+4攻击、+20生命、+4命中',
                    vit: '+50生命、+2防御、+20魔力',
                    agi: '+6速度、+4闪避、+2命中',
                    int: '+80魔力、+3精神强度、+2闪避',
                    wis: '+9精神强度、+20魔力、+4命中'
                },
                passiveText: '【幻想】：敌方命中加成清0；强化【魔力源泉】，每回合额外获得【魔力环境】层数×1%的护盾与血量；【法神】：每次使用攻击技能下回合行动次数+1。',
                exclusiveSkills: ['dharma_body', 'demon_realm_domain'],
                desc: '【高级职业】仅限法师进阶职业（大魔导师/精神操控师）在圣地转职解锁 · 被动【幻想】【法神】，专属【法身】【魔界领域】'
            },
            {
                id: 'qi_sovereign', name: '气压诸天', isHighTier: true, baseClassId: 'qigong', energyName: '真气', unlockedDefault: false,
                base: { hp: 1200, mp: 2400, atk: 60, def: 40, spd: 80, spi: 60, hit: 0, eva: 0 },
                initDims: { str: 10, vit: 15, agi: 15, int: 50, wis: 10 },
                dimDesc: {
                    str: '+5攻击、+2速度、+4命中',
                    vit: '+50生命、+40真气、+2防御',
                    agi: '+6速度、+4闪避、+2命中',
                    int: '+100真气、+20生命、+4闪避',
                    wis: '+4精神、+40真气、+4命中'
                },
                passiveText: '【气压】：真气上限+100%，每回合额外回复5%真气，溢出真气转为【真气护盾】（2回合，增加时刷新；觉醒再+100%上限、+5%回复并同步回血且溢出转真气护盾）；【诸天】：免疫一切机制杀与即死效果。',
                exclusiveSkills: ['qi_level_mountains', 'qi_magnanimity'],
                desc: '【高级职业】仅限气功师进阶职业（练气期/掌气者）在圣地转职解锁 · 被动【气压】【诸天】，专属【气平山河】【有气量】'
            },
            {
                id: 'pure_sword_dao', name: '纯粹剑道', isHighTier: true, baseClassId: 'swordsman', energyName: '剑气', unlockedDefault: false,
                base: { hp: 1200, mp: 2000, atk: 120, def: 20, spd: 120, spi: 40, hit: 0, eva: 0 },
                initDims: { str: 15, vit: 15, agi: 20, int: 40, wis: 10 },
                dimDesc: {
                    str: '+6攻击、+3速度、+4命中',
                    vit: '+50生命、+30剑气、+2防御',
                    agi: '+7速度、+2命中、+4闪避',
                    int: '+90剑气、+20生命、+4闪避',
                    wis: '+4精神、+30剑气、+4命中'
                },
                passiveText: '【纯粹】：免疫一切减少行动次数的效果；【剑道】：【剑印】层数永不减少或消失。',
                exclusiveSkills: ['pure_sword', 'pure_dao'],
                desc: '【高级职业】仅限剑客进阶职业（剑道宗师/剑圣）在圣地转职解锁 · 被动【纯粹】【剑道】，专属【剑】【道】'
            }
        ];

