        // 地狱难度下：普通怪自动进阶为对应精英怪映射表（保证地狱最低只出现精英怪）
        const NORMAL_TO_ELITE_MAP = {
            lone_wolf: 'werewolf_elite',
            bei_advisor: 'wolf_king',
            bandit_normal: 'robber_elite',
            bear_cub: 'disturbed_bear',
            skeleton: 'skeleton_summoner',
            poison_frog: 'dart_frog_elite',
            wandering_soul: 'soul_manipulator'
        };

        function createMonsterInstance(monsterId, level, extraScale = 1.0, skipHellPromotion = false) {
            const effDiffId = getEffectiveDifficultyId();
            if (!skipHellPromotion) {
                if (effDiffId === 'hell') {
                    if (NORMAL_TO_ELITE_MAP[monsterId]) {
                        monsterId = monsterId === 'lone_wolf'
                            ? (Math.random() < 0.5 ? 'wolf_king' : 'werewolf_elite')
                            : NORMAL_TO_ELITE_MAP[monsterId];
                    } else if (ELITE_SUPERIOR_BOSS_MAP[monsterId]) {
                        monsterId = ELITE_SUPERIOR_BOSS_MAP[monsterId];
                    } else if (BOSS_SUPERIOR_HERO_MAP[monsterId]) {
                        monsterId = BOSS_SUPERIOR_HERO_MAP[monsterId];
                    }
                } else if (effDiffId === 'transcend') {
                    // 超越难度：只会遇到首领及以上的怪物（普通/精英晋升为首领）
                    if (NORMAL_TO_ELITE_MAP[monsterId]) {
                        monsterId = monsterId === 'lone_wolf' ? 'wolf_king' : NORMAL_TO_ELITE_MAP[monsterId];
                    }
                    if (ELITE_SUPERIOR_BOSS_MAP[monsterId]) {
                        monsterId = ELITE_SUPERIOR_BOSS_MAP[monsterId];
                    }
                }
            }

            const diff = DIFFICULTIES.find(d => d.id === effDiffId) || DIFFICULTIES[1];
            let dailyHpMult = 1.0;
            let dailySpdMult = 1.0;
            if (hasDailyMod('well_fed')) dailyHpMult *= 3.0;
            if (hasDailyMod('starving')) dailyHpMult *= 0.5;
            if (hasDailyMod('super_speed')) dailySpdMult *= 1.5;
            if (hasDailyMod('crippled_limbs')) dailySpdMult *= 0.7;

            const hpScale = diff.hpMult * extraScale * dailyHpMult;
            const spdDiffMult = diff.spdMult || 1.0;
            const isTutEasy = !!(state.run && state.run.mode === 'tutorial' && effDiffId === 'easy');
            const lvl = isTutEasy ? 1 : Math.max(1, level || 1);
            // 统一公式：所有怪物均为 1 级基础属性，每升 1 级 +100% 基础面板（即 base * lvl）
            const lvScale = lvl;

            let name = '', tier = '普通', hp = 50, mp = 0, atk = 0, def = 0, spd = 8, hit = 2, eva = 3, spi = 0;
            let baseDims = { vit: 1, int: 0, str: 1, agi: 2, wis: 1 };
            let intentType = 'attack', intentText = '普通攻击';
            let moneyStacks = 0;
            let hasGhostBody = false;
            let dualMainAtkSpi = false;
            const template = MONSTER_BESTIARY.find(m => m.id === monsterId);

            if (monsterId === 'lone_wolf') {
                name = '落单的狼'; tier = '普通';
                hp = 50 * lvScale; atk = 5 * lvScale; spd = 8 * lvScale; spi = 2 * lvScale;
                hit = 2 * lvScale; eva = 3 * lvScale; mp = 30 * lvScale;
                dualMainAtkSpi = true;
                baseDims = { vit: 1.25, int: 0, str: 1.25, agi: 2, wis: 0.5 };
                intentType = lvl >= 2 ? 'debuff' : 'attack';
                intentText = lvl >= 2 ? '攻击技能【撕咬】' : '普通攻击';
            } else if (monsterId === 'bei_advisor') {
                name = '狈'; tier = '普通';
                hp = 30 * lvScale; atk = 14 * lvScale; spd = 3 * lvScale;
                hit = 3 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 0.75, int: 0, str: 3.5, agi: 0.75, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击（被动【军师】）';
            } else if (monsterId === 'bandit_normal') {
                name = '山贼'; tier = '普通';
                hp = 50 * lvScale; mp = 30 * lvScale; atk = 8 * lvScale; spd = 4 * lvScale;
                hit = 5 * lvScale; eva = 0;
                baseDims = { vit: 1.25, int: 0.75, str: 2, agi: 1, wis: 0 };
                intentType = 'atk_skill'; intentText = '攻击技能【偷钱】';
            } else if (monsterId === 'bear_cub') {
                name = '幼熊'; tier = '普通';
                hp = 80 * lvScale; atk = 2 * lvScale; def = 6 * lvScale; spd = 4 * lvScale;
                hit = 1 * lvScale; eva = 4 * lvScale;
                baseDims = { vit: 3.5, int: 0, str: 0.5, agi: 1, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击（被动【妈妈！】）';
            } else if (monsterId === 'poison_frog') {
                name = '毒蛙'; tier = '普通';
                hp = 40 * lvScale; mp = 20 * lvScale; atk = 2 * lvScale; spd = 8 * lvScale; spi = 4 * lvScale;
                hit = 2 * lvScale; eva = 3 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 1, int: 0.5, str: 0.5, agi: 2, wis: 1 };
                intentType = 'attack'; intentText = '普通攻击（附带【剧毒】）';
            } else if (monsterId === 'wandering_soul') {
                name = '游魂'; tier = '普通';
                hp = 10 * lvScale; mp = 60 * lvScale; spd = 2 * lvScale; spi = 11 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.5));
                hit = 4 * lvScale; eva = 1 * lvScale; hasGhostBody = true;
                baseDims = { vit: 0.25, int: 1.5, str: 0, agi: 0.5, wis: 2.75 };
                intentType = 'atk_skill'; intentText = '攻击技能【鬼刺】';
            } else if (monsterId === 'skeleton') {
                const skLv = Math.max(3, lvl);
                name = '骷髅'; tier = '普通';
                hp = 100 * skLv; atk = 5 * skLv; spd = 5 * skLv;
                hit = 3 * skLv; eva = 2 * skLv;
                baseDims = { vit: 2.5, int: 0, str: 1.25, agi: 1.25, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击（成群结队减伤20%）';
            } else if (monsterId === 'summoned_skeleton') {
                name = '骷髅怪'; tier = '召唤物';
                hp = 300; atk = 15; spd = 15; hit = 9; eva = 6;
                baseDims = { vit: 2.5, int: 0, str: 1.25, agi: 1.25, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击';
            } else if (monsterId === 'wolf_pack') {
                name = '群狼'; tier = '召唤物';
                hp = 50 * lvScale; atk = 7 * lvScale; spd = 8 * lvScale;
                hit = 2 * lvScale; eva = 3 * lvScale;
                baseDims = { vit: 1.25, int: 0, str: 1.75, agi: 2, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击';
            } else if (monsterId === 'remnant_soul') {
                name = '残魂'; tier = '召唤物';
                hp = 10 * lvScale; mp = 140 * lvScale; spd = 5 * lvScale; atk = 5 * lvScale;
                hit = 5 * lvScale; eva = 0; hasGhostBody = true;
                baseDims = { vit: 0.25, int: 3.5, str: 0, agi: 1.25, wis: 0 };
                intentType = 'debuff'; intentText = '被动【残缺】（回合末自爆10%蓝量上限）';
            } else if (monsterId === 'virus') {
                name = '病毒'; tier = '普通';
                hp = 10 * lvScale; spd = 18 * lvScale; atk = 1 * lvScale;
                hit = 5 * lvScale; eva = 0;
                baseDims = { vit: 0.5, int: 0, str: 0.5, agi: 4, wis: 0 };
                intentType = 'debuff'; intentText = '普通攻击（死亡传染【瘟疫】）';
            } else if (monsterId === 'robber_elite') {
                name = '强盗（精英）'; tier = '精英';
                hp = 200 * lvScale; atk = 12 * lvScale; spd = 8 * lvScale; mp = 50 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 4, int: 0, str: 2.4, agi: 1.6, wis: 0 };
                intentType = 'atk_skill'; intentText = '攻击技能【打抢】';
            } else if (monsterId === 'disturbed_bear') {
                name = '被打扰的熊（精英）'; tier = '精英';
                hp = 200 * lvScale; def = 10 * lvScale; atk = 5 * lvScale; spd = 5 * lvScale; mp = 50 * lvScale;
                hit = 3 * lvScale; eva = 4 * lvScale;
                baseDims = { vit: 6, int: 0, str: 1, agi: 1, wis: 0 };
                intentType = 'def_skill'; intentText = '防御技能【生闷气】';
            } else if (monsterId === 'wolf_king') {
                name = '狼王（精英）'; tier = '精英';
                hp = 100 * lvScale; atk = 10 * lvScale; spd = 15 * lvScale; mp = 50 * lvScale;
                hit = 3 * lvScale; eva = 4 * lvScale;
                baseDims = { vit: 2, int: 1, str: 2, agi: 3, wis: 0 };
                intentType = 'summon'; intentText = '召唤【狼王呼唤】';
            } else if (monsterId === 'werewolf_elite') {
                name = '狼人（精英）'; tier = '精英';
                hp = 150 * lvScale; atk = 10 * lvScale; spd = 10 * lvScale; mp = 50 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 3, int: 1, str: 2, agi: 2, wis: 0 };
                intentType = 'debuff'; intentText = '攻击技能【撕咬】';
            } else if (monsterId === 'skeleton_summoner') {
                name = '骷髅召唤师（精英）'; tier = '精英';
                hp = 100 * lvScale; spi = 15 * lvScale; spd = 8 * lvScale; mp = 70 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale; atk = 5 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 2, int: 1.4, str: 0, agi: 1.6, wis: 3 };
                intentType = 'summon'; intentText = '召唤【召唤骷髅怪】';
            } else if (monsterId === 'dart_frog_elite') {
                name = '喷箭毒蛙（精英）'; tier = '精英';
                hp = 100 * lvScale; mp = 50 * lvScale; atk = 2 * lvScale; spi = 10 * lvScale; spd = 13 * lvScale;
                hit = 3 * lvScale; eva = 4 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 2, int: 1, str: 0.4, agi: 2.6, wis: 2 };
                intentType = 'atk_skill'; intentText = '攻击技能【毒箭】';
            } else if (monsterId === 'soul_manipulator') {
                name = '灵魂操控者（精英）'; tier = '精英';
                hp = 10 * lvScale; mp = 180 * lvScale; spd = 8 * lvScale; spi = 13 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.5));
                hit = 5 * lvScale; eva = 2 * lvScale; hasGhostBody = true;
                baseDims = { vit: 0.2, int: 3.6, str: 0, agi: 1.6, wis: 2.6 };
                intentType = 'debuff'; intentText = '技能【鬼气蔓延】';
            } else if (monsterId === 'tomb_raider') {
                name = '盗墓贼（精英）'; tier = '精英';
                hp = 150 * lvScale; spd = 10 * lvScale; atk = 8 * lvScale; def = 7 * lvScale;
                hit = 3 * lvScale; eva = 4 * lvScale; mp = 50 * lvScale;
                moneyStacks = Math.floor(Math.random() * 701) + 500;
                baseDims = { vit: 4.4, int: 0, str: 1.6, agi: 2, wis: 0 };
                intentType = 'attack'; intentText = `普通攻击（金钱Buff×${moneyStacks}）`;
            } else if (monsterId === 'kings_guard') {
                name = '王之护卫（精英）'; tier = '精英';
                hp = 200 * lvScale; def = 10 * lvScale; atk = 5 * lvScale; spd = 5 * lvScale;
                eva = 5 * lvScale; hit = 2 * lvScale; mp = 50 * lvScale;
                baseDims = { vit: 6, int: 0, str: 1, agi: 1, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击（忠诚护卫）';
            } else if (monsterId === 'esper_elite') {
                name = '异能者（精英）'; tier = '精英';
                hp = 100 * lvScale; mp = 100 * lvScale; spd = 5 * lvScale; spi = 15 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.6));
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 2, int: 2, str: 0, agi: 1, wis: 3 };
                intentType = 'debuff'; intentText = '技能【动的是gay】（每次行动受精神差伤害）';
            } else if (monsterId === 'end_wanderer') {
                name = '终末徘徊者（精英）'; tier = '精英';
                hp = 200 * lvScale; atk = 10 * lvScale; spd = 8 * lvScale; mp = 20 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 4, int: 0.4, str: 2, agi: 1.6, wis: 0 };
                intentType = 'debuff'; intentText = '技能【绝望吞噬】（汲取20%主属性）';
            } else if (monsterId === 'crowd_elite') {
                name = '群众（精英）'; tier = '精英';
                hp = 100 * lvScale; spd = 5 * lvScale; spi = 10 * lvScale; mp = 50 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 2, int: 1, str: 0, agi: 1, wis: 2 };
                intentType = 'atk_skill'; intentText = '技能【群众的力量】';
            } else if (monsterId === 'virus_puppet') {
                name = '病毒傀儡（精英）'; tier = '精英';
                hp = 50 * lvScale; spd = 15 * lvScale; atk = 20 * lvScale;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 1, int: 0, str: 4, agi: 3, wis: 0 };
                intentType = 'atk_skill'; intentText = '攻击（附带【有病】与【共生】）';
            } else if (monsterId === 'rookie_doom') {
                name = '新手末路（首领）'; tier = '首领';
                hp = 300 * lvScale; atk = 20 * lvScale; spd = 20 * lvScale; mp = 200 * lvScale;
                def = 10 * lvScale; hit = 8 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 4, int: 2, str: 2, agi: 2, wis: 0 };
                intentType = 'atk_skill'; intentText = '攻击技能【连击】';
            } else if (monsterId === 'skeleton_king') {
                name = '骷髅王（首领）'; tier = '首领';
                hp = 500 * lvScale; atk = 20 * lvScale; def = 20 * lvScale; spd = 5 * lvScale; mp = 50 * lvScale;
                hit = 3 * lvScale; eva = 7 * lvScale;
                baseDims = { vit: 7, int: 0.5, str: 2, agi: 0.5, wis: 0 };
                intentType = 'debuff'; intentText = '技能【王之威压】（全属性-20%）';
            } else if (monsterId === 'returning_demon_bear') {
                name = '归家的妖熊（首领）'; tier = '首领';
                hp = 500 * lvScale; mp = 100 * lvScale; atk = 5 * lvScale; def = 25 * lvScale; spd = 10 * lvScale;
                hit = 4 * lvScale; eva = 6 * lvScale;
                baseDims = { vit: 7.5, int: 1, str: 0.5, agi: 1, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击（被动【守护】【顾家】）';
            } else if (monsterId === 'mutant_wolf_king') {
                name = '变异的狼王（首领）'; tier = '首领';
                hp = 300 * lvScale; mp = 300 * lvScale; atk = 20 * lvScale; spd = 20 * lvScale;
                hit = 4 * lvScale; eva = 6 * lvScale;
                baseDims = { vit: 3, int: 3, str: 2, agi: 2, wis: 0 };
                intentType = 'summon'; intentText = '技能【狼王呼唤（变异）】';
            } else if (monsterId === 'bandit_chief') {
                name = '寨主（首领）'; tier = '首领';
                hp = 400 * lvScale; mp = 200 * lvScale; atk = 20 * lvScale; def = 10 * lvScale; spd = 10 * lvScale;
                hit = 5 * lvScale; eva = 5 * lvScale;
                moneyStacks = 50;
                baseDims = { vit: 5, int: 2, str: 2, agi: 1, wis: 0 };
                intentType = 'summon'; intentText = '技能【召唤山贼】';
            } else if (monsterId === 'ten_thousand_poison_toad') {
                name = '万毒金蟾（首领）'; tier = '首领';
                hp = 300 * lvScale; mp = 300 * lvScale; spi = 20 * lvScale; atk = 10 * lvScale; spd = 10 * lvScale;
                hit = 7 * lvScale; eva = 3 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 3, int: 3, str: 1, agi: 1, wis: 2 };
                intentType = 'atk_skill'; intentText = '攻击技能【毒箭】（被动【万毒】）';
            } else if (monsterId === 'skeleton_archmage') {
                name = '骷髅魔导师（首领）'; tier = '首领';
                hp = 300 * lvScale; mp = 300 * lvScale; spi = 30 * lvScale; atk = 15 * lvScale; spd = 10 * lvScale;
                hit = 7 * lvScale; eva = 3 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 3, int: 3, str: 0, agi: 1, wis: 3 };
                intentType = 'atk_skill'; intentText = '攻击技能【魔力乱舞】';
            } else if (monsterId === 'soul_fallen') {
                name = '灵魂沦陷者（首领）'; tier = '首领';
                hp = 10 * lvScale; mp = 690 * lvScale; spi = 25 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.5));
                spd = 5 * lvScale; hit = 8 * lvScale; eva = 2 * lvScale; hasGhostBody = true;
                baseDims = { vit: 0.1, int: 6.9, str: 0, agi: 0.5, wis: 2.5 };
                intentType = 'summon'; intentText = '召唤【召唤残魂】';
            } else if (monsterId === 'law_manipulator') {
                name = '规律操控家（首领）'; tier = '首领';
                hp = 200 * lvScale; mp = 500 * lvScale; spd = 10 * lvScale; spi = 20 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.6));
                hit = 7 * lvScale; eva = 3 * lvScale;
                baseDims = { vit: 2, int: 5, str: 0, agi: 1, wis: 2 };
                intentType = 'def_skill'; intentText = '技能【无敌】（免疫一切伤害与负面）';
            } else if (monsterId === 'end_soundwave') {
                name = '末地声波（首领）'; tier = '首领';
                hp = 500 * lvScale; spd = 15 * lvScale; spi = 25 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.6));
                mp = 100 * lvScale; hit = 7 * lvScale; eva = 3 * lvScale;
                baseDims = { vit: 5, int: 1, str: 0, agi: 1.5, wis: 2.5 };
                intentType = 'debuff'; intentText = '技能【诡异波动】（施加随机Debuff）';
            } else if (monsterId === 'plague_kin') {
                name = '瘟疫眷属（首领）'; tier = '首领';
                hp = 600 * lvScale; mp = 200 * lvScale; spd = 20 * lvScale;
                hit = 0; eva = 10 * lvScale;
                baseDims = { vit: 6, int: 2, str: 0, agi: 2, wis: 0 };
                intentType = 'summon'; intentText = '技能【召唤病毒 / 瘟疫扩散】';
            } else if (monsterId === 'time_abandoned') {
                name = '时空遗弃者（首领）'; tier = '首领';
                hp = 200 * lvScale; spd = 30 * lvScale; atk = 50 * lvScale;
                hit = 10 * lvScale; eva = 0;
                baseDims = { vit: 2, int: 0, str: 5, agi: 3, wis: 0 };
                intentType = 'attack'; intentText = '攻击（被动【时空乱流】+100%闪避与反击）';
            } else if (monsterId === 'rich_man') {
                name = '富人（首领）'; tier = '首领';
                hp = 100 * lvScale; spd = 70 * lvScale; mp = 200 * lvScale;
                hit = 2 * lvScale; eva = 8 * lvScale;
                baseDims = { vit: 1, int: 2, str: 0, agi: 7, wis: 0 };
                intentType = 'debuff'; intentText = '被动【人上人】/ 技能【何不食肉糜】';
            } else if (monsterId === 'starving_civilian') {
                name = '饥民（首领）'; tier = '首领';
                hp = 200 * lvScale; spd = 70 * lvScale; atk = 10 * lvScale;
                hit = 9 * lvScale; eva = 1 * lvScale;
                baseDims = { vit: 2, int: 0, str: 1, agi: 7, wis: 0 };
                intentType = 'attack'; intentText = '攻击（被动【暴动】【人相食】【反抗】）';
            } else if (monsterId === 'world_consciousness') {
                name = '世界意识（英雄）'; tier = '英雄';
                hp = 1500 * lvScale; mp = 1950 * lvScale; spi = 100 * lvScale; atk = spi;
                def = 50 * lvScale; spd = 5 * lvScale; hit = 999; eva = 0;
                baseDims = { vit: 20, int: 19.5, str: 0, agi: 0.5, wis: 10 };
                intentType = 'atk_skill'; intentText = '被动【排斥异己】（技能判定按50%闪避）';
            } else if (monsterId === 'visiting_demon_king') {
                name = '探亲的妖王（英雄）'; tier = '英雄';
                hp = 2500 * lvScale; def = 150 * lvScale; atk = 50 * lvScale; spd = 25 * lvScale; mp = 250 * lvScale;
                hit = 25 * lvScale; eva = 25 * lvScale;
                baseDims = { vit: 40, int: 2.5, str: 5, agi: 2.5, wis: 0 };
                intentType = 'def_skill'; intentText = '技能【憋屈】（加防并高概率反击）';
            } else if (monsterId === 'wolf_god') {
                name = '狼神（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; atk = 150 * lvScale; spd = 100 * lvScale; mp = 500 * lvScale; spi = 100 * lvScale;
                hit = 20 * lvScale; eva = 30 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 10, int: 5, str: 15, agi: 10, wis: 10 };
                intentType = 'summon'; intentText = '技能【封王】（召唤狼王）';
            } else if (monsterId === 'thief_god') {
                name = '盗神（英雄）'; tier = '英雄';
                hp = 2000 * lvScale; def = 100 * lvScale; atk = 100 * lvScale; spd = 50 * lvScale; mp = 500 * lvScale;
                hit = 20 * lvScale; eva = 30 * lvScale;
                baseDims = { vit: 30, int: 5, str: 10, agi: 5, wis: 0 };
                intentType = 'summon'; intentText = '技能【撒豆成兵】（消耗10%铜币召铜兵）';
            } else if (monsterId === 'bronze_soldier') {
                const coinUsed = Math.max(1, level);
                name = `铜兵（${coinUsed}币）`; tier = '召唤物';
                hp = coinUsed * 10; mp = coinUsed * 10; atk = coinUsed * 3; def = coinUsed * 3;
                spd = Math.min(250, Math.max(10, coinUsed * 3)); spi = coinUsed * 3;
                hit = 10; eva = 5;
                baseDims = { vit: 2, int: 1, str: 1, agi: 1, wis: 0 };
                intentType = 'attack'; intentText = '普通攻击';
            } else if (monsterId === 'bone_emperor') {
                const bSkLv = 1 + Math.floor((lvl - 1) / 5);
                const nightmareMult = 2.0 + (bSkLv - 1) * 0.10;
                name = '骨皇（英雄）'; tier = '英雄';
                hp = Math.round(2500 * lvScale * nightmareMult);
                atk = Math.round(100 * lvScale * nightmareMult);
                def = Math.round(75 * lvScale * nightmareMult);
                spd = Math.round(25 * lvScale * nightmareMult);
                mp = Math.round(500 * lvScale * nightmareMult);
                hit = Math.round(25 * lvScale * nightmareMult);
                eva = Math.round(25 * lvScale * nightmareMult);
                baseDims = { vit: 32.5, int: 5, str: 10, agi: 2.5, wis: 0 };
                intentType = 'buff'; intentText = '技能【皇之领域】（被动【力大飞砖】【二阶段】）';
            } else if (monsterId === 'future_challenge') {
                name = '未来挑战（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; atk = 150 * lvScale; spd = 150 * lvScale; def = 50 * lvScale; mp = 500 * lvScale;
                hit = 20 * lvScale; eva = 30 * lvScale;
                baseDims = { vit: 15, int: 5, str: 15, agi: 15, wis: 0 };
                intentType = 'atk_skill'; intentText = '技能【五连击】（5段普攻判定）';
            } else if (monsterId === 'fallen_soul') {
                name = '堕落灵魂（英雄）'; tier = '英雄';
                hp = 500 * lvScale; spd = 100 * lvScale; mp = 3500 * lvScale; spi = 100 * lvScale;
                atk = Math.max(1, Math.round(spi * 0.6));
                hit = 30 * lvScale; eva = 20 * lvScale; hasGhostBody = true;
                baseDims = { vit: 5, int: 25, str: 0, agi: 10, wis: 10 };
                intentType = 'atk_skill'; intentText = '技能【魂力剥夺】（汲蓝并造伤）';
            } else if (monsterId === 'ten_thousand_curses') {
                name = '万咒概念（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; atk = 50 * lvScale; mp = 1000 * lvScale; spd = 100 * lvScale; spi = 150 * lvScale;
                hit = 30 * lvScale; eva = 20 * lvScale; dualMainAtkSpi = true;
                baseDims = { vit: 10, int: 10, str: 5, agi: 10, wis: 15 };
                intentType = 'debuff'; intentText = '技能【万咒】（施加10+随机Debuff）';
            } else if (monsterId === 'end_demise') {
                name = '末地终焉（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; spi = 200 * lvScale; atk = spi; spd = 50 * lvScale; mp = 1500 * lvScale;
                hit = 25 * lvScale; eva = 25 * lvScale;
                baseDims = { vit: 15, int: 15, str: 0, agi: 5, wis: 15 };
                intentType = 'buff'; intentText = '技能【精神同步】（全体友方提升全属性）';
            } else if (monsterId === 'time_walker') {
                name = '时空行者（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; mp = 1000 * lvScale; atk = 200 * lvScale; spd = 100 * lvScale;
                hit = 50 * lvScale; eva = 0;
                baseDims = { vit: 10, int: 10, str: 20, agi: 10, wis: 0 };
                intentType = 'buff'; intentText = '技能【时间痕迹】（每10回刷新状态 / 死后满状态复活1次）';
            } else if (monsterId === 'plague_calamity') {
                name = '瘟疫（人祸）'; tier = '人祸';
                hp = 40000 * lvScale; spi = 200 * lvScale; spd = 200 * lvScale; mp = 6000 * lvScale;
                hit = 100 * lvScale; eva = 100 * lvScale;
                baseDims = { vit: 150, int: 50, str: 0, agi: 50, wis: 50 };
                intentType = 'summon'; intentText = '人祸【瘟疫】（入场3层瘟疫 / 召唤【群众】）';
            } else if (monsterId === 'famine_disaster') {
                name = '饥荒（天灾）'; tier = '天灾';
                hp = 85000 * lvScale; spi = 300 * lvScale; spd = 300 * lvScale; mp = 9000 * lvScale;
                hit = 200 * lvScale; eva = 200 * lvScale;
                baseDims = { vit: 200, int: 100, str: 0, agi: 100, wis: 100 };
                intentType = 'summon'; intentText = '天灾【饥荒】（每回全员叠饥荒 / 召唤富人饥民）';
            } else if (monsterId === 'vampire_boss') {
                name = '吸血鬼（首领）'; tier = '首领';
                hp = 500 * lvScale; atk = 30 * lvScale; spd = 10 * lvScale; mp = 100 * lvScale;
                hit = 6 * lvScale; eva = 4 * lvScale;
                baseDims = { vit: 3, int: 1, str: 4, agi: 2, wis: 0 };
                intentType = 'attack'; intentText = '被动【真·吸血】/【初拥】/【死缠烂打】';
            } else if (monsterId === 'blood_clan_hero') {
                name = '血族（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; atk = 150 * lvScale; spd = 150 * lvScale; mp = 1000 * lvScale;
                hit = 25 * lvScale; eva = 25 * lvScale;
                baseDims = { vit: 12, int: 8, str: 15, agi: 15, wis: 0 };
                intentType = 'buff'; intentText = '技能【化血】/【初拥】/【想喝血了】';
            } else if (monsterId === 'blind_follow_calamity') {
                name = '盲从（人祸）'; tier = '人祸';
                hp = 40000 * lvScale; atk = 200 * lvScale; spd = 200 * lvScale; mp = 6000 * lvScale;
                hit = 100 * lvScale; eva = 100 * lvScale;
                baseDims = { vit: 100, int: 50, str: 100, agi: 50, wis: 0 };
                intentType = 'summon'; intentText = '人祸【诱导】/【引导】/ 召唤智者与愚者';
            } else if (monsterId === 'wise_man_hero') {
                name = '"智者"（英雄）'; tier = '英雄';
                hp = 400 * lvScale; atk = 30 * lvScale; spd = 10 * lvScale; mp = 100 * lvScale;
                hit = 30 * lvScale; eva = 20 * lvScale;
                baseDims = { vit: 15, int: 10, str: 10, agi: 5, wis: 10 };
                intentType = 'buff'; intentText = '被动【案例】/【指引】/【亲身经历】';
            } else if (monsterId === 'fool_elite') {
                name = '愚者（精英）'; tier = '精英';
                hp = 200 * lvScale; atk = 10 * lvScale; spd = 10 * lvScale; mp = 0;
                hit = 5 * lvScale; eva = 2 * lvScale;
                baseDims = { vit: 3, int: 0, str: 3, agi: 2, wis: 0 };
                intentType = 'attack'; intentText = '被动【盲从】/【被引导】';
            } else if (monsterId === 'temp_imbalance_disaster') {
                name = '温度失衡（天灾）'; tier = '天灾';
                hp = 85000 * lvScale; spi = 300 * lvScale; spd = 300 * lvScale; def = 300 * lvScale; mp = 6000 * lvScale;
                hit = 200 * lvScale; eva = 200 * lvScale;
                baseDims = { vit: 200, int: 100, str: 0, agi: 100, wis: 100 };
                intentType = 'debuff'; intentText = '天灾【热寂】/【失衡】/【失温】/【十日凌天】';
                        } else if (monsterId === 'fire_elemental_boss') {
                name = '火元素（首领）'; tier = '首领';
                hp = 100 * lvScale; spi = 40 * lvScale; spd = 20 * lvScale; mp = 300 * lvScale;
                hit = 10 * lvScale; eva = 10 * lvScale;
                baseDims = { vit: 2, int: 3, str: 0, agi: 2, wis: 3 };
                intentType = 'atk_skill'; intentText = '被动【元素生命(火)】【火元素】/ 技能【玩火】';
            } else if (monsterId === 'five_elements_hero') {
                name = '元素生命（五行）（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; mp = 1000 * lvScale; spd = 100 * lvScale; spi = 150 * lvScale; def = 50 * lvScale;
                hit = 30 * lvScale; eva = 20 * lvScale;
                baseDims = { vit: 10, int: 10, str: 0, agi: 10, wis: 20 };
                intentType = 'atk_skill'; intentText = '被动【元素生命(五行)】/ 技能【五行】【五行轮回】';
            } else if (monsterId === 'war_calamity') {
                name = '战争（人祸）'; tier = '人祸';
                hp = 40000 * lvScale; def = 200 * lvScale; spd = 200 * lvScale; mp = 6000 * lvScale;
                hit = 100 * lvScale; eva = 100 * lvScale;
                baseDims = { vit: 150, int: 50, str: 0, agi: 50, wis: 50 };
                intentType = 'summon'; intentText = '人祸【战争】【共苦】【战争罪】/ 召唤战争军团';
            } else if (monsterId === 'war_god_hero') {
                name = '战神（英雄）'; tier = '英雄';
                hp = 2000 * lvScale; def = 150 * lvScale; spd = 50 * lvScale; mp = 1000 * lvScale;
                hit = 25 * lvScale; eva = 25 * lvScale;
                baseDims = { vit: 20, int: 10, str: 0, agi: 10, wis: 10 };
                intentType = 'atk_skill'; intentText = '被动【军团】【同甘】/ 技能【军阵】【团结】';
            } else if (monsterId === 'war_general_boss') {
                name = '战将（首领）'; tier = '首领';
                hp = 500 * lvScale; def = 30 * lvScale; spd = 10 * lvScale; mp = 100 * lvScale;
                hit = 10 * lvScale; eva = 10 * lvScale;
                baseDims = { vit: 5, int: 1, str: 0, agi: 2, wis: 2 };
                intentType = 'atk_skill'; intentText = '被动【同苦】【军队】/ 技能【指挥】【消耗】';
            } else if (monsterId === 'war_slave_elite') {
                name = '战奴（精英）'; tier = '精英';
                hp = 200 * lvScale; def = 20 * lvScale; spd = 0; mp = 0;
                hit = 0; eva = 0;
                baseDims = { vit: 5, int: 0, str: 0, agi: 0, wis: 3 };
                intentType = 'buff'; intentText = '被动【同苦】【苦命人】【同归于尽】';
            } else if (monsterId === 'plate_tectonics_disaster') {
                name = '板块运动（天灾）'; tier = '天灾';
                hp = 85000 * lvScale; spi = 300 * lvScale; spd = 300 * lvScale; def = 300 * lvScale; mp = 6000 * lvScale;
                hit = 200 * lvScale; eva = 200 * lvScale;
                baseDims = { vit: 200, int: 100, str: 0, agi: 100, wis: 100 };
                intentType = 'atk_skill'; intentText = '天灾【多灾多难】【地壳重塑】（地震/火山/海啸三形态）';
            } else if (monsterId === 'star_hero') {
                name = '太阳（英雄）'; tier = '英雄';
                hp = 2000 * lvScale; spi = 100 * lvScale; spd = 100 * lvScale; def = 100 * lvScale; mp = 1000 * lvScale;
                hit = 30 * lvScale; eva = 20 * lvScale;
                baseDims = { vit: 15, int: 10, str: 0, agi: 10, wis: 15 };
                intentType = 'atk_skill'; intentText = '被动【火热】【打破平衡】/【太阳耀斑】';
            } else if (monsterId === 'mist_man') {
                name = '迷雾人（首领）'; tier = '首领';
                hp = 300 * lvScale; mp = 100 * lvScale; spd = 20 * lvScale; hit = 90 * lvScale; eva = 0; atk = 0; def = 0; spi = 0;
                baseDims = { vit: 10, int: 5, str: 0, agi: 10, wis: 10 };
                intentType = 'atk_skill'; intentText = '被动【本地人】【雾击】/ 技能【雾化】【基本操作】【迷雾印记】';
            } else if (monsterId === 'mist_beast') {
                name = '雾兽（英雄）'; tier = '英雄';
                hp = 2000 * lvScale; mp = 1000 * lvScale; spd = 100 * lvScale; hit = 250 * lvScale; eva = 0; atk = 0; def = 0; spi = 0;
                baseDims = { vit: 20, int: 10, str: 0, agi: 20, wis: 20 };
                intentType = 'atk_skill'; intentText = '被动【本地人】【雾击】/ 技能【雾噬】【雾身】【野兽本能】';
            } else if (monsterId === 'info_cocoon_calamity') {
                name = '信息茧房（人祸）'; tier = '人祸';
                hp = 40000 * lvScale; mp = 6000 * lvScale; atk = 200 * lvScale; spd = 200 * lvScale; hit = 0; eva = 200 * lvScale; def = 0; spi = 0;
                baseDims = { vit: 150, int: 100, str: 80, agi: 100, wis: 100 };
                intentType = 'attack'; intentText = '???';
            } else if (monsterId === 'virtual_person') {
                name = '虚拟人（精英）'; tier = '精英';
                hp = 200 * lvScale; mp = 100 * lvScale; spd = 10 * lvScale; hit = 3 * lvScale; eva = 4 * lvScale; atk = 10 * lvScale; def = 0; spi = 0;
                baseDims = { vit: 4, int: 4, str: 2, agi: 4, wis: 2 };
                intentType = 'attack'; intentText = '被动【虚拟】【无限信息】';
            } else if (monsterId === 'gravity_chaos_disaster') {
                name = '引力缭乱（天灾）'; tier = '天灾';
                hp = 83000 * lvScale; mp = 5000 * lvScale; atk = 300 * lvScale; def = 300 * lvScale; spd = 300 * lvScale; spi = 300 * lvScale; hit = 200 * lvScale; eva = 200 * lvScale;
                baseDims = { vit: 200, int: 100, str: 100, agi: 100, wis: 100 };
                intentType = 'summon'; intentText = '天灾【质量悖论】【引力捕捉】【引力潮汐】【同态坍缩】';
            } else if (monsterId === 'meteorite_elite') {
                name = '陨石（精英）'; tier = '精英';
                hp = 100 * lvScale; atk = 30 * lvScale; spd = 10 * lvScale; hit = 5 * lvScale; eva = 2 * lvScale; def = 0; mp = 0; spi = 0;
                baseDims = { vit: 4, int: 0, str: 5, agi: 2, wis: 0 };
                intentType = 'attack'; intentText = '被动【被牵引】【陨石质量】';
            } else if (monsterId === 'satellite_boss') {
                name = '卫星（首领）'; tier = '首领';
                hp = 300 * lvScale; atk = 50 * lvScale; spd = 20 * lvScale; hit = 6 * lvScale; eva = 4 * lvScale; def = 0; mp = 0; spi = 0;
                baseDims = { vit: 8, int: 0, str: 8, agi: 5, wis: 0 };
                intentType = 'atk_skill'; intentText = '被动【卫星】【行星守护者】/ 技能【自曝】';
            } else if (monsterId === 'planet_boss') {
                name = '行星（首领）'; tier = '首领';
                hp = 500 * lvScale; atk = 20 * lvScale; spd = 30 * lvScale; hit = 7 * lvScale; eva = 3 * lvScale; def = 0; mp = 0; spi = 0;
                baseDims = { vit: 15, int: 5, str: 5, agi: 6, wis: 5 };
                intentType = 'atk_skill'; intentText = '被动【行星】【适宜生存】【科技爆发】【文明呼唤】';
            } else if (monsterId === 'civilization_boss') {
                name = '文明（首领）'; tier = '首领';
                hp = 50 * lvScale; atk = 60 * lvScale; spd = 30 * lvScale; mp = 50 * lvScale; hit = 8 * lvScale; eva = 2 * lvScale; def = 0; spi = 0;
                baseDims = { vit: 3, int: 10, str: 8, agi: 6, wis: 10 };
                intentType = 'atk_skill'; intentText = '被动【脆弱】【母星】【科技文明】/ 技能【科技的力量】';
            } else if (monsterId === 'gravity_star_hero') {
                name = '恒星（英雄）'; tier = '英雄';
                hp = 1000 * lvScale; mp = 1000 * lvScale; spd = 100 * lvScale; atk = 100 * lvScale; def = 100 * lvScale; hit = 35 * lvScale; eva = 15 * lvScale; spi = 0;
                baseDims = { vit: 20, int: 15, str: 20, agi: 15, wis: 15 };
                intentType = 'atk_skill'; intentText = '被动【恒星】【太阳耀斑】【核聚变】【阳光】【三体系统】';
            } else if (monsterId === 'trisolaris_hero') {
                name = '三体文明（英雄）'; tier = '英雄';
                hp = 10000 * lvScale; atk = 200 * lvScale; spd = 100 * lvScale; mp = 10000 * lvScale; hit = 30 * lvScale; eva = 20 * lvScale; def = 0; spi = 0;
                baseDims = { vit: 40, int: 30, str: 30, agi: 20, wis: 30 };
                intentType = 'atk_skill'; intentText = '被动【高级文明】【恒纪元/乱纪元】【智子】/ 技能【水滴】';
            } else if (monsterId === 'neutron_star_hero') {
                name = '中子星（超越英雄）'; tier = '英雄';
                hp = 12000 * lvScale; spd = 150 * lvScale; atk = 150 * lvScale; def = 150 * lvScale; spi = 150 * lvScale; mp = 2000 * lvScale; hit = 70 * lvScale; eva = 30 * lvScale;
                baseDims = { vit: 50, int: 30, str: 40, agi: 30, wis: 30 };
                intentType = 'atk_skill'; intentText = '被动【中子星】【扭曲空间】【中子星质量】';
            } else if (monsterId === 'black_hole_disaster') {
                name = '黑洞（天灾）'; tier = '天灾';
                hp = 83000 * lvScale; mp = 5000 * lvScale; atk = 300 * lvScale; def = 300 * lvScale; spd = 300 * lvScale; spi = 300 * lvScale; hit = 200 * lvScale; eva = 200 * lvScale;
                baseDims = { vit: 200, int: 100, str: 100, agi: 100, wis: 100 };
                intentType = 'atk_skill'; intentText = '天灾【黑洞】【超大质量】';
            } else if (monsterId === 'damage_dummy') {
                const stageIdx = Math.min(4, Math.max(1, level));
                name = stageIdx === 4 ? '测试傀儡（第4关·无限血）' : `测试傀儡（第${stageIdx}关）`;
                tier = '首领';
                hp = stageIdx === 1 ? 100000 : (stageIdx === 2 ? 1000000 : (stageIdx === 3 ? 10000000 : 999999999999));
                mp = 0; atk = 1; def = 0; spd = 100; hit = 10;
                // 伤害挑战闪避改为 100 / 200 / 300，第4关初始 300 且每回合 +100
                eva = stageIdx === 1 ? 100 : (stageIdx === 2 ? 200 : 300);
                spi = 0;
                skipHellPromotion = true;
                baseDims = { vit: 10, int: 0, str: 1, agi: 10, wis: 0 };
                intentType = 'attack'; intentText = stageIdx === 4 ? `无限血测试（闪避${eva}·每回合+100·10回合结算）` : `傀儡测试（闪避${eva}·10回合结算）`;
            } else if (monsterId === 'survival_dummy') {
                const stageIdx = Math.min(4, Math.max(1, level));
                name = stageIdx === 4 ? '进攻傀儡（第4关·无限生存）' : `进攻傀儡（第${stageIdx}关）`;
                tier = '首领';
                hp = 999999999; mp = 0;
                atk = stageIdx === 1 ? 1000 : (stageIdx === 2 ? 3000 : 5000);
                spd = stageIdx === 1 ? 300 : (stageIdx === 2 ? 500 : 1000);
                hit = stageIdx === 1 ? 200 : (stageIdx === 2 ? 400 : 800);
                def = 0; eva = 0; spi = 0;
                skipHellPromotion = true;
                baseDims = { vit: 99, int: 0, str: 50, agi: 50, wis: 0 };
                intentType = 'attack'; intentText = stageIdx === 4 ? `无限生存（每100回合全属性+100%）` : `狂暴连击（${atk}攻击 / ${spd}速度 / ${hit}命中）`;
            }

            // 应用难度与每日词条倍率（木桩除外）
            if (monsterId !== 'damage_dummy' && monsterId !== 'survival_dummy') {
                hp = Math.round(hp * hpScale);
                mp = Math.round(mp * (hasGhostBody ? hpScale : 1));
                const atkMultUse = dualMainAtkSpi ? (diff.dualMult || diff.atkMult) : diff.atkMult;
                const spiMultUse = dualMainAtkSpi ? (diff.dualMult || diff.spiMult || diff.atkMult) : (diff.spiMult || diff.atkMult);
                if (atk > 0) atk = Math.round(atk * atkMultUse * extraScale);
                if (spi > 0) spi = Math.round(spi * spiMultUse * extraScale);
                spd = Math.max(1, Math.round(spd * spdDiffMult * dailySpdMult));
            }

            // 地狱及以上难度（地狱/非人/超越）：所有【英雄】级怪物基础六维属性×2（命中/闪避不翻倍）
            if (['hell', 'inhuman', 'transcend'].includes(effDiffId) && tier === '英雄') {
                hp *= 2; mp *= 2; atk *= 2; def *= 2; spd *= 2; spi *= 2;
            }
            // 【黑洞】被动【超大质量】：所有属性×100
            if (monsterId === 'black_hole_disaster') {
                hp *= 100; mp *= 100; atk *= 100; def *= 100; spd *= 100; spi *= 100; hit *= 100; eva *= 100;
            }

            hp = clampSafeCombatVal(hp);
            mp = clampSafeCombatVal(mp);
            atk = clampSafeCombatVal(atk);
            def = clampSafeCombatVal(def);
            spd = clampSafeCombatVal(spd);
            spi = clampSafeCombatVal(spi);
            hit = clampSafeCombatVal(hit);
            eva = clampSafeCombatVal(eva);

            const dimMult = lvl;
            const mainDims = {
                vit: Number((baseDims.vit * dimMult).toFixed(2)),
                int: Number((baseDims.int * dimMult).toFixed(2)),
                str: Number((baseDims.str * dimMult).toFixed(2)),
                agi: Number((baseDims.agi * dimMult).toFixed(2)),
                wis: Number((baseDims.wis * dimMult).toFixed(2))
            };
            const dimWeight = tier === '天灾' ? 30 : (tier === '人祸' ? 25 : (tier === '英雄' ? 20 : (tier === '首领' ? 10 : (tier === '精英' ? 5 : 4))));

            return {
                uid: Math.random().toString(36).slice(2, 9),
                id: monsterId,
                name,
                level: monsterId === 'bronze_soldier' ? 1 : lvl,
                extraScale,
                isDeathTriggeredBoss: skipHellPromotion,
                tier,
                hp, maxHp: hp,
                mp, maxMp: mp,
                baseAtk: atk, atk,
                baseDef: def, def,
                baseSpd: spd, spd,
                hit, eva, spi,
                mainDims, dimWeight,
                hasGhostBody, moneyStacks,
                shield: 0,
                massStacks: monsterId === 'meteorite_elite' ? 1 : (monsterId === 'satellite_boss' ? 5 : (monsterId === 'planet_boss' ? 15 : (monsterId === 'gravity_star_hero' ? 50 : ((monsterId === 'neutron_star_hero' || monsterId === 'black_hole_disaster') ? 1000 : 0)))),
                techStacks: monsterId === 'trisolaris_hero' ? 50 : 0,
                trisolarisEra: monsterId === 'trisolaris_hero' ? 'stable' : null,
                trisolarisEraTurns: monsterId === 'trisolaris_hero' ? 5 : 0,
                gravityForm: null,
                mistFormTurns: 0,
                mistBodyTurns: 0,
                beastInstinctTurns: 0,
                virtualReviveTimer: 0,
                civReviveTimer: 0,
                parentPlanetUid: null,
                nextRoundBonusActs: 0,
                werewolfTransformed: false,
                demonBearIntroDone: false,
                critRateBonus: 0, critDmgBonus: 0, strBuffStacks: 0,
                miasmaStacks: 0, miasmaDmg: 0,
                intentType, intent: intentText,
                skills: template ? template.skills : [],
                stolenCoins: 0, brutalStacks: 0, revivedPhase2: false,
                bearAngryTurns: 0, kingPressureUsed: false, silencedActions: 0,
                erosionStacks: 0, erosionTurns: 0, heavyWoundTurns: 0,
                poisonStacks: 0, poisonMultAdd: 0,
                willEscape: false, escaped: false,
                justSummoned: monsterId === 'remnant_soul',
                chainLinked: false, revivedPhase3: false, phase3Mult: false,
                contBasicTurns: 0, contBasicPct: 0, possessRevives: 0,
                isFallenClone: false, isFallenComplete: false,
                // Round 2: 瘟疫 / 时空 / 饥荒状态字段
                plagueStacks: 0,
                crowdAliveTurns: 0,
                willConvertToKin: false,
                timeAttackPct: 0,
                timeRevives: monsterId === 'time_walker' ? 1 : 0,
                timeTraceStacks: 0,
                famineStacks: 0,
                famineAtkBonus: 0,
                starvingRiotCount: 0,
                isCorpse: false
            };
        }

        // 计算单位的命中加成总倍率（狙击手×2 / 神枪手×4 / 命运我定×8）
        function getPlayerHitBonusMult(p) {
            if (!p) return 1;
            let mult = 1;
            if (hasPlayerClassPassive(p, 'sniper')) mult *= 2;
            if (hasPlayerClassPassive(p, 'gunslinger')) mult *= 2;
            if (p.classId === 'destiny_master') mult *= 2;
            return mult;
        }

        // 计算单位基础闪避率（含差值阶梯 + 每100闪避+10%），超出 100% 部分转为同比例速度加成
        function calcRawAttrDodgePct(defenderEva, attackerHit = 0) {
            const per100Pct = Math.floor(Math.max(0, defenderEva) / 100) * 10; // 每100点闪避+10%（无上限）
            let diffPct = 0; // 高出敌方命中的闪避差值部分（上限封顶100%）
            if (defenderEva > attackerHit) {
                const evaAdv = defenderEva - attackerHit;
                if (evaAdv >= 50) diffPct = Math.min(100, 70 + (evaAdv - 50) * 1);
                else if (evaAdv >= 40) diffPct = 50;
                else if (evaAdv >= 30) diffPct = 30;
                else if (evaAdv >= 20) diffPct = 20;
                else if (evaAdv >= 10) diffPct = 10;
            }
            return per100Pct + diffPct;
        }

        // 新版闪避与命中判定：
        // 闪避：高出命中 10/20/30/40/50 -> 10%/20%/30%/50%/70%，之后每+1点+1%；且每超过100闪避+10%；超100%转同比例速度
        // 命中：高出闪避 10/20/30/40/50 -> 10%伤+10%无视 / 20%+20% / 50%+30% / 70%+40% / 100%+50%，之后每+1点+1%伤；每100命中+10%无视闪避
        // =========================================================================
        // 大更新核心引擎：命运概率偏移(50%/觉醒99%) + 分线防套娃 + 追击连击 + 敌我弹窗
        // =========================================================================
        const PRECISION_EXCLUSIVE_SKILL_IDS = ['rapid_snipe', 'one_shot_snipe', 'hit_intercept', 'precision_hit', 'machine_gun', 'quick_reload', 'destined_hit', 'roll_dice'];
        function isPrecisionExclusiveSkill(skillId) {
            return PRECISION_EXCLUSIVE_SKILL_IDS.includes(skillId);
        }
        function isPrecisionPlayer(p) {
            return !!(p && ['sniper', 'gunslinger', 'rifleman', 'destiny_master'].includes(p.classId));
        }
        function getDestinyBiasFactor(p) {
            const player = p || (state.run && state.run.player);
            if (!player || !hasPlayerClassPassive(player, 'destiny_master')) return 0;
            return player.isAwakened ? 0.99 : 0.50;
        }
        function applyDestinyProb(rawProb, isFavorable = true, p = null, scale = 1) {
            const prob = Math.max(0, Math.min(1, Number(rawProb) || 0));
            const rawBias = getDestinyBiasFactor(p);
            if (rawBias <= 0) return prob;
            const effBias = rawBias * (typeof scale === 'number' ? scale : 1);
            if (effBias <= 0) return prob;
            if (effBias >= 0.99) {
                // 觉醒【命运】天衍四九：99% 偏向自己，固定保留 1% 偏向不利
                if (isFavorable) return prob <= 0 ? 0 : Math.min(0.99, prob + (1 - prob) * 0.99);
                return prob <= 0 ? 0 : Math.max(0.01, prob * 0.01);
            }
            return isFavorable
                ? (prob <= 0 ? 0 : Math.min(0.99, prob + (1 - prob) * effBias))
                : (prob <= 0 ? 0 : Math.max(0.01, prob * (1 - effBias)));
        }
        function applyDestinyPct(rawPct, isFavorable = true, p = null, scale = 1) {
            return applyDestinyProb((Number(rawPct) || 0) / 100, isFavorable, p, scale) * 100;
        }
        function rollDestinyInt(minVal, maxVal, favorHigh = true, p = null) {
            if (maxVal <= minVal) return minVal;
            const bias = getDestinyBiasFactor(p);
            if (bias <= 0) return Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
            if (Math.random() < bias) {
                if (bias >= 0.99) return favorHigh ? maxVal : minVal;
                const mid = favorHigh ? Math.ceil((minVal + maxVal) / 2) : Math.floor((minVal + maxVal) / 2);
                return favorHigh
                    ? (Math.floor(Math.random() * (maxVal - mid + 1)) + mid)
                    : (Math.floor(Math.random() * (mid - minVal + 1)) + minVal);
            }
            return Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
        }
        function createTriggerLine() {
            return { triggered: new Set() };
        }
        function canTriggerInLine(line, key) {
            if (!line || !line.triggered) return true;
            if (line.triggered.has(key)) return false;
            line.triggered.add(key);
            return true;
        }
        function playerHasPursuitCombo(p) {
            return !!(p && Array.isArray(p.learnedSkills) && p.learnedSkills.some(s => s.id === 'pursuit_combo'));
        }
        function resolveComboTarget(battle, currentTarget, p) {
            if (currentTarget && currentTarget.hp > 0 && !currentTarget.escaped) return currentTarget;
            if (!playerHasPursuitCombo(p)) return null;
            const selectable = getSelectableMonstersSafe(battle);
            const alive = selectable.length > 0 ? selectable : getAliveMonsters(battle);
            if (alive.length === 0) return null;
            const nextT = alive[0];
            const nextIdx = battle.monsters.indexOf(nextT);
            if (nextIdx >= 0) battle.selectedTargetIdx = nextIdx;
            addPublicSkillProficiency('pursuit_combo', 1);
            addBattleLog(battle, `⚡ 被动【追击连击】触发！剩余连击自动转火至【${nextT.name}】！`);
            return nextT;
        }
        function openTargetSideChoiceModal(title, desc, onAlly, onEnemy) {
            let ov = document.getElementById('target-side-choice-modal');
            if (!ov) {
                ov = document.createElement('div');
                ov.id = 'target-side-choice-modal';
                ov.className = 'fixed inset-0 z-[9999] bg-black/75 flex items-center justify-center p-4';
                document.body.appendChild(ov);
            }
            ov.innerHTML = `
                <div class="w-full max-w-xs rounded-2xl bg-slate-900 border border-amber-500/50 p-4 space-y-3 shadow-2xl">
                    <div class="text-sm font-black text-amber-300 text-center">${title}</div>
                    <p class="text-xs text-slate-300 text-center leading-relaxed">${desc}</p>
                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <button id="btn-side-ally" class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black">💚 对我方使用</button>
                        <button id="btn-side-enemy" class="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black">⚔️ 对敌方使用</button>
                    </div>
                    <button id="btn-side-cancel" class="w-full py-1.5 rounded-lg bg-slate-800 text-slate-400 text-[11px]">取消</button>
                </div>`;
            ov.classList.remove('hidden');
            ov.querySelector('#btn-side-ally').onclick = () => { ov.classList.add('hidden'); if (onAlly) onAlly(); };
            ov.querySelector('#btn-side-enemy').onclick = () => { ov.classList.add('hidden'); if (onEnemy) onEnemy(); };
            ov.querySelector('#btn-side-cancel').onclick = () => { ov.classList.add('hidden'); };
        }

        function resolveHitAndEvade(attackerHit, defenderEva, skillDodgeList = [], extraIgnoreDodge = 0, hitBonusMult = 1, destinyFavor = 0) {
            // destinyFavor: 1 = 偏向攻击者(99%命中), -1 = 偏向防御者(99%闪避), 0 = 正常概率
            let attrDodge = calcRawAttrDodgePct(defenderEva, attackerHit);
            let hitIgnoreDodge = Math.floor(Math.max(0, attackerHit) / 100) * 10;
            let extraDmgPct = 0;

            if (attackerHit > defenderEva) {
                const hitAdv = attackerHit - defenderEva;
                if (hitAdv >= 50) {
                    hitIgnoreDodge += 50;
                    extraDmgPct = 100 + (hitAdv - 50) * 1;
                } else if (hitAdv >= 40) {
                    hitIgnoreDodge += 40;
                    extraDmgPct = 70;
                } else if (hitAdv >= 30) {
                    hitIgnoreDodge += 30;
                    extraDmgPct = 50;
                } else if (hitAdv >= 20) {
                    hitIgnoreDodge += 20;
                    extraDmgPct = 20;
                } else if (hitAdv >= 10) {
                    hitIgnoreDodge += 10;
                    extraDmgPct = 10;
                }
            }

            const finalBonusMult = Math.max(1, hitBonusMult || 1);
            extraDmgPct = Math.round(extraDmgPct * finalBonusMult);
            hitIgnoreDodge = Math.round(hitIgnoreDodge * finalBonusMult);

            const dmgMult = 1 + extraDmgPct / 100;
            const tag = extraDmgPct > 0 ? `命中压制(+${extraDmgPct}%伤害${finalBonusMult > 1 ? '·×' + finalBonusMult : ''})` : '';

            let ignorePool = Math.max(0, hitIgnoreDodge + (extraIgnoreDodge || 0));

            const layers = [];
            if (attrDodge > 0) layers.push({ name: '属性闪避', pct: Math.min(100, attrDodge) });

            if (typeof skillDodgeList === 'number' && skillDodgeList > 0) {
                layers.push({ name: '技能闪避', pct: skillDodgeList });
            } else if (Array.isArray(skillDodgeList)) {
                skillDodgeList.forEach(item => {
                    if (typeof item === 'number' && item > 0) {
                        layers.push({ name: '技能闪避', pct: item });
                    } else if (item && item.pct > 0) {
                        layers.push({ name: item.name || '技能闪避', pct: item.pct });
                    }
                });
            }

            let isDodged = false;
            let dodgedBy = '';
            for (let i = 0; i < layers.length; i++) {
                let effPct = layers[i].pct;
                if (ignorePool > 0) {
                    const sub = Math.min(effPct, ignorePool);
                    effPct -= sub;
                    ignorePool -= sub;
                }
                if (effPct > 0) {
                    let finalRollChance = effPct;
                    if (destinyFavor === 1) finalRollChance = applyDestinyPct(effPct, false);
                    else if (destinyFavor === -1) finalRollChance = applyDestinyPct(effPct, true, null, 0.30);
                    if ((Math.random() * 100) < finalRollChance) {
                        isDodged = true;
                        dodgedBy = layers[i].name;
                        break;
                    }
                }
            }

            return { isDodged, dodgedBy, dmgMult, tag };
        }

        // 获取玩家当前所有独立闪避技能列表（脚滑 90% / 战斗意识 30%~50%）
        function getPlayerSkillDodgeLayers(battle) {
            if (!battle) return [];
            const arr = [];
            if (battle.slipperyFootTurns > 0) {
                arr.push({ name: '脚滑', pct: 90 });
            }
            if (battle.battleSenseTurns > 0 && battle.battleSenseEvaPct > 0) {
                arr.push({ name: '战斗意识', pct: battle.battleSenseEvaPct });
            }
            if ((battle.phantomMirageCharges || 0) > 0) {
                arr.push({ name: '虚影', pct: 100 });
            }
            if ((battle.arrowGodTurns || 0) > 0) {
                arr.push({ name: '箭神姿态', pct: 90 });
            }
            return arr;
        }

        // 全局战斗数值防溢出上限（10^20，战斗内所有数值含伤害挑战均受此上限约束）
        const MAX_SAFE_COMBAT_VAL = 1e20;
        // 挑战关卡结算累计伤害 / 承受伤害上限（10^30 = 100穰）
        const MAX_CHALLENGE_SETTLEMENT_VAL = 1e30;
        function clampSafeCombatVal(val) {
            const n = Number(val);
            if (!Number.isFinite(n)) return n < 0 ? 0 : MAX_SAFE_COMBAT_VAL;
            if (n <= 0) return 0;
            return Math.min(MAX_SAFE_COMBAT_VAL, Math.round(n));
        }
        function clampChallengeSettlementVal(val) {
            const n = Number(val);
            if (!Number.isFinite(n)) return n < 0 ? 0 : MAX_CHALLENGE_SETTLEMENT_VAL;
            if (n <= 0) return 0;
            return Math.min(MAX_CHALLENGE_SETTLEMENT_VAL, Math.round(n));
        }
        function formatBigNum(num) {
            const n = Number(num) || 0;
            if (!Number.isFinite(n)) return '100穰';
            if (n < 1e8) return Math.round(n).toLocaleString();
            const units = [
                [1e28, '穰'], [1e24, '秭'], [1e20, '垓'],
                [1e16, '京'], [1e12, '万亿'], [1e8, '亿']
            ];
            for (const [div, unit] of units) {
                if (n >= div) {
                    return (n / div).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + unit;
                }
            }
            return Math.round(n).toLocaleString();
        }

        // 伤害计算（第三章第1节：不破防直接免伤 + 四舍五入 + 10^15 上限保护）
        function calcDamageWithDefense(rawAtk, targetDef, ignoreDef = false, dmgMult = 1.0) {
            const scaledAtk = clampSafeCombatVal(rawAtk * dmgMult);
            if (ignoreDef) {
                return Math.max(1, scaledAtk);
            }
            if (scaledAtk <= targetDef) {
                return 0; // 不破防直接免疫伤害（造成 0 点伤害）
            }
            return clampSafeCombatVal(scaledAtk - targetDef);
        }

        // =========================================================================
        // 四、 九大职业属性计算、转职与升级公式（第四章 & 第七章设定）
        // =========================================================================
        function getClassConfig(classId) {
            return CLASSES.find(c => c.id === classId) || CLASSES[0];
        }

        // =====================================================================
        // 【修复 2：约第 1990～2740 行（更新进阶职业成长、经验储存翻倍，并清理第2722行多余的残余代码）】
        // 1. 搜索关键词：function getFormattedSkillName(p, skillId, defaultName) { （全文件唯一）
        // 2. 选中范围：从 function getFormattedSkillName( 开始，一直往下选中到 function getActivePaladin(battle) { 的正上方为止！
        // 3. 整段替换为以下代码：
        // =====================================================================
        function getFormattedSkillName(p, skillId, defaultName) {
            if (skillId === 'ghost_miasma' && p && p.energyName) {
                return `${p.energyName}蔓延`;
            }
            return defaultName;
        }

        function hasPlayerClassPassive(p, targetClassId) {
            if (!p) return false;
            if (p.classId === targetClassId) return true;
            if (p.classId === 'dual_slayer' && p.isAwakened && (targetClassId === 'shadow_assassin' || targetClassId === 'phantom_shadow' || targetClassId === 'assassin')) {
                return true;
            }
            // 高阶职业只继承实际转职路径上的那 1 个进阶职业（保存在 p.inheritedClasses），绝不同时继承同系两个进阶职业
            if (Array.isArray(p.inheritedClasses) && p.inheritedClasses.includes(targetClassId)) return true;
            const cls = getClassConfig(p.classId);
            return !!(cls && cls.baseClassId === targetClassId);
        }

        function initPlayerStats(talentId, classId = 'freelancer', startLevel = 1, inheritedClassIds = []) {
            const cls = getClassConfig(classId);
            const learnedSkills = [];
            const addedSkillIds = new Set();
            const tianzunBonusLv = cls.id === 'wanfa_tianzun' ? 5 : 0;
            const profStars = getClassProfInfo(cls.id).stars;
            const starSkillLvBonus = (!cls.isHighTier && profStars >= 3) ? 1 : 0;

            // 构建完整继承链（例如：法师 -> 大魔导师 -> 万法天尊）
            const routeChain = [];
            if (Array.isArray(inheritedClassIds) && inheritedClassIds.length > 0) {
                inheritedClassIds.forEach(cid => {
                    if (cid && cid !== cls.id && !routeChain.includes(cid)) routeChain.push(cid);
                });
            } else if (cls.isAdvanced && cls.baseClassId) {
                routeChain.push(cls.baseClassId);
            }

            routeChain.forEach(cid => {
                const subCls = getClassConfig(cid);
                if (!subCls) return;
                (subCls.exclusiveSkills || []).forEach(skId => {
                    const sk = ALL_SKILLS[skId];
                    if (sk && !addedSkillIds.has(sk.id)) {
                        addedSkillIds.add(sk.id);
                        const cap = cls.isHighTier ? 15 : (subCls.isAdvanced ? 6 : 3);
                        learnedSkills.push({
                            id: sk.id,
                            name: sk.name,
                            level: 1 + tianzunBonusLv,
                            maxCap: cap,
                            uses: 0,
                            maxUses: cls.id === 'wanfa_tianzun' ? 5 : 10,
                            desc: sk.desc,
                            isExclusive: true,
                            isAdvSkill: !!subCls.isAdvanced
                        });
                    }
                });
            });

            (cls.exclusiveSkills || []).forEach(skId => {
                const sk = ALL_SKILLS[skId];
                if (sk && !addedSkillIds.has(sk.id)) {
                    addedSkillIds.add(sk.id);
                    const cap = cls.isHighTier ? 15 : (cls.isAdvanced ? 6 : 3);
                    const initMaxUses = cls.id === 'wanfa_tianzun' ? 5 : 10;
                    learnedSkills.push({
                        id: sk.id,
                        name: sk.name,
                        level: 1 + tianzunBonusLv + starSkillLvBonus,
                        maxCap: cap,
                        uses: 0,
                        maxUses: initMaxUses,
                        desc: sk.desc,
                        isExclusive: true,
                        isAdvSkill: !!cls.isAdvanced,
                        isHighSkill: !!cls.isHighTier
                    });
                }
            });

            const isChallengeMode = state.selectedStageId === 'damage' || state.selectedStageId === 'survival';
            const allowedLvs = getClassAllowedStartLevels(cls.id);
            const initLv = isChallengeMode ? 10 : (allowedLvs.includes(startLevel) ? startLevel : 1);
            const lvUps = initLv - 1;
            const dimPerLv = (cls.isHighTier || cls.isAdvanced) ? 2 : 1;
            const freePerLv = cls.isHighTier ? 10 : (cls.isAdvanced ? 7 : 5);
            let initMaxExp = 50;
            for (let i = 0; i < lvUps; i++) {
                initMaxExp = Math.round(initMaxExp * 1.1);
            }

            const defaultPinned = learnedSkills
                .filter(s => !(ALL_SKILLS[s.id] && ALL_SKILLS[s.id].isPassive))
                .slice(0, 2)
                .map(s => s.id);

            return {
                classId: cls.id,
                className: cls.name,
                energyName: cls.energyName,
                inheritedClasses: routeChain,
                unboundedLevel: false,
                level: initLv,
                exp: 0,
                maxExp: initMaxExp,
                coins: 0,
                freePoints: lvUps * freePerLv,
                extraFreePointsEarned: 0,
                str: cls.initDims.str + lvUps * dimPerLv,
                vit: cls.initDims.vit + lvUps * dimPerLv,
                agi: cls.initDims.agi + lvUps * dimPerLv,
                int: cls.initDims.int + lvUps * dimPerLv,
                wis: cls.initDims.wis + lvUps * dimPerLv,
                bonusHp: lvUps * 100,
                bonusMp: 0,
                bonusAtk: 0,
                bonusDef: 0,
                bonusSpd: 0,
                bonusSpi: 0,
                expMultBonus: 0,
                spdPctBonus: 0,
                ignoreSkillClassLimit: cls.id === 'wanfa_tianzun',
                greatSwordEnabled: true,
                weapons: [],
                blessings: [],
                fruitSaved: false,
                escapedRobber: null,
                escapedTombRaider: null,
                escapedThiefGod: null,
                learnedSkills,
                pinnedSkills: defaultPinned,
                bag: {
                    redPotion: 1,
                    bluePotion: 1,
                    highRedPotion: 0,
                    highBluePotion: 0,
                    tutorialSkillBook: 0,
                    randomSkillBook: 0,
                    selectSkillBook: 0,
                    selectSkillBook1: (!isChallengeMode && cls.id === 'freelancer') ? (profStars >= 3 ? 5 : (profStars === 2 ? 3 : (profStars === 1 ? 2 : 1))) : 0,
                    selectSkillBook2: 0,
                    selectSkillBook3: 0,
                    eliteBooks: {}
                },
                hp: 180,
                mp: 150,
                talentId
            };
        }

        function computePlayerDerived(p) {
            const cls = getClassConfig(p.classId);
            const achBonus = p.ignoreAchievements
                ? { hp: 0, mp: 0, atk: 0, def: 0, spd: 0, spi: 0, hit: 0, eva: 0 }
                : getAchievementBonusStats();
            const curFloor = (state.run && state.run.floor) ? state.run.floor : 1;
            const hasProphet = p.talentId === 'prophet' || (Array.isArray(p.talentIds) && p.talentIds.includes('prophet'));
            const prophetHit = hasProphet ? (50 * (1 + Math.floor(Math.max(0, curFloor - 1) / 10))) : 0;
            
            let maxHp = cls.base.hp + p.bonusHp + achBonus.hp;
            let maxMp = cls.base.mp + (p.bonusMp || 0) + achBonus.mp;
            let atk = cls.base.atk + p.bonusAtk + achBonus.atk;
            let def = cls.base.def + (p.bonusDef || 0) + achBonus.def;
            let spd = cls.base.spd + (p.bonusSpd || 0) + achBonus.spd;
            let spi = cls.base.spi + (p.bonusSpi || 0) + achBonus.spi;
            let hit = cls.base.hit + prophetHit + achBonus.hit;
            let eva = cls.base.eva + achBonus.eva;

            const battle = state.run && state.run.battle;
            const battleStrBonus = (battle && battle.playerStrBuff) ? battle.playerStrBuff : 0;
            const dimPen = (battle && battle.playerDimPenalty) ? battle.playerDimPenalty : {};
            const dimAdd = (battle && battle.playerDimBonus) ? battle.playerDimBonus : {};

            const str = Math.max(0, Math.round((p.str + battleStrBonus + (dimAdd.str || 0)) * Math.max(0.20, 1 - Math.min(80, dimPen.str || 0) / 100)));
            const vit = Math.max(0, Math.round((p.vit + (dimAdd.vit || 0)) * Math.max(0.20, 1 - Math.min(80, dimPen.vit || 0) / 100)));
            const agi = Math.max(0, Math.round((p.agi + (dimAdd.agi || 0)) * Math.max(0.20, 1 - Math.min(80, dimPen.agi || 0) / 100)));
            const int = Math.max(0, Math.round((p.int + (dimAdd.int || 0)) * Math.max(0.20, 1 - Math.min(80, dimPen.int || 0) / 100)));
            const wis = Math.max(0, Math.round((p.wis + (dimAdd.wis || 0)) * Math.max(0.20, 1 - Math.min(80, dimPen.wis || 0) / 100)));

            if (p.classId === 'freelancer') {
                maxHp += str * 10 + vit * 30 + int * 10;
                maxMp += vit * 10 + int * 30 + wis * 10;
                atk += str * 3 + agi * 1;
                def += vit * 1;
                spd += str * 1 + agi * 3;
                spi += int * 1 + wis * 3;
                hit += agi * 1 + wis * 2;
                eva += agi * 1;
            } else if (p.classId === 'mage') {
                maxHp += vit * 20;
                maxMp += vit * 20 + int * 30;
                atk += str * 2;
                def += vit * 1;
                spd += str * 1 + agi * 3;
                spi += int * 2 + wis * 4;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 2;
            } else if (p.classId === 'archer') {
                maxHp += vit * 20 + int * 10;
                maxMp += int * 30;
                atk += str * 3 + agi * 1;
                def += vit * 1;
                spd += str * 2 + agi * 4;
                spi += wis * 3;
                hit += agi * 1 + int * 1 + wis * 4;
                eva += vit * 4 + agi * 1 + int * 1;
            } else if (p.classId === 'warrior') {
                maxHp += vit * 30 + int * 20;
                maxMp += int * 20 + wis * 20;
                atk += str * 4 + agi * 1;
                def += vit * 2;
                spd += str * 1 + agi * 3 + int * 1;
                spi += wis * 2;
                hit += str * 1 + agi * 1 + wis * 2;
                eva += vit * 1 + agi * 1;
            } else if (p.classId === 'tank') {
                maxHp += str * 20 + vit * 30 + int * 20;
                maxMp += int * 20 + wis * 20;
                atk += str * 2;
                def += vit * 3;
                spd += str * 1 + agi * 5;
                spi += wis * 2;
                hit += wis * 2;
                eva += int * 2;
            } else if (p.classId === 'priest') {
                maxHp += str * 10 + vit * 30;
                maxMp += vit * 10 + int * 30 + wis * 10;
                atk += str * 2;
                spd += str * 1 + agi * 3;
                spi += int * 1 + wis * 4;
                hit += str * 2 + agi * 2;
                eva += vit * 2 + agi * 2 + int * 2 + wis * 2;
            } else if (p.classId === 'assassin') {
                maxHp += vit * 40;
                maxMp += int * 30 + wis * 10;
                atk += str * 4;
                spd += agi * 4;
                spi += int * 1 + wis * 3;
                hit += str * 2 + agi * 2 + wis * 2;
                eva += vit * 2 + agi * 2 + int * 2;
            } else if (p.classId === 'qigong') {
                maxHp += str * 20 + vit * 20;
                maxMp += vit * 30 + int * 50 + wis * 20;
                atk += str * 2;
                spd += agi * 3;
                spi += wis * 2;
                hit += str * 2 + agi * 2 + wis * 2;
                eva += agi * 2 + int * 2;
            } else if (p.classId === 'swordsman') {
                maxHp += vit * 30;
                maxMp += str * 20 + vit * 20 + int * 40 + wis * 20;
                atk += str * 2;
                spd += str * 1 + agi * 5;
                spi += wis * 2;
                hit += int * 2 + wis * 2;
                eva += int * 2;
            } else if (p.classId === 'berserker') {
                maxHp += vit * 50 + int * 30;
                maxMp += int * 30 + wis * 20;
                atk += str * 6;
                def += vit * 2;
                spd += str * 2 + agi * 5;
                spi += wis * 3;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 2 + int * 2;
            } else if (p.classId === 'knight') {
                maxHp += str * 20 + vit * 70 + int * 20;
                maxMp += int * 30;
                atk += str * 3;
                def += str * 2 + vit * 2;
                spd += agi * 4;
                spi += wis * 5;
                hit += agi * 3 + wis * 4;
                eva += vit * 2 + agi * 3 + int * 4;
            } else if (p.classId === 'ballista') {
                maxHp += vit * 40 + int * 10;
                maxMp += vit * 20 + int * 40 + wis * 10;
                atk += str * 6 + agi * 2;
                def += vit * 1;
                spd += agi * 6;
                spi += wis * 3;
                hit += str * 2 + agi * 2 + wis * 6;
                eva += agi * 2 + int * 4;
            } else if (p.classId === 'archmage') {
                maxHp += str * 20 + vit * 40;
                maxMp += vit * 10 + int * 50 + wis * 20;
                atk += str * 3;
                def += vit * 1;
                spd += agi * 6;
                spi += int * 1 + wis * 6;
                hit += str * 4 + agi * 1 + wis * 4;
                eva += vit * 2 + agi * 1 + int * 2;
                spi = Math.round(spi * 1.20);
            } else if (p.classId === 'mind_controller') {
                maxHp += str * 20 + vit * 30;
                maxMp += vit * 30 + int * 40;
                atk += str * 3;
                spd += str * 3 + agi * 5;
                spi += int * 2 + wis * 8;
                hit += str * 2 + agi * 2 + wis * 4;
                eva += vit * 2 + agi * 2 + int * 2;
            } else if (p.classId === 'shadow_assassin') {
                maxHp += str * 20 + vit * 30;
                maxMp += vit * 30 + int * 30;
                atk += str * 3;
                spd += agi * 7;
                spi += int * 3 + wis * 5;
                hit += str * 4 + agi * 3 + wis * 4;
                eva += vit * 2 + agi * 3 + int * 2;
            } else if (p.classId === 'sword_grandmaster') {
                maxHp += vit * 40;
                maxMp += vit * 20 + int * 80 + wis * 30;
                atk += str * 3;
                spd += str * 3 + agi * 5;
                spi += wis * 3;
                hit += str * 2 + agi * 2 + wis * 2;
                eva += vit * 2 + agi * 2 + int * 4;
            } else if (p.classId === 'qi_refining') {
                maxHp += vit * 20;
                maxMp += vit * 40 + int * 80 + wis * 30;
                atk += str * 3;
                spd += str * 2 + agi * 5;
                spi += wis * 3;
                hit += str * 4 + agi * 2 + wis * 2;
                eva += vit * 2 + agi * 2 + int * 4;
            } else if (p.classId === 'summoner') {
                maxHp += str * 20 + vit * 40;
                maxMp += int * 60;
                atk += str * 3;
                def += vit * 2;
                spd += agi * 5;
                spi += wis * 8;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += vit * 2 + agi * 2 + int * 2;
            } else if (p.classId === 'wanfa_tianzun') {
                maxHp += str * 20 + vit * 60 + int * 20;
                maxMp += vit * 20 + int * 60 + wis * 20;
                atk += str * 6 + agi * 2;
                def += vit * 2;
                spd += str * 2 + agi * 6;
                spi += int * 2 + wis * 6;
                hit += agi * 2 + wis * 4;
                eva += agi * 2;
            } else if (p.classId === 'sniper') {
                maxHp += vit * 30;
                atk += str * 3 + vit * 1;
                spd += str * 1 + agi * 4;
                spi += int * 3 + wis * 3;
                hit += str * 2 + agi * 4 + int * 2 + wis * 4;
                eva += vit * 2 + int * 2;
            } else if (p.classId === 'gunslinger') {
                maxHp += vit * 40;
                atk += str * 4 + vit * 1;
                spd += str * 1 + agi * 7;
                spi += int * 4 + wis * 3;
                hit += str * 4 + agi * 6 + int * 2 + wis * 8;
                eva += vit * 4 + int * 4;
            } else if (p.classId === 'combo_guard') {
                maxHp += vit * 50 + int * 30;
                maxMp += int * 30 + wis * 20;
                atk += str * 7;
                def += vit * 2;
                spd += str * 1 + agi * 5;
                spi += wis * 3;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 2 + int * 2;
            } else if (p.classId === 'myriad_arrows') {
                maxHp += vit * 40 + int * 10;
                maxMp += vit * 20 + int * 40 + wis * 10;
                atk += str * 5 + agi * 1;
                def += vit * 1;
                spd += str * 1 + agi * 7;
                spi += wis * 3;
                hit += str * 2 + agi * 2 + wis * 6;
                eva += agi * 2 + int * 4;
            } else if (p.classId === 'phantom_shadow') {
                maxHp += vit * 30 + int * 20;
                maxMp += vit * 30 + int * 40;
                atk += str * 4;
                spd += str * 1 + agi * 8;
                spi += wis * 5;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += vit * 2 + agi * 2 + int * 2;
            } else if (p.classId === 'fortress') {
                maxHp += str * 20 + vit * 50 + int * 20;
                maxMp += int * 30;
                atk += str * 3;
                def += str * 2 + vit * 5;
                spd += agi * 4;
                spi += wis * 5;
                hit += agi * 3 + wis * 4;
                eva += agi * 3 + int * 4;
            } else if (p.classId === 'sword_saint') {
                maxHp += vit * 40;
                maxMp += vit * 20 + int * 80 + wis * 30;
                atk += str * 3;
                spd += str * 3 + agi * 5;
                spi += wis * 3;
                hit += str * 2 + agi * 2 + wis * 2;
                eva += vit * 2 + agi * 2 + int * 4;
            } else if (p.classId === 'qi_master') {
                maxHp += vit * 20;
                maxMp += vit * 40 + int * 80 + wis * 30;
                atk += str * 3;
                spd += str * 2 + agi * 5;
                spi += wis * 3;
                hit += str * 4 + agi * 2 + wis * 2;
                eva += vit * 2 + agi * 2 + int * 4;
            } else if (p.classId === 'inquisitor') {
                maxHp += str * 20 + vit * 40;
                maxMp += int * 60;
                atk += str * 3;
                def += vit * 2;
                spd += agi * 5;
                spi += wis * 8;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += vit * 2 + agi * 2 + int * 2;
            } else if (p.classId === 'rifleman') {
                maxHp += vit * 40;
                atk += str * 4 + vit * 1;
                spd += str * 1 + agi * 7;
                spi += int * 4 + wis * 3;
                hit += str * 4 + agi * 6 + int * 2 + wis * 8;
                eva += vit * 4 + int * 4;
            } else if (p.classId === 'destiny_master') {
                maxHp += vit * 60;
                atk += str * 6 + vit * 2;
                spd += str * 2 + agi * 7;
                spi += int * 4 + wis * 4;
                hit += str * 4 + agi * 6 + int * 6 + wis * 12;
                eva += vit * 4 + int * 6;
            } else if (p.classId === 'war_god_demon') {
                maxHp += vit * 60 + int * 30;
                maxMp += vit * 20 + int * 50 + wis * 30;
                atk += str * 7 + agi * 2;
                def += vit * 2;
                spd += str * 2 + agi * 6;
                spi += int * 2 + wis * 4;
                hit += str * 2 + agi * 2 + wis * 6;
                eva += agi * 2;
            } else if (p.classId === 'arrow_sun_moon') {
                maxHp += vit * 50 + int * 20;
                maxMp += vit * 20 + int * 50 + wis * 20;
                atk += str * 7 + agi * 1;
                def += vit * 2;
                spd += str * 2 + agi * 7;
                spi += wis * 4;
                hit += str * 2 + agi * 2 + wis * 8;
                eva += vit * 2 + agi * 2 + int * 6;
            } else if (p.classId === 'holy_angel') {
                maxHp += str * 20 + vit * 60;
                maxMp += vit * 20 + int * 70 + wis * 10;
                atk += str * 6;
                def += vit * 2;
                spd += agi * 7;
                spi += int * 2 + wis * 8;
                hit += str * 4 + agi * 2 + wis * 2;
                eva += agi * 4 + int * 2;
            } else if (p.classId === 'eternal_anchor') {
                maxHp += vit * 80 + int * 30;
                maxMp += vit * 20 + int * 50 + wis * 20;
                atk += str * 4;
                def += str * 3 + vit * 6 + agi * 2 + int * 2;
                spd += agi * 5;
                spi += wis * 4;
                hit += str * 2 + wis * 6;
                eva += agi * 4;
            } else if (p.classId === 'dual_slayer') {
                maxHp += vit * 50 + int * 20;
                maxMp += vit * 20 + int * 50 + wis * 20;
                atk += str * 6 + agi * 2;
                spd += str * 2 + agi * 8;
                spi += wis * 4;
                hit += str * 4 + agi * 2 + wis * 8;
                eva += vit * 4 + agi * 4 + int * 6;
            } else if (p.classId === 'fantasy_archgod') {
                maxHp += str * 20 + vit * 50;
                maxMp += vit * 20 + int * 80 + wis * 20;
                atk += str * 4;
                def += vit * 2;
                spd += agi * 6;
                spi += int * 3 + wis * 9;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 4 + int * 2;
            } else if (p.classId === 'qi_sovereign') {
                maxHp += vit * 50 + int * 20;
                maxMp += vit * 40 + int * 100 + wis * 40;
                atk += str * 5;
                def += vit * 2;
                spd += str * 2 + agi * 6;
                spi += wis * 4;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 4 + int * 4;
            } else if (p.classId === 'pure_sword_dao') {
                maxHp += vit * 50 + int * 20;
                maxMp += vit * 30 + int * 90 + wis * 30;
                atk += str * 6;
                def += vit * 2;
                spd += str * 3 + agi * 7;
                spi += wis * 4;
                hit += str * 4 + agi * 2 + wis * 4;
                eva += agi * 4 + int * 4;
            }

            if (p.spdPctBonus > 0) {
                spd = Math.round(spd * (1 + p.spdPctBonus / 100));
            }

            if (hasDailyMod('kidney_deficiency')) maxHp = Math.max(1, Math.round(maxHp * 0.50));
            if (hasDailyMod('abundant_blood')) maxHp = Math.round(maxHp * 1.50);
            if (hasDailyMod('weak_hands')) atk = Math.max(1, Math.round(atk * 0.70));
            if (hasDailyMod('strong_power')) atk = Math.round(atk * 1.30);
            if (hasDailyMod('weak_legs')) spd = Math.max(1, Math.round(spd * 0.70));
            if (hasDailyMod('skilled_means')) spd = Math.round(spd * 1.30);
            if (hasDailyMod('dizzy')) spi = Math.max(0, Math.round(spi * 0.70));
            if (hasDailyMod('high_spirit')) spi = Math.round(spi * 1.30);
            if (hasDailyMod('fragile')) def = Math.max(0, Math.round(def * 0.70));
            if (hasDailyMod('high_toughness')) def = Math.round(def * 1.30);

            // 被动【精神同步】：牧师专属对自己生效（仅提升生命×10、蓝量×10、速度×1）
            const mindSyncSk = p.learnedSkills && p.learnedSkills.find(s => s.id === 'mind_sync');
            if (mindSyncSk && isSkillExclusiveActive(p, 'mind_sync', 'priest')) {
                const msMult = (isSkillExclusiveActive(p, 'mind_sync', 'mage') ? (1 + (mindSyncSk.level - 1) * 0.5) : 1.0) * getPublicSkillProfInfo('mind_sync').mult;
                const msVal = Math.round(spi * msMult);
                maxHp += msVal * 10;
                maxMp += msVal * 10;
                spd += msVal;
            }

            // 进阶职业熟练度满 3 星：职业数值 +20%
            if (cls && (cls.isAdvanced || cls.id === 'freelancer') && !p.ignoreAchievements && getClassProfInfo(cls.id).stars >= 3) {
                maxHp = Math.round(maxHp * 1.2);
                maxMp = Math.round(maxMp * 1.2);
                atk = Math.round(atk * 1.2);
                def = Math.round(def * 1.2);
                spd = Math.round(spd * 1.2);
                spi = Math.round(spi * 1.2);
                hit = Math.round(hit * 1.2);
                eva = Math.round(eva * 1.2);
            }

            if (!p.ignoreAchievements && isInsiderBuffActive()) {
                if (state.run) state.run.usedInsiderBuff = true;
                maxHp *= 10;
                maxMp *= 10;
                atk *= 10;
                def *= 10;
                spd *= 10;
                spi *= 10;
                hit *= 10;
                eva *= 10;
            }

            // 【掌气者】被动【气海】：真气上限 +50%；【气压诸天】被动【气压】：真气上限 +100%（觉醒再 +100%）
            let mpCapMult = 1.0;
            if (hasPlayerClassPassive(p, 'qi_master')) mpCapMult += 0.5;
            if (hasPlayerClassPassive(p, 'qi_sovereign')) mpCapMult += (p.isAwakened ? 2.0 : 1.0);
            if (mpCapMult !== 1.0) {
                maxMp = Math.round(maxMp * mpCapMult);
            }
            // 精准系职业取消蓝量，锁定为精准上限（狙击手10 / 神枪手20 / 步枪手40 / 命运我定40）
            if (p.classId === 'sniper' || p.classId === 'gunslinger' || p.classId === 'rifleman' || p.classId === 'destiny_master') {
                maxMp = (p.classId === 'destiny_master' || p.classId === 'rifleman') ? 40 : (p.classId === 'gunslinger' ? 20 : 10);
            }
            // 超 100% 闪避转同比例速度（仅脱战预览在此结算；战斗内统一由 getCombatPlayerStats 结合敌方命中单次精确结算，避免重复乘算）
            if (!battle) {
                const baseDodgePct = Math.floor(Math.max(0, eva) / 100) * 10;
                if (baseDodgePct > 100) {
                    spd = Math.round(spd * (1 + (baseDodgePct - 100) / 100));
                }
            }
            return { maxHp, maxMp, atk, def, spd, spi, hit, eva };
        }

        function isInsiderBuffActive() {
            return !!(state.unlockedAchievements && state.unlockedAchievements['ach_insider'] && state.insiderBuffEnabled && state.achievementStatsEnabled);
        }

        function respecPlayerStats(p) {
            const cls = getClassConfig(p.classId);
            const lvUps = Math.max(0, p.level - 1);
            const dimPerLv = (cls.isHighTier || cls.isAdvanced) ? 2 : 1;
            const freePerLv = cls.isHighTier ? 10 : (cls.isAdvanced ? 7 : 5);
            p.str = cls.initDims.str + lvUps * dimPerLv;
            p.vit = cls.initDims.vit + lvUps * dimPerLv;
            p.agi = cls.initDims.agi + lvUps * dimPerLv;
            p.int = cls.initDims.int + lvUps * dimPerLv;
            p.wis = cls.initDims.wis + lvUps * dimPerLv;
            p.freePoints = lvUps * freePerLv + (p.extraFreePointsEarned || 0);
            const d = computePlayerDerived(p);
            p.hp = Math.min(p.hp, d.maxHp);
            p.mp = Math.min(p.mp, d.maxMp);
        }

        function transferPlayerClass(p, newClassId) {
            const oldClassId = p.classId;
            const newCls = getClassConfig(newClassId);
            if (newCls && newCls.isHighTier && oldClassId && oldClassId !== 'freelancer') {
                if (!Array.isArray(p.inheritedClasses)) p.inheritedClasses = [];
                const oldCfg = getClassConfig(oldClassId);
                if (oldCfg && oldCfg.baseClassId && !p.inheritedClasses.includes(oldCfg.baseClassId)) {
                    p.inheritedClasses.push(oldCfg.baseClassId);
                }
                if (!p.inheritedClasses.includes(oldClassId)) p.inheritedClasses.push(oldClassId);
            }
            p.classId = newCls.id;
            p.className = newCls.name;
            p.energyName = newCls.energyName;
            if (newCls.id === 'wanfa_tianzun') {
                p.ignoreSkillClassLimit = true;
            }
            const _isAdTrialNow = !!(state.run && state.run.isAdTrialRun);
            if (!_isAdTrialNow) {
                state.unlockedClasses[newCls.id] = true;
            }
            (newCls.exclusiveSkills || []).forEach(skId => recordSkillBestiary(skId, true));

            if (newCls.isAdvanced && !_isAdTrialNow) {
                const newly = [];
                if (['archmage', 'mind_controller', 'summoner', 'inquisitor', 'holy_angel', 'fantasy_archgod'].includes(newCls.id)) unlockAchievement('ach_spec_spi', newly);
                if (['knight', 'fortress', 'eternal_anchor'].includes(newCls.id)) unlockAchievement('ach_spec_def', newly);
                if (['sword_grandmaster', 'qi_refining', 'sword_saint', 'qi_master', 'qi_sovereign', 'pure_sword_dao'].includes(newCls.id)) unlockAchievement('ach_spec_vit', newly);
                if (['shadow_assassin', 'ballista', 'myriad_arrows', 'phantom_shadow', 'arrow_sun_moon', 'dual_slayer'].includes(newCls.id)) unlockAchievement('ach_spec_spd', newly);
                if (['gunslinger', 'rifleman', 'destiny_master'].includes(newCls.id)) unlockAchievement('ach_spec_hit', newly);
                if (newly.length > 0) showToast(`🏆 转职进阶职业，解锁专精成就：${newly.join('、')}！`);
            }

            savePersistedGameData();

            // 精准体系技能双向隔离：精准系职业不保留其他职业专属技能，非精准系职业不保留精准系专属技能
            const newIsPrec = isPrecisionPlayer({ classId: newCls.id });
            p.learnedSkills = p.learnedSkills.filter(s => {
                const isPrecSk = isPrecisionExclusiveSkill(s.id);
                const isClassOnlySk = !!CLASS_SKILLS[s.id];
                if (newIsPrec && isClassOnlySk && !isPrecSk) return false;
                if (!newIsPrec && isPrecSk) return false;
                return true;
            });
            // 技能保留规则：除了在村庄由非散人跨初阶职业转职外，进阶转职与圣地高级转职保留兼容的已学技能！
            if (newCls.isHighTier || newCls.isAdvanced || newCls.id === 'freelancer' || oldClassId === 'freelancer') {
                const existingIds = new Set(p.learnedSkills.map(s => s.id));
                if (newCls.isAdvanced && newCls.baseClassId) {
                    const baseCls = getClassConfig(newCls.baseClassId);
                    (baseCls.exclusiveSkills || []).forEach(skId => {
                        if (!existingIds.has(skId) && ALL_SKILLS[skId]) {
                            const sk = ALL_SKILLS[skId];
                            p.learnedSkills.push({ id: sk.id, name: sk.name, level: 1, maxCap: 3, uses: 0, maxUses: 10, desc: sk.desc, isExclusive: true });
                            existingIds.add(skId);
                        }
                    });
                }
                (newCls.exclusiveSkills || []).forEach(skId => {
                    if (!existingIds.has(skId) && ALL_SKILLS[skId]) {
                        const sk = ALL_SKILLS[skId];
                        const cap = newCls.isHighTier ? 15 : (newCls.isAdvanced ? 6 : 3);
                        p.learnedSkills.push({ id: sk.id, name: sk.name, level: 1, maxCap: cap, uses: 0, maxUses: 10, desc: sk.desc, isExclusive: true, isAdvSkill: !!newCls.isAdvanced, isHighSkill: !!newCls.isHighTier });
                        existingIds.add(skId);
                    }
                });

                // 若转职为【召唤师】，所有召唤技能等级上限+10、初始等级+5
                if (newCls.id === 'summoner' && !p.summonerBoostApplied) {
                    p.summonerBoostApplied = true;
                    p.learnedSkills.forEach(s => {
                        if (SUMMON_SKILL_IDS.includes(s.id)) {
                            s.level = (s.level || 1) + 5;
                            s.maxCap = (s.maxCap || 3) + 10;
                        }
                    });
                }
                // 若转职为【万法天尊】，被动【天尊】使所有已学技能等级直接 +5，且被动【习法】使熟练度需求减半
                if (newCls.id === 'wanfa_tianzun' && !p.tianzunLevelBoostApplied) {
                    p.tianzunLevelBoostApplied = true;
                    p.learnedSkills.forEach(s => {
                        s.level = (s.level || 1) + 5;
                        s.maxCap = Math.max(15, s.maxCap || 15);
                        s.maxUses = Math.max(1, Math.ceil((s.maxUses || 10) / 2));
                    });
                }
            } else {
                // 村庄内跨初阶职业转职：替换旧初阶专属技能，保留公共/掉落技能
                const keptSkills = p.learnedSkills.filter(s => !s.isExclusive);
                const newExclusives = (newCls.exclusiveSkills || []).map(skId => {
                    const sk = ALL_SKILLS[skId];
                    return { id: sk.id, name: sk.name, level: 1, maxCap: 3, uses: 0, maxUses: 10, desc: sk.desc, isExclusive: true };
                });
                p.learnedSkills = [...newExclusives, ...keptSkills];
            }

            if (!Array.isArray(p.pinnedSkills) || p.pinnedSkills.length === 0) {
                p.pinnedSkills = p.learnedSkills
                    .filter(s => !(ALL_SKILLS[s.id] && ALL_SKILLS[s.id].isPassive))
                    .slice(0, 2)
                    .map(s => s.id);
            }

            gainExp(p, 0);
            respecPlayerStats(p);
            const d = computePlayerDerived(p);
            p.hp = d.maxHp;
            p.mp = d.maxMp;
        }

        function gainExp(p, amount) {
            const finalAmount = Math.round(amount * (1 + (p.expMultBonus || 0) / 100));
            p.exp += finalAmount;
            let leveledUp = 0;
            const cls = getClassConfig(p.classId);
            const highTierCap = p.isAwakened ? (p.classId === 'wanfa_tianzun' ? 300 : 200) : 150;
            const maxCap = p.classId === 'freelancer' ? 9999 : (cls.isHighTier ? highTierCap : (cls.isAdvanced ? 80 : 20));
            const dimGain = (cls.isHighTier || cls.isAdvanced) ? 2 : 1;
            const freeGain = cls.isHighTier ? 10 : (cls.isAdvanced ? 7 : 5);

            while (p.exp >= p.maxExp && p.level < maxCap) {
                p.exp -= p.maxExp;
                p.level += 1;
                leveledUp += 1;
                p.maxExp = Math.round(p.maxExp * 1.1);
                p.bonusHp += 100;
                p.str += dimGain;
                p.vit += dimGain;
                p.agi += dimGain;
                p.int += dimGain;
                p.wis += dimGain;
                p.freePoints += freeGain;
            }
            const derived = computePlayerDerived(p);
            if (leveledUp > 0) {
                p.hp = derived.maxHp;
                const isPrecLv = ['sniper', 'gunslinger', 'rifleman', 'destiny_master'].includes(p.classId);
                if (!isPrecLv) p.mp = derived.maxMp;
                playBattleSfx('levelup');
                showToast(`🎉 升至 Lv.${p.level}！生命+${100 * leveledUp}，全五维+${dimGain * leveledUp}，自由点+${freeGain * leveledUp}`);
            } else {
                p.hp = Math.min(p.hp, derived.maxHp);
                p.mp = Math.min(p.mp, derived.maxMp);
            }
        }

        const SUMMON_SKILL_IDS = ['wolf_king_call', 'wolf_king_call_mutant', 'summon_fire_spirit', 'summon_stone_spirit', 'summon_pursuer', 'summon_mass_sword', 'summon_detonate_puppet'];
        const GLOBAL_UNUPGRADABLE_SKILLS = [
            'guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage',
            'sword_awe', 'enlightened', 'myriad_swords_one',
            'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all',
            'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror',
            'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge'
        ];
        function getAchievementBonusActions() {
            if (state.achievementStatsEnabled && state.unlockedAchievements && state.unlockedAchievements['ach_epic_all_transcend']) {
                return 1;
            }
            return 0;
        }

        function getSkillMaxLevelCap(p, skill) {
            if (state.run && state.run.isCustomSandbox && state.run.customUncapSkill) return 999;
            const cfg = ALL_SKILLS[skill.id];
            if (skill.id === 'absolute_first' && typeof getPublicSkillProfInfo === 'function' && getPublicSkillProfInfo('absolute_first').level >= 4) {
                return 1;
            }
            const isAwakenedPureDao = (skill.id === 'pure_dao' && p && p.classId === 'pure_sword_dao' && p.isAwakened);
            if (!isAwakenedPureDao && (GLOBAL_UNUPGRADABLE_SKILLS.includes(skill.id) || (cfg && cfg.maxLevelBase === 1))) return 1;
            if ((skill.id === 'chain_link' || skill.id === 'mind_sync') && !isSkillExclusiveActive(p, skill.id, 'mage')) {
                return 1;
            }
            if (p.classId === 'freelancer' || p.unboundedLevel) return 9999;
            const cls = getClassConfig(p.classId);
            // 通过技能书学习的技能，基础上限跟随所用技能书上限（非职业上限）；职业自带技能按职业阶位
            let baseCap;
            if (skill.bookMaxCap) {
                baseCap = skill.bookMaxCap;
            } else {
                baseCap = cls.isHighTier ? 15 : ((cfg && cfg.isAdvSkill) ? 6 : 3);
            }
            const starCapBonus = (!cls.isHighTier && skill.isExclusive) ? getClassProfInfo(p.classId).stars : 0;
            let finalCap = Math.max(baseCap, skill.maxCap || baseCap) + starCapBonus;
            if (hasPlayerClassPassive(p, 'summoner') && SUMMON_SKILL_IDS.includes(skill.id)) {
                finalCap += 10;
            }
            if (p.classId === 'wanfa_tianzun') {
                finalCap += 5 + Math.floor((p.level || 1) / 10) + (p.isAwakened ? 10 : 0);
            }
            if (skill.id === 'pure_sword' && p.classId === 'pure_sword_dao' && p.isAwakened) {
                finalCap += 30;
            }
            return finalCap;
        }

        function getCondensePowerMult(p, battle, skillId) {
            if (!battle || !(battle.condenseTurns > 0) || skillId === 'condense') return 1.0;
            const lv = battle.condenseLv || 1;
            const isQigong = isSkillExclusiveActive(p, 'condense', 'qigong');
            const profM = getPublicSkillProfInfo('condense').mult;
            const sk = p.learnedSkills.find(s => s.id === skillId);
            const rawCost = sk ? getSkillMpCost(p, sk, true) : 0;
            if (isQigong || rawCost > 0) {
                return 1 + 0.5 * lv * profM;
            }
            return 1.0;
        }

        function getSkillMpCost(p, skill, ignoreCondense = false) {
            if (state.run && state.run.isCustomSandbox && state.run.customInfMp) return 0;
            const d = computePlayerDerived(p);
            const cfg = ALL_SKILLS[skill.id];
            if (cfg && cfg.isPassive) return 0;

            if (isPrecisionPlayer(p)) {
                const PRECISION_PUBLIC_COSTS = {
                    super_armor: 3,
                    skillful_force: 10,
                    block_shield: 1,
                    purify_soundwave: 1,
                    thorns: 1,
                    battle_sense: 1,
                    heavy_strike: 1,
                    swift_motion: 1,
                    assassinate: 1,
                    poison_arrow: 1,
                    mana_erosion: 1,
                    ghost_miasma: 1,
                    five_elements: 1,
                    ignite_fire: 1,
                    spark_fire: 1,
                    borrow_fire: 1,
                    wildfire_spread: 1,
                    summon_pursuer: 1,
                    holy_heal: 2,
                    strength_boost: 2,
                    condense: 2,
                    mass_purify: 2,
                    interrupt_skill: 2,
                    predict_dodge: 2,
                    chain_link: 2,
                    wolf_king_call_mutant: 2,
                    summon_mass_sword: 2,
                    summon_detonate_puppet: 2
                };
                if (Object.prototype.hasOwnProperty.call(PRECISION_PUBLIC_COSTS, skill.id)) {
                    return PRECISION_PUBLIC_COSTS[skill.id];
                }
            }
            if (['contemplate_all', 'hit_intercept', 'enlightened', 'quick_reload', 'war_god'].includes(skill.id)) return 0;
            if (skill.id === 'rapid_snipe' || skill.id === 'machine_gun' || skill.id === 'occasional_miss') return 1;
            if (skill.id === 'one_shot_snipe' || skill.id === 'destined_hit') return Math.max(1, p.mp || 0);
            if (skill.id === 'precision_hit') return 10;
            if (skill.id === 'roll_dice') return 10;
            if (skill.id === 'all_methods') return Math.max(1, p.mp);
            if (['cleave_sweep', 'wild_chop', 'blood_shield', 'infinite_vitality', 'meditation', 'skillful_force', 'bright_future', 'qi_level_mountains', 'qi_magnanimity'].includes(skill.id)) {
                return 0;
            }

            const costMultFactor = p.classId === 'wanfa_tianzun' ? 0.5 : (p.classId === 'freelancer' ? 1.5 : 1.0);
            let finalCost = 0;

            if (skill.id === 'dimension_slash') {
                finalCost = Math.max(1, Math.round(d.maxMp * (skill.level >= 6 ? 0.10 : 0.05) * costMultFactor));
            } else if (skill.id === 'mana_impact' || skill.id === 'burn_origin') {
                finalCost = Math.max(1, Math.round(d.maxMp * 0.50 * costMultFactor));
            } else if (skill.id === 'arrow_swift_motion') {
                const asPct = Math.max(0.10, 0.40 - (skill.level - 1) * 0.01);
                finalCost = Math.max(1, Math.round(d.maxMp * asPct * costMultFactor));
            } else if (skill.id === 'sword_awe') {
                finalCost = Math.max(1, Math.round(d.maxMp * 0.30 * costMultFactor));
            } else if (skill.id === 'qi_pressure') {
                const qpPct = Math.max(0.50, 1.0 - (skill.level - 1) * 0.05);
                finalCost = Math.max(1, Math.round(d.maxMp * qpPct * costMultFactor));
            } else if (skill.id === 'clear_conscience') {
                const pct = Math.max(0.01, 0.10 - (skill.level - 1) * 0.01);
                finalCost = Math.max(1, Math.round(d.maxMp * pct * costMultFactor));
            } else if (['micro_control', 'qigong_wave'].includes(skill.id)) {
                finalCost = Math.max(1, Math.round(d.maxMp * 0.10 * costMultFactor));
            } else if (skill.id === 'compressed_qi') {
                const cqPct = Math.max(0.01, 0.30 - (skill.level - 1) * 0.01);
                finalCost = Math.max(1, Math.round(d.maxMp * cqPct * costMultFactor));
            } else if (skill.id === 'holy_heal') {
                let costMult = Math.max(1, 2 - (skill.level - 1) * 0.5);
                // 法师/牧师专属：圣愈术消耗减半
                if (isSkillExclusiveActive(p, 'holy_heal', 'mage') || isSkillExclusiveActive(p, 'holy_heal', 'priest')) costMult *= 0.5;
                finalCost = Math.max(1, Math.round(d.spi * costMult * costMultFactor));
            } else if (skill.id === 'ten_thousand_swords') {
                finalCost = Math.max(1, Math.round(d.maxMp * 0.05 * costMultFactor));
            } else if (skill.id === 'sword_heart') {
                finalCost = Math.max(1, Math.round(d.maxMp * 0.40 * costMultFactor));
            } else {
                let baseCost = 30 + (skill.level - 1) * 10;
                if (cfg && cfg.isMutantSkill) baseCost *= 2;
                finalCost = Math.max(1, Math.round(baseCost * costMultFactor));
            }

            // 【凝聚】Buff：接下来3回合蓝耗-50%，每级-5%，最多-90%
            const curBattle = state.run && state.run.battle;
            if (!ignoreCondense && curBattle && curBattle.condenseTurns > 0 && skill.id !== 'condense') {
                const reducePct = Math.min(90, 50 + ((curBattle.condenseLv || 1) - 1) * 5);
                finalCost = Math.max(1, Math.round(finalCost * (1 - reducePct / 100)));
            }
            return finalCost;
        }

        function recordSkillUse(p, skill) {
            if (skill && ALL_SKILLS[skill.id]) {
                if (ALL_SKILLS[skill.id].isPublic) addPublicSkillProficiency(skill.id, 1);
                else addClassProficiency(p.classId, 1);
            }
            skill.uses = (skill.uses || 0) + 1;
            const needed = Math.max(1, skill.maxUses || (p.classId === 'wanfa_tianzun' ? 5 : 10));
            const cap = getSkillMaxLevelCap(p, skill);
            if (skill.uses >= needed) {
                if (skill.level < cap) {
                    skill.uses -= needed;
                    skill.level += 1;
                    skill.maxUses = Math.max(1, Math.round(needed * 1.2));
                    const dispName = getFormattedSkillName(p, skill.id, skill.name);
                    showToast(`📈 技能熟练度满！【${dispName}】自动升至 Lv.${skill.level}！`);
                }
            }
        }
        
        function calcMonsterReward(playerLevel, monsterLevel, tier) {
            let baseCoins = Math.min(100, 10 * monsterLevel);
            let baseExp = 10;
            if (tier === '精英' || tier === '精英护卫') {
                baseCoins = Math.min(200, 20 * monsterLevel);
                baseExp = 30;
            } else if (tier === '首领' || tier === '终极首领') {
                baseCoins = Math.min(500, 50 * monsterLevel);
                baseExp = 50;
            } else if (tier === '英雄') {
                baseCoins = Math.min(5000, 1000 * monsterLevel);
                baseExp = 500;
            } else if (tier === '人祸') {
                baseCoins = Math.min(30000, 5000 * monsterLevel);
                baseExp = 2000;
            } else if (tier === '天灾') {
                baseCoins = Math.min(100000, 10000 * monsterLevel);
                baseExp = 5000;
            }

            const tier20Steps = Math.floor(Math.max(0, monsterLevel) / 20);
            const lv20Mult = tier20Steps > 0 ? Math.pow(2, tier20Steps) : 1;

            let expMult = 1;
            const diff = monsterLevel - playerLevel;
            if (diff === 0) expMult = 1;
            else if (diff >= -3 && diff <= -1) expMult = 0.5;
            else if (diff <= -4) expMult = 0;
            else if (diff > 0) expMult = diff + 1;
            if (state.run && state.run.uncappedExpFloorsLeft > 0 && expMult < 1) {
                expMult = 1;
            }

            return {
                coins: Math.round(baseCoins),
                exp: Math.round(baseExp * lv20Mult * expMult)
            };
        }

        function createFriendlySummon(type, level, masterSpd = 10) {
            const p = state.run && state.run.player;
            const isSummoner = !!(p && hasPlayerClassPassive(p, 'summoner'));
            const bonusLv = isSummoner ? 5 : 0;
            if (isSummoner) addClassProficiency(p.classId, 1);
            const finalLv = Math.max(1, level + bonusLv);
            const g = Math.max(0, finalLv - 1);
            // 召唤物技能等级：初始1级，每5级+1级，召唤师被动额外+4级
            const skLv = 1 + Math.floor(g / 5) + (isSummoner ? 4 : 0);
            const curBattle = state.run && state.run.battle;
            const empHpMult = (curBattle && curBattle.empowerTurns > 0 && curBattle.empowerPct > 0) ? (1 + curBattle.empowerPct / 100) : 1;

            if (type === 'paladin') {
                return {
                    uid: 'paladin_main',
                    type: 'paladin',
                    name: '圣骑士',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    hp: 200 * finalLv,
                    maxHp: 200 * finalLv,
                    atk: 10 * finalLv,
                    def: 10 * finalLv,
                    spd: 5 * finalLv,
                    hit: 5 * finalLv,
                    eva: 5 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 0,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'fire_spirit') {
                return {
                    uid: 'fire_' + Math.random().toString(36).slice(2, 7),
                    type: 'fire_spirit',
                    name: '火精灵',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    hp: Math.round(400 * finalLv * empHpMult), maxHp: Math.round(400 * finalLv * empHpMult),
                    atk: 100 * finalLv,
                    spi: 100 * finalLv,
                    def: 40 * finalLv,
                    spd: 20 * finalLv,
                    hit: 10 * finalLv,
                    eva: 10 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 1,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'stone_spirit') {
                return {
                    uid: 'stone_' + Math.random().toString(36).slice(2, 7),
                    type: 'stone_spirit',
                    name: '石灵',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    hp: Math.round(1000 * finalLv * empHpMult), maxHp: Math.round(1000 * finalLv * empHpMult),
                    atk: 10 * finalLv,
                    def: 70 * finalLv,
                    spd: 20 * finalLv,
                    hit: 10 * finalLv,
                    eva: 10 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 1,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'pursuer') {
                return {
                    uid: 'pursuer_' + Math.random().toString(36).slice(2, 7),
                    type: 'pursuer',
                    name: '追击者',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    hp: Math.round(100 * finalLv * empHpMult), maxHp: Math.round(100 * finalLv * empHpMult),
                    atk: 20 * finalLv,
                    def: 0,
                    spd: 10 * finalLv,
                    hit: 8 * finalLv,
                    eva: 2 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 1,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'mass_sword') {
                return {
                    uid: 'msword_' + Math.random().toString(36).slice(2, 7),
                    type: 'mass_sword',
                    name: '量产剑',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    autoAttack: true,
                    hp: Math.round(100 * finalLv * empHpMult), maxHp: Math.round(100 * finalLv * empHpMult),
                    atk: 20 * finalLv,
                    def: 0,
                    spd: 10 * finalLv,
                    hit: 10 * finalLv,
                    eva: 10 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 1,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'detonate_puppet') {
                return {
                    uid: 'dpuppet_' + Math.random().toString(36).slice(2, 7),
                    type: 'detonate_puppet',
                    name: '引爆傀儡',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    autoAttack: true,
                    hp: Math.round(200 * finalLv * empHpMult), maxHp: Math.round(200 * finalLv * empHpMult),
                    atk: 10 * finalLv,
                    def: 0,
                    spd: 15 * finalLv,
                    hit: 10 * finalLv,
                    eva: 5 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 1,
                    defStance: false,
                    reviveTimer: 0
                };
            } else if (type === 'werewolf') {
                return {
                    uid: 'werewolf_' + Math.random().toString(36).slice(2, 7),
                    type: 'werewolf',
                    name: '友方狼人',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    hp: Math.round((150 + g * 150) * empHpMult), maxHp: Math.round((150 + g * 150) * empHpMult),
                    atk: 10 + g * 10,
                    def: 0,
                    spd: 5 * finalLv,
                    hit: 5 * finalLv,
                    eva: 2 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 0,
                    defStance: false,
                    lifestealTurns: 0,
                    lifestealPct: 0,
                    transformed: false,
                    reviveTimer: 0
                };
            } else {
                return {
                    uid: 'wolf_' + Math.random().toString(36).slice(2, 7),
                    type: 'wolf_pack',
                    name: '友方群狼',
                    level: finalLv,
                    skillLv: skLv,
                    skillCooldowns: {},
                    howlStacks: 0,
                    hp: Math.round((50 + g * 50) * empHpMult), maxHp: Math.round((50 + g * 50) * empHpMult),
                    atk: 7 + g * 7,
                    def: 0,
                    spd: 8 + g * 8,
                    hit: 2 * finalLv,
                    eva: 3 * finalLv,
                    speedAcc: 0,
                    actionsLeft: 0,
                    defStance: false,
                    reviveTimer: 0
                };
            }
        }
        
        function isSophonActive(battle) {
            if (!battle) return false;
            const hasTri = getAliveMonsters(battle).some(m => m.id === 'trisolaris_hero');
            if (!hasTri) return false;
            const p = state.run && state.run.player;
            // 【智子】优先级等同【熟练】(level 2)；【万毒】达到【大成】(level 3)或【出神入化】(level 4)可反制【智子】
            if (p && p.learnedSkills && p.learnedSkills.some(s => s.id === 'ten_thousand_poisons')) {
                const profLv = typeof getPublicSkillProfInfo === 'function' ? getPublicSkillProfInfo('ten_thousand_poisons').level : 0;
                if (profLv >= 3) return false;
            }
            return true;
        }

        function applySophonStackClamp(battle) {
            if (battle && Array.isArray(battle.monsters)) {
                getAliveMonsters(battle).forEach(m => {
                    if (m.id === 'trisolaris_hero' && m.trisolarisEra === 'chaotic') {
                        m.bleedStacks = 0; m.poisonStacks = 0; m.miasmaStacks = 0;
                        m.erosionStacks = 0; m.plagueStacks = 0; m.famineStacks = 0;
                        m.heavyWoundTurns = 0; m.silencedActions = 0;
                        if (m.wx) {
                            ['metal', 'wood', 'water', 'fire', 'earth'].forEach(k => {
                                if (m.wx[k]) { m.wx[k].stacks = 0; m.wx[k].breakTurns = 0; m.wx[k].vulnTurns = 0; }
                            });
                        }
                    }
                });
            }
            if (!isSophonActive(battle)) return;
            getAliveMonsters(battle).forEach(m => {
                if ((m.bleedStacks || 0) > 5) m.bleedStacks = 5;
                if ((m.poisonStacks || 0) > 5) m.poisonStacks = 5;
                if ((m.miasmaStacks || 0) > 5) m.miasmaStacks = 5;
                if ((m.erosionStacks || 0) > 5) m.erosionStacks = 5;
                if ((m.plagueStacks || 0) > 5) m.plagueStacks = 5;
                if ((m.famineStacks || 0) > 5) m.famineStacks = 5;
                if (m.wx) {
                    ['metal', 'wood', 'water', 'fire', 'earth'].forEach(k => {
                        if (m.wx[k] && (m.wx[k].stacks || 0) > 5) m.wx[k].stacks = 5;
                    });
                }
            });
            if ((battle.shadowStealthStacks || 0) > 5) battle.shadowStealthStacks = 5;
            if ((battle.holyBlessingStacks || 0) > 5) battle.holyBlessingStacks = 5;
            if ((battle.warIntentStacks || 0) > 5) battle.warIntentStacks = 5;
            if ((battle.swordIntentStacks || 0) > 5) battle.swordIntentStacks = 5;
            if ((battle.demonRealmPeakStacks || 0) > 5) battle.demonRealmPeakStacks = 5;
        }

        function isDebuffCapRemoved(battle) {
            if (isSophonActive(battle)) return false;
            const p = state.run && state.run.player;
            if (p && p.learnedSkills.some(s => s.id === 'ten_thousand_poisons')) return true;
            if (battle && getAliveMonsters(battle).some(m => m.id === 'ten_thousand_poison_toad' || m.id === 'ten_thousand_curses')) return true;
            return false;
        }

        function isInfoCocoonFullyUnlocked() {
            return !!(state.bestiaryStatus && state.bestiaryStatus['info_cocoon_calamity'] === 'killed');
        }

        function getGravityFormFromMass(mass) {
            if (mass >= 50) return 'star';
            if (mass >= 15) return 'planet';
            if (mass >= 5) return 'satellite';
            return 'meteorite';
        }

        function getGravityFormLabel(form) {
            return form === 'star' ? '恒星' : (form === 'planet' ? '行星' : (form === 'satellite' ? '卫星' : '陨石'));
        }

        function syncGravityChaosForm(battle, m, silent = false) {
            if (!m || m.id !== 'gravity_chaos_disaster') return;
            const prev = m.gravityForm;
            const next = getGravityFormFromMass(m.massStacks || 0);
            m.gravityForm = next;
            m.name = `引力缭乱·${getGravityFormLabel(next)}（天灾）`;
            if (!silent && prev && prev !== next) {
                addBattleLog(battle, `🌌 天灾【引力缭乱】质量变化（当前 ${m.massStacks} 层），形态切换为【${getGravityFormLabel(next)}】！`);
            }
        }

        function summonMeteorites(battle, level, count, summoner = null) {
            if (!battle || count <= 0) return 0;
            const maxCap = 60;
            let spawned = 0;
            for (let i = 0; i < count; i++) {
                if (getAliveMonsters(battle).length >= maxCap) break;
                const met = createMonsterInstance('meteorite_elite', Math.max(1, level || 1), 1.0, true);
                battle.monsters.push(met);
                spawned++;
            }
            if (spawned > 0) {
                const aliveNow = getAliveMonsters(battle);
                aliveNow.forEach(gc => {
                    if (gc.id === 'gravity_chaos_disaster' && gc.hp > 0) {
                        if (gc.gravityForm === 'satellite') {
                            addCelestialMass(battle, gc, spawned, 'meteorite_gain');
                        } else {
                            aliveNow.forEach(ally => {
                                if (ally.hp > 0 && ally.id !== 'meteorite_elite') {
                                    addCelestialMass(battle, ally, spawned, 'gravity_stack');
                                }
                            });
                        }
                    }
                });
            }
            return spawned;
        }

        function addPlanetTech(battle, planet, amount) {
            if (!battle || !planet || planet.hp <= 0 || amount <= 0) return;
            if (planet.id === 'gravity_chaos_disaster' && planet.gravityForm === 'planet') {
                addCelestialMass(battle, planet, amount, 'tech_convert');
                return;
            }
            if ((planet.techStacks || 0) === 0 && planet.techBurstTurnsLeft === undefined) {
                planet.techBurstTurnsLeft = 10;
            }
            planet.techStacks = (planet.techStacks || 0) + amount;
            const hasBoundCiv = getAliveMonsters(battle).some(c => c.id === 'civilization_boss' && c.parentPlanetUid === planet.uid);
            if (hasBoundCiv) {
                getAliveMonsters(battle).forEach(tri => {
                    if (tri.id === 'trisolaris_hero' && tri.hp > 0) {
                        tri.techStacks = (tri.techStacks || 0) + amount;
                    }
                });
            }
            if (planet.id === 'planet_boss' && planet.techStacks > 50 && !hasBoundCiv && getAliveMonsters(battle).length < 60) {
                const civ = createMonsterInstance('civilization_boss', planet.level, 1.0, true);
                civ.parentPlanetUid = planet.uid;
                battle.monsters.push(civ);
                const sh = clampSafeCombatVal((planet.techStacks || 1) * (civ.atk || 60) * Math.max(1, planet.massStacks || 1));
                planet.shield = clampSafeCombatVal((planet.shield || 0) + sh);
                addBattleLog(battle, `🏛️ 【行星】科技突破 50 层，触发【文明呼唤】召唤【文明 Lv.${civ.level}】，【母星】为其生成 ${sh} 点护盾！`);
            }
        }

        function addCelestialMass(battle, target, amount, reason = '') {
            if (!battle || !target || target.hp <= 0 || amount === 0) return;
            if (amount > 0 && target.id === 'meteorite_elite') {
                const satAbsorber = getAliveMonsters(battle).find(x => x.id === 'satellite_boss' || (x.id === 'gravity_chaos_disaster' && x.gravityForm === 'satellite'));
                if (satAbsorber && satAbsorber.uid !== target.uid) {
                    const gain = (satAbsorber.id === 'gravity_chaos_disaster' && satAbsorber.gravityForm === 'satellite') ? amount * 2 : amount;
                    addCelestialMass(battle, satAbsorber, gain, 'satellite_absorb');
                    return;
                }
            }
            let delta = amount;
            if (delta > 0 && target.id === 'gravity_chaos_disaster' && target.gravityForm === 'satellite' && reason === 'meteorite_gain') {
                delta *= 2;
            }
            if (delta > 0 && (target.id === 'gravity_star_hero' || (target.id === 'gravity_chaos_disaster' && target.gravityForm === 'star')) && reason !== 'fusion_bonus') {
                delta += 4;
            }
            target.massStacks = Math.max(0, (target.massStacks || 0) + delta);
            if (target.id === 'gravity_chaos_disaster') {
                syncGravityChaosForm(battle, target);
                return;
            }
            if (target.id === 'meteorite_elite' && target.massStacks >= 5) {
                target._evolvedAway = true; target.hp = 0;
                const sat = createMonsterInstance('satellite_boss', target.level, 1.0, true);
                sat.massStacks = target.massStacks;
                battle.monsters.push(sat);
                addBattleLog(battle, `🛰️ 【陨石】质量达到 ${target.massStacks} 层，凝聚演化为【卫星 Lv.${sat.level}】！`);
            } else if (target.id === 'satellite_boss' && target.massStacks >= 15) {
                target._evolvedAway = true; target.hp = 0;
                const pl = createMonsterInstance('planet_boss', target.level, 1.0, true);
                pl.massStacks = target.massStacks;
                battle.monsters.push(pl);
                addBattleLog(battle, `🪐 【卫星】质量达到 ${target.massStacks} 层，凝聚演化为【行星 Lv.${pl.level}】！`);
            } else if (target.id === 'planet_boss' && target.massStacks > 50 && (target.techStacks || 0) <= 20) {
                target._evolvedAway = true; target.hp = 0;
                const st = createMonsterInstance('gravity_star_hero', target.level, 1.0, true);
                st.massStacks = target.massStacks;
                battle.monsters.push(st);
                addBattleLog(battle, `⭐ 【行星】质量超过 50 层，坍缩点燃成为【恒星 Lv.${st.level}】！`);
            } else if (target.id === 'gravity_star_hero' && target.massStacks > 1000) {
                target._evolvedAway = true; target.hp = 0;
                const isBh = Math.random() < 0.10;
                const nextId = isBh ? 'black_hole_disaster' : 'neutron_star_hero';
                const evo = createMonsterInstance(nextId, target.level, 1.0, true);
                battle.monsters.push(evo);
                addBattleLog(battle, `🌌 【恒星】质量超过 1000 层，发生超新星坍缩演化为【${evo.name} Lv.${evo.level}】！`);
            }
            if (target.hp > 0 && target.id === 'meteorite_elite' && target.massStacks < 1) {
                target.hp = 0;
                checkMonsterDeathOrPhase(battle, target);
            } else if (target.hp > 0 && target.id === 'satellite_boss' && target.massStacks < 5) {
                target._evolvedAway = true; target.hp = 0;
                summonMeteorites(battle, target.level, 2, target);
                addBattleLog(battle, `☄️ 【卫星】质量低于 5 层，瓦解分裂为 2 颗【陨石】！`);
            } else if (target.hp > 0 && target.id === 'planet_boss' && target.massStacks < 15) {
                target._evolvedAway = true; target.hp = 0;
                for (let k = 0; k < 2 && getAliveMonsters(battle).length < 60; k++) {
                    battle.monsters.push(createMonsterInstance('satellite_boss', target.level, 1.0, true));
                }
                addBattleLog(battle, `🛰️ 【行星】质量低于 15 层，瓦解分裂为 2 颗【卫星】！`);
            } else if (target.hp > 0 && target.id === 'gravity_star_hero' && target.massStacks < 50) {
                target._evolvedAway = true; target.hp = 0;
                for (let k = 0; k < 2 && getAliveMonsters(battle).length < 60; k++) {
                    battle.monsters.push(createMonsterInstance('planet_boss', target.level, 1.0, true));
                }
                addBattleLog(battle, `🪐 【恒星】质量低于 50 层，分裂退化为 2 颗【行星】！`);
            } else if (target.hp > 0 && target.id === 'neutron_star_hero' && target.massStacks < 1000) {
                target._evolvedAway = true; target.hp = 0;
                if (Math.random() < 0.10) {
                    const bh = createMonsterInstance('black_hole_disaster', target.level, 1.0, true);
                    battle.monsters.push(bh);
                    addBattleLog(battle, `🕳️ 【中子星】质量失稳（<1000），坍缩为天灾【黑洞】！`);
                } else {
                    const pNow = state.run && state.run.player;
                    const boomDmg = clampSafeCombatVal(Math.max(1, target.massStacks) * target.atk);
                    if (pNow && pNow.hp > 0) applyIncomingDamageToPlayer(battle, boomDmg, target, true);
                    getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - boomDmg); });
                    addBattleLog(battle, `💥 【中子星】质量低于 1000 层发生自爆，对敌方全体造成 ${boomDmg} 点毁灭伤害！`);
                }
            }
        }

        function triggerDemonBearEntrance(battle, bearMonster) {
            if (!battle || !bearMonster || bearMonster.demonBearIntroDone) return;
            bearMonster.demonBearIntroDone = true;
            const subLv = Math.max(1, bearMonster.level - 1);
            const cub = createMonsterInstance('bear_cub', subLv, 1.0, true);
            const mate = createMonsterInstance('disturbed_bear', subLv, 1.0, true);
            battle.monsters.push(cub, mate);
            const shieldVal = Math.max(1, Math.round(bearMonster.maxHp * 0.20));
            getAliveMonsters(battle).forEach(m => {
                m.shield = (m.shield || 0) + shieldVal;
            });
            recalcMonstersDynamicStats(battle);
            addBattleLog(battle, `🐻 【${bearMonster.name}】发动入场技【复活吧，我的爱人】：召唤【幼熊 Lv.${subLv}】与【被打扰的熊 Lv.${subLv}】，并为敌方全体施加 ${shieldVal} 点护盾！`);
        }

        function initCombatState(monsters, isTutorialFloor2 = false, forcePlayerFirst = false) {
            const run = state.run;
            const p = run.player;
            const d = computePlayerDerived(p);

            if (isPrecisionPlayer(p)) {
                p.mp = p.classId === 'destiny_master' ? 10 : 0;
            }
            const stealthSk = p.learnedSkills.find(s => s.id === 'stealth');
            const swordHeartSk = p.learnedSkills.find(s => s.id === 'sword_heart');

            const initialSummons = [];
            if (hasPlayerClassPassive(p, 'priest')) {
                initialSummons.push(createFriendlySummon('paladin', p.level, d.spd));
            }

            run.battle = {
                round: 1,
                isTutorialFloor2,
                forcePlayerFirst,
                monsters: monsters,
                selectedTargetIdx: 0,
                escapedUsed: false,
                playerSpeedAcc: 0,
                playerActionsLeft: 0,
                playerDefStance: false,
                playerThornsTurns: 0,
                playerThornsStance: false,
                playerThornsLevel: 1,
                playerHolyHealTurns: 0,
                playerHolyHealVal: 0,
                playerBleedStacks: 0,
                playerBleedDmg: 0,
                playerPoisonStacks: 0,
                playerPoisonTurns: 0,
                playerMiasmaStacks: 0,
                playerMiasmaDmg: 0,
                playerSpdDebuffPct: 0,
                playerStrBuff: 0,
                manaShieldVal: 0,
                manaShieldDef: 0,
                bloodShield: 0,
                bloodShieldTurns: 0,
                swordHeartPendingShield: 0,
                berserkCumHpLost: 0,
                phantomThreatStacks: 0,
                phantomMirageCharges: hasPlayerClassPassive(p, 'phantom_shadow') ? 1 : 0,
                despairShieldTurns: 0,
                despairShieldDefAdd: 0,
                despairShieldHealPct: 0,
                courtingDeathTurns: 0,
                courtingDeathDefAdd: 0,
                courtingDeathExtraPct: 0.80,
                stressStacks: (() => { const s = p.learnedSkills.find(x => x.id === 'stress_response'); return s ? Math.floor(s.level / 3) : 0; })(),
                stressTurns: (() => { const s = p.learnedSkills.find(x => x.id === 'stress_response'); return (s && s.level >= 3) ? 2 : 0; })(),
                stressMult: (() => { const s = p.learnedSkills.find(x => x.id === 'stress_response'); return s ? (1.5 + Math.floor(s.level / 5)) : 1.5; })(),
                synergyStacks: (() => { const s = p.learnedSkills.find(x => x.id === 'synergy_strike'); return s ? Math.floor(s.level / 3) : 0; })(),
                synergyTurns: (() => { const s = p.learnedSkills.find(x => x.id === 'synergy_strike'); return (s && s.level >= 3) ? 2 : 0; })(),
                synergyMult: (() => { const s = p.learnedSkills.find(x => x.id === 'synergy_strike'); return s ? (1.5 + Math.floor(s.level / 5)) : 1.5; })(),
                rapidBurstStacks: (() => { const s = p.learnedSkills.find(x => x.id === 'rapid_burst'); return s ? Math.floor(s.level / 3) : 0; })(),
                rapidBurstTurns: (() => { const s = p.learnedSkills.find(x => x.id === 'rapid_burst'); return (s && s.level >= 3) ? 2 : 0; })(),
                rapidBurstMult: (() => { const s = p.learnedSkills.find(x => x.id === 'rapid_burst'); return s ? (1.0 + Math.floor(s.level / 5)) : 1.0; })(),
                swordAweUsedThisRound: false,
                enemySkipNextTurn: false,
                slowHealAllyStacks: 0,
                slowHealAllyTurns: 0,
                slowHealAllyMult: 0.2,
                slowHealAllyMax: 3,
                holyRainAllyStacks: 0,
                holyRainAllyTurns: 0,
                holyRainAllyMult: 0.2,
                holyRainAllyMax: 3,
                quickReloadHitPenalty: 0,
                quickReloadBuffTurns: 0,
                quickReloadPrecPerTurn: 3,
                enemyManaMarkStacks: 0,
                enemyManaFlushStacks: 0,
                playerShield: 0,
                playerShieldDef: 0,
                piercingTurns: 0,
                piercingLv: 1,
                roundAttackCount: 0,
                arrowRainTurns: 0,
                arrowRainLv: 1,
                bloodthirstTurns: 0,
                bloodthirstPct: 0,
                frenzyTurns: 0,
                frenzyAtkPct: 0,
                frenzyLifestealPct: 0,
                tauntDefTurns: 0,
                tauntDefPct: 0,
                empowerTurns: 0,
                empowerStacks: 0,
                empowerPct: 0,
                stealthTurns: (hasPlayerClassPassive(p, 'assassin') || stealthSk) ? 1 : 0,
                stealthLv: stealthSk ? stealthSk.level : 1,
                eternalAnchorRevives: hasPlayerClassPassive(p, 'eternal_anchor') ? (p.isAwakened ? 5 : 2) : 0,
                eternalAnchorInvincTurns: 0,
                eternalAnchorNextBonusActs: 0,
                brightFutureTurns: 0,
                brightFutureLv: 1,
                brightFutureHealPct: 30,
                dualSlayerNextBonusActs: 0,
                dualSlayerBreakExtraAtk: false,
                _dualSlayerConsumedStacks: 0,
                _lastPlayerSkillDmg: 0,
                shadowDevourTurns: 0,
                fantasyArchgodNextBonusActs: 0,
                dharmaBodyTurns: 0,
                dharmaBodyLv: 1,
                demonRealmActive: false,
                demonRealmPeakStacks: 0,
                qiShield: 0,
                qiShieldTurns: 0,
                pureSwordStacks: 0,
                pureSwordTurns: 0,
                pureSwordLv: 1,
                pureDaoTurns: 0,
                selfActionPenaltyNextRound: 0,
                skipNextTurn: false,
                skillfulForceCharges: 0,
                swordMarkStacks: 0,
                swordHeartBonusActions: (hasPlayerClassPassive(p, 'swordsman') || swordHeartSk) ? (swordHeartSk ? swordHeartSk.level : 1) : 0,
                swordHeartUsedThisRound: false,
                magicEnvStacks: 0,
                usedAtkSkillThisTurn: false,
                _prevTurnUsedAtkSkill: false,
                _prevRoundAttackCount: 0,
                shadowStealthStacks: 0,
                rapidFireStacks: 0,
                immortalCultTurns: 0,
                immortalCultLv: 1,
                palmQiTurns: 0,
                palmQiLv: 1,
                holdShieldTurns: 0,
                holdShieldLv: 1,
                meditationTurns: 0,
                meditationLv: 1,
                finishingBlowTurns: 0,
                finishingBlowLv: 1,
                occasionalMissCharges: 0,
                occasionalMissLv: 1,
                quickReloadTurns: 0,
                quickReloadHitRedPct: 0,
                pursuitLinkTurns: 0,
                pursuitLinkLv: 1,
                battleFervorTurns: 0,
                battleFervorLv: 1,
                battleFervorPursuitCount: 0,
                battleFervorHpSpentPct: 0,
                battleFervorNextBonusActs: 0,
                warGodTurns: (() => { const w = p.learnedSkills.find(x => x.id === 'war_god'); return (p.isAwakened && w) ? (1 + Math.floor(w.level / 10)) : 0; })(),
                warGodLv: (() => { const w = p.learnedSkills.find(x => x.id === 'war_god'); return w ? w.level : 1; })(),
                arrowGodTurns: (() => { const a = p.learnedSkills.find(x => x.id === 'arrow_god'); return (p.isAwakened && a) ? 1 : 0; })(),
                arrowGodLv: (() => { const a = p.learnedSkills.find(x => x.id === 'arrow_god'); return a ? a.level : 1; })(),
                arrowGodHitCount: 0,
                arrowGodNextBonusActs: 0,
                arrowSunMoonNextBonusActs: 0,
                warGodDemonNextBonusActs: 0,
                warGodDemonFirstActs: 0,
                pursuitDmgRedPct: 0,
                pursuitShieldTurns: 0,
                turnPursuitCount: 0,
                knightHpSpentPct: 0,
                phantomNextAttackBoost: false,
                phantomSkillBoostActive: false,
                playerBloodPoisonTurns: 0,
                playerGuidedStacks: 0,
                playerGuidedAtk: 0,
                playerHighTempStacks: 0,
                playerHighTempSpi: 0,
                playerHypoStacks: 0,
                playerHypoSpi: 0,
                playerHypoPenActs: 0,
                playerImbalanceStacks: 0,
                starAllDeadTriggered: false,
                kingWeakenPct: 0,
                superArmorTurns: p.learnedSkills.some(s => s.id === 'super_armor') ? 1 : 0,
                condenseTurns: 0,
                condenseLv: 1,
                swiftMotionTurns: 0,
                swiftMotionLv: 1,
                battleSenseTurns: 0,
                battleSenseEvaPct: 0,
                battleSenseNextBonusActs: 0,
                slipperyPenaltyNextActs: 0,
                holyDmgBonus: 0,
                allyChainLinked: false,
                playerThornsDefBonus: 0,
                playerThornsStanceTurns: 0,
                summons: initialSummons,
                activeActorUid: 'player',
                logs: []
            };

            // 【格挡】15级开局自动施加1次护盾
            const blkSk = p.learnedSkills.find(s => s.id === 'block_shield');
            if (blkSk && blkSk.level >= 15) {
                const maxAttr = Math.max(p.str || 0, p.vit || 0, p.agi || 0, p.int || 0, p.wis || 0);
                const autoSh = Math.max(10, Math.round(maxAttr * 5 * blkSk.level * getHolyAngelBuffMult(p)));
                run.battle.playerShield = clampSafeCombatVal((run.battle.playerShield || 0) + autoSh);
                addBattleLog(run.battle, `🛡️ 【格挡 Lv.${blkSk.level}】开局自动触发：获得 ${autoSh} 点护盾！`);
            }
            const initSnapshot = [...getAliveMonsters(run.battle)];
            initSnapshot.forEach(m => {
                if (m.id === 'plate_tectonics_disaster') {
                    const forms = ['quake', 'volcano', 'tsunami'];
                    const formNames = { quake: '地震', volcano: '火山爆发', tsunami: '海啸' };
                    m.plateForm = forms[Math.floor(Math.random() * 3)];
                    m.plateRevivesLeft = 2;
                    m.name = `板块运动·${formNames[m.plateForm]}（天灾）`;
                    addBattleLog(run.battle, `🌍 天灾【板块运动】触发【多灾多难】：进场化为【${formNames[m.plateForm]}】形态（剩余复活 2 次）！`);
                }
                if (m.id === 'returning_demon_bear') {
                    triggerDemonBearEntrance(run.battle, m);
                } else if (m.id === 'fallen_soul' && !m.isFallenClone && !m.isFallenComplete) {
                    const idx = run.battle.monsters.indexOf(m);
                    if (idx >= 0) run.battle.monsters.splice(idx, 1);
                    for (let k = 1; k <= 2; k++) {
                        const cl = createMonsterInstance('fallen_soul', m.level, m.extraScale || 1.0, true);
                        cl.name = `堕落灵魂·分体${k}（英雄）`;
                        cl.isFallenClone = true;
                        cl.fullLevel = m.level;
                        cl.fullScale = m.extraScale || 1.0;
                        cl.maxHp = Math.max(1, Math.round(cl.maxHp * 0.60));
                        cl.hp = cl.maxHp;
                        cl.maxMp = Math.max(1, Math.round(cl.maxMp * 0.60));
                        cl.mp = cl.maxMp;
                        cl.baseAtk = Math.max(1, Math.round(cl.baseAtk * 0.60));
                        cl.baseDef = Math.round(cl.baseDef * 0.60);
                        cl.baseSpd = Math.max(1, Math.round(cl.baseSpd * 0.60));
                        cl.spi = Math.max(1, Math.round(cl.spi * 0.60));
                        run.battle.monsters.push(cl);
                    }
                    addBattleLog(run.battle, `👻 【堕落灵魂】触发被动【堕落】：开局分裂为 2 个 60% 属性的分体（全灭后才会现出完全体）！`);
                }
            });

            recalcMonstersDynamicStats(run.battle);
            // Round 2 开局被动：【瘟疫】入场对所有人施加3层瘟疫；【富人】入场施加饥荒
            const tempBoss = run.battle.monsters.find(m => m.id === 'temp_imbalance_disaster' && m.hp > 0);
            if (tempBoss) {
                for (let k = 0; k < 10; k++) {
                    run.battle.monsters.push(createMonsterInstance('star_hero', tempBoss.level, 1.0, true));
                }
                run.battle.playerHighTempStacks = (run.battle.playerHighTempStacks || 0) + 10;
                run.battle.playerHighTempSpi = Math.max(run.battle.playerHighTempSpi || 0, tempBoss.spi || 300);
                addBattleLog(run.battle, `☀️ 天灾【温度失衡】触发【十日凌天】：召唤 10 颗【太阳】并对你施加 10 层【高温】！`);
            }
            const infoBoss = run.battle.monsters.find(m => m.id === 'info_cocoon_calamity' && m.hp > 0);
            if (infoBoss) {
                run.battle.infoCocoonActive = true;
                run.battle.infoCocoonDebuff = true;
                run.battle.infoCocoonHiddenDmg = 0;
                run.battle.infoCocoonCorpseCount = 0;
                const skIds = (p.learnedSkills || []).map(s => s.id);
                for (let si = skIds.length - 1; si > 0; si--) {
                    const sj = Math.floor(Math.random() * (si + 1));
                    [skIds[si], skIds[sj]] = [skIds[sj], skIds[si]];
                }
                run.battle.infoCocoonShuffledOrder = skIds;
                for (let vk = 0; vk < 10; vk++) {
                    run.battle.monsters.push(createMonsterInstance('virtual_person', infoBoss.level, 1.0, true));
                }
            }
            const gravBoss = run.battle.monsters.find(m => m.id === 'gravity_chaos_disaster' && m.hp > 0);
            if (gravBoss) {
                gravBoss.massStacks = 1 + Math.floor(Math.random() * 50);
                syncGravityChaosForm(run.battle, gravBoss, true);
                addBattleLog(run.battle, `🌌 天灾【引力缭乱】触发【质量悖论】：开局获得 ${gravBoss.massStacks} 层【质量】，化为【${getGravityFormLabel(gravBoss.gravityForm)}】形态！`);
            }
            run.battle.monsters.forEach(tm => {
                if (tm.id === 'trisolaris_hero' && tm.hp > 0) {
                    tm.techStacks = 50;
                    tm.trisolarisEra = 'stable';
                    tm.trisolarisEraTurns = 5;
                    tm.shield = clampSafeCombatVal(50 * tm.atk);
                    addBattleLog(run.battle, `🛸 【三体文明】触发【高级文明】【恒纪元】：开局获得 50 层【科技】与 ${tm.shield} 点护盾！`);
                }
            });
            const hasPlagueBoss = run.battle.monsters.some(m => m.id === 'plague_calamity' && m.hp > 0);
            if (hasPlagueBoss) {
                run.battle.playerPlagueStacks = (run.battle.playerPlagueStacks || 0) + 3;
                run.battle.monsters.forEach(m => {
                    if (m.id !== 'plague_kin') m.plagueStacks = (m.plagueStacks || 0) + 3;
                });
                addBattleLog(run.battle, `☣️ 人祸【瘟疫】入场生效：全场所有生物被施加 3 层【瘟疫】！`);
            }
            run.battle.monsters.forEach(m => {
                if (m.id === 'rich_man' && m.hp > 0) {
                    const skLv = getMonsterSkillLevel(m);
                    const addF = 1 + Math.floor(skLv / 3);
                    run.battle.playerFamineStacks = (run.battle.playerFamineStacks || 0) + addF;
                    run.battle.monsters.forEach(om => {
                        if (om.id !== 'rich_man') om.famineStacks = (om.famineStacks || 0) + addF;
                    });
                    addBattleLog(run.battle, `💰 【${m.name}】触发【人上人】：全场叠加 ${addF} 层【饥荒】！`);
                }
            });

            const refMonster = getAliveMonsters(run.battle)[0];
            const enemySpd = refMonster ? refMonster.spd : 10;
            addBattleLog(run.battle, `⚔️ 遭遇战斗！我方速度 ${d.spd} vs 敌方参照速度 ${enemySpd}。`);
            if (initialSummons.length > 0) {
                addBattleLog(run.battle, `🛡️ 被动触发：召唤伙伴【圣骑士 Lv.${initialSummons[0].level}】（可在右下角点击操控行动）！`);
            }
            if (run.battle.stealthTurns > 0) {
                addBattleLog(run.battle, `🌑 刺客【强隐】触发：开局自动进入隐身状态！`);
            }
            if (hasPlayerClassPassive(p, 'eternal_anchor') && p.isAwakened) {
                const bfSk = p.learnedSkills.find(s => s.id === 'bright_future');
                const bfLv = bfSk ? bfSk.level : 1;
                run.battle.brightFutureTurns = 3 + Math.floor((bfLv - 1) / 3);
                run.battle.brightFutureHealPct = 30 + Math.floor((bfLv - 1) / 5) * 5;
                addBattleLog(run.battle, `⚓ 觉醒【永恒锚点】：开局自动叠加 1 层【未来可期】（${run.battle.brightFutureTurns}回合，每回回血 ${run.battle.brightFutureHealPct}%）！`);
            }
            const sdSkInit = p.learnedSkills.find(s => s.id === 'shadow_devour_buff');
            if (sdSkInit && sdSkInit.level >= 10) {
                run.battle.shadowDevourTurns = 3 + (sdSkInit.level - 1);
                addBattleLog(run.battle, `🌑 【噬影 Lv.${sdSkInit.level}】10级特效：开局自动获得 1 层【噬影】（持续 ${run.battle.shadowDevourTurns} 回合）！`);
            }
            if (hasPlayerClassPassive(p, 'fantasy_archgod') && p.isAwakened) {
                const dbSk = p.learnedSkills.find(s => s.id === 'dharma_body');
                const dbLv = dbSk ? dbSk.level : 1;
                run.battle.dharmaBodyTurns = 2 + Math.floor((dbLv - 1) / 15);
                run.battle.dharmaBodyLv = dbLv;
                addBattleLog(run.battle, `✨ 觉醒【幻想法神】：开局自动进入【法神姿态】（持续 ${run.battle.dharmaBodyTurns} 回合）！`);
            }
            if (p.classId === 'pure_sword_dao' && p.isAwakened) {
                const psSk = p.learnedSkills.find(s => s.id === 'pure_sword');
                if (psSk && !psSk._awakenInitBoosted) {
                    psSk.level += 10;
                    psSk._awakenInitBoosted = true;
                }
            }
            if (run.battle.superArmorTurns > 0) {
                addBattleLog(run.battle, `🛡️ 稀有技能【霸体】开局自动触发 1 回合（免疫 Debuff 且受伤 -30%）！`);
            }
            const msSk = p.learnedSkills.find(s => s.id === 'mind_sync');
            if (msSk && initialSummons.length > 0) {
                const msMult = (isSkillExclusiveActive(p, 'mind_sync', 'mage') ? (1 + (msSk.level - 1) * 0.5) : 1.0) * getPublicSkillProfInfo('mind_sync').mult;
                const msAdd = Math.round(d.spi * msMult);
                initialSummons.forEach(s => {
                    s.maxHp += msAdd * 10; s.hp += msAdd * 10;
                    s.atk += msAdd; s.def += msAdd; s.spd += msAdd; s.hit += msAdd; s.eva += msAdd;
                });
                addPublicSkillProficiency('mind_sync', 1);
                addBattleLog(run.battle, `🧠 被动【精神同步】生效：友方召唤物全属性 +${msAdd}（生命 +${msAdd * 10}）！`);
            }
            triggerBossIntroBanner(monsters);
            startNewBattleRound();
        }
        function getActivePaladin(battle) {
            if (!battle || !battle.summons) return null;
            return battle.summons.find(s => s.type === 'paladin') || null;
        }

        function isPlayerTrulyDefeated(battle) {
            const p = state.run && state.run.player;
            if (!p || p.hp > 0) return false;
            const pal = getActivePaladin(battle);
            return !(pal && pal.hp > 0);
        }

        function getAliveSummons(battle) {
            if (!battle || !battle.summons) return [];
            return battle.summons.filter(s => s.hp > 0);
        }

        function getTotalFriendlyActionsLeft(battle) {
            if (!battle) return 0;
            const sumActs = getAliveSummons(battle).reduce((acc, s) => acc + (s.actionsLeft || 0), 0);
            return (battle.playerActionsLeft || 0) + sumActs;
        }

        function autoSelectNextAvailableActor(battle) {
            if (!battle) return;
            if (battle.activeActorUid === 'player' && battle.playerActionsLeft > 0) return;
            const curSum = getAliveSummons(battle).find(s => s.uid === battle.activeActorUid);
            if (curSum && curSum.actionsLeft > 0) return;

            if (battle.playerActionsLeft > 0) {
                battle.activeActorUid = 'player';
                return;
            }
            const nextSum = getAliveSummons(battle).find(s => s.actionsLeft > 0 && !s.autoAttack);
            if (nextSum) {
                battle.activeActorUid = nextSum.uid;
            } else {
                battle.activeActorUid = 'player';
            }
        }

        let _battleLogModalCache = [];
        let _battleLogModalReverse = true;

        function renderBattleLogModalContent() {
            const body = document.getElementById('battle-log-modal-body');
            const orderBtn = document.getElementById('btn-toggle-log-order');
            if (!body) return;
            if (orderBtn) orderBtn.textContent = _battleLogModalReverse ? '⇅ 最新在上' : '⇅ 从头正序';
            const list = _battleLogModalReverse ? [..._battleLogModalCache].reverse() : [..._battleLogModalCache];
            if (list.length === 0) {
                body.innerHTML = '<div class="p-6 text-center text-xs text-slate-500">暂无战报记录</div>';
                return;
            }
            body.innerHTML = list.map((line, i) => {
                const stepNo = _battleLogModalReverse ? (list.length - i) : (i + 1);
                let lineCls = 'bg-slate-900/90 border-slate-800 text-slate-200';
                if (/反伤|反击|暴击|斩杀|爆发|引爆|五连击|魂力|咒力/.test(line)) {
                    lineCls = 'bg-amber-950/35 border-amber-500/40 text-amber-200';
                } else if (/倒下|阵亡|击败|复活|二阶段|三阶段/.test(line)) {
                    lineCls = 'bg-rose-950/40 border-rose-500/40 text-rose-200';
                } else if (/回复|护盾|治疗|圣愈|强化|闪避|霸体/.test(line)) {
                    lineCls = 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200';
                }
                return `<div class="p-2.5 rounded-xl border text-xs leading-relaxed ${lineCls}"><span class="text-[10px] text-slate-500 font-mono mr-1.5">#${stepNo}</span>${line}</div>`;
            }).join('');
        }

        function openBattleLogModal(logsArr, titleText = '📜 完整战斗战报') {
            _battleLogModalCache = Array.isArray(logsArr) ? [...logsArr] : [];
            const modal = document.getElementById('battle-log-modal');
            const titleEl = document.getElementById('battle-log-modal-title');
            const subEl = document.getElementById('battle-log-modal-sub');
            if (titleEl) titleEl.textContent = titleText;
            if (subEl) subEl.textContent = `共 ${_battleLogModalCache.length} 条记录 · 点击右上角可切换正序 / 倒序`;
            renderBattleLogModalContent();
            if (modal) modal.classList.remove('hidden');
            const closeBtn = document.getElementById('btn-close-battle-log-modal');
            if (closeBtn) closeBtn.onclick = () => { playClickSfx(); modal.classList.add('hidden'); };
            const ordBtn = document.getElementById('btn-toggle-log-order');
            if (ordBtn) ordBtn.onclick = () => { playClickSfx(); _battleLogModalReverse = !_battleLogModalReverse; renderBattleLogModalContent(); };
        }

        function addBattleLog(battle, text) {
            if (battle && battle.infoCocoonActive) return;
            battle.logs.push(text);
            if (battle.logs.length > 150) battle.logs.shift();
        }

        function getAliveMonsters(battle) {
            return battle.monsters.filter(m => m.hp > 0 && !m.escaped);
        }

        function hasPendingVampireRevive(battle) {
            if (!battle || !Array.isArray(battle.monsters)) return false;
            return battle.monsters.some(m =>
                (m.id === 'vampire_boss' || m.id === 'blood_clan_hero') &&
                m.hp <= 0 && !m.escaped &&
                m.isVampireWaitingRevive &&
                (m.vampireReviveTimer || 0) > 0 &&
                (m.secondHpBar || 0) > 0
            );
        }

        function isWolfClanMonster(m) {
            return ['lone_wolf', 'wolf_pack', 'werewolf_elite', 'wolf_king', 'mutant_wolf_king'].includes(m.id);
        }

        // 动态重算怪物被动（含幼熊妈妈、狈军师、盗墓贼金钱暴击、寨主金钱力量、骷髅王力量加强、狼人化狼）
        // =====================================================================
        // 【位置 5 替换说明】
        // 1. 搜索关键词：function recalcMonstersDynamicStats(battle) { （约第 1935 行）
        // 2. 选中范围：从 function recalcMonstersDynamicStats(battle) { 开始，一直往下选中到 function advanceBattleRound() { 正上方的 } 为止（约第 1935～2750 行）
        // 3. 整段替换为以下代码（含异能者、规律操控家、50%属性五大英雄、1%排斥异己、2%魂力爆发、重击斩杀修复）：
        // =====================================================================
        function recalcMonstersDynamicStats(battle) {
            const p = state.run.player;
            const alive = getAliveMonsters(battle);

            // 检查场上的【盗神】是否已完成开局偷走玩家所有铜币
            alive.forEach(m => {
                if (m.id === 'thief_god' && !m.stoleAllCoinsDone) {
                    m.stoleAllCoinsDone = true;
                    const take = p.coins;
                    p.coins = 0;
                    m.stolenCoins = (m.stolenCoins || 0) + take;
                    if (take > 0) {
                        addBattleLog(battle, `💰 【${m.name}】触发被动【手快全要】，开局偷走了你所有的 ${take} 铜币（击败后归还）！`);
                    }
                }
            });
            // 末地怪物被动【终末】：开局随机削弱玩家 20% 任意一项主属性（如果有多个怪物同时拥有该被动，只会生效一次）
            const endMonster = alive.find(m => m.id === 'end_wanderer' || m.id === 'end_soundwave' || m.id === 'end_demise');
            if (endMonster && !battle.endPassiveTriggered) {
                battle.endPassiveTriggered = true;
                if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                    addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】生效，免疫了【${endMonster.name}】的被动【终末】削弱！`);
                } else {
                const dimKeys = [
                    { k: 'str', label: '力量' },
                    { k: 'vit', label: '体质' },
                    { k: 'agi', label: '敏捷' },
                    { k: 'int', label: '智力' },
                    { k: 'wis', label: '智慧' }
                ];
                const pick = dimKeys[Math.floor(Math.random() * dimKeys.length)];
                if (!battle.playerDimPenalty) battle.playerDimPenalty = {};
                battle.playerDimPenalty[pick.k] = Math.min(80, (battle.playerDimPenalty[pick.k] || 0) + 20);
                const newD = computePlayerDerived(p);
                p.hp = Math.min(p.hp, newD.maxHp);
                p.mp = Math.min(p.mp, newD.maxMp);
                addBattleLog(battle, `🌑 【${endMonster.name}】触发被动【终末】：开局削弱了你 20% 的【${pick.label}】主属性（全场仅生效一次）！`);
                }
            }
            const wolfCount = alive.filter(m => isWolfClanMonster(m) || m.id === 'wolf_god').length;
            const cubBonusAtk = alive
                .filter(m => m.id === 'bear_cub')
                .reduce((sum, cub) => {
                    const cubSkLv = 1 + Math.floor((cub.level - 1) / 5);
                    return sum + 10 * cubSkLv;
                }, 0);
            const beiBonusAtk = alive
                .filter(m => m.id === 'bei_advisor')
                .reduce((sum, bei) => sum + bei.level * 3, 0);
            const wolfGodBonus = alive
                .filter(m => m.id === 'wolf_god')
                .reduce((sum, wg) => sum + Math.round(wg.spi * 0.1), 0);
            const thiefGodBonusAtk = alive
                .filter(m => m.id === 'thief_god')
                .reduce((sum, tg) => sum + Math.round((tg.stolenCoins || 0) * 0.05), 0);

            const hasBanditChief = alive.some(m => m.id === 'bandit_chief');
            const totalPassiveStacksOnField = alive.reduce((sum, m) => sum + (m.stolenCoins || 0) + (m.moneyStacks || 0) + (m.brutalStacks || 0) + (m.strBuffStacks || 0), 0);

            alive.forEach(m => {
                let atkMult = 1.0;
                let defMult = 1.0;
                let spdMult = 1.0;
                let flatAtk = 0;
                let flatSpd = 0;

                if (m.id === 'bandit_normal' && m.stolenCoins > 0) {
                    flatAtk -= m.stolenCoins;
                }
                if (m.id === 'robber_elite') {
                    if (m.hp >= m.maxHp) atkMult += 0.5;
                    if (m.stolenCoins > 0) flatAtk += Math.round(m.stolenCoins * 0.5);
                }
                if (m.id === 'disturbed_bear' || m.id === 'returning_demon_bear') {
                    if (m.id === 'disturbed_bear' && battle.round <= 3) atkMult += 0.5;
                    if (m.bearAngryTurns > 0) defMult += 0.5;
                    flatAtk += cubBonusAtk;
                }
                if (m.id === 'visiting_demon_king') {
                    if (m.demonKingBiequTurns > 0) defMult += (m.demonKingDefPct || 50) / 100;
                    if (m.demonKingAtkPct > 0) atkMult += m.demonKingAtkPct / 100;
                }
                if (m.id === 'wolf_pack') {
                    flatAtk += wolfCount * 10;
                    flatSpd += wolfCount * 10;
                }
                if (isWolfClanMonster(m) || m.id === 'wolf_god') {
                    if (beiBonusAtk > 0) flatAtk += beiBonusAtk;
                    if (wolfGodBonus > 0) {
                        flatAtk += wolfGodBonus;
                        flatSpd += wolfGodBonus;
                    }
                }
                if (m.timeAttackPct > 0) atkMult += m.timeAttackPct / 100;
                if (m.timeTraceStacks > 0) atkMult += m.timeTraceStacks * (0.50 + Math.floor((getMonsterSkillLevel(m) - 1) / 5) * 0.50);
                if (m.famineAtkBonus > 0) flatAtk += m.famineAtkBonus;
                if (m.id === 'rookie_doom' && m.brutalStacks > 0) {
                    atkMult += m.brutalStacks * 0.1;
                }
                if (m.id === 'tomb_raider' && m.moneyStacks > 0) {
                    flatAtk += Math.floor(m.moneyStacks / 20);
                    m.critRateBonus = m.moneyStacks > 1000 ? 50 : 0;
                }
                if (m.id === 'thief_god' && m.stolenCoins > 0) {
                    flatAtk += Math.round(m.stolenCoins * 0.10);
                }
                if (thiefGodBonusAtk > 0) {
                    flatAtk += thiefGodBonusAtk;
                }
                if (hasBanditChief) {
                    flatAtk += totalPassiveStacksOnField;
                }
                if (m.strBuffStacks > 0) {
                    flatAtk += m.strBuffStacks * (m.dimWeight || 10);
                }
                if (m.werewolfTransformed) {
                    atkMult += 0.5;
                    defMult += 0.5;
                    spdMult += 0.5;
                }
                if (m.boneDomainStacks > 0) {
                    const domMult = 0.20 * m.boneDomainStacks;
                    atkMult += domMult;
                    defMult += domMult;
                    spdMult += domMult;
                }
                // 骷髅王被动【寡人】：场上只剩自己 1 个怪物时，全属性 +100%，每级 +20%
                if (m.id === 'skeleton_king' && alive.length === 1) {
                    const kSkLv = getMonsterSkillLevel(m);
                    const lonelyAdd = 1.0 + (kSkLv - 1) * 0.20;
                    atkMult += lonelyAdd;
                    defMult += lonelyAdd;
                    spdMult += lonelyAdd;
                }
                // 未来挑战被动【三阶段】：全属性 +100%
                if (m.phase3Mult) {
                    atkMult += 1.0;
                    defMult += 1.0;
                    spdMult += 1.0;
                }
                // 牧师专属【魔力侵蚀】：每层减少敌方 5% 速度
                if (m.erosionStacks > 0 && m.erosionSpdDebuff) {
                    spdMult = Math.max(0.1, spdMult - m.erosionStacks * 0.05);
                }
                // 五行【水行】：每层减少敌方 10% 速度
                if (m.wx && m.wx.water && m.wx.water.stacks > 0) {
                    const waterPct = m.wx.water.double ? 0.20 : 0.10;
                    spdMult = Math.max(0.1, spdMult - m.wx.water.stacks * waterPct);
                }
                // 五行【土行】：每层减少敌方 10% 防御（满层触发时直接 -100% 防御）
                if (m.wx && m.wx.earth) {
                    if (m.wx.earth.breakTurns > 0) {
                        defMult = 0;
                    } else if (m.wx.earth.stacks > 0) {
                        const earthPct = m.wx.earth.double ? 0.20 : 0.10;
                        defMult = Math.max(0, defMult - m.wx.earth.stacks * earthPct);
                    }
                }

                const endDemisePassiveSpi = alive
                    .filter(x => x.id === 'end_demise')
                    .reduce((mx, x) => {
                        if (x._origBaseSpi === undefined) x._origBaseSpi = x.baseSpi || x.spi || 0;
                        return Math.max(mx, x._origBaseSpi);
                    }, 0);
                const passiveSync = (m.id !== 'end_demise' && endDemisePassiveSpi > 0) ? endDemisePassiveSpi : 0;
                const prevPassiveHp = m._endDemisePassiveHp || 0;
                const targetPassiveHp = passiveSync * 10;
                if (targetPassiveHp !== prevPassiveHp) {
                    const delta = targetPassiveHp - prevPassiveHp;
                    m.maxHp = Math.max(1, m.maxHp + delta);
                    if (delta > 0) m.hp = Math.min(m.maxHp, m.hp + delta);
                    else m.hp = Math.min(m.maxHp, m.hp);
                    if (m.maxMp > 0) {
                        m.maxMp = Math.max(0, m.maxMp + delta);
                        if (delta > 0) m.mp = Math.min(m.maxMp, m.mp + delta);
                        else m.mp = Math.min(m.maxMp, m.mp);
                    }
                    m._endDemisePassiveHp = targetPassiveHp;
                }
                const syncBonus = (m.enemyMindSyncBonus || 0) + passiveSync;
                const devourAtk = m.devouredAtk || 0;
                const devourSpd = m.devouredSpd || 0;
                const devourDef = m.devouredDef || 0;
                m.atk = Math.max(1, Math.round(m.baseAtk * atkMult + flatAtk + syncBonus + devourAtk));
                m.def = Math.max(0, Math.round(m.baseDef * defMult + syncBonus + devourDef));
                m.spd = Math.max(1, Math.round((m.baseSpd + flatSpd + syncBonus + devourSpd) * spdMult));
                if (passiveSync > 0) {
                    if (m._origBaseSpi === undefined) m._origBaseSpi = m.baseSpi || m.spi || 0;
                    m.spi = Math.max(0, Math.round(m._origBaseSpi + passiveSync));
                }
                if (m._origBaseHit === undefined) m._origBaseHit = m.hit || 0;
                if (m._origBaseEva === undefined) m._origBaseEva = m.eva || 0;
                if (m._origBaseSpi === undefined) m._origBaseSpi = m.baseSpi || m.spi || 0;
                if (battle.demonRealmActive && (battle.demonRealmPeakStacks || 0) > 0) {
                    const drMult = Math.max(0.10, 1 - battle.demonRealmPeakStacks * 0.01);
                    m.atk = Math.max(1, Math.round(m.atk * drMult));
                    m.def = Math.max(0, Math.round(m.def * drMult));
                    m.spd = Math.max(1, Math.round(m.spd * drMult));
                    m.spi = Math.max(0, Math.round((m._origBaseSpi + passiveSync) * drMult));
                    m.hit = Math.max(0, Math.round(m._origBaseHit * drMult));
                    m.eva = Math.max(0, Math.round(m._origBaseEva * drMult));
                } else {
                    m.hit = m._origBaseHit;
                    m.eva = m._origBaseEva;
                }
                if (m.id === 'mist_beast' && (m.beastInstinctTurns || 0) > 0) {
                    const bSkLv = getMonsterSkillLevel(m);
                    const hitMult = 1.5 + Math.floor(bSkLv / 5) * 0.5;
                    m.hit = clampSafeCombatVal(Math.round(m.hit * hitMult));
                }
                const massN = m.massStacks || 0;
                if (massN > 0 && ['meteorite_elite', 'satellite_boss', 'planet_boss', 'gravity_star_hero', 'neutron_star_hero'].includes(m.id)) {
                    if (m._origBaseMaxHp === undefined) m._origBaseMaxHp = m.maxHp;
                    let hpM = 1, atkM = 1, defM = 1;
                    if (m.id === 'meteorite_elite') { atkM += massN * 0.10; }
                    else if (m.id === 'satellite_boss') { hpM += massN * 0.10; atkM += massN * 0.10; }
                    else if (m.id === 'planet_boss') { hpM += massN * 0.30; }
                    else if (m.id === 'gravity_star_hero') { hpM += massN * 0.50; defM += massN * 0.10; }
                    else if (m.id === 'neutron_star_hero') { hpM += massN * 0.80; defM += massN * 0.20; }
                    const targetMaxHp = clampSafeCombatVal(Math.round(m._origBaseMaxHp * hpM));
                    if (targetMaxHp > m.maxHp) {
                        const hpGain = targetMaxHp - m.maxHp;
                        m.maxHp = targetMaxHp;
                        m.hp = Math.min(m.maxHp, m.hp + hpGain);
                    }
                    m.atk = clampSafeCombatVal(Math.round(m.atk * atkM));
                    m.def = clampSafeCombatVal(Math.round(m.def * defM));
                }
            });
            applySophonStackClamp(battle);
        }

        function getMonsterSkillLevel(m) {
            return 1 + Math.floor(Math.max(0, m.level - 1) / 5);
        }

        function getMonsterSkillMpCost(m) {
            const skLv = getMonsterSkillLevel(m);
            if (m.id === 'skeleton_king' && !m.kingPressureUsed) {
                return Math.max(1, Math.round(m.maxMp * 0.20));
            }
            if (m.id === 'law_manipulator' && m.intentType === 'def_skill') {
                const pct = Math.max(0.02, 0.20 - (skLv - 1) * 0.03);
                return Math.max(1, Math.round(m.maxMp * pct));
            }
            if (m.id === 'bone_emperor' && m.intentType === 'buff') {
                return Math.max(1, Math.round(m.maxMp * 0.50));
            }
            if (m.id === 'mutant_wolf_king') {
                return (30 + (skLv - 1) * 10) * 2;
            }
            if (m.id === 'soul_fallen') {
                const pct = 0.10 + (skLv - 1) * 0.02;
                return Math.max(1, Math.round(m.maxMp * pct));
            }
            if (m.maxMp <= 0) return 0;
            return Math.min(m.maxMp, 30 + (skLv - 1) * 10);
        }

        function planMonstersIntent(battle) {
            const alive = getAliveMonsters(battle);
            alive.forEach(m => {
                if (m.willEscape || (m.id === 'tomb_raider' && !m.noEscape && battle.round >= 3)) {
                    m.willEscape = true;
                    m.intentType = 'transform';
                    m.intent = m.id === 'tomb_raider' ? '被动【心虚】准备逃跑' : (m.id === 'thief_god' ? '被动【真的怕死】准备逃跑' : '准备逃跑');
                    return;
                }

                if (battle.isTutorialFloor2 && m.id === 'lone_wolf') {
                    if (battle.round === 1) {
                        m.intentType = 'confused';
                        m.intent = '迷茫（未发现玩家）';
                    } else if (battle.round === 2) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（教学引导：请选择基础防御）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                    return;
                }

                const cost = getMonsterSkillMpCost(m);
                const hasMp = m.mp >= cost;
                const canSummonMore = alive.length < 100;
                if (m.maxMp > 0 && !hasMp && m.id !== 'world_consciousness' && Math.random() < 0.30) {
                    m.intentType = 'rest';
                    m.intent = '休息（回复30%生命与30%蓝量）';
                    return;
                }
                if (m.id === 'future_challenge') {
                    if (!m.contBasicTurns && hasMp && Math.random() < 0.30) {
                        m.intentType = 'buff'; m.intent = '技能【连续普攻】（普攻追加固定真伤）';
                    } else if (!m.contBasicTurns && hasMp) {
                        m.intentType = 'atk_skill'; m.intent = '技能【五连击】（5+段基础攻击）';
                    } else if (m.contBasicTurns > 0 && hasMp && Math.random() < 0.20) {
                        m.intentType = 'atk_skill'; m.intent = '技能【五连击】（5+段基础攻击）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【残暴】）';
                    }
                } else if (m.id === 'fallen_soul') {
                    if (battle.round > 3 && m.mp >= Math.round(m.maxMp * 0.20) && Math.random() < 0.30) {
                        m.intentType = 'atk_skill'; m.intent = '终极技能【魂力摆渡】（10%几率直接斩杀）';
                    } else if (hasMp) {
                        m.intentType = 'debuff'; m.intent = '技能【魂力剥夺】（扣除敌方上限蓝量并造伤）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    }
                } else if (m.id === 'ten_thousand_curses') {
                    const curDebuffs = (battle.playerBleedStacks || 0) + (battle.playerPoisonStacks || 0) + (battle.playerMiasmaStacks || 0);
                    if (hasMp && curDebuffs > 10 && Math.random() < 0.30) {
                        m.intentType = 'atk_skill'; m.intent = `技能【咒力爆发】（引爆${curDebuffs}层Debuff×精神）`;
                    } else if (hasMp) {
                        m.intentType = 'debuff'; m.intent = '技能【万咒】（施加10+随机Debuff）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【剧毒】【诅咒】）';
                    }
                } else if (m.id === 'returning_demon_bear') {
                    if (hasMp && Math.random() < 0.30) {
                        m.intentType = 'def_skill'; m.intent = '技能【护犊子】（全体施加防御×3护盾）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【守护】【顾家】）';
                    }
                } else if (m.id === 'bandit_chief') {
                    const banditCnt = alive.filter(x => x.id === 'bandit_normal').length;
                    const hasCoinAlly = alive.some(x => ['bandit_normal', 'robber_elite', 'tomb_raider', 'thief_god', 'bandit_chief'].includes(x.id));
                    if (!hasMp) {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【大剑】全体伤害）';
                    } else if (banditCnt < 3) {
                        if (canSummonMore && Math.random() < 0.80) {
                            m.intentType = 'summon'; m.intent = '技能【召唤山贼】';
                        } else if (hasCoinAlly) {
                            m.intentType = 'buff'; m.intent = '技能【撒钱】（为铜币系队友叠层）';
                        } else {
                            m.intentType = 'attack'; m.intent = '普通攻击（被动【大剑】全体伤害）';
                        }
                    } else {
                        if (canSummonMore && Math.random() < 0.50) {
                            m.intentType = 'summon'; m.intent = '技能【召唤山贼】';
                        } else if (hasCoinAlly) {
                            m.intentType = 'buff'; m.intent = '技能【撒钱】（为铜币系队友叠层）';
                        } else {
                            m.intentType = 'attack'; m.intent = '普通攻击（被动【大剑】全体伤害）';
                        }
                    }
                } else if (m.id === 'ten_thousand_poison_toad') {
                    const frogCnt = alive.filter(x => x.id === 'poison_frog').length;
                    if (canSummonMore && frogCnt < 2 && hasMp) {
                        m.intentType = 'summon'; m.intent = '技能【召唤毒蛙】';
                    } else if (hasMp && Math.random() < 0.50) {
                        m.intentType = 'atk_skill'; m.intent = '攻击技能【毒箭】（被动【万毒】）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【剧毒】）';
                    }
                } else if (m.id === 'vampire_boss') {
                    const secBar = m.secondHpBar || 0;
                    if (hasMp && secBar > m.maxHp) {
                        m.intentType = 'atk_skill'; m.intent = '技能【死缠烂打】（速力判定10连击）';
                    } else if (hasMp && secBar > m.maxHp * 0.50 && Math.random() < 0.30) {
                        m.intentType = 'atk_skill'; m.intent = '技能【初拥】（第二血条伤害+血毒10回死）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【真·吸血】50%转第二血条）';
                    }
                } else if (m.id === 'blood_clan_hero') {
                    const secBar = m.secondHpBar || 0;
                    if (hasMp && (m.bloodFormTurns || 0) > 0) {
                        m.intentType = 'atk_skill'; m.intent = '技能【初拥】（血化姿态必定造成伤害+血毒）';
                    } else if (hasMp && !(m.bloodFormTurns > 0) && Math.random() < 0.30) {
                        m.intentType = 'buff'; m.intent = '技能【化血】（血化姿态2回合·减伤50%+吸血50%）';
                    } else if (hasMp && secBar > m.maxHp * 0.50 && Math.random() < 0.30) {
                        m.intentType = 'atk_skill'; m.intent = '技能【初拥】（第二血条伤害+血毒）';
                    } else if (hasMp && Math.random() < 0.80) {
                        m.intentType = 'atk_skill'; m.intent = '技能【想喝血了】（吸血效果+300%）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【真·吸血】）';
                    }
                } else if (m.id === 'blind_follow_calamity') {
                    const wiseCnt = alive.filter(x => x.id === 'wise_man_hero').length;
                    const foolCnt = alive.filter(x => x.id === 'fool_elite').length;
                    const baseMpCost = getMonsterSkillMpCost(m);
                    if (canSummonMore && wiseCnt < 3 && m.mp >= baseMpCost * 3) {
                        m.intentType = 'summon'; m.intent = '技能【召唤"智者"】×3';
                    } else if (canSummonMore && foolCnt < 10 && m.mp >= baseMpCost * 10) {
                        m.intentType = 'summon'; m.intent = '技能【召唤愚者】×10';
                    } else if (hasMp && Math.random() < 0.30) {
                        m.intentType = 'debuff'; m.intent = '技能【引导】（叠加引导Debuff）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（【诱导】全军行动）';
                    }
                } else if (m.id === 'wise_man_hero') {
                    const foolCnt = alive.filter(x => x.id === 'fool_elite').length;
                    const guideRate = foolCnt > 10 ? 0.30 : 0.50;
                    const expRate = foolCnt > 10 ? 0.20 : 0.30;
                    const rollW = Math.random();
                    if (hasMp && foolCnt > 0 && rollW < guideRate) {
                        m.intentType = 'buff'; m.intent = '技能【指引】（触发全愚者盲从3次）';
                    } else if (hasMp && foolCnt > 0 && rollW < guideRate + expRate) {
                        m.intentType = 'buff'; m.intent = '技能【亲身经历】（强化愚者盲从次数）';
                    } else {
                        m.intentType = 'attack'; m.intent = `普通攻击（【案例】${1 + foolCnt}连击）`;
                    }
                } else if (m.id === 'fool_elite') {
                    m.intentType = 'attack'; m.intent = '普通攻击（被动【盲从】/【被引导】）';
                                    } else if (m.id === 'fire_elemental_boss') {
                        m.intentType = 'atk_skill'; m.intent = '技能【玩火】（施加5层【火】与爆发）';
                    } else if (m.id === 'five_elements_hero') {
                        m.intentType = 'atk_skill'; m.intent = '技能【五行 / 五行轮回】';
                    } else if (m.id === 'war_calamity') {
                        m.intentType = 'summon'; m.intent = '人祸【战争】（召唤战神/战将/战奴）';
                    } else if (m.id === 'war_god_hero') {
                        m.intentType = 'atk_skill'; m.intent = '技能【军阵 / 团结】';
                    } else if (m.id === 'war_general_boss') {
                        m.intentType = 'atk_skill'; m.intent = '技能【指挥 / 消耗】';
                    } else if (m.id === 'war_slave_elite') {
                        m.intentType = 'buff'; m.intent = '被动【苦命人 / 同归于尽】';
                    } else if (m.id === 'plate_tectonics_disaster') {
                        const fm = m.plateForm || 'quake';
                        m.intentType = 'atk_skill';
                        m.intent = fm === 'quake' ? '【地震】地动山摇 / 崩山裂地' : (fm === 'volcano' ? '【火山爆发】引爆火 / 烧伤' : '【海啸】怒海狂涛 / 暗流涌动');
                    } else if (m.id === 'temp_imbalance_disaster') {
                    if (hasMp && Math.random() < 0.50) {
                        m.intentType = 'debuff'; m.intent = '技能【失衡】（互转高温/失温并触发）';
                    } else if (hasMp) {
                        m.intentType = 'debuff'; m.intent = '技能【失温】（叠加失温·满10层扣行动）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（蓝量不足）';
                    }
                } else if (m.id === 'star_hero') {
                    if (hasMp && (battle.playerHighTempStacks || 0) > 0 && Math.random() < 0.50) {
                        m.intentType = 'atk_skill'; m.intent = '技能【太阳耀斑】（高温层数×精神伤害）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【火热】【打破平衡】）';
                    }
                } else if (m.id === 'mist_man') {
                    if (hasMp && (m.mistFormTurns || 0) <= 0 && Math.random() < 0.35) {
                        m.intentType = 'buff'; m.intent = '技能【雾化】（3回合+30%闪避·攻击变全体无视防御）';
                    } else if (hasMp && Math.random() < 0.35) {
                        m.intentType = 'debuff'; m.intent = '技能【迷雾印记】（3回合每回合行动-1）';
                    } else if (hasMp && Math.random() < 0.50) {
                        m.intentType = 'atk_skill'; m.intent = '技能【基本操作】（命中×倍率·无视闪避隐身）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（【雾击】命中×1）';
                    }
                } else if (m.id === 'mist_beast') {
                    if (hasMp && (m.beastInstinctTurns || 0) <= 0 && Math.random() < 0.30) {
                        m.intentType = 'buff'; m.intent = '技能【野兽本能】（大幅提升闪避与命中）';
                    } else if (hasMp && (m.mistBodyTurns || 0) <= 0 && Math.random() < 0.35) {
                        m.intentType = 'buff'; m.intent = '技能【雾身】（2回合免疫/减免低额伤害）';
                    } else if (hasMp) {
                        m.intentType = 'atk_skill'; m.intent = '技能【雾噬】（多段命中伤害·无视防御减伤）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（【雾击】命中×1）';
                    }
                } else if (m.id === 'info_cocoon_calamity') {
                    m.intentType = 'attack'; m.intent = '???';
                } else if (m.id === 'virtual_person') {
                    m.intentType = 'attack'; m.intent = '普通攻击（被动【虚拟】【无限信息】）';
                } else if (m.id === 'gravity_chaos_disaster') {
                    if (alive.length < 10 && m.mp >= Math.round(m.maxMp * 0.10)) {
                        m.intentType = 'summon'; m.intent = '技能【引力潮汐】（耗10%蓝·触发5次引力捕捉）';
                    } else {
                        m.intentType = 'atk_skill'; m.intent = `【${getGravityFormLabel(m.gravityForm || 'meteorite')}形态】引力压制`;
                    }
                } else if (m.id === 'meteorite_elite') {
                    m.intentType = 'attack'; m.intent = `撞击（质量 ${m.massStacks || 1} 层·叠加土/金）`;
                } else if (m.id === 'satellite_boss') {
                    if ((m.massStacks || 0) >= 10 && alive.some(x => x.id === 'meteorite_elite') && Math.random() < 0.35) {
                        m.intentType = 'atk_skill'; m.intent = '技能【自曝】（耗5质量引爆所有陨石并召唤2陨石）';
                    } else {
                        m.intentType = 'atk_skill'; m.intent = `轨道轰击（质量 ${m.massStacks || 5} 层·行星守护者）`;
                    }
                } else if (m.id === 'planet_boss') {
                    m.intentType = 'atk_skill'; m.intent = `行星运转（质量 ${m.massStacks || 15} / 科技 ${m.techStacks || 0}）`;
                } else if (m.id === 'civilization_boss') {
                    if (m.mp >= Math.max(1, Math.round(m.maxMp * 0.50))) {
                        m.intentType = 'atk_skill'; m.intent = '技能【科技的力量】（耗50%蓝·全体科技×攻击无视闪避）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【母星】【科技文明】）';
                    }
                } else if (m.id === 'gravity_star_hero') {
                    m.intentType = 'atk_skill'; m.intent = `恒星耀斑（质量 ${m.massStacks || 50} 层·同步行星攻击）`;
                } else if (m.id === 'trisolaris_hero') {
                    m.intentType = 'atk_skill'; m.intent = `技能【水滴】（科技 ${m.techStacks || 50} 层·${m.trisolarisEra === 'chaotic' ? '乱纪元' : '恒纪元'}）`;
                } else if (m.id === 'neutron_star_hero') {
                    m.intentType = 'atk_skill'; m.intent = `扭曲空间（全体攻击×2·质量 ${m.massStacks || 1000}）`;
                } else if (m.id === 'black_hole_disaster') {
                    m.intentType = 'atk_skill'; m.intent = `天灾【黑洞】（全体即死·剩余质量 ${m.massStacks || 1000}）`;
                } else if (m.id === 'bone_emperor') {
                    if (!m.boneDomainStacks && m.mp >= Math.round(m.maxMp * 0.5) && Math.random() < 0.30) {
                        m.intentType = 'buff'; m.intent = '技能【皇之领域】（耗50%蓝，全属性+20%）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【力大飞砖】全体高伤）';
                    }
                } else if (m.id === 'end_wanderer') {
                    if (hasMp && Math.random() < 0.80) {
                        m.intentType = 'debuff'; m.intent = '技能【绝望吞噬】（汲取敌方主属性）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    }
                } else if (m.id === 'end_soundwave') {
                    const selfDebuffs = (m.erosionStacks > 0 ? 1 : 0) + (m.bleedStacks > 0 ? 1 : 0) + (m.poisonStacks > 0 ? 1 : 0) + (m.miasmaStacks > 0 ? 1 : 0);
                    const playerDebuffLayers = (battle.playerBleedStacks || 0) + (battle.playerPoisonStacks || 0) + (battle.playerMiasmaStacks || 0);
                    if (hasMp && selfDebuffs > 0 && Math.random() < 0.80) {
                        m.intentType = 'buff'; m.intent = '技能【净化心灵】（净化自身Debuff并驱散敌方Buff）';
                    } else if (hasMp && playerDebuffLayers > 6 && Math.random() < 0.30) {
                        m.intentType = 'atk_skill'; m.intent = `技能【共鸣声波】（引爆${playerDebuffLayers}层Debuff×精神伤害）`;
                    } else if (hasMp) {
                        m.intentType = 'debuff'; m.intent = '技能【诡异波动】（随机施加多层Debuff）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    }
                } else if (m.id === 'end_demise') {
                    const swCount = alive.filter(x => x.id === 'end_soundwave').length;
                    if ((m.hp / m.maxHp) <= 0.10 && hasMp) {
                        m.intentType = 'atk_skill'; m.intent = '终极技能【终焉】（生命<10%解放，造成巨额精神伤害）';
                    } else if (canSummonMore && swCount < 3 && hasMp) {
                        m.intentType = 'summon'; m.intent = '技能【诡异声波】（召唤高等级末地声波）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【精神同步】【同步】生效中）';
                    }
                } else if (m.id === 'esper_elite') {
                    if (!hasMp) {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    } else if (!battle.forcedTurnBasedTurns) {
                        m.intentType = 'debuff'; m.intent = '技能【强制回合】（3回合强制1人1动）';
                    } else {
                        m.intentType = 'atk_skill'; m.intent = '技能【动的是gay】（敌方每次行动受精神差伤害）';
                    }
                } else if (m.id === 'law_manipulator') {
                    const esperCnt = alive.filter(x => x.id === 'esper_elite').length;
                    if (!m.invincibleTurns && hasMp && Math.random() < 0.30) {
                        m.intentType = 'def_skill'; m.intent = '技能【无敌】（免疫一切伤害与负面）';
                    } else if (canSummonMore && esperCnt < 3 && hasMp) {
                        m.intentType = 'summon'; m.intent = '技能【召唤异能者】';
                    } else if (canSummonMore && hasMp && Math.random() < 0.30) {
                        m.intentType = 'summon'; m.intent = '技能【召唤异能者】';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【规律】生效中）';
                    }
                } else if (m.id === 'world_consciousness') {
                    m.intentType = 'atk_skill';
                    m.intent = `【异世界至高】攻击（距20回合归纳还剩 ${Math.max(0, 20 - battle.round)} 回合）`;
                } else if (m.id === 'visiting_demon_king') {
                    if (!m.demonKingBiequTurns && hasMp && Math.random() < 0.30) {
                        m.intentType = 'def_skill'; m.intent = '技能【憋屈】（加防并高概率反击）';
                    } else if (!m.demonKingBuffUsed && hasMp && Math.random() < 0.30) {
                        m.intentType = 'buff'; m.intent = '技能【忆往昔】（大幅提升攻击与暴击）';
                    } else if (!m.demonKingBuffUsed && hasMp) {
                        m.intentType = 'atk_skill'; m.intent = '技能【妖王三拳】（连续3次重拳）';
                    } else if (m.demonKingBuffUsed && hasMp && Math.random() < 0.20) {
                        m.intentType = 'atk_skill'; m.intent = '技能【妖王三拳】（连续3次重拳）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【大掌】全体伤害）';
                    }
                } else if (m.id === 'wolf_god') {
                    const wkCnt = alive.filter(x => x.id === 'wolf_king' || x.id === 'mutant_wolf_king').length;
                    if (!alive.some(x => x.unityShared) && hasMp) {
                        m.intentType = 'buff'; m.intent = '技能【团结】（最高生命3单位平摊伤害）';
                    } else if (canSummonMore && wkCnt < 3 && hasMp) {
                        m.intentType = 'summon'; m.intent = '技能【封王】（召唤狼王，5%变异狼王）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击（被动【神躯】减伤30%）';
                    }
                } else if (m.id === 'thief_god') {
                    if (canSummonMore && m.stolenCoins >= 10 && Math.random() < 0.80) {
                        m.intentType = 'summon'; m.intent = `技能【撒豆成兵】（消耗10%铜币召唤铜兵）`;
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    }
                } else if (m.id === 'bone_emperor') {
                    if (!m.boneDomainStacks && m.mp >= Math.round(m.maxMp * 0.5) && Math.random() < 0.5) {
                        m.intentType = 'buff'; m.intent = '技能【皇之领域】（耗50%蓝，全属性+20%）';
                    } else if (!m.boneBrickBuff && hasMp && Math.random() < 0.5) {
                        m.intentType = 'atk_skill'; m.intent = '技能【力大飞砖】（普攻变全体且伤害+20%）';
                    } else {
                        m.intentType = 'attack'; m.intent = '普通攻击';
                    }
                } else if (m.id === 'lone_wolf' || m.id === 'werewolf_elite') {
                    const biteRate = m.id === 'werewolf_elite' ? 0.70 : 0.55;
                    if ((m.id === 'werewolf_elite' || m.level >= 2) && hasMp && Math.random() < biteRate) {
                        m.intentType = 'debuff';
                        m.intent = '攻击技能【撕咬】（附带流血）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else if (m.id === 'bandit_normal') {
                    m.intentType = hasMp ? 'atk_skill' : 'attack';
                    m.intent = hasMp ? '攻击技能【偷钱】' : '普通攻击（蓝量不足）';
                } else if (m.id === 'robber_elite') {
                    m.intentType = hasMp ? 'atk_skill' : 'attack';
                    m.intent = hasMp ? '攻击技能【打抢】' : '普通攻击（蓝量不足）';
                } else if (m.id === 'disturbed_bear') {
                    if (m.bearAngryTurns === 0 && hasMp && Math.random() < 0.45) {
                        m.intentType = 'def_skill';
                        m.intent = '防御技能【生闷气】（防御+50%并反击）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else if (m.id === 'wolf_king') {
                    if (canSummonMore && hasMp && Math.random() < 0.80) {
                        m.intentType = 'summon';
                        m.intent = '召唤技能【狼王呼唤】';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else if (m.id === 'mutant_wolf_king') {
                    const noRoarCnt = alive.filter(x => !(x.wolfRoarTurns > 0)).length;
                    if (hasMp && noRoarCnt > 3) {
                        m.intentType = 'buff';
                        m.intent = '技能【狼王咆哮】（友方暴击+敌方减速20%）';
                    } else if (canSummonMore && hasMp) {
                        m.intentType = 'summon';
                        m.intent = '技能【狼王呼唤（变异）】（召唤狼人）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else if (m.id === 'bandit_chief') {
                    const banditCnt = alive.filter(x => x.id === 'bandit_normal').length;
                    if (banditCnt < 2 && hasMp && Math.random() < 0.55) {
                        m.intentType = 'summon';
                        m.intent = '技能【召唤山贼】';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（被动【大剑】全体伤害）';
                    }
                } else if (m.id === 'dart_frog_elite') {
                    if (hasMp && (battle.round % 2 === 0)) {
                        m.intentType = 'atk_skill';
                        m.intent = '攻击技能【毒箭】（偶数回合必定释放）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（被动【剧毒】）';
                    }
                } else if (m.id === 'wandering_soul') {
                    m.intentType = hasMp ? 'atk_skill' : 'attack';
                    m.intent = hasMp ? '攻击技能【鬼刺】' : '普通攻击';
                } else if (m.id === 'soul_manipulator') {
                    const miasmaCap = 3 + (getMonsterSkillLevel(m) - 1);
                    if (!hasMp) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    } else if ((battle.playerMiasmaStacks || 0) < miasmaCap) {
                        m.intentType = 'debuff';
                        m.intent = '技能【鬼气蔓延】（先叠满层再放鬼刺）';
                    } else {
                        m.intentType = 'atk_skill';
                        m.intent = '攻击技能【鬼刺】';
                    }
                } else if (m.id === 'soul_fallen') {
                    if (!hasMp) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    } else if (m.mp < m.maxMp * 0.30) {
                        m.intentType = 'atk_skill';
                        m.intent = '技能【魂力爆发】（蓝<30%必定释放）';
                    } else if (m.mp < m.maxMp * 0.80 && Math.random() < 0.10) {
                        m.intentType = 'atk_skill';
                        m.intent = '技能【魂力爆发】（单目标2倍伤害）';
                    } else if (canSummonMore) {
                        m.intentType = 'summon';
                        m.intent = '技能【召唤残魂】';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else if (m.id === 'rookie_doom') {
                    if (hasMp && !m.rookieFirstSkillDone) {
                        m.rookieFirstSkillDone = true;
                        m.intentType = 'atk_skill';
                        m.intent = '攻击技能【连击】（开局必定10段连击）';
                    } else if (hasMp && Math.random() < 0.30) {
                        m.intentType = 'atk_skill';
                        m.intent = '攻击技能【连击】（10段连击）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（被动【双击】连击2次）';
                    }
                } else if (m.id === 'skeleton_summoner') {
                    if (!hasMp) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（蓝量耗尽）';
                    } else if ((battle.playerChainTurns || 0) > 0 && canSummonMore) {
                        m.intentType = 'summon';
                        m.intent = '召唤技能【召唤骷髅怪】';
                    } else if (canSummonMore && Math.random() < 0.50) {
                        m.intentType = 'summon';
                        m.intent = '召唤技能【召唤骷髅怪】';
                    } else {
                        m.intentType = 'debuff';
                        m.intent = '攻击技能【链接锁链】';
                    }
                } else if (m.id === 'skeleton_king') {
                    if (!m.kingPressureUsed && hasMp) {
                        m.intentType = 'debuff';
                        m.intent = '技能【王之威压】（全属性固定-20%）';
                    } else if (hasMp && Math.random() < 0.30) {
                        m.intentType = 'buff';
                        m.intent = '技能【力量加强】（提升力量主属性）';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（被动【大剑】全体伤害）';
                    }
                } else if (m.id === 'skeleton_archmage') {
                    if (!hasMp) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（蓝量耗尽）';
                    } else if (battle.enemyManaMarkStacks > 0 && Math.random() < 0.30) {
                        m.intentType = 'debuff';
                        m.intent = '技能【魔力冲刷】（引爆印记并翻倍叠层）';
                    } else if (m.hp < m.maxHp * 0.30 || Math.random() < 0.10) {
                        m.intentType = 'atk_skill';
                        m.intent = '攻击技能【魔力乱舞】';
                    } else {
                        m.intentType = 'attack';
                        m.intent = '普通攻击';
                    }
                } else {
                    m.intentType = 'attack';
                    m.intent = '普通攻击';
                }
            });
        }

        function getCombatPlayerStats(battle) {

            const p = state.run.player;

            const d = computePlayerDerived(p);

            const maxHpMult = Math.max(0.2, 1 + (battle.infiniteVitalityHpPct || 0) / 100);

            const maxMpMult = Math.max(0.2, 1 - (battle.burnOriginMpPenaltyPct || 0) / 100);

            const finalMaxHp = Math.max(1, Math.round(d.maxHp * maxHpMult));

            const finalMaxMp = isPrecisionPlayer(p)
                ? Math.max(Math.min(5, d.maxMp), d.maxMp - (battle.precMaxPenalty || 0))
                : Math.max(1, Math.round(d.maxMp * maxMpMult));
            const weakenMult = Math.max(0.2, 1 - (battle.kingWeakenPct || 0) / 100);

            const spdDebuffMult = Math.max(0.2, 1 - (battle.playerSpdDebuffPct || 0) / 100);

            const empMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);

            const frenzyMult = 1 + (battle.frenzyTurns > 0 ? battle.frenzyAtkPct / 100 : 0);

            const conscienceMult = 1 + (battle.conscienceAllStatPct || 0) / 100;

            const magicEnvSpiPct = hasPlayerClassPassive(p, 'mage') ? (battle.magicEnvStacks || 0) * (20 + (hasPlayerClassPassive(p, 'archmage') ? 1 : 0)) * (p.hasManaDeprivation ? 0.1 : 1) : 0;
            const meditationSpiMult = 1 + (battle.meditationSpiPct || 0) / 100 + (battle.shadowFlurrySpiPct || 0) / 100 + magicEnvSpiPct / 100;


            let berserkAtkMult = 1.0;

            let berserkSpdMult = 1.0;

            if (hasPlayerClassPassive(p, 'berserker')) {
                const cumLost = (battle && battle.berserkCumHpLost) ? battle.berserkCumHpLost : Math.max(0, finalMaxHp - p.hp);
                const lostPct = Math.max(0, Math.min(100, Math.floor((cumLost / Math.max(1, finalMaxHp)) * 100)));
                berserkAtkMult += (lostPct * 2) / 100;
                berserkSpdMult += (lostPct * 1) / 100;
                if (battle && battle.khorneRageActive) {
                    const steps = Math.floor(lostPct / 5);
                    const kLv = battle.khorneRageLv || 1;
                    berserkAtkMult += (steps * (5 + kLv - 1)) / 100;
                    berserkSpdMult += (steps * (5 + kLv - 1)) / 100;
                }
            }

            const isPrec = isPrecisionPlayer(p);
            const precSpdMult = (isPrec || hasPlayerClassPassive(p, 'sniper')) ? (1 + Math.max(0, p.mp || 0) * 0.10) : 1.0;
            const immCultBonus = (battle && battle.immortalCultTurns > 0) ? (0.50 * (1 + Math.floor(((battle.immortalCultLv || 1) - 1) / 5))) : 0;
            const addAllBonus = ((battle && battle.empowerTurns > 0) ? (battle.empowerPct || 0) / 100 : 0) + ((battle && battle.conscienceAllStatPct) ? battle.conscienceAllStatPct / 100 : 0) + immCultBonus;
            const effEva = Math.max(0, Math.round(d.eva * weakenMult * (1 + addAllBonus)));
            const qrMult = Math.max(0.20, 1 - ((battle && battle.quickReloadTurns > 0) ? (battle.quickReloadHitRedPct || 0) : 0) / 100);
            let effHit = Math.max(0, Math.round(Math.max(d.hit * 0.20, d.hit * qrMult) * weakenMult * (1 + addAllBonus)));
            if (battle && battle.destinedHitSpentRound === battle.round) effHit = 0;

            let overDodgeSpdMult = 1.0;
            if (battle) {
                const aliveEn = getAliveMonsters(battle);
                if (aliveEn.length > 0) {
                    const maxEnHit = Math.max(...aliveEn.map(m => m.hit || 0));
                    const combatDodge = calcRawAttrDodgePct(effEva, maxEnHit);
                    if (combatDodge > 100) overDodgeSpdMult = 1 + (combatDodge - 100) / 100;
                }
            }

            const warGodAtkAdd = (battle && battle.warGodTurns > 0) ? (1.0 + Math.floor(((battle.warGodLv || 1) - 1) / 5) * 0.5) : 0;
            const holdShDefAdd = (battle && battle.holdShieldTurns > 0) ? (1.0 + Math.floor(((battle.holdShieldLv || 1) - 1) / 5) * 0.5) : 0;
            const dualAwkMult = (p.classId === 'dual_slayer' && p.isAwakened) ? 2.0 : 1.0;
            const shadowStealthSpdAdd = (battle && hasPlayerClassPassive(p, 'shadow_assassin')) ? (battle.shadowStealthStacks || 0) * 1.0 * dualAwkMult : 0;
            const rapidFireSpdAdd = (battle && hasPlayerClassPassive(p, 'myriad_arrows')) ? (battle.rapidFireStacks || 0) * 0.20 : 0;
            const finishingSpdAdd = (battle && battle.finishingBlowTurns > 0) ? (Math.floor((battle.finishingBlowLv || 1) / 5) * 0.50) : 0;
            const arrowGodSpdAdd = (battle && battle.arrowGodTurns > 0) ? (1.0 + Math.floor(((battle.arrowGodLv || 1) - 1) / 3) * 0.50) : 0;
            const arrowSunMoonSpdAdd = hasPlayerClassPassive(p, 'arrow_sun_moon') ? 3.0 : 0;
            const totalAtkAddMult = 1 + addAllBonus + (frenzyMult - 1) + (berserkAtkMult - 1) + warGodAtkAdd;
            const totalDefAddMult = 1 + addAllBonus + (hasPlayerClassPassive(p, 'fortress') ? 1.0 : 0) + holdShDefAdd + ((battle && battle.despairShieldTurns > 0) ? (battle.despairShieldDefAdd || 0) : 0) + ((battle && battle.courtingDeathTurns > 0) ? (battle.courtingDeathDefAdd || 0) : 0);
            const totalSpdAddMult = 1 + addAllBonus + (berserkSpdMult - 1) + (precSpdMult - 1) + (overDodgeSpdMult - 1) + shadowStealthSpdAdd + rapidFireSpdAdd + finishingSpdAdd + arrowGodSpdAdd + arrowSunMoonSpdAdd;
            const totalSpiAddMult = 1 + addAllBonus + (meditationSpiMult - 1);
            const dharmaSpiMult = (battle && (battle.dharmaBodyTurns || 0) > 0) ? (2 + Math.floor(((battle.dharmaBodyLv || 1) - 1) / 5)) : 1;
            const spiWeaken = (battle && (battle.dharmaBodyTurns || 0) > 0) ? 1.0 : weakenMult;
            const fakeHpBonus = (battle && battle.bloodShieldTurns > 0) ? (battle.bloodShield || 0) : 0;
            const qiShieldMpBonus = (battle && (battle.qiShield || 0) > 0) ? battle.qiShield : 0;
            return {
                maxHp: finalMaxHp,
                effectiveMaxHp: finalMaxHp + fakeHpBonus,
                maxMp: isPrec ? d.maxMp : (finalMaxMp + qiShieldMpBonus),
                baseMaxMp: isPrec ? d.maxMp : finalMaxMp,
                atk: Math.max(1, Math.round(d.atk * weakenMult * totalAtkAddMult)),
                def: Math.max(0, Math.round(d.def * weakenMult * totalDefAddMult)),
                spd: Math.max(1, Math.round(d.spd * weakenMult * spdDebuffMult * totalSpdAddMult)),
                spi: Math.max(0, Math.round(d.spi * spiWeaken * totalSpiAddMult * dharmaSpiMult)),
                hit: effHit,
                eva: effEva
            };

        }


        // 计算当前回合的速度基准线（生存挑战同样取 min(我方速度, 傀儡速度)，且每轮经过的速度按 10速度=1回合 折算回合数）
        function getBattleRefSpeed(battle) {
            const alive = getAliveMonsters(battle);
            if (alive.length === 0) return 10;
            const enemyMaxSpd = Math.max(...alive.map(m => m.spd));
            if (state.run && state.run.mode === 'damage') {
                return enemyMaxSpd;
            }
            const d = getCombatPlayerStats(battle);
            if (state.run && state.run.mode === 'survival') {
                const survSpd = Math.max(10, d.spd);
                return Math.max(10, Math.min(survSpd, enemyMaxSpd));
            }
            return Math.max(1, Math.min(d.spd, enemyMaxSpd));
        }

        function getHolyAngelBuffMult(p) {
            return (p && hasPlayerClassPassive(p, 'holy_angel')) ? 2.0 : 1.0;
        }
        function recordAngelBuffDebuff(battle, count = 1) {
            const p = state.run && state.run.player;
            if (!battle || !p || !hasPlayerClassPassive(p, 'holy_angel') || count <= 0) return;
            battle.angelNextBonusActs = (battle.angelNextBonusActs || 0) + count;
        }
        function hasDisasterSpeedDampen(battle) {
            return getAliveMonsters(battle).some(m => m.tier === '天灾' || m.id === 'famine_disaster' || m.id === 'temp_imbalance_disaster' || m.id === 'plate_tectonics_disaster' || m.id === 'gravity_chaos_disaster' || m.id === 'black_hole_disaster');
        }
        function getEffectiveActionSpeed(battle, rawSpd, refSpd) {
            if (!hasDisasterSpeedDampen(battle)) return rawSpd;
            // 【天灾】被动：速度造成的多动差值影响 -80%（对敌我双方均生效，例：120 vs 20 -> 20+(120-20)*0.2 = 40 -> 2:1）
            if (rawSpd <= refSpd) return rawSpd;
            return refSpd + (rawSpd - refSpd) * 0.20;
        }
        function allocateMonstersActions(battle) {
            const alive = getAliveMonsters(battle);
            if (alive.length === 0) return;
            const refSpd = getBattleRefSpeed(battle);

            alive.forEach(m => {
                if (m.spd <= 0) {
                    m.actionsLeft = 0;
                    return;
                }
                if (battle.forcedTurnBasedTurns && battle.forcedTurnBasedTurns > 0) {
                    m.actionsLeft = 1;
                    return;
                }
                if (state.run && state.run.mode === 'damage') {
                    m.actionsLeft = 1;
                    m.speedAcc = 0;
                    return;
                }
                const effSpd = getEffectiveActionSpeed(battle, m.spd, refSpd);
                m.speedAcc = (m.speedAcc || 0) + effSpd;
                if (m.speedAcc >= refSpd) {
                    m.actionsLeft = Math.floor(m.speedAcc / refSpd);
                    m.speedAcc = m.speedAcc % refSpd;
                } else {
                    m.actionsLeft = 0;
                }
                if (m.id === 'trisolaris_hero' && (m.techStacks || 0) >= 10) {
                    m.actionsLeft += Math.floor(m.techStacks / 10);
                }
                if ((m.nextRoundBonusActs || 0) > 0) {
                    m.actionsLeft += m.nextRoundBonusActs;
                    m.nextRoundBonusActs = 0;
                }
                if ((m.actionDebt || 0) > 0 && m.actionsLeft > 0) {
                    const deducted = Math.min(m.actionsLeft, m.actionDebt);
                    m.actionsLeft -= deducted;
                    m.actionDebt -= deducted;
                    addBattleLog(battle, `⛓️ 【${m.name}】受行动削减影响，本回合行动次数 -${deducted}${m.actionDebt > 0 ? `（剩余欠账 ${m.actionDebt} 次顺延至下回合）` : ''}！`);
                }
            });
        }

        function allocatePlayerActions(battle) {
            const p = state.run && state.run.player;
            if (!p) return;
            const d = getCombatPlayerStats(battle);
            const alive = getAliveMonsters(battle);
            if (alive.length === 0) {
                if (hasPendingVampireRevive(battle)) {
                    battle.playerActionsLeft = 1;
                    const waitM = battle.monsters.find(m => m.isVampireWaitingRevive && (m.vampireReviveTimer || 0) > 0);
                    addBattleLog(battle, `🦇 【${waitM ? waitM.name : '血族'}】正在凝聚第二血条准备复活（剩余 ${waitM ? waitM.vampireReviveTimer : 1} 回合），你获得 1 次整备行动！`);
                }
                return;
            }
            const isSurvival = state.run && state.run.mode === 'survival';
            const refSpd = getBattleRefSpeed(battle);
            const empMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);

            if (isSurvival) {
                const survPlayerSpd = Math.max(10, d.spd);
                const roundStep = Math.max(1, Math.floor(refSpd / 10));
                battle.lastSurvivalRoundStep = roundStep;
                battle.playerSpeedAcc += survPlayerSpd;
                if (battle.round === 1 && battle.forcePlayerFirst && battle.playerSpeedAcc < refSpd) {
                    battle.playerSpeedAcc = refSpd;
                }
                const achBonusActsSurv = getAchievementBonusActions();
                if (battle.playerSpeedAcc >= refSpd) {
                    const acts = Math.floor(battle.playerSpeedAcc / refSpd) + achBonusActsSurv;
                    battle.playerActionsLeft = acts;
                    battle.playerSpeedAcc = battle.playerSpeedAcc % refSpd;
                    addBattleLog(battle, state.run.floor === 4
                        ? `⚡ 【无限生存 · 第 ${battle.round} 回合（本轮速度 ${refSpd} = ${roundStep} 回合）】你获得 ${acts} 次行动！`
                        : `⚡ 【生存进度 ${battle.round}/100 回合（本轮速度 ${refSpd} = ${roundStep} 回合）】你获得 ${acts} 次行动！`);
                } else {
                    battle.playerActionsLeft = achBonusActsSurv;
                }
                getAliveSummons(battle).forEach(s => {
                    s.defStance = false;
                    const baseSumSpd = Math.round(s.spd * empMult);
                    s.speedAcc = (s.speedAcc || 0) + baseSumSpd;
                    if (s.speedAcc >= refSpd) {
                        s.actionsLeft = Math.floor(s.speedAcc / refSpd);
                        s.speedAcc = s.speedAcc % refSpd;
                    } else {
                        s.actionsLeft = 0;
                    }
                });
                autoSelectNextAvailableActor(battle);
                return;
            }

            if (battle.forcedTurnBasedTurns && battle.forcedTurnBasedTurns > 0) {
                const pureImmuneSkip = hasPlayerClassPassive(p, 'pure_sword_dao');
                if (battle.skipNextTurn && pureImmuneSkip) {
                    addBattleLog(battle, `⚔️ 被动【纯粹】触发！免疫跳过回合效果！`);
                    battle.skipNextTurn = false;
                }
                battle.playerActionsLeft = (p.hp <= 0 || battle.skipNextTurn) ? 0 : (1 + getAchievementBonusActions());
                battle.skipNextTurn = false;
                addBattleLog(battle, `⚖️ 受【强制回合】影响（剩余 ${battle.forcedTurnBasedTurns} 回合），取消速度差距，本回合固定行动 1 次！`);
                getAliveSummons(battle).forEach(s => {
                    s.defStance = false;
                    s.actionsLeft = 1;
                });
                autoSelectNextAvailableActor(battle);
                return;
            }

            if (battle.skipNextTurn && hasPlayerClassPassive(p, 'pure_sword_dao')) {
                battle.skipNextTurn = false;
                addBattleLog(battle, `⚔️ 被动【纯粹】触发！免疫跳过回合效果！`);
            }
            if (p.hp <= 0) {
                battle.playerActionsLeft = 0;
            } else if (battle.skipNextTurn) {
                battle.skipNextTurn = false;
                battle.playerActionsLeft = 0;
                addBattleLog(battle, `⏳ 受上回合跳过回合效果影响，角色本体本回合跳过行动！`);
            } else {
                battle.playerSpeedAcc += getEffectiveActionSpeed(battle, d.spd, refSpd);
                let extraSwordActs = 0;
                if (battle.round === 1 && battle.swordHeartBonusActions > 0) {
                    extraSwordActs = battle.swordHeartBonusActions;
                } else if (battle.round > 1 && hasPlayerClassPassive(state.run.player, 'sword_grandmaster')) {
                    extraSwordActs = 1;
                    addClassProficiency(state.run.player.classId, 1);
                }
                if (battle.round === 1 && battle.forcePlayerFirst && battle.playerSpeedAcc < refSpd) {
                    battle.playerSpeedAcc = refSpd;
                }
                const extraBuffActs = (battle.meditationTurns > 0 ? Math.floor((battle.meditationLv || 1) / 5) : 0)
                    + (battle.warGodTurns > 0 ? (3 + Math.floor((battle.warGodLv || 1) / 3)) : 0)
                    + (battle.warGodDemonFirstActs || 0)
                    + (battle.warGodDemonNextBonusActs || 0)
                    + (battle.arrowSunMoonNextBonusActs || 0)
                    + (battle.arrowGodNextBonusActs || 0)
                    + (battle.battleFervorNextBonusActs || 0)
                    + (battle.angelNextBonusActs || 0)
                    + (battle.eternalAnchorNextBonusActs || 0)
                    + (battle.dualSlayerNextBonusActs || 0)
                    + (hasPlayerClassPassive(p, 'dual_slayer') ? (battle.shadowStealthStacks || 0) : 0)
                    + (battle.fantasyArchgodNextBonusActs || 0);
                battle.angelNextBonusActs = 0;
                battle.eternalAnchorNextBonusActs = 0;
                battle.dualSlayerNextBonusActs = 0;
                battle.fantasyArchgodNextBonusActs = 0;
                battle.warGodDemonFirstActs = 0;
                battle.warGodDemonNextBonusActs = 0;
                battle.arrowSunMoonNextBonusActs = 0;
                battle.arrowGodNextBonusActs = 0;
                battle.battleFervorNextBonusActs = 0;
                if (battle.playerSpeedAcc >= refSpd || extraSwordActs > 0 || extraBuffActs > 0) {
                    let bonusFromSense = battle.battleSenseNextBonusActs || 0;
                    const penSlip = battle.slipperyPenaltyNextActs || 0;
                    const penHypo = battle.playerHypoPenActs || 0;
                    const penSelf = battle.selfActionPenaltyNextRound || 0;
                    const penMist = battle.playerActionDebt || 0;
                    let penTotal = penSlip + penHypo + penSelf + penMist;
                    battle.battleSenseNextBonusActs = 0;
                    battle.slipperyPenaltyNextActs = 0;
                    battle.playerHypoPenActs = 0;
                    battle.selfActionPenaltyNextRound = 0;
                    battle.playerActionDebt = 0;
                    if (hasPlayerClassPassive(p, 'pure_sword_dao') && penTotal > 0) {
                        addBattleLog(battle, `⚔️ 被动【纯粹】触发！免疫本次 ${penTotal} 次行动次数削减！`);
                        penTotal = 0;
                    }
                    const achBonusActs = getAchievementBonusActions();
                    const acts = Math.max(0, Math.floor(battle.playerSpeedAcc / refSpd) + extraSwordActs + extraBuffActs + bonusFromSense + achBonusActs - penTotal);
                    if (bonusFromSense > 0) addBattleLog(battle, `⚡ 【战斗意识】闪避奖励：本回合行动次数 +${bonusFromSense}！`);
                    if (penTotal > 0) {
                        const penParts = [];
                        if (penSlip > 0) penParts.push(`脚滑 -${penSlip}`);
                        if (penHypo > 0) penParts.push(`失温 -${penHypo}`);
                        if (penSelf > 0) penParts.push(`技能代偿 -${penSelf}`);
                        if (penMist > 0) penParts.push(`迷雾印记 -${penMist}`);
                        addBattleLog(battle, `⚠️ 行动削减（${penParts.join('、')}）：本回合行动次数 -${penTotal}！`);
                    }
                    battle.playerActionsLeft = acts;
                    battle.playerSpeedAcc = battle.playerSpeedAcc % refSpd;
                    addBattleLog(battle, `⚡ 【第 ${battle.round} 回合】角色可行动 ${acts} 次（累积速度 ${battle.playerSpeedAcc}/${refSpd}）。`);
                } else {
                    const achBonusActs0 = getAchievementBonusActions();
                    battle.playerActionsLeft = achBonusActs0;
                    if (achBonusActs0 > 0) {
                        addBattleLog(battle, `🌈 【万劫不灭】生效：虽累积速度 ${battle.playerSpeedAcc}/${refSpd}，仍获得额外 ${achBonusActs0} 次行动！`);
                    } else {
                        addBattleLog(battle, `⏳ 【第 ${battle.round} 回合】角色累积速度 ${battle.playerSpeedAcc}/${refSpd}，本回合速度不足。`);
                    }
                }
            }

            const wolfCount = getAliveSummons(battle).filter(s => s.type === 'wolf_pack' || s.type === 'werewolf').length;
            getAliveSummons(battle).forEach(s => {
                s.defStance = false;
                const baseSumSpd = Math.round((s.spd + (s.type === 'wolf_pack' ? wolfCount * 10 : 0)) * empMult);
                s.speedAcc = (s.speedAcc || 0) + baseSumSpd;
                if (s.speedAcc >= refSpd) {
                    s.actionsLeft = Math.floor(s.speedAcc / refSpd);
                    s.speedAcc = s.speedAcc % refSpd;
                    addBattleLog(battle, `🐾 伙伴【${s.name} Lv.${s.level}】本回合获得 ${s.actionsLeft} 次行动（可在右下角点击操控）！`);
                } else {
                    s.actionsLeft = 0;
                }
            });

            autoSelectNextAvailableActor(battle);
        }

        function startNewBattleRound() {
            const run = state.run;
            const battle = run.battle;
            const p = run.player;
            const d = getCombatPlayerStats(battle);

            if (battle.round > 1) {
                if (hasPlayerClassPassive(p, 'mage') && !battle.usedAtkSkillThisTurn && (battle.magicEnvStacks || 0) > 0) {
                    battle.magicEnvStacks = 0;
                    addBattleLog(battle, `🔮 法师被动【魔力环境】：上回合未施放攻击技能，环境层数清零！`);
                }
                if (hasPlayerClassPassive(p, 'myriad_arrows') && (battle.roundAttackCount || 0) < 10 && (battle.rapidFireStacks || 0) > 0) {
                    battle.rapidFireStacks = 0;
                    addBattleLog(battle, `🏹 万箭被动【速射】：上回合攻击次数不足 10 次，速射层数清零！`);
                }
            }
            if ((battle.playerBloodPoisonTurns || 0) > 0 && p.hp > 0) {
                battle.playerBloodPoisonTurns -= 1;
                if (battle.playerBloodPoisonTurns <= 0) {
                    if (hasPlayerClassPassive(p, 'qi_sovereign')) {
                        addBattleLog(battle, `🌌 气压诸天被动【诸天】：免疫了【血毒】倒计时机制即死！`);
                    } else {
                        p.hp = 0;
                        addBattleLog(battle, `🩸 【血毒】倒计时归零！你因血毒发作立即死亡！`);
                        handlePlayerDefeated('vampire_boss');
                        return;
                    }
                } else {
                    addBattleLog(battle, `🩸 【血毒】侵蚀中（剩余 ${battle.playerBloodPoisonTurns} 回合发作）！`);
                }
            }
            (battle.monsters || []).forEach(vm => {
                if ((vm.id === 'vampire_boss' || vm.id === 'blood_clan_hero') && vm.hp <= 0 && vm.isVampireWaitingRevive && (vm.vampireReviveTimer || 0) > 0) {
                    vm.vampireReviveTimer -= 1;
                    if (vm.vampireReviveTimer <= 0 && (vm.secondHpBar || 0) > 0) {
                        vm.isVampireWaitingRevive = false;
                        vm.hp = Math.max(1, Math.round(vm.secondHpBar));
                        vm.maxHp = Math.max(vm.maxHp, vm.hp);
                        vm.secondHpBar = 0;
                        addBattleLog(battle, `🦇 【${vm.name}】触发【真·吸血】复活！以第二血条的 ${vm.hp} 点生命重返战场！`);
                    }
                }
                if (vm.hp > 0) {
                    vm.blindFollowUsedThisRound = 0;
                    if ((vm.bloodFormTurns || 0) > 0) vm.bloodFormTurns -= 1;
                }
            });
            battle.roundAttackCount = 0;
            battle.usedAtkSkillThisTurn = false;
            battle.turnPursuitCount = 0;
            battle.pursuitDmgRedPct = 0;
            if (!hasPlayerClassPassive(p, 'pure_sword_dao')) {
                battle.swordMarkStacks = 0;
            }
            battle.swordHeartUsedThisRound = false;
            battle.swordAweUsedThisRound = false;
            if (hasPlayerClassPassive(p, 'shadow_assassin') && (battle.stealthTurns || 0) > 0) {
                battle.shadowStealthStacks = (battle.shadowStealthStacks || 0) + 1;
                const ssPct = (p.classId === 'dual_slayer' && p.isAwakened) ? 200 : 100;
                addBattleLog(battle, `🌑 影刺被动【影子操控】：持续隐身叠至 ${battle.shadowStealthStacks} 层（速度 +${battle.shadowStealthStacks * ssPct}%）！`);
            }
            if ((battle.eternalAnchorInvincTurns || 0) > 0) battle.eternalAnchorInvincTurns -= 1;
            if ((battle.brightFutureTurns || 0) > 0 && p.hp > 0) {
                battle.brightFutureTurns -= 1;
                const bfHeal = Math.max(1, Math.round(d.maxHp * (battle.brightFutureHealPct || 30) / 100));
                p.hp = Math.min(d.maxHp, p.hp + bfHeal);
                if (hasPlayerClassPassive(p, 'eternal_anchor')) {
                    battle.eternalAnchorNextBonusActs = (battle.eternalAnchorNextBonusActs || 0) + 1;
                }
                addBattleLog(battle, `⚓ 【未来可期】回血 ${bfHeal} 点（${battle.brightFutureHealPct || 30}%，剩余 ${battle.brightFutureTurns} 回合）！`);
            }
            if (hasPlayerClassPassive(p, 'fantasy_archgod') && (battle.magicEnvStacks || 0) > 0 && p.hp > 0) {
                const faPct = battle.magicEnvStacks;
                const faHp = Math.max(1, Math.round(d.maxHp * faPct / 100));
                const faSh = Math.max(1, Math.round(d.maxHp * faPct / 100));
                p.hp = Math.min(d.maxHp, p.hp + faHp);
                battle.playerShield = (battle.playerShield || 0) + faSh;
                addBattleLog(battle, `✨ 被动【幻想】强化魔力源泉：回复 ${faHp} 点血量并获得 ${faSh} 点护盾（${faPct}%）！`);
            }
            if ((battle.dharmaBodyTurns || 0) > 0) battle.dharmaBodyTurns -= 1;
            if ((battle.shadowDevourTurns || 0) > 0) battle.shadowDevourTurns -= 1;
            if ((battle.pureSwordTurns || 0) > 0) {
                battle.pureSwordTurns -= 1;
                if (battle.pureSwordTurns <= 0) battle.pureSwordStacks = 0;
            }
            if ((battle.pureDaoTurns || 0) > 0) battle.pureDaoTurns -= 1;
            if ((battle.qiShieldTurns || 0) > 0) {
                battle.qiShieldTurns -= 1;
                if (battle.qiShieldTurns <= 0) battle.qiShield = 0;
            }
            if (hasPlayerClassPassive(p, 'qi_sovereign') && p.hp > 0) {
                const baseMaxMp = d.baseMaxMp || d.maxMp;
                const qiPct = p.isAwakened ? 0.10 : 0.05;
                const qiGain = Math.max(1, Math.round(baseMaxMp * qiPct));
                const mpSpace = Math.max(0, baseMaxMp - p.mp);
                const mpAdd = Math.min(mpSpace, qiGain);
                const mpOver = Math.max(0, qiGain - mpAdd);
                p.mp += mpAdd;
                let shAdded = mpOver;
                if (p.isAwakened) {
                    const hpSpace = Math.max(0, d.maxHp - p.hp);
                    const hpAdd = Math.min(hpSpace, qiGain);
                    const hpOver = Math.max(0, qiGain - hpAdd);
                    p.hp += hpAdd;
                    shAdded += hpOver;
                }
                if (shAdded > 0) {
                    battle.qiShield = (battle.qiShield || 0) + shAdded;
                    battle.qiShieldTurns = 2;
                }
                addBattleLog(battle, `☯️ 被动【气压】：回复 ${qiGain} 点真气${p.isAwakened ? '与等量血量' : ''}${shAdded > 0 ? `，溢出 ${shAdded} 转为【真气护盾】(2回)` : ''}！`);
            }
            if (battle.demonRealmActive) {
                const curEnv = battle.magicEnvStacks || 0;
                if (curEnv <= 0 && !(hasPlayerClassPassive(p, 'fantasy_archgod') && p.isAwakened)) {
                    battle.demonRealmActive = false;
                    battle.demonRealmPeakStacks = 0;
                    addBattleLog(battle, `🌌 【魔界领域】随【魔力环境】清零而消散！`);
                } else if (curEnv > (battle.demonRealmPeakStacks || 0)) {
                    battle.demonRealmPeakStacks = curEnv;
                }
            }
            if ((battle.meditationTurns || 0) > 0 && p.hp > 0) {
                battle.meditationTurns -= 1;
                const medMp = Math.max(1, Math.round(d.spi * (1 + 0.5 * ((battle.meditationLv || 1) - 1))));
                p.mp = Math.min(d.maxMp, p.mp + medMp);
                addBattleLog(battle, `🧘 【冥想】回蓝 +${medMp}（剩余 ${battle.meditationTurns} 回合）！`);
            }
            if ((battle.immortalCultTurns || 0) > 0 && p.hp > 0) {
                battle.immortalCultTurns -= 1;
                const icPct = 0.10 + Math.floor(((battle.immortalCultLv || 1) - 1) / 5) * 0.05;
                const icMp = Math.max(1, Math.round(d.maxMp * icPct));
                p.mp = Math.min(d.maxMp, p.mp + icMp);
                addBattleLog(battle, `☯️ 【修仙】每回合回复 ${icMp} 点真气（${Math.round(icPct * 100)}%，剩余 ${battle.immortalCultTurns} 回合）！`);
            }
            if ((battle.holdShieldTurns || 0) > 0 && p.hp > 0) {
                battle.holdShieldTurns -= 1;
                const hsHeal = Math.max(1, Math.round(d.def * (1 + Math.floor(((battle.holdShieldLv || 1) - 1) / 3) * 0.5)));
                p.hp = Math.min(d.maxHp, p.hp + hsHeal);
                addBattleLog(battle, `🛡️ 【持盾】每回合回复 ${hsHeal} 点生命（剩余 ${battle.holdShieldTurns} 回合）！`);
            }
            if ((battle.palmQiTurns || 0) > 0) battle.palmQiTurns -= 1;
            if ((battle.finishingBlowTurns || 0) > 0) battle.finishingBlowTurns -= 1;
            if ((battle.pursuitLinkTurns || 0) > 0) battle.pursuitLinkTurns -= 1;
            if ((battle.battleFervorTurns || 0) > 0) battle.battleFervorTurns -= 1;
            if ((battle.warGodTurns || 0) > 0) battle.warGodTurns -= 1;
            if ((battle.arrowGodTurns || 0) > 0) battle.arrowGodTurns -= 1;
            if ((battle.quickReloadTurns || 0) > 0) {
                battle.quickReloadTurns -= 1;
                if (battle.quickReloadTurns <= 0) battle.quickReloadHitRedPct = 0;
            }
            if ((battle.pursuitShieldTurns || 0) > 0) {
                battle.pursuitShieldTurns -= 1;
            }
            // 堡垒被动【堡垒】：每回合结束回复 5% 最大生命
            if (hasPlayerClassPassive(p, 'fortress') && p.hp > 0) {
                const fHeal = Math.max(1, Math.round(d.maxHp * 0.05));
                p.hp = Math.min(d.maxHp, p.hp + fHeal);
                addBattleLog(battle, `🏰 被动【堡垒】生效：回复 ${fHeal} 点生命（5% 最大生命）！`);
            }
            // 掌气者被动【气海】：每回合额外回复 5% 真气上限
            if (hasPlayerClassPassive(p, 'qi_master') && !isPrecisionPlayer(p) && p.hp > 0) {
                const qRegen = Math.max(1, Math.round(d.maxMp * 0.05));
                p.mp = Math.min(d.maxMp, p.mp + qRegen);
                addBattleLog(battle, `🌊 被动【气海】生效：回复 ${qRegen} 点真气（5% 上限）！`);
            }
            // 步枪手【快速上膛】达最低扣命中后获得的每回合精准回复 Buff
            if ((battle.quickReloadBuffTurns || 0) > 0 && isPrecisionPlayer(p)) {
                battle.quickReloadBuffTurns -= 1;
                const addP = battle.quickReloadPrecPerTurn || 3;
                p.mp = Math.min(d.maxMp, (p.mp || 0) + addP);
                addBattleLog(battle, `🔫 【快速上膛】Buff 生效：回复 +${addP} 点精准（剩余 ${battle.quickReloadBuffTurns} 回合）！`);
            }
            // 审判者【缓慢治疗】/【圣雨】我方持续回复
            if ((battle.slowHealAllyTurns || 0) > 0 && (battle.slowHealAllyStacks || 0) > 0 && p.hp > 0) {
                const shTick = Math.max(1, Math.round(d.spi * (battle.slowHealAllyMult || 0.2) * battle.slowHealAllyStacks));
                p.hp = Math.min(d.maxHp, p.hp + shTick);
                battle.slowHealAllyTurns -= 1;
                if (battle.slowHealAllyTurns <= 0) battle.slowHealAllyStacks = 0;
                addBattleLog(battle, `💚 【缓慢治疗】生效：回复 ${shTick} 点生命！`);
            }
            if ((battle.holyRainAllyTurns || 0) > 0 && (battle.holyRainAllyStacks || 0) > 0 && !isPrecisionPlayer(p)) {
                const hrTick = Math.max(1, Math.round(d.spi * (battle.holyRainAllyMult || 0.2) * battle.holyRainAllyStacks));
                p.mp = Math.min(d.maxMp, p.mp + hrTick);
                battle.holyRainAllyTurns -= 1;
                if (battle.holyRainAllyTurns <= 0) battle.holyRainAllyStacks = 0;
                addBattleLog(battle, `💧 【圣雨】生效：回复 ${hrTick} 点圣力！`);
            }
            // 审判者【毒奶】敌方持续扣血/扣蓝
            getAliveMonsters(battle).forEach(m => {
                if ((m.slowHealEnemyTurns || 0) > 0 && (m.slowHealEnemyStacks || 0) > 0) {
                    const dot = Math.max(1, Math.round(d.spi * (m.slowHealEnemyMult || 0.2) * m.slowHealEnemyStacks));
                    inflictDirectDamageToMonster(battle, m, dot);
                    m.slowHealEnemyTurns -= 1;
                    if (m.slowHealEnemyTurns <= 0) m.slowHealEnemyStacks = 0;
                    addBattleLog(battle, `☠️ 【毒奶·缓慢治疗】对【${m.name}】造成 ${dot} 点无视防御伤害！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if (m.hp > 0 && (m.holyRainEnemyTurns || 0) > 0 && (m.holyRainEnemyStacks || 0) > 0) {
                    const drain = Math.max(1, Math.round(d.spi * (m.holyRainEnemyMult || 0.2) * m.holyRainEnemyStacks));
                    const mpLost = Math.min(m.mp || 0, drain);
                    m.mp = Math.max(0, (m.mp || 0) - mpLost);
                    const truePart = drain - mpLost;
                    if (truePart > 0) inflictDirectDamageToMonster(battle, m, truePart);
                    m.holyRainEnemyTurns -= 1;
                    if (m.holyRainEnemyTurns <= 0) m.holyRainEnemyStacks = 0;
                    addBattleLog(battle, `🌧️ 【毒奶·圣雨】扣除【${m.name}】${mpLost} 蓝量${truePart > 0 ? `并转 ${truePart} 真伤` : ''}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if ((m.mindChaosTurns || 0) > 0) m.mindChaosTurns -= 1;
            });
            // 回合衰减：血盾 / 绝望之盾 / 作死 / 应激 / 连携 / 连发
            if ((battle.bloodShieldTurns || 0) > 0) { battle.bloodShieldTurns -= 1; if (battle.bloodShieldTurns <= 0) battle.bloodShield = 0; }
            if ((battle.despairShieldTurns || 0) > 0) { battle.despairShieldTurns -= 1; if (battle.despairShieldTurns <= 0) { battle.despairShieldDefAdd = 0; battle.despairShieldHealPct = 0; } }
            if ((battle.courtingDeathTurns || 0) > 0) { battle.courtingDeathTurns -= 1; if (battle.courtingDeathTurns <= 0) { battle.courtingDeathDefAdd = 0; } }
            if ((battle.stressTurns || 0) > 0) { battle.stressTurns -= 1; if (battle.stressTurns <= 0) battle.stressStacks = 0; }
            if ((battle.synergyTurns || 0) > 0) { battle.synergyTurns -= 1; if (battle.synergyTurns <= 0) battle.synergyStacks = 0; }
            if ((battle.rapidBurstTurns || 0) > 0) { battle.rapidBurstTurns -= 1; if (battle.rapidBurstTurns <= 0) battle.rapidBurstStacks = 0; }
            battle.enemyActedThisRound = false;
            battle.monstersAllocatedThisRound = false;
            battle.gayTriggeredThisRound = 0;

            if (battle.round > 5) {
                getAliveMonsters(battle).forEach(m => {
                    if (m.id === 'werewolf_elite' && !m.werewolfTransformed) {
                        m.werewolfTransformed = true;
                        m.maxHp = Math.round(m.maxHp * 1.5);
                        m.hp = Math.round(m.hp * 1.5);
                        m.hit = Math.round(m.hit * 1.5);
                        m.eva = Math.round(m.eva * 1.5);
                        addBattleLog(battle, `🌕 【${m.name}】满 5 回合触发被动【化狼】变身，全属性提升 +50%！`);
                    }
                });
                getAliveSummons(battle).forEach(s => {
                    if (s.type === 'werewolf' && !s.transformed) {
                        s.transformed = true;
                        s.maxHp = Math.round(s.maxHp * 1.5);
                        s.hp = Math.round(s.hp * 1.5);
                        s.atk = Math.round(s.atk * 1.5);
                        s.spd = Math.round(s.spd * 1.5);
                        addBattleLog(battle, `🌕 友方【${s.name}】满 5 回合触发【化狼】变身，全属性提升 +50%！`);
                    }
                });
            }

            const worldBoss = getAliveMonsters(battle).find(m => m.id === 'world_consciousness');
            if (worldBoss) {
                if (battle.round > 20) {
                    if (hasPlayerClassPassive(p, 'qi_sovereign')) {
                        addBattleLog(battle, `🌌 气压诸天被动【诸天】：免疫了【世界意识·归纳】超 20 回合机制必杀！`);
                    } else {
                        p.hp = 0;
                        getAliveSummons(battle).forEach(s => { s.hp = 0; });
                        addBattleLog(battle, `🌌 【世界意识】触发终局被动【归纳】：已超过 20 回合未被击败，闯关失败！`);
                        handlePlayerDefeated('world_consciousness');
                        return;
                    }
                }
                const healW = Math.round(worldBoss.maxHp * 0.10);
                worldBoss.hp = Math.min(worldBoss.maxHp, worldBoss.hp + healW);
                const repelDmg = Math.max(1, Math.round(worldBoss.maxMp * 0.01));
                applyIncomingDamageToPlayer(battle, repelDmg, null, true);
                getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - repelDmg); });
                addBattleLog(battle, `🌌 【世界意识】被动【异世界至高】回复 ${healW} 生命，被动【排斥异己】对全场敌方造成 ${repelDmg} 点（1%蓝量）伤害！`);
                if (isPlayerTrulyDefeated(battle)) {
                    handlePlayerDefeated('world_consciousness');
                    return;
                }
            }

            recalcMonstersDynamicStats(battle);
            planMonstersIntent(battle);

            if (hasPlayerClassPassive(p, 'qigong')) {
                const qiRec = Math.round(d.maxMp * 0.10);
                p.mp = Math.min(d.maxMp, p.mp + qiRec);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `☯️ 被动【血气相连】自动回复了 ${qiRec} 点真气（10%）。`);
            }
            if (hasPlayerClassPassive(p, 'archmage') && (battle.magicEnvStacks || 0) > 0) {
                const manaRec = Math.max(1, Math.round(d.maxMp * (battle.magicEnvStacks * 0.01)));
                p.mp = Math.min(d.maxMp, p.mp + manaRec);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `🔮 被动【魔力源泉】(${battle.magicEnvStacks}层环境)自动回复了 ${manaRec} 点魔力！`);
            }
            if (hasPlayerClassPassive(p, 'knight')) {
                const hpRec = Math.round(d.maxHp * 0.05);
                p.hp = Math.min(d.maxHp, p.hp + hpRec);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `🛡️ 骑士被动【气血冲天】自动回复了 ${hpRec} 点生命值（5%）。`);
            }
            if (hasPlayerClassPassive(p, 'qi_refining')) {
                const shAdd = Math.round(d.maxMp * 0.10);
                const shDef = Math.round(d.maxMp * 0.20);
                battle.playerShield = (battle.playerShield || 0) + shAdd;
                battle.playerShieldDef = Math.max(battle.playerShieldDef || 0, shDef);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `☯️ 练气期被动【气道通神】：自动生成 ${shAdd} 点护盾（护盾防御 ${shDef}）！`);
            }
            if (battle.compressedQiPendingDmg && battle.compressedQiPendingDmg > 0) {
                const cDmg = battle.compressedQiPendingDmg;
                battle.compressedQiPendingDmg = 0;
                getAliveMonsters(battle).forEach(m => {
                    const dealt = dealPlayerDamageToMonster(battle, m, cDmg, false, 1.0);
                    addBattleLog(battle, `💥 【压缩真气】次轮引爆！对【${m.name}】造成 ${dealt} 点巨额伤害！`);
                    checkMonsterDeathOrPhase(battle, m);
                });
            }
            if (battle.bloodAuraStacks && battle.bloodAuraStacks > 0) {
                const auraDmg = Math.max(1, Math.round(d.maxHp * 0.10 * battle.bloodAuraStacks));
                getAliveMonsters(battle).forEach(m => {
                    inflictDirectDamageToMonster(battle, m, auraDmg);
                    addBattleLog(battle, `🩸 【气血光环(${battle.bloodAuraStacks}层)】对【${m.name}】造成 ${auraDmg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, m);
                });
            }
            getAliveSummons(battle).forEach(s => {
                if (s.type === 'stone_spirit') {
                    const rec = Math.round(s.maxHp * 0.10);
                    s.hp = Math.min(s.maxHp, s.hp + rec);
                }
                if (s.tauntTurns > 0) s.tauntTurns -= 1;
                if (s.skillCooldowns) {
                    Object.keys(s.skillCooldowns).forEach(k => {
                        if (s.skillCooldowns[k] > 0) s.skillCooldowns[k] -= 1;
                    });
                }
            });

            const paladin = getActivePaladin(battle);
            if (paladin && paladin.hp <= 0 && p.hp > 0) {
                paladin.reviveTimer += 1;
                if (paladin.reviveTimer >= 2) {
                    paladin.hp = paladin.maxHp;
                    paladin.reviveTimer = 0;
                    addClassProficiency(p.classId, 1);
                    addBattleLog(battle, `✨ 【同生共死】触发：圣骑士满血（${paladin.maxHp}）复活！`);
                }
            } else if (paladin && paladin.hp > 0 && p.hp <= 0) {
                battle.playerReviveTimer = (battle.playerReviveTimer || 0) + 1;
                if (battle.playerReviveTimer >= 2) {
                    p.hp = d.maxHp;
                    battle.playerReviveTimer = 0;
                    battle.activeActorUid = 'player';
                    addClassProficiency(p.classId, 1);
                    addBattleLog(battle, `✨ 【同生共死】触发：圣骑士坚守 2 回合，你已满血（${d.maxHp}）复活重返战场！`);
                } else {
                    addBattleLog(battle, `⏳ 【同生共死】圣骑士正在坚守（距离你满血复活还需 ${2 - battle.playerReviveTimer} 回合）...`);
                }
            }

            if (battle.playerHolyHealTurns > 0) {
                battle.playerHolyHealTurns -= 1;
                if (battle.holyHealMode === 'mage_dmg') {
                    battle.holyDmgBonus = battle.playerHolyHealVal;
                    addBattleLog(battle, `🔥 法师【圣愈术】持续增伤生效：本回合伤害额外 +${battle.holyDmgBonus}（剩余 ${battle.playerHolyHealTurns} 回合）！`);
                } else {
                    p.hp = Math.min(d.maxHp, p.hp + battle.playerHolyHealVal);
                    if (battle.holyHealMode === 'priest_ally') {
                        getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + battle.playerHolyHealVal); });
                    }
                    addBattleLog(battle, `💚 【圣愈术】持续生效，回复了 ${battle.playerHolyHealVal} 点生命值（剩余 ${battle.playerHolyHealTurns} 回合）。`);
                }
                if (battle.playerHolyHealTurns === 0) battle.holyDmgBonus = 0;
            }
            // 被动【领域】回合初伤害（基础剩余蓝×0.1 / 气功师蓝上限×0.3；剑客改为每次行动触发）
            const domainSk = p.learnedSkills.find(s => s.id === 'domain_passive');
            if (domainSk && !isSkillExclusiveActive(p, 'domain_passive', 'swordsman')) {
                const isQi = isSkillExclusiveActive(p, 'domain_passive', 'qigong');
                const domDmg = Math.max(1, Math.round((isQi ? d.maxMp * 0.30 : p.mp * 0.10) * getPublicSkillProfInfo('domain_passive').mult));
                getAliveMonsters(battle).forEach(m => {
                    inflictDirectDamageToMonster(battle, m, domDmg);
                    checkMonsterDeathOrPhase(battle, m);
                });
                addPublicSkillProficiency('domain_passive', 1);
                addBattleLog(battle, `🌐 被动【领域】生效：对敌方全体造成 ${domDmg} 点伤害！`);
            }

            if (battle.playerBleedStacks > 0) {
                const bleedTotal = Math.round(battle.playerBleedDmg * battle.playerBleedStacks);
                applyIncomingDamageToPlayer(battle, bleedTotal, null);
                addBattleLog(battle, `🩸 你受到【流血(${battle.playerBleedStacks}层)】无视防御伤害 -${bleedTotal}！`);
                if (isPlayerTrulyDefeated(battle)) { handlePlayerDefeated(); return; }
            }
            if (battle.playerMiasmaStacks > 0) {
                const miasmaTotal = Math.max(1, Math.round(battle.playerMiasmaDmg * battle.playerMiasmaStacks));
                applyIncomingDamageToPlayer(battle, miasmaTotal, null);
                addBattleLog(battle, `👻 你受到【鬼气蔓延(${battle.playerMiasmaStacks}层)】无视防御伤害 -${miasmaTotal}！`);
                if (isPlayerTrulyDefeated(battle)) { handlePlayerDefeated(); return; }
            }

            getAliveMonsters(battle).forEach(m => {
                if (m.invincibleTurns && m.invincibleTurns > 0) return;
                if (m.erosionTurns > 0 && m.erosionStacks > 0) {
                    const valM = m.erosionValMult || 1;
                    const dotDmg = Math.max(1, Math.round(d.spi * 1 * valM * m.erosionStacks));
                    inflictDirectDamageToMonster(battle, m, dotDmg);
                    m.erosionTurns -= 1;
                    if (m.erosionTurns <= 0) m.erosionStacks = 0;
                    addBattleLog(battle, `🟣 【${m.name}】受到【魔力侵蚀】固定真伤 -${dotDmg}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if (m.chainLinkTurns > 0) {
                    m.chainLinkTurns -= 1;
                    if (m.chainLinkTurns <= 0) m.chainLinked = false;
                }
                if (m.shadowEraseTurns > 0) {
                    m.shadowEraseTurns -= 1;
                }
                if (m.bleedStacks > 0 && m.bleedDmg > 0) {
                    const bDmg = Math.max(1, Math.round(m.bleedDmg * m.bleedStacks));
                    inflictDirectDamageToMonster(battle, m, bDmg);
                    addBattleLog(battle, `🩸 【${m.name}】受到【流血(${m.bleedStacks}层)】无视防御伤害 -${bDmg}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if (m.traumaStacks > 0 && m.traumaDmg > 0) {
                    const tDmg = Math.max(1, Math.round(m.traumaDmg * m.traumaStacks));
                    inflictDirectDamageToMonster(battle, m, tDmg);
                    addBattleLog(battle, `🧠 【${m.name}】受到【精神创伤(${m.traumaStacks}层)】无视防御伤害 -${tDmg}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if (m.miasmaStacks > 0 && m.miasmaDmg > 0) {
                    const mDmg = Math.max(1, Math.round(m.miasmaDmg * m.miasmaStacks));
                    inflictDirectDamageToMonster(battle, m, mDmg);
                    const miasmaName = getFormattedSkillName(p, 'ghost_miasma', '鬼气蔓延');
                    addBattleLog(battle, `🌊 【${m.name}】受到【${miasmaName}(${m.miasmaStacks}层)】无视防御伤害 -${mDmg}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if ((m.fireSpiritFireStacks || 0) > 0 && m.hp > 0) {
                    const fsFireDmg = Math.max(1, Math.round((m.fireSpiritFireSpi || 100) * m.fireSpiritFireStacks));
                    inflictDirectDamageToMonster(battle, m, fsFireDmg);
                    addBattleLog(battle, `🔥 【${m.name}】受到火精灵【火(${m.fireSpiritFireStacks}层)】灼烧伤害 -${fsFireDmg}！`);
                    checkMonsterDeathOrPhase(battle, m);
                }
                if (m.heavyWoundTurns > 0) {
                    m.heavyWoundTurns -= 1;
                    if (m.heavyWoundTurns === 0 && m.heavyWoundLostMaxHp > 0) {
                        m.maxHp += m.heavyWoundLostMaxHp;
                        m.heavyWoundLostMaxHp = 0;
                    }
                }
                // 五行 Debuff 回合结算（火行真伤 + 水/土/金/木持续递减）
                if (m.wx) {
                    if (m.wx.fire && m.wx.fire.stacks > 0 && m.wx.fire.turns > 0) {
                        const fMult = m.wx.fire.double ? 2 : 1;
                        const fDmg = Math.max(1, Math.round(d.spi * 1 * m.wx.fire.stacks * fMult));
                        inflictDirectDamageToMonster(battle, m, fDmg);
                        addBattleLog(battle, `🔥 【${m.name}】受到五行【火(${m.wx.fire.stacks}层)】灼烧伤害 -${fDmg}！`);
                        checkMonsterDeathOrPhase(battle, m);
                        m.wx.fire.turns -= 1;
                        if (m.wx.fire.turns <= 0 && !m.wx.cycleActive) m.wx.fire = null;
                    }
                    ['water', 'earth', 'metal', 'wood'].forEach(k => {
                        if (m.wx[k]) {
                            if (m.wx[k].turns > 0) {
                                m.wx[k].turns -= 1;
                                if (m.wx[k].turns <= 0 && !m.wx.cycleActive && !(m.wx[k].breakTurns > 0) && !(m.wx[k].vulnTurns > 0)) {
                                    m.wx[k] = null;
                                }
                            }
                            if (m.wx[k] && m.wx[k].breakTurns > 0) m.wx[k].breakTurns -= 1;
                            if (m.wx[k] && m.wx[k].vulnTurns > 0) m.wx[k].vulnTurns -= 1;
                        }
                    });
                }
            });

            // 【信息差】延迟 1 回合的友方行动结算
            if (Array.isArray(battle.infoCocoonDelayedQueue) && battle.infoCocoonDelayedQueue.length > 0 && !isPlayerTrulyDefeated(battle) && getAliveMonsters(battle).length > 0) {
                const delayedActs = battle.infoCocoonDelayedQueue.splice(0);
                battle._flushingInfoDelay = true;
                addBattleLog(battle, `🌫️ 【信息差】上回合延迟的 ${delayedActs.length} 次指令开始结算！`);
                for (const da of delayedActs) {
                    if (isPlayerTrulyDefeated(battle) || getAliveMonsters(battle).length === 0) break;
                    battle.activeActorUid = 'player';
                    battle.playerActionsLeft = Math.max(1, battle.playerActionsLeft || 0);
                    if (da.type === 'basic') playerDoBasicAttack(true);
                    else if (da.type === 'skill') playerDoSkill(da.skillId, da.forcedSide, true);
                }
                battle._flushingInfoDelay = false;
                battle.playerActionsLeft = 0;
                if (checkAllMonstersCleared(battle)) return;
                if (isPlayerTrulyDefeated(battle)) { handlePlayerDefeated(); return; }
            }

            // Epic 4 回合开始机制结算
            if ((battle.playerMetalVulnTurns || 0) > 0) battle.playerMetalVulnTurns -= 1;
            if ((battle.playerMistMarkTurns || 0) > 0) {
                battle.playerMistMarkTurns -= 1;
                battle.playerActionDebt = (battle.playerActionDebt || 0) + 1;
            }
            battle.monsters.forEach(m => {
                if (m.hp <= 0 && !m.escaped && m.id === 'virtual_person' && (m.virtualReviveTimer || 0) > 0) {
                    m.virtualReviveTimer -= 1;
                    if (m.virtualReviveTimer <= 0 && getAliveMonsters(battle).some(x => x.id === 'info_cocoon_calamity')) {
                        m.hp = m.maxHp; m.mp = m.maxMp; m._deathEffectsDone = false;
                    }
                }
                if (m.hp <= 0 && !m.escaped && m.id === 'civilization_boss' && (m.civReviveTimer || 0) > 0) {
                    m.civReviveTimer -= 1;
                    const parentAlive = getAliveMonsters(battle).some(x => x.uid === m.parentPlanetUid);
                    if (m.civReviveTimer <= 0 && parentAlive) {
                        m.hp = m.maxHp; m.mp = m.maxMp; m._deathEffectsDone = false;
                        addBattleLog(battle, `🏛️ 【文明】触发【生命自有出路】：依托母星满状态复活！`);
                    }
                }
            });
            const roundAliveSnap = [...getAliveMonsters(battle)];
            const hasAnyStarAlive = roundAliveSnap.some(x => x.id === 'gravity_star_hero' || (x.id === 'gravity_chaos_disaster' && x.gravityForm === 'star'));
            roundAliveSnap.forEach(m => {
                if (m.hp <= 0) return;
                if ((m.mistFormTurns || 0) > 0) m.mistFormTurns -= 1;
                if ((m.mistBodyTurns || 0) > 0) m.mistBodyTurns -= 1;
                if ((m.beastInstinctTurns || 0) > 0) m.beastInstinctTurns -= 1;
                if (m.id === 'gravity_chaos_disaster') {
                    const multS = (m.gravityForm === 'meteorite' || m.gravityForm === 'star') ? 2 : 1;
                    const extraM = m.gravityExtraMeteoriteNext ? 1 : 0;
                    m.gravityExtraMeteoriteNext = (m.gravityForm === 'meteorite');
                    summonMeteorites(battle, m.level, (1 + extraM) * multS, m);
                    if (Math.random() < 0.20 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('satellite_boss', m.level, 1.0, true));
                    if (Math.random() < 0.10 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('planet_boss', m.level, 1.0, true));
                    if (Math.random() < 0.05 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('gravity_star_hero', m.level, 1.0, true));
                } else if (m.id === 'planet_boss') {
                    if (hasAnyStarAlive) addPlanetTech(battle, m, 1);
                    if ((m.techBurstTurnsLeft || 0) > 0) {
                        m.techBurstTurnsLeft -= 1;
                        addPlanetTech(battle, m, 4);
                    }
                    const satBlock = getAliveMonsters(battle).some(x => x.id === 'satellite_boss');
                    if (!satBlock) {
                        const mets = getAliveMonsters(battle).filter(x => x.id === 'meteorite_elite');
                        if (mets.length > 0 && p.hp > 0) {
                            const pm = mets[Math.floor(Math.random() * mets.length)];
                            const pEffDef = getEffectivePlayerDef(battle, d.def);
                            const pullD = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.max(1, (pm.massStacks || 1) * pm.atk), pEffDef, false, 1.0), pm);
                            addCelestialMass(battle, pm, -1, 'pulled');
                            addBattleLog(battle, `☄️ 【行星】牵引【陨石】撞击，对你造成 ${pullD} 点伤害！`);
                        }
                    }
                } else if (m.id === 'civilization_boss') {
                    const par = getAliveMonsters(battle).find(x => x.uid === m.parentPlanetUid);
                    if (par) addPlanetTech(battle, par, 1);
                } else if (m.id === 'gravity_star_hero') {
                    summonMeteorites(battle, m.level, 2, m);
                    getAliveMonsters(battle).forEach(pl => {
                        if (pl.id === 'planet_boss') addCelestialMass(battle, pl, 1, 'sunlight');
                    });
                    if ((m.massStacks || 0) > 100) addCelestialMass(battle, m, 1, 'star_grow');
                } else if (m.id === 'trisolaris_hero') {
                    m.shield = clampSafeCombatVal((m.techStacks || 0) * m.atk);
                    if (m.trisolarisEra === 'stable') {
                        m.techStacks = (m.techStacks || 0) + 10;
                        m.trisolarisEraTurns = (m.trisolarisEraTurns || 1) - 1;
                        if (m.trisolarisEraTurns <= 0) {
                            m.trisolarisEra = 'chaotic';
                            m.trisolarisEraTurns = 5;
                            addBattleLog(battle, `🌪️ 【三体文明】进入【乱纪元】（5回合：减伤50%且免疫Debuff）！`);
                        }
                    } else {
                        m.trisolarisEraTurns = (m.trisolarisEraTurns || 1) - 1;
                        if (m.trisolarisEraTurns <= 0) {
                            m.trisolarisEra = 'stable';
                            m.trisolarisEraTurns = 5;
                            m.hp = m.maxHp; m.mp = m.maxMp;
                            addBattleLog(battle, `☀️ 【三体文明】重回【恒纪元】：生命与蓝量全满！`);
                        }
                    }
                } else if (m.id === 'neutron_star_hero') {
                    const mets = getAliveMonsters(battle).filter(x => x.id === 'meteorite_elite');
                    if (mets.length >= 5) {
                        mets.slice(0, 5).forEach(mt => { mt._evolvedAway = true; mt.hp = 0; });
                        addBattleLog(battle, `💫 【中子星】吞噬了 5 颗【陨石】以维持稳定！`);
                    } else {
                        addCelestialMass(battle, m, -50, 'neutron_decay');
                    }
                } else if (m.id === 'black_hole_disaster') {
                    m.massStacks = Math.max(0, (m.massStacks || 0) - 100);
                    if (m.massStacks <= 0) {
                        m.hp = 0;
                        addBattleLog(battle, `🕳️ 天灾【黑洞】质量归零，霍金蒸发消散！`);
                        checkMonsterDeathOrPhase(battle, m);
                    }
                }
            });
            const aliveStarsNow = getAliveMonsters(battle).filter(x => x.id === 'gravity_star_hero');
            if (aliveStarsNow.length > 3 && !getAliveMonsters(battle).some(x => x.id === 'trisolaris_hero')) {
                const tri = createMonsterInstance('trisolaris_hero', aliveStarsNow[0].level, 1.0, true);
                tri.shield = clampSafeCombatVal(50 * tri.atk);
                battle.monsters.push(tri);
                addBattleLog(battle, `🛸 场上【恒星】超过 3 颗，触发【三体系统】召唤英雄【三体文明 Lv.${tri.level}】！`);
            }
            const aliveNeutrons = getAliveMonsters(battle).filter(x => x.id === 'neutron_star_hero');
            if (aliveNeutrons.length >= 2) {
                const nLv = aliveNeutrons[0].level;
                aliveNeutrons.slice(0, 2).forEach(ns => { ns._evolvedAway = true; ns.hp = 0; });
                battle.monsters.push(createMonsterInstance('black_hole_disaster', nLv, 1.0, true));
                addBattleLog(battle, `🕳️ 两颗【中子星】发生引力碰撞合并，坍缩为天灾【黑洞 Lv.${nLv}】！`);
            }
            recalcMonstersDynamicStats(battle);

            if (checkAllMonstersCleared(battle)) return;

            const alive = getAliveMonsters(battle);
            const enemyMaxSpd = Math.max(...alive.map(m => m.spd));

            const pAbsSk = p.learnedSkills.find(s => s.id === 'absolute_first');
            let pFirstPrio = 0;
            let pAbsLv = 0;
            if (pAbsSk) {
                const profLv = typeof getPublicSkillProfInfo === 'function' ? getPublicSkillProfInfo('absolute_first').level : 0;
                pFirstPrio = Math.min(5, Math.max(1, profLv + 1));
                pAbsLv = pAbsSk.level;
            } else if (battle.round === 1 && battle.forcePlayerFirst) {
                pFirstPrio = 1; pAbsLv = 1;
            }
            let eFirstPrio = 0;
            let eAbsLv = 0;
            alive.forEach(em => {
                let pr = 0;
                if (em.id === 'gravity_chaos_disaster' || em.id === 'black_hole_disaster' || (em.tier === '天灾' && em.hasFirstStrike)) pr = 4;
                else if (em.id === 'info_cocoon_calamity' || (em.tier === '人祸' && em.hasFirstStrike)) pr = 3;
                else if (em.id === 'esper_elite' || em.id === 'law_manipulator') pr = 1;
                if (pr > 0) {
                    const lv = getMonsterSkillLevel(em);
                    if (pr > eFirstPrio || (pr === eFirstPrio && lv > eAbsLv)) {
                        eFirstPrio = pr;
                        eAbsLv = lv;
                    }
                }
            });

            let playerGoesFirst = d.spd >= enemyMaxSpd;
            if (battle.round === 1 && (pFirstPrio > 0 || eFirstPrio > 0)) {
                if (pFirstPrio > eFirstPrio || (pFirstPrio === eFirstPrio && pAbsLv > eAbsLv)) {
                    playerGoesFirst = true;
                    if (pAbsSk) addPublicSkillProficiency('absolute_first', 1);
                    addBattleLog(battle, `⚡ 先手优先级判定胜出（我方 阶位${pFirstPrio}·Lv.${pAbsLv} > 敌方 阶位${eFirstPrio}·Lv.${eAbsLv}）：我方获得第 1 回合绝对先手！`);
                } else if (eFirstPrio > pFirstPrio || (eFirstPrio === pFirstPrio && eAbsLv > pAbsLv)) {
                    playerGoesFirst = false;
                    if (pAbsSk) addPublicSkillProficiency('absolute_first', 1);
                    addBattleLog(battle, `⚡ 敌方先手优先级压制（敌方 阶位${eFirstPrio}·Lv.${eAbsLv} > 我方 阶位${pFirstPrio}·Lv.${pAbsLv}）：第 1 回合由敌方优先行动！`);
                } else {
                    if (pAbsSk) addPublicSkillProficiency('absolute_first', 1);
                    addBattleLog(battle, `⚡ 双方先手优先级与技能等级完全相同（阶位${pFirstPrio}·Lv.${pAbsLv}），改为对比速度（我方 ${d.spd} vs 敌方 ${enemyMaxSpd}）！`);
                }
            }

            if (battle.round === 1 && hasPlayerClassPassive(p, 'war_god_demon')) {
                if (playerGoesFirst) {
                    battle.warGodDemonFirstActs = 3;
                    addBattleLog(battle, `⚔️ 好战神魔被动【乘胜追击】生效：我方先手，首回合行动次数 +3！`);
                } else {
                    battle.pursuitDmgRedPct = p.isAwakened ? 95 : 80;
                    if (p.isAwakened) {
                        battle.pursuitShieldTurns = 1;
                        battle.playerShield = (battle.playerShield || 0) + d.maxHp;
                        addBattleLog(battle, `⚔️ 觉醒【乘胜追击】生效：敌方先手，首回合减伤 95% 并获得 ${d.maxHp} 点护盾！`);
                    } else {
                        addBattleLog(battle, `⚔️ 好战神魔被动【乘胜追击】生效：敌方先手，首回合受到伤害 -80%！`);
                    }
                }
            }
            if (playerGoesFirst) {
                allocatePlayerActions(battle);
                if (getTotalFriendlyActionsLeft(battle) === 0) {
                    battle.enemyActedThisRound = true;
                    executeMonstersTurn();
                }
            } else {
                if (battle.round > 1 || eAbsLv <= 0) {
                    addBattleLog(battle, `💨 敌方最高速度(${enemyMaxSpd})高于我方(${d.spd})，敌方先手行动！`);
                }
                battle.enemyActedThisRound = true;
                executeMonstersTurn(true);
            }

            renderRunView();
        }
        
        function canTargetMonster(battle, targetMonster) {
            const alive = getAliveMonsters(battle);
            // 【世界意识】被动【保护世界】：场上有其他怪物时不会受到攻击
            if (targetMonster.id === 'world_consciousness') {
                const others = alive.filter(m => m.id !== 'world_consciousness');
                if (others.length > 0) {
                    showToast('被动【保护世界】：在场上还有其他怪物存活时，【世界意识】不会受到攻击！');
                    return false;
                }
            }
            const demonBear = alive.find(m => m.id === 'returning_demon_bear');
            if (demonBear && targetMonster.uid !== demonBear.uid) {
                showToast('被动【守护】：在【归家的妖熊】死之前，玩家无法攻击其他怪物！');
                return false;
            }
            if (targetMonster.id === 'bei_advisor') {
                const hasWolves = alive.some(m => isWolfClanMonster(m) || m.id === 'wolf_god');
                if (hasWolves) {
                    showToast('被动【军师】：当场上有狼族存在时，【狈】不会被攻击！请先击败狼族。');
                    return false;
                }
            }
            if (targetMonster.id === 'wolf_king' || targetMonster.id === 'mutant_wolf_king') {
                const otherWolves = alive.filter(m => m.uid !== targetMonster.uid && ['lone_wolf', 'wolf_pack', 'werewolf_elite'].includes(m.id));
                if (otherWolves.length > 0) {
                    showToast('被动【狼王】：场上还有其他狼族存在时，狼王不会被攻击！');
                    return false;
                }
            }
            if (targetMonster.id === 'skeleton_king') {
                const guard = alive.find(m => m.id === 'kings_guard');
                if (guard) {
                    showToast('被动【忠诚】：在【王之护卫】死前，玩家不能攻击【骷髅王】！');
                    return false;
                }
            }
            if (targetMonster.id === 'planet_boss' || (targetMonster.id === 'gravity_chaos_disaster' && targetMonster.gravityForm === 'planet')) {
                const satGuard = alive.find(m => m.uid !== targetMonster.uid && (m.id === 'satellite_boss' || (m.id === 'gravity_chaos_disaster' && m.gravityForm === 'satellite')));
                if (satGuard) {
                    showToast('被动【行星】：场上有【卫星】存在时，【行星】不会被当做攻击目标！');
                    return false;
                }
            }
            return true;
        }

        function applyPlayerLifesteal(battle, dmgDealt, extraStealPct = 0) {
            if (dmgDealt <= 0) return;
            const p = state.run.player;
            const d = getCombatPlayerStats(battle);
            let totalPct = extraStealPct;
            if (battle.bloodthirstTurns > 0) totalPct += battle.bloodthirstPct;
            if (battle.frenzyTurns > 0) totalPct += battle.frenzyLifestealPct;
            if (battle.warGodTurns > 0) totalPct += 100 + Math.floor(((battle.warGodLv || 1) - 1) / 5) * 50;
            if (totalPct <= 0) return;

            const heal = clampSafeCombatVal(dmgDealt * (totalPct / 100));
            if (heal <= 0) return;
            const overflow = clampSafeCombatVal((p.hp + heal) - d.maxHp);
            p.hp = Math.min(d.maxHp, p.hp + heal);
            if (hasPlayerClassPassive(p, 'warrior') && overflow > 0) {
                battle.playerShield = clampSafeCombatVal((battle.playerShield || 0) + overflow);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `🩸 攻击吸血回复 ${heal} 生命，被动【超限】将溢出 ${overflow} 点转换为护盾（当前护盾 ${battle.playerShield}）！`);
            } else {
                addBattleLog(battle, `🩸 攻击吸血回复了 ${heal} 点生命值！`);
            }
        }

        function applySingleMonsterRawLoss(battle, target, dmg) {
            if (dmg <= 0 || !target || target.hp <= 0) return 0;
            if (target.id === 'survival_dummy') {
                target.hp = 999999999;
                addBattleLog(battle, `🛡️ 【${target.name}】拥有无限生命，免疫伤害！`);
                return 0;
            }
            if (target.invincibleTurns && target.invincibleTurns > 0) {
                addBattleLog(battle, `✨ 【${target.name}】处于【无敌】状态，免疫了本次伤害！`);
                return 0;
            }
            let rem = clampSafeCombatVal(dmg);
            if (hasDailyMod('monster_blessing')) rem = Math.max(1, clampSafeCombatVal(rem * 0.70));
            if (hasDailyMod('hero_blessing')) rem = clampSafeCombatVal(rem * 1.50);
            if (target.id === 'wolf_god') {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.70));
            }
            if (target.tier === '天灾' || target.tier === '人祸' || ['plague_calamity', 'famine_disaster', 'blind_follow_calamity', 'temp_imbalance_disaster', 'war_calamity', 'plate_tectonics_disaster', 'info_cocoon_calamity', 'gravity_chaos_disaster', 'black_hole_disaster'].includes(target.id)) {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.50));
            }
            // 【天灾】专属被动：额外再减伤 50%（100->50->25，共 75% 减伤）
            if (target.tier === '天灾' || ['famine_disaster', 'temp_imbalance_disaster', 'plate_tectonics_disaster', 'gravity_chaos_disaster', 'black_hole_disaster'].includes(target.id)) {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.50));
            }
            if (target.id === 'mist_beast' && (target.mistBodyTurns || 0) > 0) {
                const mbThresh = Math.max(1, Math.round((target.hit || 250) * 0.5 * getMonsterSkillLevel(target)));
                if (rem <= mbThresh) {
                    addBattleLog(battle, `🌫️ 【雾兽】触发【雾身】，完全免疫了 ${rem} 点伤害（阈值 ${mbThresh}）！`);
                    return 0;
                }
                rem = Math.max(1, rem - mbThresh);
            }
            if (target.id === 'trisolaris_hero' && target.trisolarisEra === 'chaotic') {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.50));
            }
            // 【战神】军团减伤(最高50%) / 【战将】军队减伤(最高30%)
            if (target.id === 'war_god_hero' || target.id === 'war_general_boss') {
                const totalUnits = getAliveMonsters(battle).length + 1 + getAliveSummons(battle).length;
                const capPct = target.id === 'war_god_hero' ? 0.50 : 0.30;
                const redPct = Math.min(capPct, totalUnits * 0.01);
                rem = Math.max(1, clampSafeCombatVal(rem * (1 - redPct)));
            }
            // 【战争】战争罪1回合50%减伤
            if ((target.warCrimeDrTurns || 0) > 0) {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.50));
            }
            if ((target.bloodFormTurns || 0) > 0) {
                rem = Math.max(1, clampSafeCombatVal(rem * 0.50));
            }
            const effectiveLoss = rem;
            if (target.shield && target.shield > 0) {
                const abs = Math.min(target.shield, rem);
                target.shield -= abs;
                rem -= abs;
                addBattleLog(battle, `🛡️ 【${target.name}】的护盾抵消了 ${abs} 点伤害（剩余护盾 ${target.shield}）！`);
            }
            if (rem <= 0) return effectiveLoss;

            if (target.hasGhostBody && target.hp - rem < 1 && target.mp > 0) {
                const fatalPart = rem - (target.hp - 1);
                const mpAbsorb = Math.min(target.mp, fatalPart);
                target.mp -= mpAbsorb;
                rem -= mpAbsorb;
                addBattleLog(battle, `👻 【${target.name}】触发被动【鬼身】，扣除 ${mpAbsorb} 点蓝量抵消致命伤害（剩余蓝量 ${target.mp}）！`);
            }

            const isInfDamageDummy = target.id === 'damage_dummy' && state.run && state.run.floor === 4;
            const isSandboxMonLock = !!(state.run && state.run.isCustomSandbox && state.run.customMonsterGodMode);
            const isFirstMeetCocoon = !!(target.id === 'info_cocoon_calamity' && battle.isInfoCocoonFirstMeet);
            const actualHpLost = (target.id === 'damage_dummy' || isSandboxMonLock) ? rem : Math.min(target.hp, rem);
            target.hp = isInfDamageDummy ? 999999999999 : (isSandboxMonLock ? Math.max(1, target.maxHp) : Math.max(isFirstMeetCocoon ? 1 : 0, target.hp - rem));
            if (rem > 0 && !battle._inVirtualSplash) {
                const vps = getAliveMonsters(battle).filter(v => v.id === 'virtual_person' && v.uid !== target.uid);
                if (vps.length > 0) {
                    battle._inVirtualSplash = true;
                    try {
                        vps.forEach(vp => {
                            vp.hp = Math.max(0, vp.hp - rem);
                            if (vp.hp <= 0) checkMonsterDeathOrPhase(battle, vp);
                        });
                    } finally {
                        battle._inVirtualSplash = false;
                    }
                }
            }
            // 【战争】技能【战争罪】：首次受到致命攻击回复 30% 最大生命并获得 1 回合 50% 减伤
            if (target.id === 'war_calamity' && target.hp <= 0 && !target.warCrimeUsed) {
                target.warCrimeUsed = true;
                target.hp = Math.max(1, Math.round(target.maxHp * 0.30));
                target.warCrimeDrTurns = 1;
                addBattleLog(battle, `⚔️ 【战争】触发【战争罪】：免疫致命一击，回复 30% 最大生命（${target.hp}）并获得 1 回合 50% 减伤！`);
            }
            // 【战争】被动【战争】回血10% & 【共苦】全场造成防御×1伤害 + 【战奴】苦命人
            if (actualHpLost > 0 && !battle._inWarCascade) {
                battle._inWarCascade = true;
                try {
                    const aliveNow = getAliveMonsters(battle);
                    aliveNow.forEach(wm => {
                        if (wm.id === 'war_calamity' && wm.hp > 0) {
                            const wHeal = Math.max(1, Math.round(actualHpLost * 0.10));
                            wm.hp = Math.min(wm.maxHp, wm.hp + wHeal);
                        }
                    });
                    if (target.id === 'war_calamity' && target.hp > 0) {
                        const coDmg = Math.max(1, target.def || 200);
                        const pRef = state.run && state.run.player;
                        if (pRef && pRef.hp > 0) {
                            applyIncomingDamageToPlayer(battle, coDmg, target, true);
                        }
                        getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - coDmg); });
                        // 故意对全场战奴也生效【共苦】+【苦命人】自爆触发尸潮
                        aliveNow.forEach(sl => {
                            if (sl.id === 'war_slave_elite' && sl.hp > 0) {
                                const slSelfDmg = Math.max(1, sl.def || 20);
                                sl.hp = Math.max(0, sl.hp - coDmg - slSelfDmg);
                                if (sl.hp <= 0) {
                                    const boomDmg = Math.max(1, (sl.def || 20) * 2);
                                    if (pRef && pRef.hp > 0) applyIncomingDamageToPlayer(battle, boomDmg, sl, false);
                                    addBattleLog(battle, `💥 【战奴】受【共苦/苦命人】牵连自爆【同归于尽】，对你造成 ${boomDmg} 点伤害！`);
                                    checkMonsterDeathOrPhase(battle, sl);
                                }
                            }
                        });
                    }
                } finally {
                    battle._inWarCascade = false;
                }
            }
            if (battle && battle.isTutorialFloor2 && battle.round === 1 && target.hp <= 0) {
                target.hp = 1;
                addBattleLog(battle, `🐺 【教学保护】落单的狼顽强撑住（锁血 1 点），准备在下回合向你演示【防御】机制！`);
            }
            
            // 伤害挑战：单次战斗数值受 10^20 上限限制，结算累计总伤害上限提升至 10^30
            if (state.run && state.run.mode === 'damage' && target.id === 'damage_dummy') {
                state.run.challengeStageDamage = clampChallengeSettlementVal((state.run.challengeStageDamage || 0) + actualHpLost);
                state.run.challengeTotalDamage = clampChallengeSettlementVal((state.run.challengeTotalDamage || 0) + actualHpLost);
            }
            return effectiveLoss;
        }

        function inflictDirectDamageToMonster(battle, target, dmg) {
            if (dmg <= 0 || !target) return 0;
            if (target.invincibleTurns && target.invincibleTurns > 0) {
                addBattleLog(battle, `✨ 【${target.name}】处于【无敌】状态，免疫了本次伤害！`);
                return 0;
            }

            // 【链接锁链】Debuff 生效：多目标时传导等额伤害给其他带锁链敌方；若仅剩单体则直接造成 3 倍伤害
            const p = state.run && state.run.player;
            const isMageChain = p && isSkillExclusiveActive(p, 'chain_link', 'mage');
            const chainSk = p && p.learnedSkills.find(s => s.id === 'chain_link');
            const chainLv = chainSk ? chainSk.level : 1;

            let finalDmg = dmg;
            if (battle._castingActiveSkill && finalDmg > 0) {
                battle._lastPlayerSkillDmg = (battle._lastPlayerSkillDmg || 0) + finalDmg;
            }
            let chainTargets = [];
            if (target.chainLinked && !battle._inChainLink) {
                const linkedAlive = getAliveMonsters(battle).filter(m => m.chainLinked);
                if (linkedAlive.length <= 1) {
                    finalDmg = dmg * 2;
                    addBattleLog(battle, `⛓️ 【链接锁链】单体爆发！对【${target.name}】造成 2 倍伤害（${finalDmg}）！`);
                    if (isMageChain) chainTargets = [target];
                } else {
                    chainTargets = isMageChain ? linkedAlive : linkedAlive.filter(m => m.uid !== target.uid);
                }
            }

            let dealtResult = 0;
            if (target.unityShared) {
                const sharedUnits = getAliveMonsters(battle).filter(m => m.unityShared);
                if (sharedUnits.length > 1) {
                    const splitDmg = Math.max(1, Math.round(finalDmg / sharedUnits.length));
                    addBattleLog(battle, `🐺 【团结】生效：${sharedUnits.length} 个单位平摊伤害（各 ${splitDmg} 点）！`);
                    sharedUnits.forEach(u => {
                        applySingleMonsterRawLoss(battle, u, splitDmg);
                        checkMonsterDeathOrPhase(battle, u);
                    });
                    dealtResult = finalDmg;
                } else {
                    dealtResult = applySingleMonsterRawLoss(battle, target, finalDmg);
                }
            } else {
                dealtResult = applySingleMonsterRawLoss(battle, target, finalDmg);
            }

            if (chainTargets.length > 0 && dealtResult > 0 && !battle._inChainLink) {
                battle._inChainLink = true;
                try {
                    const dNow = getCombatPlayerStats(battle);
                    const mageExtra = isMageChain ? Math.round(dNow.spi * (1 + (chainLv - 1) * 0.5) * getPublicSkillProfInfo('chain_link').mult) : 0;
                    chainTargets.forEach(o => {
                        if (o.hp > 0 && !(o.invincibleTurns > 0)) {
                            const extraHit = (o.uid === target.uid) ? mageExtra : (dealtResult + mageExtra);
                            if (extraHit > 0) {
                                applySingleMonsterRawLoss(battle, o, extraHit);
                                addBattleLog(battle, `⛓️ 【链接锁链】传导：对【${o.name}】造成 ${extraHit} 点伤害${mageExtra > 0 ? `(含法师精神+${mageExtra})` : ''}！`);
                                checkMonsterDeathOrPhase(battle, o);
                            }
                        }
                    });
                } finally {
                    battle._inChainLink = false;
                }
            }
            return dealtResult;
        }

        function consumeWarriorAttackShield(battle, p) {
            if (!battle || !p || !hasPlayerClassPassive(p, 'warrior')) return;
            if ((battle.playerShield || 0) > 0) {
                const cost = Math.floor(battle.playerShield * 0.05);
                if (cost > 0) {
                    battle.playerShield = Math.max(0, battle.playerShield - cost);
                }
            }
        }

        function breakPlayerStealth(battle, reason = '') {
            const p = state.run && state.run.player;
            if (!battle || !p || (battle.stealthTurns || 0) <= 0) return false;
            battle.stealthTurns = 0;
            battle._justBrokeStealth = true;
            battle.phantomThreatStacks = 0;
            battle.shadowStealthStacks = 0;
            if (hasPlayerClassPassive(p, 'phantom_shadow')) {
                battle.phantomNextAttackBoost = true;
                if (battle._castingActiveSkill) battle.phantomSkillBoostActive = true;
            }
            if (hasPlayerClassPassive(p, 'dual_slayer')) {
                battle.dualSlayerNextBonusActs = (battle.dualSlayerNextBonusActs || 0) + 3;
                battle.dualSlayerBreakExtraAtk = true;
                battle.phantomNextAttackBoost = true;
                if (battle._castingActiveSkill) battle.phantomSkillBoostActive = true;
                addBattleLog(battle, `🌑 【双面杀神】破隐触发！下回合行动 +3，下次攻击额外攻击 1 次并触发【鬼影】！`);
            } else if (reason) {
                addBattleLog(battle, `🌑 ${reason}，隐身解除！`);
            }
            return true;
        }

        function onPlayerSpendHp(battle, p, d, hpCost) {
            if (!battle || !p || hpCost <= 0) return;
            if (hasPlayerClassPassive(p, 'eternal_anchor')) {
                battle.eternalAnchorNextBonusActs = (battle.eternalAnchorNextBonusActs || 0) + 1;
            }
            battle.berserkCumHpLost = (battle.berserkCumHpLost || 0) + hpCost;
            if ((battle.battleFervorTurns || 0) > 0 && d.maxHp > 0) {
                battle.battleFervorHpSpentPct = (battle.battleFervorHpSpentPct || 0) + (hpCost / Math.max(1, d.maxHp)) * 100;
                const bfSteps = Math.floor(battle.battleFervorHpSpentPct / 50);
                if (bfSteps > 0) {
                    battle.battleFervorHpSpentPct -= bfSteps * 50;
                    battle.battleFervorNextBonusActs = (battle.battleFervorNextBonusActs || 0) + bfSteps;
                    addBattleLog(battle, `🔥 【战意沸腾】累计消耗生命达 ${bfSteps * 50}%，下回合行动次数 +${bfSteps}！`);
                }
            }
            if (hasPlayerClassPassive(p, 'knight')) {
                battle.knightHpSpentPct = (battle.knightHpSpentPct || 0) + (hpCost / Math.max(1, d.maxHp)) * 100;
                const steps = Math.floor(battle.knightHpSpentPct / 5);
                if (steps > 0) {
                    battle.knightHpSpentPct -= steps * 5;
                    battle.infiniteVitalityHpPct = (battle.infiniteVitalityHpPct || 0) + steps * 5;
                    addBattleLog(battle, `🛡️ 骑士被动【气血冲天】触发：消耗生命累计达标，生命上限永久 +${steps * 5}%！`);
                }
            }
            if ((battle.infiniteVitalityTurns || 0) > 0 && p.hp > 0) {
                const ivPct = 0.05 + Math.floor((battle.infiniteVitalityLv || 1) / 10) * 0.05;
                const ivHeal = Math.max(1, Math.round(d.maxHp * ivPct));
                p.hp = Math.min(d.maxHp, p.hp + ivHeal);
                addBattleLog(battle, `🔥 【无限血气】受消耗触发：回复 ${ivHeal} 点生命（${Math.round(ivPct * 100)}%）！`);
            }
        }
        function onPlayerSpendMp(battle, p, d, mpCost) {
            if (!battle || !p || mpCost <= 0 || isPrecisionPlayer(p)) return;
            if ((battle.palmQiTurns || 0) > 0 && p.hp > 0) {
                const pqPct = 0.05 + Math.floor((battle.palmQiLv || 1) / 10) * 0.05;
                const pqGain = Math.max(1, Math.round(d.maxMp * pqPct));
                p.mp = Math.min(d.maxMp, p.mp + pqGain);
                addBattleLog(battle, `☯️ 【掌气】耗蓝回蓝触发：回复 ${pqGain} 点真气（${Math.round(pqPct * 100)}%）！`);
            }
        }
        function getBattleFervorPursuitDmgMult(battle) {
            return 1.0;
        }
        function recordPursuitTrigger(battle) {
            if (!battle) return;
            battle.turnPursuitCount = (battle.turnPursuitCount || 0) + 1;
        }
        function captureAliveMonsterRectMap(battle) {
            const map = {};
            if (!battle || typeof getElementCenterRect !== 'function') return map;
            getAliveMonsters(battle).forEach(m => {
                const r = getElementCenterRect(`monster-card-${m.uid}`);
                if (r) map[m.uid] = r;
            });
            battle._capturedMonsterRectMap = map;
            return map;
        }
        function triggerFollowUpPursuits(battle, target, p, opts = null) {
            if (!battle || !target || target.hp <= 0 || battle._inPursuitHelper) return;
            const _isSummonCall = !!(opts && opts.fromSummon);
            const _summonRectSnap = _isSummonCall ? captureAliveMonsterRectMap(battle) : null;
            if (_isSummonCall && !Array.isArray(battle._lastFollowUpQueue)) battle._lastFollowUpQueue = [];
            const _qStartLen = _isSummonCall ? battle._lastFollowUpQueue.length : 0;
            battle._inPursuitHelper = true;
            try {
                const d = getCombatPlayerStats(battle);
                const empMult = 1 + (battle.empowerTurns > 0 ? (battle.empowerPct || 0) / 100 : 0);
                const fervorDmgMult = getBattleFervorPursuitDmgMult(battle);
                const fromSummon = !!(opts && opts.fromSummon);
                if (!Array.isArray(battle._lastFollowUpQueue)) battle._lastFollowUpQueue = [];
                const pushFollowUp = (uid, dmg, kind, color, glow, label, killed) => {
                    battle._lastFollowUpQueue.push({ uid, dmg, kind, color, glow, label, killed });
                };

                // 0. 友方召唤物攻击时同步触发连携卫士【连携】Buff（技能设定：我方含召唤物每次攻击均触发）
                if (fromSummon && (battle.synergyStacks || 0) > 0 && target.hp > 0) {
                    const n = battle.synergyStacks;
                    let curT = target;
                    for (let i = 0; i < n; i++) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        const syDmg = dealPlayerDamageToMonster(battle, curT, d.atk * (battle.synergyMult || 1.5) * fervorDmgMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                        addBattleLog(battle, `⚔️ 【连携】响应召唤物攻击，金色追击命中【${curT.name}】，造成 ${syDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, curT);
                        pushFollowUp(curT.uid, syDmg, 'synergy', '#facc15', '#ca8a04', '连携', curT.hp <= 0);
                        recordPursuitTrigger(battle);
                    }
                }

                // 1. 友方召唤物【追击者】被动【追击】
                const pursuers = getAliveSummons(battle).filter(s => s.type === 'pursuer');
                for (const ps of pursuers) {
                    const curT = resolveComboTarget(battle, target, p);
                    if (!curT) break;
                    const pAtk = Math.round(ps.atk * empMult * fervorDmgMult);
                    const pDmg = calcDamageWithDefense(pAtk, curT.def, false, 1.0);
                    if (pDmg > 0) {
                        inflictDirectDamageToMonster(battle, curT, pDmg);
                        addBattleLog(battle, `⚡ 召唤物【${ps.name}】触发【追击】：对【${curT.name}】造成 ${pDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, curT);
                    } else {
                        addBattleLog(battle, `🛡️ 召唤物【${ps.name}】触发【追击】：攻击【${curT.name}】未破防（0 点伤害）！`);
                    }
                    pushFollowUp(curT.uid, pDmg, 'pursuit', '#f43f5e', '#dc2626', '追击', curT.hp <= 0);
                    recordPursuitTrigger(battle);
                }

                // 2. 连携师【追击】Buff：每次追击额外追击 1 + floor((Lv-1)/5) 次
                if ((battle.pursuitLinkTurns || 0) > 0 && target.hp > 0) {
                    const extraP = 1 + Math.floor(((battle.pursuitLinkLv || 1) - 1) / 5);
                    let curT = target;
                    for (let i = 0; i < extraP; i++) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        const lkDmg = dealPlayerDamageToMonster(battle, curT, d.atk * fervorDmgMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                        addBattleLog(battle, `⚔️ 【追击】追加攻击【${curT.name}】，造成 ${lkDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, curT);
                        pushFollowUp(curT.uid, lkDmg, 'pursuit', '#f43f5e', '#dc2626', '追击', curT.hp <= 0);
                        recordPursuitTrigger(battle);
                    }
                }
            } finally {
                battle._inPursuitHelper = false;
                if (_isSummonCall && Array.isArray(battle._lastFollowUpQueue) && battle._lastFollowUpQueue.length > _qStartLen) {
                    const _sumFu = battle._lastFollowUpQueue.splice(_qStartLen);
                    if (typeof playFollowUpQueueVfx === 'function') {
                        setTimeout(() => playFollowUpQueueVfx(_sumFu, _summonRectSnap), 110);
                    }
                }
            }
        }
        function dealPlayerDamageToMonster(battle, target, rawDamage, ignoreDef = false, customMult = 1.0, skipHitCheck = false, opts = null) {
            const p = state.run.player;
            const ignoreAll = !!(opts && opts.ignoreAllEffects);
            const instantExec = !!(opts && opts.instantExecute);
            const ignoreDodge = !!(opts && opts.ignoreDodge) || ignoreAll || instantExec;

            if (instantExec) {
                target.invincibleTurns = 0;
                target.shield = 0;
                target.hp = 0;
                addBattleLog(battle, `💀 斩杀判定生效！【${target.name}】无视护盾与无敌被直接斩杀！`);
                checkMonsterDeathOrPhase(battle, target, true);
                return target.maxHp || 1;
            }

            if (!ignoreAll && target.invincibleTurns && target.invincibleTurns > 0) {
                addBattleLog(battle, `✨ 【${target.name}】处于【无敌】状态，免疫了你的攻击！`);
                return 0;
            }


            let mult = customMult;

            if ((skipHitCheck || ignoreDodge) && !(opts && opts.hitMultAlreadyApplied)) {
                // 无视闪避也正常计算命中压制增伤（仅跳过闪避判定；若外层已乘算过命中压制则不重复叠乘）
                const dIgn = getCombatPlayerStats(battle);
                if (target.id !== 'world_consciousness' && !hasPlayerClassPassive(p, 'mind_controller')) {
                    const pHitMultIgn = getPlayerHitBonusMult(p);
                    const hitResIgn = resolveHitAndEvade(dIgn.hit, target.eva, [], 9999, pHitMultIgn, 1);
                    if (hitResIgn && hitResIgn.dmgMult > 1) mult *= hitResIgn.dmgMult;
                }
            }
            if (!skipHitCheck && !ignoreDodge) {
                const d = getCombatPlayerStats(battle);
                const pHitMult = getPlayerHitBonusMult(p);
                const pDestiny = p.classId === 'destiny_master' ? 1 : 0;
                const skillDodgeArr = [];
                if (target.id === 'time_abandoned' || target.id === 'time_walker') skillDodgeArr.push(100);
                if (target.id === 'mist_man' || target.id === 'mist_beast') skillDodgeArr.push(30);
                if ((target.mistFormTurns || 0) > 0) skillDodgeArr.push(30);
                if (target.id === 'mist_beast' && (target.beastInstinctTurns || 0) > 0) {
                    skillDodgeArr.push(30 + Math.floor(getMonsterSkillLevel(target) / 10) * 10);
                }
                if (target.id === 'info_cocoon_calamity' && !isInfoCocoonFullyUnlocked()) {
                    skillDodgeArr.push(100);
                }
                // 世界意识：被动无视命中闪避，若技能按闪避判断则按 50% 闪避
                let hitRes;
                if (target.id === 'world_consciousness') {
                    const wcDodged = opts && opts.isSkillCheck ? (Math.random() < 0.50) : false;
                    hitRes = { isDodged: wcDodged, dmgMult: 1.0, tag: '' };
                } else if (hasPlayerClassPassive(p, 'mind_controller')) {
                    hitRes = { isDodged: false, dmgMult: 1.0, tag: '' };
                } else {
                    const extraIgnDodge = (target.shadowEraseTurns > 0 ? 100 : 0)
                        + (hasPlayerClassPassive(p, 'ballista') ? 30 : 0)
                        + (hasPlayerClassPassive(p, 'arrow_sun_moon') && opts && opts.isBasicAttack ? (p.isAwakened ? 100 : 50) : 0);
                    hitRes = resolveHitAndEvade(d.hit, target.eva, skillDodgeArr, extraIgnDodge, pHitMult, pDestiny);
                }
                if (hitRes.isDodged) {
                    addBattleLog(battle, `💨 你的技能攻击被【${target.name}】闪避了！`);
                    if (hasPlayerClassPassive(p, 'destiny_master') && target.hp > 0) {
                        const wdDmg = inflictDirectDamageToMonster(battle, target, Math.max(1, Math.round(d.hit * 10)));
                        addBattleLog(battle, `⚡ 被动【我定】触发！【${target.name}】闪避反受 命中×10 = ${wdDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, target);
                    }
                    if (target.id === 'info_cocoon_calamity' && target.hp > 0 && !isInfoCocoonFullyUnlocked()) {
                        target.nextRoundBonusActs = (target.nextRoundBonusActs || 0) + 1;
                    }
                    if (target.id === 'time_abandoned' && target.hp > 0) {
                        target.timeAttackPct = (target.timeAttackPct || 0) + 10;
                        recalcMonstersDynamicStats(battle);
                        const effDef = getEffectivePlayerDef(battle, d.def);
                        const cntDmg = calcDamageWithDefense(target.atk * 2.0, effDef, false, 1.0);
                        const actualCnt = applyIncomingDamageToPlayer(battle, cntDmg, target);
                        addBattleLog(battle, `⏳ 【${target.name}】触发【时间厚重】与【时间反击】：攻击+10%，并反击造成 ${actualCnt} 点伤害！`);
                    }
                    return 0;
                }
                mult *= hitRes.dmgMult;
            }
            if (ignoreAll) {
                ignoreDef = true;
                target.shield = 0;
            }

            if (hasPlayerClassPassive(p, 'sword_grandmaster')) {

                ignoreDef = true;

            }


            const keepStealth = !!(opts && opts.keepStealth);
            if (battle.stealthTurns > 0) {
                if (!keepStealth) {
                    battle.stealthTurns = 0;
                    battle._justBrokeStealth = true;
                    battle.phantomThreatStacks = 0;
                    battle.shadowStealthStacks = 0;
                    if (hasPlayerClassPassive(p, 'phantom_shadow')) {
                        battle.phantomNextAttackBoost = true;
                        if (battle._castingActiveSkill) battle.phantomSkillBoostActive = true;
                    }
                    addClassProficiency(p.classId, 1);
                    const stealthBonus = 1.0 + (battle.stealthLv - 1) * 0.5;
                    mult += stealthBonus;
                    if (Math.random() < applyDestinyProb(0.30, true, p)) {
                        mult *= 1.5;
                        addBattleLog(battle, `🌑 【影袭】出隐暴击触发！`);
                    } else {
                        addBattleLog(battle, `🌑 【影袭】退出隐身，本次伤害 +${Math.round(stealthBonus * 100)}%！`);
                    }
                } else if (hasPlayerClassPassive(p, 'phantom_shadow')) {
                    battle.phantomThreatStacks = (battle.phantomThreatStacks || 0) + 1;
                }
            }
            let phantomTriggeredThisHit = false;
            if (battle.phantomSkillBoostActive || battle.phantomNextAttackBoost) {
                const ghostAdd = (p.classId === 'dual_slayer' && p.isAwakened) ? 4.0 : 2.0;
                mult += ghostAdd;
                phantomTriggeredThisHit = true;
                if (!battle._castingActiveSkill) battle.phantomNextAttackBoost = false;
                battle._lastHitPhantomTriggered = true;
            } else {
                battle._lastHitPhantomTriggered = false;
            }


            if (hasPlayerClassPassive(p, 'swordsman') && battle.swordMarkStacks > 0) {

                mult *= (1 + battle.swordMarkStacks * 0.20);

            }


            let finalRaw = rawDamage;

            let _warriorShieldUsed = false;
            if (hasPlayerClassPassive(p, 'warrior') && battle.playerShield > 0) {
                const warShieldBonus = Math.round(battle.playerShield * 0.05);
                finalRaw += warShieldBonus;
                addClassProficiency(p.classId, 1);
                if (!opts || opts.isAttack !== false) {
                    _warriorShieldUsed = true;
                }
            }

            if (hasPlayerClassPassive(p, 'knight')) {
                const effHpWithBlood = p.hp + ((battle.bloodShieldTurns > 0) ? (battle.bloodShield || 0) : 0);
                finalRaw += Math.round(effHpWithBlood * 0.10); addClassProficiency(p.classId, 1);
            }
            if (hasPlayerClassPassive(p, 'assassin') && (!opts || opts.isAttack !== false)) {
                const _asD = getCombatPlayerStats(battle);
                const _asAwkM = (p.classId === 'dual_slayer' && p.isAwakened) ? 2 : 1;
                finalRaw += _asD.spd * _asAwkM;
            }
            if ((battle._dualSlayerConsumedStacks || 0) > 0 && (!opts || opts.isAttack !== false)) {
                mult *= 2.0;
            }
            let extraPassiveDirectDmg = 0;
            // 万箭/箭陨日月被动【速度就是力量】：所有攻击附加 速度 无视防御独立攻击
            if ((hasPlayerClassPassive(p, 'myriad_arrows') || hasPlayerClassPassive(p, 'arrow_sun_moon')) && (!opts || opts.isAttack !== false)) {
                const _maD = getCombatPlayerStats(battle);
                const _isAsm = hasPlayerClassPassive(p, 'arrow_sun_moon');
                const _maHits = _isAsm ? (p.isAwakened ? 3 : 2) : 1;
                const _maMult = (_isAsm && p.isAwakened) ? 1.5 : 1.0;
                const _maTrue = Math.max(1, Math.round(_maD.spd * _maMult));
                for (let _mi = 0; _mi < _maHits; _mi++) {
                    if (target.hp > 0) {
                        extraPassiveDirectDmg += inflictDirectDamageToMonster(battle, target, _maTrue);
                    }
                }
            }
            // 剑圣被动【剑意激荡】：每次攻击汲取 剑气上限×5%（吸不动转等额无视防御真伤，我方满额获剑气/溢出转盾）
            if (hasPlayerClassPassive(p, 'sword_saint') && (!opts || opts.isAttack !== false) && target.hp > 0) {
                const _ssD = getCombatPlayerStats(battle);
                const drainAmt = Math.max(1, Math.round(_ssD.maxMp * 0.05));
                const actualDrained = Math.min(target.mp || 0, drainAmt);
                target.mp = Math.max(0, (target.mp || 0) - actualDrained);
                const trueOverflow = drainAmt - actualDrained;
                if (trueOverflow > 0) {
                    extraPassiveDirectDmg += inflictDirectDamageToMonster(battle, target, trueOverflow);
                }
                const mpSpace = Math.max(0, _ssD.maxMp - p.mp);
                const mpGain = Math.min(mpSpace, drainAmt);
                p.mp += mpGain;
                const shOverflow = drainAmt - mpGain;
                if (shOverflow > 0) battle.playerShield = (battle.playerShield || 0) + shOverflow;
            }

            if (hasPlayerClassPassive(p, 'sniper')) {
                const snpD = getCombatPlayerStats(battle);
                finalRaw += snpD.spd;
            }
            if (battle.precisionHitActive) {
                const phD = getCombatPlayerStats(battle);
                finalRaw += Math.max(0, (p.mp || 0) * phD.hit);
            }
            // 被动【我定】已调整为：敌方每次闪避时对其造成 命中×10 伤害（在各闪避分支触发）
            if (hasPlayerClassPassive(p, 'gunslinger')) {
                const prec = Math.max(0, p.mp || 0);
                if (prec > 0) {
                    const rawCritPct = Math.min(100, prec * 10);
                    const finalCritPct = rawCritPct >= 100 ? 100 : applyDestinyPct(rawCritPct, true, p);
                    if ((Math.random() * 100) < finalCritPct) {
                        mult *= (1 + prec * 0.20);
                    }
                }
            }
            if (hasPlayerClassPassive(p, 'mind_controller')) {
                finalRaw += Math.max(0, target.eva * 5);
                const extraSkillDodge = (target.id === 'time_abandoned' || target.id === 'time_walker') ? 100 : (target.id === 'world_consciousness' ? 50 : 0);
                if (extraSkillDodge > 0) mult *= (1 + extraSkillDodge / 100);
                addClassProficiency(p.classId, 1);
            }
            if (hasPlayerClassPassive(p, 'war_god_demon') && (battle.turnPursuitCount || 0) > 0) {
                mult *= (1 + (battle.turnPursuitCount || 0) * 0.30);
            }
            if ((battle.occasionalMissCharges || 0) > 0 && (!opts || opts.isAttack !== false)) {
                battle.occasionalMissCharges -= 1;
                mult *= 0.10;
                const _omD = getCombatPlayerStats(battle);
                const _omGain = 1 + Math.floor(((battle.occasionalMissLv || 1) - 1) / 5);
                p.mp = Math.min(_omD.maxMp, (p.mp || 0) + _omGain);
                addBattleLog(battle, `🎯 【偶尔失误】触发：本次伤害 -90%，额外获得 +${_omGain} 精准（剩余 ${battle.occasionalMissCharges} 次）！`);
            }

            const dNow = getCombatPlayerStats(battle);
            // 刺客破隐标记（用于速动/毒箭刺客专属判定）
            const wasStealthBreak = battle._justBrokeStealth || false;
            if (battle.holyDmgBonus > 0) finalRaw += battle.holyDmgBonus;

            // 五行【金行】易伤加成（每层+10%，满层触发+100%）
            if (target.wx && target.wx.metal) {
                let metalAddPct = 0;
                if (target.wx.metal.vulnTurns > 0) metalAddPct = 100;
                else if (target.wx.metal.stacks > 0) metalAddPct = target.wx.metal.stacks * 10;
                if (target.wx.metal.double) metalAddPct *= 2;
                mult *= (1 + metalAddPct / 100);
            }

            // 破甲与【土行】超100%无视防御按同比例转增伤
            let totalIgnoreDefPct = 0;
            if (hasPlayerClassPassive(p, 'ballista')) totalIgnoreDefPct += 30;
            if (hasPlayerClassPassive(p, 'arrow_sun_moon') && opts && opts.isBasicAttack) {
                totalIgnoreDefPct += (p.isAwakened ? 100 : 50);
            }
            let earthIgnoreDefPct = 0;
            if (target.wx && target.wx.earth) {
                if (target.wx.earth.breakTurns > 0) earthIgnoreDefPct = (target.wx.earth.double ? 200 : 100);
                else if (target.wx.earth.stacks > 0) earthIgnoreDefPct = target.wx.earth.stacks * (target.wx.earth.double ? 20 : 10);
                totalIgnoreDefPct += earthIgnoreDefPct;
            }
            if (!ignoreDef && battle.piercingTurns > 0) {
                const pierPct = 40 + (battle.piercingLv - 1) * 20 + battle.roundAttackCount * 20;
                totalIgnoreDefPct += pierPct;
                if (pierPct > 100) {
                    const critChance = 20 + (battle.piercingLv - 1) * 10;
                    const critDmg = 1.5 + (battle.piercingLv - 1) * 0.2;
                    if ((Math.random() * 100) < critChance) {
                        mult *= critDmg;
                        addBattleLog(battle, `🏹 【穿甲箭】破甲溢出触发暴击（×${critDmg.toFixed(1)}）！`);
                    }
                }
            }
            if (earthIgnoreDefPct > 100) {
                mult *= (1 + (earthIgnoreDefPct - 100) / 100);
            }
            const effTargetDef = Math.max(0, Math.round(target.def * Math.max(0, 1 - totalIgnoreDefPct / 100)));

            let dmg = calcDamageWithDefense(finalRaw, effTargetDef, ignoreDef, mult);

            if (dmg > 0 && target.id === 'skeleton') {
                const skelAlive = getAliveMonsters(battle).filter(m => m.id === 'skeleton').length;
                if (skelAlive >= 3) dmg = Math.max(1, Math.round(dmg * 0.8));
            }

            battle.roundAttackCount += 1;
            if (hasPlayerClassPassive(p, 'mage') && battle._castingActiveSkill && (!opts || opts.isAttack !== false)) {
                battle.magicEnvStacks = (battle.magicEnvStacks || 0) + 1;
                if (battle.demonRealmActive && battle.magicEnvStacks > (battle.demonRealmPeakStacks || 0)) {
                    battle.demonRealmPeakStacks = battle.magicEnvStacks;
                    recalcMonstersDynamicStats(battle);
                }
                battle.usedAtkSkillThisTurn = true;
            }
            if (hasPlayerClassPassive(p, 'myriad_arrows') && (!opts || opts.isAttack !== false) && battle.roundAttackCount % 10 === 0) {
                battle.rapidFireStacks = (battle.rapidFireStacks || 0) + 1;
                addBattleLog(battle, `🏹 万箭被动【速射】叠至 ${battle.rapidFireStacks} 层（速度 +${battle.rapidFireStacks * 20}%）！`);
            }
            if ((battle.arrowGodTurns || 0) > 0 && (!opts || opts.isAttack !== false)) {
                battle.arrowGodHitCount = (battle.arrowGodHitCount || 0) + 1;
                const agNeed = p.isAwakened ? Math.max(1, 10 - Math.floor((battle.arrowGodLv || 1) / 15)) : 10;
                if (battle.arrowGodHitCount >= agNeed) {
                    battle.arrowGodHitCount -= agNeed;
                    battle.arrowGodNextBonusActs = (battle.arrowGodNextBonusActs || 0) + 1;
                    addBattleLog(battle, `🏹 【箭神姿态】攻击满 ${agNeed} 次，下回合行动次数 +1！`);
                }
            }
            if (dmg > 0) {
                dmg = inflictDirectDamageToMonster(battle, target, dmg);
                if (opts && opts.isFollowUp && dmg > 0) {
                    applyPlayerLifesteal(battle, dmg, 0);
                }
                if (hasPlayerClassPassive(p, 'swordsman')) { battle.swordMarkStacks += 1; addClassProficiency(p.classId, 1); }
                if (isPrecisionPlayer(p)) {
                    p.mp = Math.min(dNow.maxMp, (p.mp || 0) + 1);
                    addClassProficiency(p.classId, 1);
                }
                if (p.classId === 'berserker' && p.hp < dNow.maxHp) addClassProficiency(p.classId, 1);

                // 五行【木行】Debuff：每次对敌方造成伤害回复 精神×1 生命（溢出转护盾；牧师全体友方）
                if (target.wx && target.wx.wood && target.wx.wood.stacks > 0) {
                    const wMult = target.wx.wood.double ? 2 : 1;
                    const healVal = Math.max(1, Math.round(dNow.spi * 1 * wMult));
                    const over = (p.hp + healVal) - dNow.maxHp;
                    p.hp = Math.min(dNow.maxHp, p.hp + healVal);
                    if (over > 0) battle.playerShield = (battle.playerShield || 0) + over;
                    if (hasPlayerClassPassive(p, 'priest') || battle.allyChainLinked) {
                        getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + healVal); });
                    }
                }

                // 【毒箭】射手专属（每次造成伤害触发剧毒） / 刺客专属（破隐后攻击触发且×2）
                const poisonSk = p.learnedSkills.find(s => s.id === 'poison_arrow');
                if (poisonSk && target.poisonStacks > 0 && target.hp > 0) {
                    const isArch = isSkillExclusiveActive(p, 'poison_arrow', 'archer');
                    const isAss = isSkillExclusiveActive(p, 'poison_arrow', 'assassin');
                    if (isArch || (isAss && wasStealthBreak)) {
                        const baseM = 0.5 + (poisonSk.level - 1) * 0.2;
                        const stackM = 0.5 + (poisonSk.level - 1) * 0.2;
                        let pDmg = Math.max(1, Math.round(dNow.atk * (baseM + target.poisonStacks * stackM) * getPublicSkillProfInfo('poison_arrow').mult));
                        if (isAss && wasStealthBreak) pDmg *= 2;
                        inflictDirectDamageToMonster(battle, target, pDmg);
                        addBattleLog(battle, `☠️ 【毒箭】职业专属触发！额外造成 ${pDmg} 点剧毒真伤！`);
                        checkMonsterDeathOrPhase(battle, target);
                    }
                }

                // 【速动】射手专属（每次攻击含附加攻击均附带速度×2×Lv） / 刺客专属（破隐后触发×2）
                if (battle.swiftMotionTurns > 0 && target.hp > 0 && !battle._inSwiftMotion) {
                    const isArch = isSkillExclusiveActive(p, 'swift_motion', 'archer');
                    const isAss = isSkillExclusiveActive(p, 'swift_motion', 'assassin');
                    if (isArch || (isAss && wasStealthBreak)) {
                        battle._inSwiftMotion = true;
                        const sLv = battle.swiftMotionLv || 1;
                        let sRaw = Math.round(dNow.spd * (2 * sLv) * getPublicSkillProfInfo('swift_motion').mult * getBattleFervorPursuitDmgMult(battle));
                        if (isAss && wasStealthBreak) sRaw *= 2;
                        const sDmg = calcDamageWithDefense(sRaw, target.def, false, 1.0);
                        if (sDmg > 0) {
                            const actSDmg = inflictDirectDamageToMonster(battle, target, sDmg);
                            if (actSDmg > 0) applyPlayerLifesteal(battle, actSDmg, 0);
                            addBattleLog(battle, `💨 【速动 Lv.${sLv}】附带追击，对【${target.name}】造成 ${sDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, target);
                        }
                        recordPursuitTrigger(battle);
                        battle._inSwiftMotion = false;
                    }
                }

                // 被动【大剑】（可开关）：每级+0.3倍；战士主动技也顺劈；刺客单体乘敌数
                const gsSk = p.learnedSkills.find(s => s.id === 'great_sword_passive');
                if (gsSk && p.greatSwordEnabled !== false && !battle._inGreatSword) {
                    const gsProfM = getPublicSkillProfInfo('great_sword_passive').mult;
                    const gsMult = (1 + (gsSk.level - 1) * 0.30) * gsProfM;
                    const isAss = isSkillExclusiveActive(p, 'great_sword_passive', 'assassin');
                    const isWar = isSkillExclusiveActive(p, 'great_sword_passive', 'warrior');
                    const aliveNow = getAliveMonsters(battle);
                    if (isAss && aliveNow.length > 0 && target.hp > 0) {
                        battle._inGreatSword = true;
                        const extraSingle = Math.max(1, Math.round(rawDamage * 0.30 * gsSk.level * aliveNow.length * gsProfM));
                        inflictDirectDamageToMonster(battle, target, extraSingle);
                        addPublicSkillProficiency('great_sword_passive', 1);
                        addBattleLog(battle, `🗡️ 刺客【大剑 Lv.${gsSk.level}】单体聚焦（敌数${aliveNow.length}）：额外造成 ${extraSingle} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, target);
                        battle._inGreatSword = false;
                    } else if (isWar && battle._castingActiveSkill && aliveNow.length > 1) {
                        battle._inGreatSword = true;
                        aliveNow.forEach(o => {
                            if (o.uid !== target.uid && o.hp > 0) {
                                const cDmg = dealPlayerDamageToMonster(battle, o, Math.round(rawDamage * gsMult), false, 1.0);
                                if (cDmg > 0) {
                                    addPublicSkillProficiency('great_sword_passive', 1);
                                    addBattleLog(battle, `🗡️ 战士【大剑 Lv.${gsSk.level}】技能顺劈【${o.name}】造成 ${cDmg} 点伤害！`);
                                    checkMonsterDeathOrPhase(battle, o);
                                }
                            }
                        });
                        battle._inGreatSword = false;
                    }
                }
            }

            // 影刺被动【影子操控】：每次攻击消耗3%影力附带 精神×2 无视防御伤害，击杀回复20%影力

            if (hasPlayerClassPassive(p, 'shadow_assassin') && target.hp > 0) {

                const d = getCombatPlayerStats(battle);

                const shadowCost = Math.max(1, Math.round(d.maxMp * 0.03));

                if (p.mp >= shadowCost && d.spi > 0) {

                    p.mp -= shadowCost;

                    const sDmg = Math.max(1, d.spi * 2); addClassProficiency(p.classId, 1);

                    inflictDirectDamageToMonster(battle, target, sDmg);

                    dmg += sDmg;

                    if (target.hp <= 0) {

                        p.mp = Math.min(d.maxMp, p.mp + Math.round(d.maxMp * 0.20));

                    }

                }

            }


            const demonBear = getAliveMonsters(battle).find(m => m.id === 'returning_demon_bear');

            if (demonBear && state.run && state.run.phase !== 'defeated') {

                const d = getCombatPlayerStats(battle);

                const effDef = getEffectivePlayerDef(battle, d.def);

                const counterRaw = demonBear.def * 3;

                const cDmg = calcDamageWithDefense(counterRaw, effDef, false, 1.0);

                const actual = applyIncomingDamageToPlayer(battle, cDmg, demonBear);

                addBattleLog(battle, `🐻 【${demonBear.name}】触发被动【顾家】反击，对你造成 ${actual} 点伤害！`);

                setTimeout(() => {

                    playBattleSfx('counter');

                    triggerMonsterCardVisual(demonBear.uid, 'monster-lunge-anim', '<span class="bg-rose-950 text-rose-300 border-rose-400">🐻 顾家反击！</span>');

                }, 180);

                if (p.hp <= 0) {

                    handlePlayerDefeated(demonBear.id);

                }

            }


            // === 分线防套娃：连发 / 连携 / 步枪也准 追加攻击 ===
            const _trigLine = (opts && opts.line) ? opts.line : createTriggerLine();
            if ((!opts || opts.isAttack !== false) && !battle._inFollowUpChain) {
                battle._inFollowUpChain = true;
                try {
                    const _fD = getCombatPlayerStats(battle);
                    const _fervorMult = getBattleFervorPursuitDmgMult(battle);
                    // 0. 【纯粹剑道】技能【剑】：每层追加 1 次 剑气×(5+floor((lv-1)/3)*5)% 攻击
                    if ((battle.pureSwordStacks || 0) > 0 && (battle.pureSwordTurns || 0) > 0 && canTriggerInLine(_trigLine, 'pure_sword_extra')) {
                        const psPct = (5 + Math.floor(((battle.pureSwordLv || 1) - 1) / 3) * 5) / 100;
                        const psRaw = Math.max(1, Math.round(Math.max(1, p.mp || d.maxMp) * psPct));
                        for (let pi = 0; pi < battle.pureSwordStacks; pi++) {
                            const curT = getAliveMonsters(battle).includes(target) ? target : getAliveMonsters(battle)[0];
                            if (!curT) break;
                            const psDmg = dealPlayerDamageToMonster(battle, curT, psRaw, false, 1.0, false, { triggerLine: _trigLine });
                            addBattleLog(battle, `⚔️ 【剑×${battle.pureSwordStacks}】追加剑气斩击【${curT.name}】，造成 ${psDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, curT);
                        }
                    }
                    // 0b. 【双面杀神】破隐后首次攻击额外攻击 1 次
                    if (battle.dualSlayerBreakExtraAtk && canTriggerInLine(_trigLine, 'dual_slayer_break_extra')) {
                        battle.dualSlayerBreakExtraAtk = false;
                        const curT = getAliveMonsters(battle).includes(target) ? target : getAliveMonsters(battle)[0];
                        if (curT) {
                            const dsDmg = dealPlayerDamageToMonster(battle, curT, Math.max(1, d.atk), false, 1.0, false, { triggerLine: _trigLine });
                            addBattleLog(battle, `🩸 【杀神】破隐追击：对【${curT.name}】额外发动 1 次攻击，造成 ${dsDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, curT);
                        }
                    }
                    // 1. 万箭【连发】Buff：叠N层每次攻击追加N次独立 速度×1 攻击
                    if ((battle.rapidBurstStacks || 0) > 0 && canTriggerInLine(_trigLine, 'rapid_burst')) {
                        const n = battle.rapidBurstStacks;
                        let curT = target;
                        for (let i = 0; i < n; i++) {
                            curT = resolveComboTarget(battle, curT, p);
                            if (!curT) break;
                            const rbDmg = dealPlayerDamageToMonster(battle, curT, _fD.spd * (battle.rapidBurstMult || 1) * _fervorMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                            addBattleLog(battle, `🏹 【连发】追加金色箭矢命中【${curT.name}】，造成 ${rbDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, curT);
                            recordPursuitTrigger(battle);
                        }
                    }
                    const isBasicAtk = !!(opts && opts.isBasicAttack);
                    if (!Array.isArray(battle._lastFollowUpQueue)) battle._lastFollowUpQueue = [];
                    // 2. 连携卫士【连携】Buff：叠N层每次攻击追加N次 攻击×倍率 攻击（连携卫士普攻被动【连绵不绝】额外+1段）
                    if ((battle.synergyStacks || 0) > 0 && canTriggerInLine(_trigLine, 'synergy_strike')) {
                        const n = battle.synergyStacks + (isBasicAtk && hasPlayerClassPassive(p, 'combo_guard') ? 1 : 0);
                        let curT = target;
                        for (let i = 0; i < n; i++) {
                            curT = resolveComboTarget(battle, curT, p);
                            if (!curT) break;
                            const syDmg = dealPlayerDamageToMonster(battle, curT, _fD.atk * (battle.synergyMult || 1.5) * _fervorMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                            addBattleLog(battle, `⚔️ 【连携】金色追击命中【${curT.name}】，造成 ${syDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, curT);
                            battle._lastFollowUpQueue.push({ uid: curT.uid, dmg: syDmg, kind: 'synergy', color: '#facc15', glow: '#ca8a04', label: '连携', killed: curT.hp <= 0 });
                            recordPursuitTrigger(battle);
                        }
                    }
                    // 2b. 连携卫士被动【连绵不绝】：普攻同步携带身上激活的 Buff 类额外攻击（应激 / 速动 / 血环）
                    if (isBasicAtk && hasPlayerClassPassive(p, 'combo_guard') && canTriggerInLine(_trigLine, 'combo_guard_buffs')) {
                        if ((battle.stressStacks || 0) > 0) {
                            const n = battle.stressStacks;
                            let curT = target;
                            for (let i = 0; i < n; i++) {
                                curT = resolveComboTarget(battle, curT, p);
                                if (!curT) break;
                                const stDmg = dealPlayerDamageToMonster(battle, curT, _fD.atk * (battle.stressMult || 1.5) * _fervorMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                                addBattleLog(battle, `⚡ 被动【连绵不绝·应激】追击【${curT.name}】，造成 ${stDmg} 点伤害！`);
                                checkMonsterDeathOrPhase(battle, curT);
                                battle._lastFollowUpQueue.push({ uid: curT.uid, dmg: stDmg, kind: 'stress', color: '#38bdf8', glow: '#0284c7', label: '应激', killed: curT.hp <= 0 });
                                recordPursuitTrigger(battle);
                            }
                        }
                        if ((battle.swiftMotionTurns || 0) > 0) {
                            const curT = resolveComboTarget(battle, target, p);
                            if (curT) {
                                const swDmg = dealPlayerDamageToMonster(battle, curT, Math.max(1, Math.round(_fD.spd * (1 + ((battle.swiftMotionLv || 1) - 1) * 0.5) * _fervorMult)), false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                                addBattleLog(battle, `🌀 被动【连绵不绝·速动】追击【${curT.name}】，造成 ${swDmg} 点伤害！`);
                                checkMonsterDeathOrPhase(battle, curT);
                                recordPursuitTrigger(battle);
                            }
                        }
                        if ((battle.bloodAuraStacks || 0) > 0) {
                            const curT = resolveComboTarget(battle, target, p);
                            if (curT) {
                                const baRaw = Math.max(1, Math.round(_fD.maxHp * 0.05 * battle.bloodAuraStacks * _fervorMult));
                                const baDmg = inflictDirectDamageToMonster(battle, curT, baRaw);
                                if (baDmg > 0) {
                                    p.hp = Math.min(_fD.maxHp, p.hp + baDmg);
                                    addBattleLog(battle, `🩸 被动【连绵不绝·血环】虹吸【${curT.name}】，造成 ${baDmg} 点真伤并回复等额生命！`);
                                    checkMonsterDeathOrPhase(battle, curT);
                                }
                                recordPursuitTrigger(battle);
                            }
                        }
                    }
                    // 3. 步枪手被动【步枪也准】：每次攻击额外追加 1 次攻击
                    if (hasPlayerClassPassive(p, 'rifleman') && canTriggerInLine(_trigLine, 'rifleman_extra')) {
                        const curT = resolveComboTarget(battle, target, p);
                        if (curT) {
                            const rfDmg = dealPlayerDamageToMonster(battle, curT, Math.max(1, _fD.hit) * _fervorMult, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                            addBattleLog(battle, `🔫 被动【步枪也准】追加点射【${curT.name}】，造成 ${rfDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, curT);
                            recordPursuitTrigger(battle);
                        }
                    }
                    // 4. 追击者召唤物 / 连携师【追击】 / 好战神魔【战意沸腾】
                    triggerFollowUpPursuits(battle, target, p);
                } finally {
                    battle._inFollowUpChain = false;
                }
            }
            if ((battle.finishingBlowTurns || 0) > 0 && battle._castingActiveSkill && target.hp > 0 && target.id !== 'damage_dummy' && target.id !== 'survival_dummy') {
                const execPct = (5 + ((battle.finishingBlowLv || 1) - 1)) / 100;
                if ((target.hp / Math.max(1, target.maxHp)) < execPct) {
                    target.hp = 0;
                    addBattleLog(battle, `💀 【补刀】触发！目标生命低于 ${Math.round(execPct * 100)}%，被直接斩杀！`);
                    checkMonsterDeathOrPhase(battle, target, true);
                }
            }
            const _totalReturnedDmg = dmg + extraPassiveDirectDmg;
            if (_warriorShieldUsed && _totalReturnedDmg > 0 && !battle._warriorShieldConsumedThisAction) {
                consumeWarriorAttackShield(battle, p);
                battle._warriorShieldConsumedThisAction = true;
            }
            return _totalReturnedDmg;

        }


        function playerDoBasicAttack(bypassInfoDelay = false) {

            const run = state.run;

            const battle = run.battle;

            if (!battle || (!bypassInfoDelay && (battle.isEnemyTurnAnimating || getTotalFriendlyActionsLeft(battle) <= 0))) return;


            battle._warriorShieldConsumedThisAction = false;
            battle._lastFollowUpQueue = [];
            battle._lastGreatSwordCleaveQueue = [];
            captureAliveMonsterRectMap(battle);

            autoSelectNextAvailableActor(battle);

            let target = getValidTargetMonster(battle);

            if (!target || !canTargetMonster(battle, target)) return;

            if (!bypassInfoDelay && battle.infoCocoonActive && battle.activeActorUid === 'player' && battle.playerActionsLeft > 0) {
                if (!Array.isArray(battle.infoCocoonDelayedQueue)) battle.infoCocoonDelayedQueue = [];
                battle.infoCocoonDelayedQueue.push({ type: 'basic' });
                battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 1);
                addBattleLog(battle, `🌫️ 【信息差】你的普攻指令落入迷雾，将在下回合生效！`);
                consumeFriendlyAction();
                return;
            }


            if (battle.activeActorUid !== 'player') {

                const sumUnit = getAliveSummons(battle).find(s => s.uid === battle.activeActorUid);

                if (!sumUnit || sumUnit.actionsLeft <= 0) return;

                playBattleSfx('hit');

                const empMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);

                const wolfCount = getAliveSummons(battle).filter(s => s.type === 'wolf_pack' || s.type === 'werewolf').length;

                const baseSumAtk = sumUnit.type === 'wolf_pack' ? (sumUnit.atk + wolfCount * 10) : sumUnit.atk;

                const effAtk = Math.round(baseSumAtk * empMult);

                const hitRes = target.id === 'world_consciousness'

                    ? { isDodged: false, dmgMult: 1.0, tag: '' }

                    : resolveHitAndEvade(Math.round((sumUnit.hit || 10) * empMult), target.eva, 0);
                if (hitRes.isDodged) {

                    addBattleLog(battle, `💨 伙伴【${sumUnit.name}】攻击【${target.name}】，但被对方闪避了！`);

                } else {

                    const dmg = calcDamageWithDefense(effAtk, target.def, false, hitRes.dmgMult);

                    if (dmg > 0) {

                        inflictDirectDamageToMonster(battle, target, dmg);
                        if (sumUnit.type === 'werewolf' && (sumUnit.lifestealTurns || 0) > 0 && (sumUnit.lifestealPct || 0) > 0) {
                            const wHeal = Math.max(1, Math.round(dmg * sumUnit.lifestealPct / 100));
                            sumUnit.hp = Math.min(sumUnit.maxHp, sumUnit.hp + wHeal);
                        }
                        if (sumUnit.type === 'fire_spirit' && target.hp > 0) {
                            const fsSpi = Math.max(1, Math.round((sumUnit.spi || sumUnit.atk || 100) * empMult));
                            target.fireSpiritFireStacks = (target.fireSpiritFireStacks || 0) + 1;
                            target.fireSpiritFireSpi = Math.max(target.fireSpiritFireSpi || 0, fsSpi);
                            recordAngelBuffDebuff(battle, 1);
                            addBattleLog(battle, `🔥 【火精灵】被动【火焰的宠儿】为【${target.name}】叠加 1 层火精灵【火】（当前 ${target.fireSpiritFireStacks} 层）！`);
                        }

                        addBattleLog(battle, `🐾 伙伴【${sumUnit.name} Lv.${sumUnit.level}】攻击【${target.name}】，造成 ${dmg} 点伤害${hitRes.tag ? ` [${hitRes.tag}]` : ''}！`);

                        checkBearCounterAttack(battle, target);

                        checkMonsterDeathOrPhase(battle, target);

                    } else {

                        addBattleLog(battle, `🛡️ 伙伴【${sumUnit.name}】攻击【${target.name}】未破防（0 点伤害）！`);

                    }
                    triggerFollowUpPursuits(battle, target, run.player, { fromSummon: true });

                    setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-hit-anim', `<span class="bg-amber-950 text-amber-300 border-amber-400">🐾 -${dmg}</span>`), 30);

                }

                sumUnit.actionsLeft = Math.max(0, sumUnit.actionsLeft - 1);

                consumeFriendlyAction();

                return;

            }


            if (battle.playerActionsLeft <= 0) return;
            const pCheck = run.player;
            if (pCheck.classId === 'ballista' && !(battle.rapidReloadCharges > 0) && battle.playerActionsLeft < 2) {
                showToast('弩炮手被动【装弹】：普通攻击需要消耗 2 次行动（当前剩余 1 次，可防御或使用【快速装填】）！');
                return;
            }
            if (battle.isTutorialFloor2 && battle.round === 2) {

                showToast('新手教学引导：第 2 回合狼准备发起攻击，请点击【🛡️ 基础防御】使下回合受到攻击时防御+100%！');

                return;

            }

            const p = run.player;
            const d = getCombatPlayerStats(battle);
            const hitTimes = hasPlayerClassPassive(p, 'arrow_sun_moon') ? (1 + (p.isAwakened ? 3 : 2)) : (hasPlayerClassPassive(p, 'archer') ? 2 : 1);
            const greatSwordSk = p.learnedSkills.find(s => s.id === 'great_sword_passive');
            const targetRect = getElementCenterRect(`monster-card-${target.uid}`);
            const hitDmgs = [];
            let totalDealtToTarget = 0;

            let curBasicT = target;
            for (let i = 0; i < hitTimes; i++) {
                if (!state.run || state.run.phase === 'defeated') break;
                curBasicT = resolveComboTarget(battle, curBasicT, p);
                if (!curBasicT) break;
                target = curBasicT;
                const extraBasicIgnDodge = (target.shadowEraseTurns > 0 ? 100 : 0)
                    + (hasPlayerClassPassive(p, 'ballista') ? 30 : 0)
                    + (hasPlayerClassPassive(p, 'arrow_sun_moon') ? (p.isAwakened ? 100 : 50) : 0);
                const hitRes = (target.id === 'world_consciousness' || hasPlayerClassPassive(p, 'mind_controller'))
                    ? { isDodged: false, dmgMult: 1.0, tag: '' }
                    : resolveHitAndEvade(d.hit, target.eva, [], extraBasicIgnDodge, getPlayerHitBonusMult(p), p.classId === 'destiny_master' ? 1 : 0);
                if (hitRes.isDodged) {
                    hitDmgs.push('闪避');
                    addBattleLog(battle, `💨 你对【${target.name}】发起普通攻击，但被对方闪避了！`);
                    if (hasPlayerClassPassive(p, 'destiny_master') && target.hp > 0) {
                        const wdDmg = inflictDirectDamageToMonster(battle, target, Math.max(1, Math.round(d.hit * 10)));
                        addBattleLog(battle, `⚡ 被动【我定】触发！【${target.name}】闪避反受 命中×10 = ${wdDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, target);
                    }
                } else {
                    let baseRaw = hasPlayerClassPassive(p, 'arrow_sun_moon') ? d.spd : (p.classId === 'ballista' ? d.atk * 4 : d.atk);
                    if (hasPlayerClassPassive(p, 'mage')) { baseRaw += d.spi; addClassProficiency(p.classId, 1); }
                    if (hasPlayerClassPassive(p, 'archer') || p.classId === 'ballista') addClassProficiency(p.classId, 1);
                    if (battle.arrowRainTurns > 0) {
                        baseRaw = Math.round(baseRaw * (1.5 + (battle.arrowRainLv - 1) * 0.5));
                    }

                    const dmg = dealPlayerDamageToMonster(battle, target, baseRaw, false, hitRes.dmgMult, true, { isBasicAttack: true, hitMultAlreadyApplied: true, keepStealth: hasPlayerClassPassive(p, 'assassin') });
                    totalDealtToTarget += dmg;
                    hitDmgs.push(dmg);
                    if (dmg <= 0) {
                        addBattleLog(battle, `🛡️ 你对【${target.name}】发起普通攻击，但未破防（攻击 ≤ 防御，造成 0 点伤害）！`);
                    } else {
                        addBattleLog(battle, `🗡️ 你${hitTimes > 1 ? `(连发#${i + 1})` : ''}对【${target.name}】造成 ${dmg} 点伤害${hitRes.tag ? ` [${hitRes.tag}]` : ''}！`);
                        applyPlayerLifesteal(battle, dmg, 0);

                        if (greatSwordSk && p.greatSwordEnabled !== false && !isSkillExclusiveActive(p, 'great_sword_passive', 'assassin')) {
                            const cleaveMult = (1 + (greatSwordSk.level - 1) * 0.30) * getPublicSkillProfInfo('great_sword_passive').mult;
                            getAliveMonsters(battle).forEach(other => {
                                if (other.uid !== target.uid) {
                                    const cDmg = dealPlayerDamageToMonster(battle, other, Math.round(baseRaw * cleaveMult), false, 1.0);
                                    if (cDmg > 0) {
                                        addPublicSkillProficiency('great_sword_passive', 1);
                                        addBattleLog(battle, `🗡️ 被动【大剑 Lv.${greatSwordSk.level}】顺劈【${other.name}】造成 ${cDmg} 点伤害！`);
                                        checkMonsterDeathOrPhase(battle, other);
                                        if (Array.isArray(battle._lastGreatSwordCleaveQueue)) {
                                            battle._lastGreatSwordCleaveQueue.push({ uid: other.uid, dmg: cDmg });
                                        }
                                    }
                                }
                            });
                        }

                        if (battle.arrowRainTurns > 0) {
                            const splashPct = 0.30 + (battle.arrowRainLv - 1) * 0.10;
                            const splashDmg = Math.max(1, Math.round(dmg * splashPct));
                            getAliveMonsters(battle).forEach(other => {
                                if (other.uid !== target.uid) {
                                    inflictDirectDamageToMonster(battle, other, splashDmg);
                                    const oRect = getElementCenterRect(`monster-card-${other.uid}`);
                                    if (oRect) playSingleImpactVfx(oRect, p.classId === 'ballista' ? 'thin_beam' : 'arrow', `🌧️-${splashDmg}`);
                                    addBattleLog(battle, `🌧️ 【箭雨】溅射对【${other.name}】造成 ${splashDmg} 点伤害！`);
                                    checkMonsterDeathOrPhase(battle, other);
                                }
                            });
                        }

                        checkBearCounterAttack(battle, target);
                        checkMonsterDeathOrPhase(battle, target);
                    }
                }
            }

            let actionCost = 1;
            if (p.classId === 'ballista') {
                if (battle.rapidReloadFreeTurns && battle.rapidReloadFreeTurns > 0) {
                    actionCost = 1;
                } else if (battle.rapidReloadCharges && battle.rapidReloadCharges > 0) {
                    battle.rapidReloadCharges -= 1;
                    actionCost = 1;
                } else {
                    actionCost = 2;
                }
            }
            battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - actionCost);
            const willKillAllBasic = (getAliveMonsters(battle).length === 0 && !hasPendingVampireRevive(battle));

            // 播放普攻（或射手2连发/弩炮手重炮）真实段数特效与音效；若本次将直接击杀全部敌人则自动切入慢动作演出
            const isBallista = p.classId === 'ballista';
            const isPrecGun = isPrecisionPlayer(p);
            const isArcher = hasPlayerClassPassive(p, 'archer');
            const isMage = hasPlayerClassPassive(p, 'mage');
            const vfxStyle = isBallista ? 'thin_beam' : (isPrecGun ? 'sniper_trace' : (isArcher ? 'arrow' : (isMage ? 'magic_bolt' : (greatSwordSk ? 'axe_cleave' : 'slash'))));
            const sfxKey = isBallista ? 'cannon_shot' : (isPrecGun ? 'sniper_suppressed' : (isArcher ? 'arrow_shot' : (isMage ? 'magic_bolt' : (greatSwordSk ? 'axe_chop' : 'slash_single'))));
            const baseGap = state.battleSpeed === 99 ? 14 : (state.battleSpeed === 4 ? 38 : (state.battleSpeed === 2 ? 75 : 140));
            const gap = willKillAllBasic ? Math.max(55, Math.round(baseGap * 2.1)) : baseGap;

            if (willKillAllBasic && !battle._flushingInfoDelay && typeof applyKillSlowMoCamera === 'function') {
                battle.isEnemyTurnAnimating = true;
                battle._slowMoAlreadyPlayed = true;
                applyKillSlowMoCamera(true);
                renderRunView();
            }

            hitDmgs.forEach((hVal, idx) => {
                setTimeout(() => {
                    playSignatureSfx(sfxKey);
                    if (typeof playImpactThudSfx === 'function') playImpactThudSfx(willKillAllBasic || isBallista);
                    const lbl = typeof hVal === 'number' ? (hVal > 0 ? (willKillAllBasic && idx === hitDmgs.length - 1 ? `💥-${hVal}` : `-${hVal}`) : '🛡️0') : '💨闪避';
                    playSingleImpactVfx(targetRect, vfxStyle, lbl);
                }, idx * gap);
            });
            const _gsQueue = Array.isArray(battle._lastGreatSwordCleaveQueue) ? battle._lastGreatSwordCleaveQueue.slice() : [];
            const _fuQueue = Array.isArray(battle._lastFollowUpQueue) ? battle._lastFollowUpQueue.slice() : [];
            const _afterBasicMs = Math.max(1, hitDmgs.length) * gap + 40;
            const _rectSnapBasic = battle._capturedMonsterRectMap ? Object.assign({}, battle._capturedMonsterRectMap) : {};
            const _spdBasic = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : 1;
            const _gsExtraMs = _gsQueue.length > 0 ? Math.max(Math.round(760 / Math.max(1, _spdBasic * 0.75)), _gsQueue.length * Math.max(95, Math.round(240 / _spdBasic)) + 240) : 0;
            const _fuExtraMs = (_fuQueue.length > 0 && typeof calcFollowUpQueueDurationMs === 'function') ? calcFollowUpQueueDurationMs(_fuQueue) : 0;
            if (_gsQueue.length > 0 && typeof playGreatSwordSweepVfx === 'function') {
                setTimeout(() => playGreatSwordSweepVfx(_gsQueue, _rectSnapBasic), _afterBasicMs);
            }
            if (_fuQueue.length > 0 && typeof playFollowUpQueueVfx === 'function') {
                setTimeout(() => playFollowUpQueueVfx(_fuQueue, _rectSnapBasic), _afterBasicMs + _gsExtraMs);
            }

            setTimeout(() => {
                const animType = willKillAllBasic ? 'monster-heavy-anim' : (hitTimes > 1 ? 'monster-multihit-anim' : (isBallista ? 'monster-heavy-anim' : 'monster-hit-anim'));
                const hitLabel = hitTimes > 1 ? `🏹 ${hitTimes}连击 -${totalDealtToTarget}` : `🗡️ -${totalDealtToTarget}`;
                triggerMonsterCardVisual(
                    target.uid,
                    animType,
                    totalDealtToTarget > 0
                        ? `<span class="bg-rose-950 text-amber-300 border-rose-400">${hitLabel}</span>`
                        : `<span class="bg-slate-800 text-slate-300 border-slate-600">🛡️ 未破防</span>`
                );
            }, 30);

            if (willKillAllBasic && !battle._flushingInfoDelay) {
                const _chainTotalMs = _afterBasicMs + _gsExtraMs + _fuExtraMs;
                const settleDelay = state.battleSpeed === 99
                    ? Math.max(120, _chainTotalMs + 60)
                    : Math.max(520, _chainTotalMs + 260);
                setTimeout(() => {
                    if (typeof applyKillSlowMoCamera === 'function') applyKillSlowMoCamera(false);
                    if (!state.run || state.run.battle !== battle) return;
                    battle.isEnemyTurnAnimating = false;
                    consumeFriendlyAction();
                }, settleDelay);
            } else {
                consumeFriendlyAction();
            }
        }
        function playerDoSkill(skillId, forcedSide = null, bypassInfoDelay = false) {
            const run = state.run;
            const battle = run.battle;
            if (battle) {
                battle._warriorShieldConsumedThisAction = false;
                battle._lastFollowUpQueue = [];
                battle._lastWildChopQueue = [];
                battle._lastCleaveSweepQueue = [];
                battle._lastSkillSingleDmg = null;
                battle._lastHeavyStrikeExec = false;
                captureAliveMonsterRectMap(battle);
            }
            if (!battle || (!bypassInfoDelay && (battle.isEnemyTurnAnimating || battle.playerActionsLeft <= 0))) {
                if (battle && !battle.isEnemyTurnAnimating) showToast('角色本体当前没有剩余行动次数，无法释放角色技能！');
                return;
            }
            const cfg = ALL_SKILLS[skillId];
            if (cfg && cfg.isPassive) {
                showToast(`【${cfg.name}】为被动技能，学会后已在战斗中自动生效！`);
                return;
            }
            battle.activeActorUid = 'player';

            const p = run.player;
            const d = getCombatPlayerStats(battle);
            const sk = p.learnedSkills.find(s => s.id === skillId);
            if (!sk) return;
            if (!bypassInfoDelay && battle.infoCocoonActive && battle.playerActionsLeft > 0) {
                if (!Array.isArray(battle.infoCocoonDelayedQueue)) battle.infoCocoonDelayedQueue = [];
                battle.infoCocoonDelayedQueue.push({ type: 'skill', skillId, forcedSide });
                battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 1);
                addBattleLog(battle, `🌫️ 【信息差】你的技能指令落入迷雾，将在下回合生效！`);
                consumeFriendlyAction();
                return;
            }
            if (cfg) {
                const isPrecP = isPrecisionPlayer(p);
                if (!isPrecP && isPrecisionExclusiveSkill(skillId)) {
                    showToast('🔒 该技能属于狙击精准体系，其他职业无法使用！');
                    return;
                }
                if (isPrecP && CLASS_SKILLS[skillId] && !isPrecisionExclusiveSkill(skillId)) {
                    showToast('🔒 狙击精准体系无法使用其他职业的专属技能！');
                    return;
                }
            }

            if (sk.id === 'sword_heart' && battle.swordHeartUsedThisRound) {
                showToast('【剑心】主动效果每回合限用 1 次！');
                return;
            }
            if (sk.id === 'sword_awe' && battle.swordAweUsedThisRound) {
                showToast('【剑意震慑】每回合限用 1 次！');
                return;
            }
            if ((sk.id === 'all_methods' || sk.id === 'qi_pressure') && !battle.isCastingAllMethods && p.mp < d.maxMp) {
                showToast(`【${sk.name}】仅可在 100% 满能量时释放（当前 ${p.mp}/${d.maxMp}）！`);
                return;
            }
            if (sk.id === 'destined_hit' && !battle.isCastingAllMethods && p.mp < d.maxMp) {
                showToast(`【命中注定】仅可在满精准时释放（当前 ${p.mp}/${d.maxMp}）！`);
                return;
            }
            // 敌我目标选择弹窗：审判者【毒奶】恢复技能 / 牧师【链接锁链】
            const isInqHeal = hasPlayerClassPassive(p, 'inquisitor') && ['holy_heal', 'group_heal', 'slow_heal', 'holy_rain'].includes(sk.id);
            const isPriestChain = sk.id === 'chain_link' && isSkillExclusiveActive(p, 'chain_link', 'priest');
            if ((isInqHeal || isPriestChain) && !forcedSide && !battle.isCastingAllMethods) {
                openTargetSideChoiceModal(
                    `选择【${sk.name}】目标阵营`,
                    isPriestChain ? '【链接锁链】可对我方（含召唤物分摊）或敌方全体释放：' : '审判者被动【毒奶】：可选择治疗我方或反向攻击敌方！',
                    () => playerDoSkill(skillId, 'ally'),
                    () => playerDoSkill(skillId, 'enemy')
                );
                return;
            }
            if (sk.id === 'charged_shot') {
                const needAct = Math.max(1, 3 - Math.floor(sk.level / 3));
                if (battle.playerActionsLeft < needAct) {
                    showToast(`【蓄力一击 Lv.${sk.level}】需要消耗 ${needAct} 次行动（当前仅剩 ${battle.playerActionsLeft} 次）！`);
                    return;
                }
            }
            if (sk.id === 'destined_hit' && battle.destinedHitSpentRound === battle.round) {
                showToast('本回合命中已全部消耗，无法重复释放【命中注定】！');
                return;
            }
            if (sk.id === 'boundless_sword_qi' && battle.playerActionsLeft < 3) {
                showToast(`【无边剑气】需要消耗 3 次行动（当前仅剩 ${battle.playerActionsLeft} 次）！`);
                return;
            }
            if (sk.id === 'contemplate_all' && battle.playerActionsLeft < 3) {
                showToast(`【观想万物】需要消耗 3 次行动（当前仅剩 ${battle.playerActionsLeft} 次）！`);
                return;
            }
            if (sk.id === 'arrow_god' && battle.playerActionsLeft < 5) {
                showToast(`【箭神 Lv.${sk.level}】需要消耗 5 次行动（当前仅剩 ${battle.playerActionsLeft} 次）！`);
                return;
            }
            if (sk.id === 'empower') {
                const empMax = 3 + (sk.level - 1);
                if ((battle.empowerStacks || 0) >= empMax) {
                    showToast(`【强化】已达到最高 ${empMax} 层上限，不可继续叠加！`);
                    return;
                }
            }
            if (sk.id === 'enhance_summons') {
                const aliveSums = getAliveSummons(battle);
                if (aliveSums.length === 0) {
                    showToast('当前场上没有存活的召唤物！');
                    return;
                }
                const esMax = 1 + (sk.level - 1);
                if (aliveSums.every(s => (s.enhanceStacks || 0) >= esMax)) {
                    showToast(`场上所有召唤物的【强化召唤物】均已达到最高 ${esMax} 层上限！`);
                    return;
                }
            }
            if (sk.id === 'chain_link' && (forcedSide === 'enemy' || !(isSkillExclusiveActive(p, 'chain_link', 'priest') && getAliveSummons(battle).length > 0 && !battle.allyChainLinked))) {
                const aliveEn = getAliveMonsters(battle);
                if (aliveEn.length > 0 && aliveEn.every(m => (m.chainLinkTurns || 0) > 0)) {
                    showToast('敌方全体已处于【链接锁链】状态（不可叠加）！');
                    return;
                }
            }
            let cost = getSkillMpCost(p, sk);
            let _sfPaidByCapPenalty = false;
            if (p.mp < cost) {
                if (sk.id === 'skillful_force' && isPrecisionPlayer(p)) {
                    if (d.maxMp - 5 < 5) {
                        showToast('精准不足 10 点，且本战精准上限已达最低下限（5 点），无法再透支释放【巧劲】！');
                        return;
                    }
                    const okPayCap = typeof window !== 'undefined' && typeof window.confirm === 'function'
                        ? window.confirm(`当前精准不足 10 点（当前 ${p.mp}/${d.maxMp}）。\n是否选择【本战精准上限 -5】（下限 5 点）来强行释放【巧劲】？`)
                        : false;
                    if (!okPayCap) return;
                    battle.precMaxPenalty = (battle.precMaxPenalty || 0) + 5;
                    const nextCap = Math.max(5, d.maxMp - 5);
                    if (p.mp > nextCap) p.mp = nextCap;
                    cost = 0;
                    _sfPaidByCapPenalty = true;
                } else {
                    const dispName = getFormattedSkillName(p, sk.id, sk.name);
                    showToast(`${p.energyName || '精力'}不足！释放【${dispName} Lv.${sk.level}】需要 ${cost} 点`);
                    return;
                }
            }

            const singleTargetSkills = ['ignite_fire', 'spark_fire', 'borrow_fire', 'wildfire_spread', 'interrupt_skill', 'predict_dodge', 'rapid_snipe', 'one_shot_snipe', 'destined_hit', 'roll_dice', 'mana_erosion', 'heavy_strike', 'assassinate', 'five_elements', 'mana_bomb', 'raging_strike', 'assault', 'qigong_wave', 'ten_thousand_swords', 'poison_arrow', 'wolf_bite', 'ghost_spike', 'despair_devour', 'purify_soundwave', 'charged_shot', 'mana_impact', 'mind_trauma', 'shadow_flurry', 'shadow_erase', 'boundless_sword_qi', 'phantom_threat', 'myriad_swords_one', 'shield_bash', 'shadow_reap', 'qi_magnanimity'];
            const isEnemySingleHeal = forcedSide === 'enemy' && hasPlayerClassPassive(p, 'inquisitor') && ['holy_heal', 'slow_heal', 'holy_rain'].includes(sk.id);
            const target = getValidTargetMonster(battle);
            if ((singleTargetSkills.includes(sk.id) || isEnemySingleHeal) && (!target || !canTargetMonster(battle, target))) {
                return;
            }

            // 提前记录敌方目标卡片坐标（即使技能瞬间秒杀怪物，独立特效层依然能在准确位置播完所有连击特效）
            const vfxTargetMonsters = singleTargetSkills.includes(sk.id) && target
                ? [target]
                : getAliveMonsters(battle);
            const capturedTargetRects = vfxTargetMonsters
                .map(m => getElementCenterRect(`monster-card-${m.uid}`))
                .filter(Boolean);
            p.mp = Math.max(0, p.mp - cost);
            onPlayerSpendMp(battle, p, d, cost);
            recordSkillUse(p, sk);

            const bonusLayers = Math.floor(sk.level / 3);
       const condenseMult = getCondensePowerMult(p, battle, sk.id);
       battle._castingActiveSkill = true;
       battle._lastPlayerSkillDmg = 0;
            const _keepStealthIds = ['stealth', 'assault', 'devouring_shadow', 'shadow_flurry', 'shadow_devour_buff'];
            const _isKeepStealthSkill = _keepStealthIds.includes(sk.id) || (sk.id === 'assassinate' && isSkillExclusiveActive(p, 'assassinate', 'assassin'));
            if (battle.stealthTurns > 0 && !_isKeepStealthSkill) {
                breakPlayerStealth(battle, `释放【${sk.name}】`);
            }
            const _nonAtkBuffIds = ['stealth', 'shadow_devour_buff', 'dharma_body', 'demon_realm_domain', 'bright_future', 'pure_sword', 'pure_dao', 'holy_blessing', 'meditation', 'empower', 'condense', 'swift_motion', 'arrow_swift_motion', 'contemplate_all', 'enlightened', 'despair_shield', 'war_god', 'battle_fervor', 'arrow_god', 'immortal_cultivation', 'palm_qi', 'burn_origin', 'mana_shield', 'block_shield', 'holy_heal', 'group_heal', 'slow_heal', 'holy_rain', 'shadow_blessing', 'phantom_mirage', 'finishing_blow', 'rapid_burst', 'sword_heart', 'human_sword_one', 'clear_conscience', 'thorns', 'battle_sense', 'super_armor', 'hit_intercept', 'stress_response', 'courting_death', 'enhance_summons', 'summon_wolf', 'summon_stone', 'summon_skeleton', 'summon_paladin', 'taunt_def', 'wolf_king_call_mutant', 'strength_boost', 'purify_soundwave', 'spark_fire', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'mass_purify', 'hold_shield', 'blood_shield', 'infinite_vitality', 'slippery_foot', 'shadow_erase', 'summon_stone_spirit', 'all_methods', 'sword_awe', 'quick_reload', 'group_shield', 'pursuit_link'];
            if (hasPlayerClassPassive(p, 'fantasy_archgod') && !_nonAtkBuffIds.includes(sk.id)) {
                battle.fantasyArchgodNextBonusActs = (battle.fantasyArchgodNextBonusActs || 0) + 1;
            }
            battle._dualSlayerConsumedStacks = 0;
            if (hasPlayerClassPassive(p, 'dual_slayer') && !_nonAtkBuffIds.includes(sk.id) && (battle.shadowStealthStacks || 0) > 0) {
                battle._dualSlayerConsumedStacks = battle.shadowStealthStacks;
                battle.shadowStealthStacks = 0;
                addBattleLog(battle, `🩸 被动【杀神】触发！消耗 ${battle._dualSlayerConsumedStacks} 层【影子操控】，本次攻击技能伤害翻倍！`);
            }
            const uncapped = isDebuffCapRemoved(battle);
            if (uncapped && p.learnedSkills.some(s => s.id === 'ten_thousand_poisons') && ['mana_erosion', 'poison_arrow', 'ghost_miasma', 'mind_trauma', 'five_elements', 'blood_aura'].includes(sk.id)) {
                addPublicSkillProficiency('ten_thousand_poisons', 1);
            }

            if (sk.id === 'thorns') {
                const thProfM = getPublicSkillProfInfo('thorns').mult;
                const isWar = isSkillExclusiveActive(p, 'thorns', 'warrior');
                const isTank = isSkillExclusiveActive(p, 'thorns', 'tank');
                battle.playerThornsStance = true;
                battle.playerThornsStanceTurns = isTank ? 2 : 1;
                battle.playerThornsTurns = 5;
                battle.playerThornsLevel = sk.level;
                if (isWar) {
                    battle.playerThornsDefBonus = Math.round(d.atk * (1 + 0.5 * sk.level) * condenseMult * thProfM);
                    addBattleLog(battle, `🌵 战士【反伤 Lv.${sk.level}】：提升 ${battle.playerThornsDefBonus} 点防御（攻击转换），5回合内受击反伤 攻击力×${1 + sk.level}！`);
                } else if (isTank) {
                    battle.playerThornsDefBonus = 0;
                    addBattleLog(battle, `🌵 坦克【反伤 Lv.${sk.level}】：进入 2 回合防守姿态（防御+${100 * sk.level}%），5回合受击反伤防御真伤！`);
                } else {
                    battle.playerThornsDefBonus = 0;
                    addBattleLog(battle, `🌵 【反伤 Lv.${sk.level}】：防守姿态 1 回合（防御+${50 * sk.level}%），5回合内受击反伤 防御×${1 + sk.level}！`);
                }
            } else if (sk.id === 'mana_erosion') {
                const profInfo = getPublicSkillProfInfo('mana_erosion');
                const isMage = isSkillExclusiveActive(p, 'mana_erosion', 'mage');
                const isPriest = isSkillExclusiveActive(p, 'mana_erosion', 'priest');
                const durTurns = 3 + (sk.level - 1);
                const applyCnt = (isMage ? 3 : 2) + bonusLayers;
                const valMult = (isMage ? 2 : 1) * profInfo.mult * condenseMult;
                target.erosionStacks = (target.erosionStacks || 0) + applyCnt;
                target.erosionTurns = durTurns;
                target.erosionValMult = valMult;

                if (target.erosionStacks >= 6) {
                    const burstDmg = Math.round(6 * target.erosionTurns * 2 * d.spi * valMult);
                    target.erosionStacks = 0;
                    target.erosionTurns = 0;
                    inflictDirectDamageToMonster(battle, target, burstDmg);
                    addBattleLog(battle, `💥 【魔力侵蚀 Lv.${sk.level}】叠满 6 层引爆（6×${durTurns}回×2×精神），对【${target.name}】造成 ${burstDmg} 点真伤！`);
                    checkMonsterDeathOrPhase(battle, target);

                    if (isPriest) {
                        const healAmt = Math.max(1, Math.round(d.spi * 1 * profInfo.mult * condenseMult));
                        p.hp = Math.min(d.maxHp, p.hp + healAmt);
                        getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + healAmt); });
                        getAliveMonsters(battle).forEach(en => {
                            if (!(en.invincibleTurns > 0)) {
                                en.erosionStacks = Math.min(5, (en.erosionStacks || 0) + 1);
                                en.erosionTurns = Math.max(en.erosionTurns || 0, durTurns);
                                en.erosionValMult = valMult;
                            }
                        });
                        addBattleLog(battle, `✨ 牧师【魔力侵蚀】出神入化引爆：全场敌方各叠 1 层侵蚀，回复我方 ${healAmt} 生命！`);
                    }
                } else {
                    addBattleLog(battle, `🟣 【魔力侵蚀 Lv.${sk.level}】施加 ${applyCnt} 层（当前 ${target.erosionStacks}/6 层，持续 ${target.erosionTurns} 回合，每回造成 ${Math.round(d.spi * valMult * target.erosionStacks)} 真伤）！`);
                }
            } else if (sk.id === 'heavy_strike') {
                const hsProfM = getPublicSkillProfInfo('heavy_strike').mult;
                const isWar = isSkillExclusiveActive(p, 'heavy_strike', 'warrior');
                const isTank = isSkillExclusiveActive(p, 'heavy_strike', 'tank');
                const woundPct = Math.min(0.90, 0.20 + (sk.level - 1) * 0.05);
                const execThreshold = 0.20 + (sk.level - 1) * 0.05;
                const hpRatio = target.hp / target.maxHp;
                const isEliteOrBoss = ['精英', '首领', '精英护卫', '终极首领'].includes(target.tier);
                const isHero = target.tier === '英雄';
                const isDummy = target.id === 'damage_dummy' || target.id === 'survival_dummy';
                let canTryExec = !isDummy && hpRatio <= execThreshold && (!target.hasGhostBody || target.mp <= 0) && !(target.invincibleTurns > 0);
                let execSuccess = false;
                if (canTryExec) {
                    if (isHero) execSuccess = sk.level >= 15 && Math.random() < 0.10;
                    else if (isEliteOrBoss) execSuccess = sk.level >= 8 && Math.random() < 0.30;
                    else execSuccess = true;
                }
                battle._lastHeavyStrikeExec = execSuccess;
                if (execSuccess) {
                    target.hp = 0;
                    addBattleLog(battle, `⚡ 【重击 Lv.${sk.level}】触发斩杀！【${target.name}】被直接斩杀！`);
                    checkMonsterDeathOrPhase(battle, target);
                } else {
                    const baseStat = isTank ? d.def : d.atk;
                    const dmgMult = (isWar || isTank) ? (2.0 + (sk.level - 1) * 1.0) : 1.5;
                    const dmg = dealPlayerDamageToMonster(battle, target, baseStat * dmgMult * condenseMult * hsProfM, false, 1.0);
                    battle._lastSkillSingleDmg = dmg;
                    if (isWar && dmg > 0) applyPlayerLifesteal(battle, dmg, 30);
                    if (!isDummy && target.heavyWoundTurns === 0) {
                        const newMax = Math.max(1, Math.round(target.maxHp * (1 - woundPct)));
                        target.heavyWoundLostMaxHp = (target.heavyWoundLostMaxHp || 0) + Math.max(0, target.maxHp - newMax);
                        target.maxHp = newMax;
                        target.hp = Math.min(target.hp, target.maxHp);
                    }
                    target.heavyWoundTurns = 3;
                    addBattleLog(battle, `🔨 【重击 Lv.${sk.level}】造成 ${dmg} 点伤害${isTank ? '(防御结算)' : ''}${isWar ? '(触发吸血)' : ''}，施加【重伤】(-${Math.round(woundPct * 100)}%血上限)！`);
                    checkBearCounterAttack(battle, target);
                    checkMonsterDeathOrPhase(battle, target);
                }
            } else if (sk.id === 'holy_heal') {
                const isMage = isSkillExclusiveActive(p, 'holy_heal', 'mage');
                const isPriest = isSkillExclusiveActive(p, 'holy_heal', 'priest');
                const immediateHeal = Math.round(d.spi * 5 * condenseMult * getPublicSkillProfInfo('holy_heal').mult);
                const extraTurns = sk.level > 3 ? (sk.level - 3) : 0;
                const hotTurns = 2 + extraTurns;
                if (forcedSide === 'enemy' && hasPlayerClassPassive(p, 'inquisitor')) {
                    const dmgDealt = inflictDirectDamageToMonster(battle, target, immediateHeal);
                    const mpGain = Math.round(dmgDealt * 0.2);
                    p.mp = Math.min(d.maxMp, p.mp + mpGain);
                    addBattleLog(battle, `☠️ 【毒奶·圣愈术 Lv.${sk.level}】：对【${target.name}】造成 ${dmgDealt} 点无视防御伤害并回蓝 ${mpGain}！`);
                    checkMonsterDeathOrPhase(battle, target);
                } else {
                p.hp = Math.min(d.maxHp, p.hp + immediateHeal);
                if (isPriest || battle.allyChainLinked) {
                    getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + immediateHeal); });
                }
                battle.playerHolyHealTurns = hotTurns;
                if (isMage) {
                    battle.holyHealMode = 'mage_dmg';
                    battle.playerHolyHealVal = Math.round(immediateHeal * 0.30);
                    battle.holyDmgBonus = battle.playerHolyHealVal;
                    addBattleLog(battle, `🔥 法师【圣愈术 Lv.${sk.level}】：回复 ${immediateHeal} 生命，接下来 ${hotTurns} 回合造成伤害 +${battle.playerHolyHealVal}！`);
                } else if (isPriest) {
                    battle.holyHealMode = 'priest_ally';
                    battle.playerHolyHealVal = Math.round(immediateHeal * 0.60);
                    addBattleLog(battle, `✨ 牧师【圣愈术 Lv.${sk.level}】：全体友方回复 ${immediateHeal} 生命，接下来 ${hotTurns} 回合每回回复 ${battle.playerHolyHealVal}（翻倍60%）！`);
                } else {
                    battle.holyHealMode = 'normal';
                    battle.playerHolyHealVal = Math.round(immediateHeal * 0.30);
                    addBattleLog(battle, `✨ 【圣愈术 Lv.${sk.level}】：回复 ${immediateHeal} 生命，接下来 ${hotTurns} 回合每回回复 ${battle.playerHolyHealVal}！`);
                }
                }
            } else if (sk.id === 'wolf_king_call') {
                const sumCnt = Math.max(1, Math.floor(sk.level / 3));
                const sumLv = sk.level * 2;
                for (let w = 0; w < sumCnt; w++) {
                    const newWolf = createFriendlySummon('wolf_pack', sumLv, d.spd);
                    newWolf.actionsLeft = 1;
                    battle.summons.push(newWolf);
                }
                addBattleLog(battle, `📯 你释放【狼王呼唤 Lv.${sk.level}】，召唤了 ${sumCnt} 只【友方群狼 Lv.${sumLv}】（可在右下角点击操控）！`);
            } else if (sk.id === 'wolf_king_call_mutant') {
                const sumLv = sk.level * 2;
                const newWerewolf = createFriendlySummon('werewolf', sumLv, d.spd);
                newWerewolf.actionsLeft = 1;
                battle.summons.push(newWerewolf);
                addBattleLog(battle, `🌕 你释放【狼王呼唤(变异) Lv.${sk.level}】，召唤了 1 只精英【友方狼人 Lv.${sumLv}】！`);
            } else if (sk.id === 'wolf_bite') {
                const dmgMult = 1 + (sk.level - 1) * 0.5;
                const bleedPct = 0.30 + (sk.level - 1) * 0.10;
                const dmg = dealPlayerDamageToMonster(battle, target, d.atk * dmgMult, false, 1.0);
                const maxBleed = uncapped ? 9999 : 3;
                const addCnt = 1 + bonusLayers;
                target.bleedStacks = Math.min(maxBleed, (target.bleedStacks || 0) + addCnt);
                target.bleedDmg = Math.max(1, Math.round(Math.max(1, dmg) * bleedPct));
                addBattleLog(battle, `🐺 你对【${target.name}】释放【撕咬 Lv.${sk.level}】，造成 ${dmg} 点伤害，并叠加【流血(${target.bleedStacks}层，每回${target.bleedDmg}点)】！`);
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'ghost_spike') {
                const mult = 3 + (sk.level - 1);
                const spiDiff = Math.max(1, d.spi - target.spi);
                const rawDmg = spiDiff * mult;
                const dmg = dealPlayerDamageToMonster(battle, target, rawDmg, false, 1.0);
                addBattleLog(battle, `👻 你对【${target.name}】释放【鬼刺 Lv.${sk.level}】（精神差 ${spiDiff}×${mult}），造成 ${dmg} 点伤害！`);
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'ghost_miasma') {
                const dispName = getFormattedSkillName(p, 'ghost_miasma', sk.name);
                const pct = 0.02 + (sk.level - 1) * 0.01;
                const maxCap = uncapped ? 9999 : (3 + (sk.level - 1));
                const addCnt = 1 + bonusLayers;
                const singleTick = Math.max(1, Math.round(d.maxMp * pct * (isSkillExclusiveActive(p, 'ghost_miasma', 'qigong') ? 2 : 1) * condenseMult * getPublicSkillProfInfo('ghost_miasma').mult));
                getAliveMonsters(battle).forEach(m => {
                    if (m.invincibleTurns > 0) return;
                    m.miasmaStacks = Math.min(maxCap, (m.miasmaStacks || 0) + addCnt);
                    m.miasmaDmg = singleTick;
                    inflictDirectDamageToMonster(battle, m, singleTick);
                    checkMonsterDeathOrPhase(battle, m);
                });
                addBattleLog(battle, `🌊 你释放【${dispName} Lv.${sk.level}】：对敌方全体叠加 ${addCnt} 层蔓延（每层每回造成 ${singleTick} 点无视防御伤害）！`);
            } else if (sk.id === 'strength_boost') {
                const addStr = Math.round((sk.level * 4) * (1 + bonusLayers) * getPublicSkillProfInfo('strength_boost').mult);
                battle.playerStrBuff = (battle.playerStrBuff || 0) + addStr;
                addBattleLog(battle, `💪 你释放【力量加强 Lv.${sk.level}】：本场战斗自身【力量】主属性提升 +${addStr}！`);
            } else if (sk.id === 'chain_link') {
                if (forcedSide !== 'enemy' && isSkillExclusiveActive(p, 'chain_link', 'priest') && (forcedSide === 'ally' || getAliveSummons(battle).length > 0) && !battle.allyChainLinked) {
                    battle.allyChainLinked = true;
                    addBattleLog(battle, `⛓️ 牧师【链接锁链】出神入化对我方生效：全体平摊伤害并共享治疗！`);
                } else {
                    const aliveEnemies = getAliveMonsters(battle);
                    let cnt = 0;
                    aliveEnemies.forEach(m => {
                        if (!(m.invincibleTurns > 0) && !(m.chainLinkTurns > 0)) {
                            m.chainLinked = true;
                            m.chainLinkTurns = 5;
                            cnt += 1;
                        }
                    });
                    addBattleLog(battle, `⛓️ 【链接锁链 Lv.${sk.level}】：为 ${cnt} 名敌方施加 5 回合锁链（不可叠加）！`);
                }
       } else if (sk.id === 'poison_arrow') {
           const maxPoison = 3 + Math.floor((sk.level - 1) / 3);
           const curP = target.poisonStacks || 0;
           if (curP >= maxPoison) {
               sk.maxCap = Math.max(getSkillMaxLevelCap(p, sk), (sk.maxCap || 3)) + 1;
               addBattleLog(battle, `🏹 【毒箭 Lv.${sk.level}】：目标【剧毒】已达上限（${maxPoison}层），改为提升【毒箭】等级上限 +1（现上限 Lv.${sk.maxCap}）！`);
           } else {
               target.poisonStacks = Math.min(maxPoison, curP + 3);
           }
           target.poisonTurns = 3;
           recordAngelBuffDebuff(battle, 1);
           const baseMult = 0.5 + (sk.level - 1) * 0.2;
           const stackMult = 0.5 + (sk.level - 1) * 0.2;
           const tickDmg = Math.max(1, Math.round(d.atk * (baseMult + (target.poisonStacks || 1) * stackMult) * condenseMult * getPublicSkillProfInfo('poison_arrow').mult));
           inflictDirectDamageToMonster(battle, target, tickDmg);
           addBattleLog(battle, `🏹 【毒箭 Lv.${sk.level}】：【剧毒】${target.poisonStacks}/${maxPoison} 层（3回合），触发造成 ${tickDmg} 点无视防御伤害！`);
           checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'mana_shield') {
                const shieldAmt = Math.round(d.spi * (2 + (sk.level - 1)) * getHolyAngelBuffMult(p)); recordAngelBuffDebuff(battle, 1);
                const shieldDef = Math.round(d.spi * (1 + Math.floor((sk.level - 1) / 3) * 0.5));
                battle.manaShieldVal = (battle.manaShieldVal || 0) + shieldAmt;
                battle.manaShieldDef = Math.max(battle.manaShieldDef || 0, shieldDef);
                addBattleLog(battle, `🔮 你释放【魔力护盾 Lv.${sk.level}】，获得 ${shieldAmt} 点独立魔力护盾（护盾防御 ${shieldDef}）！`);
            } else if (sk.id === 'mana_bomb') {
                const hits = 5 + Math.floor((sk.level - 1) / 3);
                const mult = 1.0 + (sk.level - 1) * 0.5;
                let totalDmg = 0;
                let curT = target;
                for (let i = 0; i < hits; i++) {
                    curT = resolveComboTarget(battle, curT, p);
                    if (!curT) break;
                    totalDmg += dealPlayerDamageToMonster(battle, curT, d.spi * mult, false, 1.0);
                    checkMonsterDeathOrPhase(battle, curT);
                }
                addBattleLog(battle, `💥 【魔力连击 Lv.${sk.level}】连轰 ${hits} 次，共造成 ${totalDmg} 点伤害！`);
            } else if (sk.id === 'piercing_arrow') {
                battle.piercingTurns = 5;
                battle.piercingLv = sk.level;
                addBattleLog(battle, `🏹 你开启【穿甲箭 Lv.${sk.level}】（持续5回合）：无视对方 ${40 + (sk.level - 1) * 20}% 防御，同回合每次攻击叠+20%破甲！`);
            } else if (sk.id === 'arrow_rain') {
                battle.arrowRainTurns = 5;
                battle.arrowRainLv = sk.level;
                addBattleLog(battle, `🌧️ 你开启【箭雨 Lv.${sk.level}】（持续5回合）：普攻伤害强化至 ${(1.5 + (sk.level - 1) * 0.5).toFixed(1)} 倍并溅射其他敌人！`);
            } else if (sk.id === 'raging_strike') {
                const mult = 1.5 + Math.floor((sk.level - 1) / 3) * 0.5;
                const dmg = dealPlayerDamageToMonster(battle, target, d.atk * mult, false, 1.0);
                battle._lastSkillSingleDmg = dmg;
                const skillLs = 50 + Math.floor((sk.level - 1) / 5) * 20;
                applyPlayerLifesteal(battle, dmg, skillLs);
                battle.bloodthirstTurns = 3 + (sk.level - 1);
                battle.bloodthirstPct = 30 + Math.floor((sk.level - 1) / 5) * 10;
                addBattleLog(battle, `💢 【怒击 Lv.${sk.level}】对【${target.name}】造成 ${dmg} 点伤害（本次吸血+${skillLs}%），附加【嗜血】${battle.bloodthirstTurns}回合（吸血+${battle.bloodthirstPct}%）！`);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'frenzy') {
                battle.frenzyTurns = 3 + Math.floor((sk.level - 1) / 5);
                battle.frenzyAtkPct = 100 + Math.floor((sk.level - 1) / 3) * 50;
                battle.frenzyLifestealPct = 30 + (sk.level - 1) * 10;
                addBattleLog(battle, `🔥 你开启【暴怒 Lv.${sk.level}】（持续 ${battle.frenzyTurns} 回合）：攻击力 +${battle.frenzyAtkPct}%，吸血 +${battle.frenzyLifestealPct}%！`);
            } else if (sk.id === 'hold_shield') {
                battle.holdShieldTurns = 2 + (sk.level - 1);
                battle.holdShieldLv = sk.level;
                addBattleLog(battle, `🛡️ 你开启【持盾 Lv.${sk.level}】（持续 ${battle.holdShieldTurns} 回合）：防御力 +${100 + Math.floor((sk.level - 1) / 5) * 50}% 并每回合回血！`);
            } else if (sk.id === 'group_shield') {
                const aliveSums = getAliveSummons(battle);
                const hasAlly = aliveSums.length > 0;
                const shVal = Math.round(d.def * 2 * sk.level * (hasAlly ? 1 : 2));
                battle.playerShield = (battle.playerShield || 0) + shVal;
                addBattleLog(battle, `🛡️ 你释放【群体护盾 Lv.${sk.level}】，获得 ${shVal} 点护盾${hasAlly ? '' : '（仅自己效果×2）'}！`);
            } else if (sk.id === 'taunt') {
                const durT = 3 + (sk.level - 1);
                battle.tauntDefTurns = durT;
                battle.tauntDefPct = 50 + Math.floor((sk.level - 1) / 3) * 50;
                getAliveMonsters(battle).forEach(m => {
                    if (m.invincibleTurns > 0) return;
                    m.silencedActions = durT;
                    m.intentType = 'attack';
                    m.intent = `被嘲讽沉默(${durT}次)`;
                });
                addBattleLog(battle, `📣 你释放【嘲讽 Lv.${sk.level}】（${durT}回合）：强制敌方攻击自己、沉默敌方 ${durT} 次行动，自身防御 +${battle.tauntDefPct}%！`);
            } else if (sk.id === 'group_heal') {
                const healAmt = Math.round(d.spi * sk.level);
                if (forcedSide === 'enemy' && hasPlayerClassPassive(p, 'inquisitor')) {
                    let totalDmg = 0;
                    getAliveMonsters(battle).forEach(m => {
                        totalDmg += inflictDirectDamageToMonster(battle, m, healAmt);
                        checkMonsterDeathOrPhase(battle, m);
                    });
                    const mpGain = Math.round(totalDmg * 0.2);
                    p.mp = Math.min(d.maxMp, p.mp + mpGain);
                    addBattleLog(battle, `☠️ 【毒奶·群体治疗 Lv.${sk.level}】：对敌方全体共造成 ${totalDmg} 点无视防御伤害并回蓝 ${mpGain}！`);
                } else {
                    p.hp = Math.min(d.maxHp, p.hp + healAmt);
                    getAliveSummons(battle).forEach(s => {
                        s.hp = Math.min(s.maxHp, s.hp + healAmt);
                    });
                    addBattleLog(battle, `💚 【群体治疗 Lv.${sk.level}】（消耗${cost}圣力）回复了己方全体 ${healAmt} 点生命值！`);
                }
            } else if (sk.id === 'empower') {
                const oldEmpMult = 1 + (battle.empowerTurns > 0 ? (battle.empowerPct || 0) / 100 : 0);
                battle.empowerTurns = 999;
                const empMax = 3 + (sk.level - 1);
                const addStk = 1 + Math.floor(sk.level / 3);
                const stackGain = Math.round(50 * (1 + Math.floor(sk.level / 5) * 0.5));
                battle.empowerStacks = Math.min(empMax, (battle.empowerStacks || 0) + addStk);
                battle.empowerPct = battle.empowerStacks * stackGain;
                const newEmpMult = 1 + battle.empowerPct / 100;

                // 同步提升场上所有存活召唤物的生命上限与当前生命（攻/防/速/命通过 empMult 实时生效）
                if (newEmpMult > oldEmpMult) {
                    const ratio = newEmpMult / oldEmpMult;
                    getAliveSummons(battle).forEach(s => {
                        const oldMax = s.maxHp;
                        s.maxHp = Math.round(s.maxHp * ratio);
                        s.hp = Math.min(s.maxHp, s.hp + Math.max(0, s.maxHp - oldMax));
                        if (s.baseEnhanceStats) {
                            s.baseEnhanceStats.maxHp = Math.round(s.baseEnhanceStats.maxHp * ratio);
                        }
                    });
                }
                addBattleLog(battle, `⬆️ 【强化 Lv.${sk.level}】（第 ${battle.empowerStacks}/3 层）：己方全体（含所有召唤物）全属性累计提升 +${battle.empowerPct}%！`);
            } else if (sk.id === 'stealth') {
                const sDur = 2 + (sk.level - 1);
                battle.stealthTurns = sDur;
                battle.stealthLv = sk.level;
                addBattleLog(battle, `🌑 你开启【强隐 Lv.${sk.level}】：进入隐身 ${sDur} 回合，期间野怪无法攻击你！`);
            } else if (sk.id === 'assault') {
                const mult = 2.0 + (sk.level - 1) * 1.0;
                const dmg = dealPlayerDamageToMonster(battle, target, d.spd * mult, false, 1.0, false, { keepStealth: true });
                addBattleLog(battle, `⚡ 【强袭 Lv.${sk.level}】发动高速突袭（不退隐），对【${target.name}】造成 ${dmg} 点伤害（速度×${mult.toFixed(1)}）！`);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'qigong_wave') {
                const raw = cost * sk.level;
                const dmg = dealPlayerDamageToMonster(battle, target, raw, false, 1.0);
                addBattleLog(battle, `☯️ 【气功波 Lv.${sk.level}】消耗 ${cost} 真气，对【${target.name}】造成 ${dmg} 点伤害！`);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'skillful_force') {
                const sfPct = Math.max(0.10, 0.50 - (sk.level - 1) * 0.05);
                const hpPay = Math.max(1, Math.round(d.maxHp * sfPct));
                p.hp = Math.max(1, p.hp - hpPay);
                onPlayerSpendHp(battle, p, d, hpPay);
                if (!isPrecisionPlayer(p)) {
                    const mpPay = Math.max(1, Math.round(d.maxMp * sfPct));
                    p.mp = Math.max(0, p.mp - mpPay);
                    onPlayerSpendMp(battle, p, d, mpPay);
                }
                battle.skillfulForceCharges = 10;
                const maxAttr = Math.max(p.str || 0, p.vit || 0, p.agi || 0, p.int || 0, p.wis || 0);
                const sfShield = Math.round(maxAttr * (1 + Math.floor((sk.level - 1) / 3)));
                battle.playerShield = (battle.playerShield || 0) + sfShield;
                const costTxt = isPrecisionPlayer(p)
                    ? (_sfPaidByCapPenalty ? `消耗 ${Math.round(sfPct * 100)}% 生命并降低 5 点本战精准上限` : `消耗 ${Math.round(sfPct * 100)}% 生命与 10 点精准`)
                    : `消耗 ${Math.round(sfPct * 100)}% 血蓝`;
                addBattleLog(battle, `🌀 【巧劲 Lv.${sk.level}】${costTxt}，免疫接下来 10 次所有类型伤害，并获得 ${sfShield} 点护盾！`);
            } else if (sk.id === 'ten_thousand_swords') {
                const hits = 3 + (sk.level - 1);
                const pct = 0.05 + Math.floor(sk.level / 3) * 0.05;
                const singleRaw = Math.max(1, Math.round(d.maxMp * pct));
                let totalDmg = 0;
                let curT = target;
                for (let i = 0; i < hits; i++) {
                    curT = resolveComboTarget(battle, curT, p);
                    if (!curT) break;
                    totalDmg += dealPlayerDamageToMonster(battle, curT, singleRaw, false, 1.0);
                    checkMonsterDeathOrPhase(battle, curT);
                }
                addBattleLog(battle, `⚔️ 【万剑 Lv.${sk.level}】连续斩击 ${hits} 次，共造成 ${totalDmg} 点伤害！`);
            } else if (sk.id === 'sword_heart') {
                const addActs = 3 + Math.floor(sk.level / 3);
                battle.swordHeartUsedThisRound = true;
                battle.playerActionsLeft += addActs + 1;
                addBattleLog(battle, `🗡️ 【剑心 Lv.${sk.level}】消耗 ${cost} 剑气，本回合额外行动次数 +${addActs}！`);
            } else if (sk.id === 'myriad_swords_one') {
                const wjSk = p.learnedSkills.find(s => s.id === 'ten_thousand_swords');
                const wjHits = wjSk ? (3 + (wjSk.level - 1)) : 3;
                const rawM = Math.max(1, Math.round(wjHits * d.maxMp * 0.10));
                const dmg = dealPlayerDamageToMonster(battle, target, rawM, true, 1.0, true, { ignoreAllEffects: true, ignoreDodge: true });
                addBattleLog(battle, `⚔️ 【万剑合一】无视一切防御护盾无敌闪避（${wjHits}道×10%蓝量），对【${target.name}】造成 ${dmg} 点毁灭真伤！`);
                checkMonsterDeathOrPhase(battle, target);

            } else if (sk.id === 'khorne_rage') {

                battle.khorneRageActive = true;

                battle.khorneRageLv = sk.level;

                battle.bloodthirstTurns = 99;

                battle.bloodthirstPct = Math.max(battle.bloodthirstPct || 0, 20 + sk.level * 5);

                addBattleLog(battle, `😡 你开启了狂战士【恐虐 Lv.${sk.level}】：获得 ${battle.bloodthirstPct}% 吸血，且每减少5%生命额外提升攻击与速度！`);

            } else if (sk.id === 'cleave_sweep') {
                const hpCost = Math.max(1, Math.round(d.maxHp * 0.10));
                const maxHpPay = Math.max(0, p.hp - 1);
                if (maxHpPay >= hpCost) {
                    p.hp -= hpCost;
                } else {
                    const shieldPay = hpCost - maxHpPay;
                    p.hp = 1;
                    battle.playerShield = Math.max(0, (battle.playerShield || 0) - shieldPay);
                }
                onPlayerSpendHp(battle, p, d, hpCost);
                const mult = 3.0 + (sk.level - 1) * 1.0;

                battle._lastCleaveSweepQueue = [];
                getAliveMonsters(battle).forEach(m => {

                    const dmg = dealPlayerDamageToMonster(battle, m, d.atk * mult, false, 1.0);

                    battle._lastCleaveSweepQueue.push({ uid: m.uid, dmg });

                    applyPlayerLifesteal(battle, dmg, 0);

                    addBattleLog(battle, `🪓 【横扫 Lv.${sk.level}】对【${m.name}】造成 ${dmg} 点伤害！`);

                    checkMonsterDeathOrPhase(battle, m);

                });

            } else if (sk.id === 'wild_chop') {
                const hpCost = Math.max(1, Math.round(d.maxHp * 0.05));
                const maxHpPay = Math.max(0, p.hp - 1);
                if (maxHpPay >= hpCost) {
                    p.hp -= hpCost;
                } else {
                    const shieldPay = hpCost - maxHpPay;
                    p.hp = 1;
                    battle.playerShield = Math.max(0, (battle.playerShield || 0) - shieldPay);
                }
                onPlayerSpendHp(battle, p, d, hpCost);
                const hits = 3 + (sk.level - 1);
                const mult = 1.0 + Math.floor((sk.level - 1) / 5) * 0.50;
                let totalDmg = 0;
                battle._lastWildChopQueue = [];
                for (let i = 0; i < hits; i++) {
                    const aliveList = getAliveMonsters(battle);
                    if (aliveList.length === 0) break;
                    const randM = aliveList[Math.floor(Math.random() * aliveList.length)];
                    const dmg = dealPlayerDamageToMonster(battle, randM, d.atk * mult, false, 1.0);

                    totalDmg += dmg;
                    battle._lastWildChopQueue.push({ uid: randM.uid, dmg });

                    checkMonsterDeathOrPhase(battle, randM);

                }

                applyPlayerLifesteal(battle, totalDmg, 0);

                addBattleLog(battle, `🪓 【乱劈 Lv.${sk.level}】狂斩 ${hits} 道，共造成 ${totalDmg} 点伤害！`);

            } else if (sk.id === 'blood_shield') {
                const hpCost = Math.max(1, Math.round(d.maxHp * 0.50));
                p.hp = Math.max(1, p.hp - hpCost);
                onPlayerSpendHp(battle, p, d, hpCost);
                const shVal = Math.round(d.maxHp * (2 + sk.level - 1));
                battle.bloodShield = (battle.bloodShield || 0) + shVal;
                battle.bloodShieldTurns = 2;
                addBattleLog(battle, `🩸 你释放【血盾 Lv.${sk.level}】：消耗 50% 最大生命（${hpCost}），获得持续 2 回合的 ${shVal} 点独立虚假生命血盾！`);
            } else if (sk.id === 'pursuit_link') {
                battle.pursuitLinkTurns = 3;
                battle.pursuitLinkLv = sk.level;
                addBattleLog(battle, `⚔️ 你开启【追击 Lv.${sk.level}】：每次追击额外追加 ${1 + Math.floor((sk.level - 1) / 5)} 次攻击（不可叠加）！`);
            } else if (sk.id === 'battle_fervor') {
                battle.battleFervorTurns = 3 + (sk.level - 1);
                battle.battleFervorLv = sk.level;
                battle.battleFervorHpSpentPct = 0;
                addBattleLog(battle, `🔥 你开启【战意沸腾 Lv.${sk.level}】（${battle.battleFervorTurns}回合）：每消耗 50% 最大生命，下回合行动次数 +1！`);
            } else if (sk.id === 'war_god') {
                const hpPay = Math.max(1, Math.round(d.maxHp * 0.50));
                p.hp = Math.max(1, p.hp - hpPay);
                onPlayerSpendHp(battle, p, d, hpPay);
                battle.warGodTurns = 2 + Math.floor((sk.level - 1) / 7);
                battle.warGodLv = sk.level;
                addBattleLog(battle, `⚔️ 你消耗 50% 最大生命进入【战神姿态 Lv.${sk.level}】（${battle.warGodTurns}回合）：行动+${3 + Math.floor((sk.level - 1) / 3)}、攻击/吸血+${100 + Math.floor((sk.level - 1) / 5) * 50}%！`);

            } else if (sk.id === 'blood_aura') {

                const maxAura = isDebuffCapRemoved(battle) ? 9999 : (3 + sk.level - 1);

                battle.bloodAuraStacks = Math.min(maxAura, (battle.bloodAuraStacks || 0) + 1 + bonusLayers);

                addBattleLog(battle, `🩸 你开启【气血光环 Lv.${sk.level}】（当前 ${battle.bloodAuraStacks}/${maxAura} 层）：每回合对全体敌人造成 10% 生命上限伤害！`);

            } else if (sk.id === 'infinite_vitality') {
                const hpCost = Math.max(1, Math.round(d.maxHp * 0.05));
                p.hp = Math.max(1, p.hp - hpCost);
                onPlayerSpendHp(battle, p, d, hpCost);
                battle.infiniteVitalityTurns = 3 + (sk.level - 1);
                battle.infiniteVitalityLv = sk.level;
                const healPct = 5 + Math.floor(sk.level / 10) * 5;
                addBattleLog(battle, `🔥 你开启【无限血气 Lv.${sk.level}】（持续 ${battle.infiniteVitalityTurns} 回合）：每次生命减少时自动回复 ${healPct}% 最大生命！`);

       } else if (sk.id === 'slippery_foot') {
           battle.slipperyFootTurns = 2; // 覆盖到下回合敌方行动结束
           battle.slipperyFootEvaPct = Math.min(99, 90 + Math.floor((sk.level - 1) / 5));
           battle.slipperyFootHitThresh = 1 + Math.floor((sk.level - 1) / 20);
           battle.slipperyFootHitsTaken = 0;
           recordAngelBuffDebuff(battle, 1);
           addBattleLog(battle, `💨 【脚滑 Lv.${sk.level}】：下回合获得 ${battle.slipperyFootEvaPct}% 独立技能闪避（被命中 ${battle.slipperyFootHitThresh} 次才扣下回合行动）！`);
            } else if (sk.id === 'rapid_reload') {
                battle.rapidReloadFreeTurns = Math.max(battle.rapidReloadFreeTurns || 0, 1);
                battle.rapidReloadCharges = (battle.rapidReloadCharges || 0) + 5 * sk.level;
                addBattleLog(battle, `🏹 你释放【快速装填 Lv.${sk.level}】：本回合内普攻消耗行动次数 -1，回合结束后仍保留 ${battle.rapidReloadCharges} 次快速装填攻击！`);
            } else if (sk.id === 'charged_shot') {

                const actCost = Math.max(1, 3 - Math.floor(sk.level / 3));

                const mult = 10.0 + (sk.level - 1) * 2.0;

                const dmg = dealPlayerDamageToMonster(battle, target, d.atk * mult, false, 1.0);

                battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - (actCost - 1));

                addBattleLog(battle, `🎯 【蓄力一击 Lv.${sk.level}】消耗 ${actCost} 次行动，对【${target.name}】造成 ${dmg} 点毁天灭地的伤害！`);

                checkMonsterDeathOrPhase(battle, target);

            } else if (sk.id === 'dimension_slash') {

                const canExecElite = sk.level >= 6;

                const dmgMult = Math.max(1, sk.level - 1);

                getAliveMonsters(battle).forEach(m => {

                    if (m.tier === '普通' || m.tier === '召唤物' || (canExecElite && (m.tier === '精英' || m.tier === '精英护卫'))) {

                        m.hp = 0;

                        m.mp = 0;

                        addBattleLog(battle, `🌌 【空间斩 Lv.${sk.level}】直接斩杀了【${m.name}】！`);

                        checkMonsterDeathOrPhase(battle, m);

                    } else if (sk.level >= 2) {

                        const dmg = dealPlayerDamageToMonster(battle, m, d.spi * dmgMult, false, 1.0);

                        addBattleLog(battle, `🌌 【空间斩 Lv.${sk.level}】对【${m.name}】造成 ${dmg} 点空间切割伤害！`);

                        checkMonsterDeathOrPhase(battle, m);

                    }

                });

            } else if (sk.id === 'meditation') {
                battle.meditationTurns = 3 + Math.floor((sk.level - 1) / 3);
                battle.meditationLv = sk.level;
                addBattleLog(battle, `🧘 你进入【冥想 Lv.${sk.level}】（${battle.meditationTurns}回合）：每回合回蓝 精神×${(1 + (sk.level - 1) * 0.5).toFixed(1)}${sk.level >= 5 ? `，每回合行动+${Math.floor(sk.level / 5)}` : ''}！`);
            } else if (sk.id === 'mana_impact') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const mult = 10.0 + (sk.level - 1) * 2.0;
                    const pureDmg = Math.max(1, Math.round(d.spi * mult));
                    if (t.id === 'survival_dummy') {
                        t.hp = 999999999;
                        addBattleLog(battle, `☄️ 【魔力冲击 Lv.${sk.level}】命中了无限生命的【${t.name}】！`);
                    } else {
                        t.invincibleTurns = 0;
                        t.shield = 0;
                        const isInfDummy = t.id === 'damage_dummy' && state.run && state.run.floor === 4;
                        const actualLost = t.id === 'damage_dummy' ? pureDmg : Math.min(t.hp, pureDmg);
                        t.hp = isInfDummy ? 999999999999 : Math.max(0, t.hp - pureDmg);
                        if (state.run && state.run.mode === 'damage' && t.id === 'damage_dummy') {
                            state.run.challengeStageDamage = (state.run.challengeStageDamage || 0) + actualLost;
                            state.run.challengeTotalDamage = (state.run.challengeTotalDamage || 0) + actualLost;
                        }
                        addBattleLog(battle, `☄️ 【魔力冲击 Lv.${sk.level}】无视一切状态与防御，直接轰击【${t.name}】造成 ${pureDmg} 点真实伤害！`);
                        checkMonsterDeathOrPhase(battle, t);
                    }
                }
            } else if (sk.id === 'chaos_field') {
                const friendlyMult = 1.0 + (sk.level - 1) * 0.5;
                getAliveMonsters(battle).forEach(m => {
                    m.mindChaosTurns = 5;
                    m.mindChaosMult = friendlyMult;
                });
                addBattleLog(battle, `🌀 【乱心立场 Lv.${sk.level}】展开！敌方全体陷入 5 回合精神错乱 Debuff（×${friendlyMult.toFixed(1)}倍内讧，单怪可打自己）！`);
            } else if (sk.id === 'mind_blast') {
                const selfMult = 2 + (sk.level - 1) * 1.0;
                getAliveMonsters(battle).forEach(m => {
                    const diffSpi = Math.max(1, Math.round(d.spi * selfMult - (m.spi || 0)));
                    const dmg = dealPlayerDamageToMonster(battle, m, diffSpi, true, 1.0);
                    addBattleLog(battle, `🧠 【精神冲击 Lv.${sk.level}】无视防御，对【${m.name}】造成 ${dmg} 点精神碾压伤害！`);
                    checkMonsterDeathOrPhase(battle, m);
                });

            } else if (sk.id === 'mind_trauma') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const maxTr = isDebuffCapRemoved(battle) ? 9999 : (5 + Math.floor(sk.level / 3));
                    const addTr = 1 + Math.floor(sk.level / 5);
                    t.traumaStacks = Math.min(maxTr, (t.traumaStacks || 0) + addTr);
                    t.traumaDmg = Math.max(1, Math.round(d.spi * (1 + (sk.level - 1) * 0.5) - t.spi));
                    addBattleLog(battle, `🧠 【精神创伤 Lv.${sk.level}】对【${t.name}】叠加 ${addTr} 层至 ${t.traumaStacks}/${maxTr} 层（每层每回造成 ${t.traumaDmg} 点无视防御伤害）！`);
                }
            } else if (sk.id === 'shadow_flurry') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const stMult = Math.max(1, battle.shadowStealthStacks || 0);
                    const rawS = Math.max(1, Math.round(stMult * d.spd));
                    const seg = dealPlayerDamageToMonster(battle, t, rawS, false, 1.0, false, { keepStealth: true, ignoreDodge: true });
                    addBattleLog(battle, `🌑 【噬主之影 Lv.${sk.level}】无视闪避且不破隐（${stMult}层被动×速度），对【${t.name}】造成 ${seg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, t);
                    if (t.hp <= 0) {
                        const killActs = 1 + Math.floor(sk.level / 5);
                        battle.playerActionsLeft += killActs;
                        addBattleLog(battle, `⚡ 【噬主之影】击杀目标，本回合行动次数 +${killActs}！`);
                    }
                }
            } else if (sk.id === 'finishing_blow') {
                battle.finishingBlowTurns = 3;
                battle.finishingBlowLv = sk.level;
                addBattleLog(battle, `💀 【补刀 Lv.${sk.level}】（3回合）：使用技能将敌人打至 ${5 + (sk.level - 1)}% 生命以下直接斩杀！`);

            } else if (sk.id === 'shadow_blessing') {
                const charges = 5 + (sk.level - 1);
                battle.allHitBlockCharges = (battle.allHitBlockCharges || 0) + charges;
                addBattleLog(battle, `🌑 【影子庇佑 Lv.${sk.level}】生效：可无视敌方接下来 ${battle.allHitBlockCharges} 次任意攻击（含普攻与技能）！`);
            } else if (sk.id === 'shadow_erase') {

                const t = target || getAliveMonsters(battle)[0];

                if (t) {
               const dur = 3 + (sk.level - 1);
                    t.shadowEraseTurns = dur;
                    addBattleLog(battle, `🌑 【影子抹除 Lv.${sk.level}】使【${t.name}】闪避率 -100%，持续 ${dur} 回合！`);
                }

            } else if (sk.id === 'man_sword_unity') {
                const layers = 5 + Math.floor(sk.level / 3);
                const shPct = 0.10 + (sk.level - 1) * 0.05;
                battle.allHitBlockCharges = (battle.allHitBlockCharges || 0) + layers;
                const shBonus = Math.round(d.maxMp * shPct * layers);

                battle.playerShield = (battle.playerShield || 0) + shBonus;

                addBattleLog(battle, `⚔️ 【人剑合一 Lv.${sk.level}】：叠加 ${layers} 层抵消伤害，并获得 ${shBonus} 点剑气护盾！`);

            } else if (sk.id === 'clear_conscience') {
                battle.playerBleedStacks = 0;
                battle.playerPoisonStacks = 0;
                battle.playerMiasmaStacks = 0;
                battle.kingWeakenPct = 0;
                battle.playerSpdDebuffPct = 0;
                battle.playerGayDebuff = null;
                battle.playerDimPenalty = null;
                battle.enemyManaMarkStacks = 0;
                battle.enemyManaFlushStacks = 0;
                battle.enemyManaFlushTurns = 0;
                battle.forcedTurnBasedTurns = 0;
                getAliveMonsters(battle).forEach(m => {
                    m.invincibleTurns = 0;
                    m.shield = 0;
                    m.bearAngryTurns = 0;
                    m.demonKingBiequTurns = 0;
                    m.demonKingAtkPct = 0;
                    m.critRateBonus = 0;
                    m.critDmgBonus = 0;
                    m.contBasicTurns = 0;
                    m.unityShared = false;
                    m.boneDomainStacks = 0;
                    m.strBuffStacks = 0;
                    m.enemyMindSyncBonus = 0;
                });
                recalcMonstersDynamicStats(battle);
                const boost = Math.floor(sk.level / 5) * 50;
                battle.conscienceAllStatPct = Math.max(battle.conscienceAllStatPct || 0, boost);
                addBattleLog(battle, `✨ 【无愧于心 Lv.${sk.level}】：彻底净化自身全部负面、驱散敌方全部增益护盾${boost > 0 ? `，全属性 +${boost}%（不可叠加）` : ''}！`);
            } else if (sk.id === 'boundless_sword_qi') {

                const t = target || getAliveMonsters(battle)[0];

                if (t) {

                    const pct = 0.10 + (sk.level - 1) * 0.05;

                    const singleRaw = Math.max(1, Math.round(d.maxMp * pct));

                    let totalDmg = 0;

                    let curT = t;
                    for (let i = 0; i < 20; i++) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        totalDmg += dealPlayerDamageToMonster(battle, curT, singleRaw, true, 1.0);
                        checkMonsterDeathOrPhase(battle, curT);
                    }
                    battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 2);
                    addBattleLog(battle, `⚔️ 【无边剑气 Lv.${sk.level}】消耗3次行动倾泻 20 道剑气，共造成 ${totalDmg} 点无视防御伤害！`);

                }

            } else if (sk.id === 'micro_control') {

                const mult = 2 * sk.level;

                const rawDmg = cost * mult;

                let killedAny = false;

                getAliveMonsters(battle).forEach(m => {

                    const dmg = dealPlayerDamageToMonster(battle, m, rawDmg, false, 1.0);

                    addBattleLog(battle, `☯️ 【操控入微 Lv.${sk.level}】对【${m.name}】造成 ${dmg} 点伤害！`);

                    checkMonsterDeathOrPhase(battle, m);

                    if (m.hp <= 0) killedAny = true;

                });

                if (killedAny) {

                    const recMp = Math.round(d.maxMp * 0.20);

                    const over = (p.mp + recMp) - d.maxMp;

                    p.mp = Math.min(d.maxMp, p.mp + recMp);

                    if (over > 0) battle.playerShield = (battle.playerShield || 0) + over;

                    addBattleLog(battle, `☯️ 【操控入微】斩杀回气 +${recMp}${over > 0 ? `（溢出 ${over} 转为护盾）` : ''}！`);

                }

            } else if (sk.id === 'compressed_qi') {
                const mult = 1.5 + Math.floor(sk.level / 3) * 0.5;
                battle.compressedQiPendingDmg = (battle.compressedQiPendingDmg || 0) + Math.round(cost * mult);
                addBattleLog(battle, `☯️ 【压缩真气 Lv.${sk.level}】蓄力完毕：下回合初将对全场敌方造成 ${battle.compressedQiPendingDmg} 点爆发伤害！`);
            } else if (sk.id === 'burn_origin') {
                const baseMp = d.baseMaxMp || d.maxMp;
                const fakeQi = Math.round(baseMp * (2 + sk.level - 1));
                battle.qiShield = (battle.qiShield || 0) + fakeQi;
                battle.qiShieldTurns = Math.max(battle.qiShieldTurns || 0, 99);
                addBattleLog(battle, `🔥 【燃烧本源 Lv.${sk.level}】：消耗 50% 真气上限，获得 ${fakeQi} 点【真气护盾】（同步计入蓝量上限）！`);
            } else if (sk.id === 'immortal_cultivation') {
                battle.immortalCultTurns = 3 + (sk.level - 1);
                battle.immortalCultLv = sk.level;
                addBattleLog(battle, `☯️ 【修仙 Lv.${sk.level}】（${battle.immortalCultTurns}回合）：全属性 +${50 * (1 + Math.floor((sk.level - 1) / 5))}%，每回合回复 ${10 + Math.floor((sk.level - 1) / 5) * 5}% 蓝量！`);
            } else if (sk.id === 'palm_qi') {
                battle.palmQiTurns = 3 + (sk.level - 1);
                battle.palmQiLv = sk.level;
                addBattleLog(battle, `☯️ 【掌气 Lv.${sk.level}】（${battle.palmQiTurns}回合）：每次消耗蓝量自动回复 ${5 + Math.floor((sk.level - 1) / 10) * 5}% 最大蓝量！`);
            } else if (sk.id === 'enhance_summons') {
                const addMult = 1 + Math.floor(sk.level / 5);
                const esMax = 1 + (sk.level - 1);
                let latestMult = 1;
                let latestStacks = 0;
                getAliveSummons(battle).forEach(s => {
                    if ((s.enhanceStacks || 0) >= esMax) return;
                    if (!s.baseEnhanceStats) {
                        s.baseEnhanceStats = { maxHp: s.maxHp, atk: s.atk, def: s.def };
                        s.enhanceMult = 1;
                        s.enhanceStacks = 0;
                    }
                    s.enhanceStacks += 1;
                    s.enhanceMult = (s.enhanceMult || 1) + addMult;
                    latestMult = s.enhanceMult;
                    latestStacks = s.enhanceStacks;
                    const addHp = Math.round(s.baseEnhanceStats.maxHp * addMult);
                    const addAtk = Math.round(s.baseEnhanceStats.atk * addMult);
                    const addDef = Math.round(s.baseEnhanceStats.def * addMult);
                    s.maxHp += addHp;
                    s.hp = Math.min(s.maxHp, s.hp + addHp);
                    s.atk += addAtk;
                    s.def += addDef;
                });
                addBattleLog(battle, `📯 【强化召唤物 Lv.${sk.level}】（第 ${latestStacks}/3 层）：召唤物全属性线性强化 +${addMult} 倍（当前 ×${latestMult} 倍）！`);
            } else if (sk.id === 'summon_fire_spirit') {

                const fsLv = sk.level * 2;

                const fs = createFriendlySummon('fire_spirit', fsLv, d.spd);

                battle.summons.push(fs);

                getAliveMonsters(battle).forEach(m => {

                    const dmg = dealPlayerDamageToMonster(battle, m, d.spi * 3, false, 1.0);

                    checkMonsterDeathOrPhase(battle, m);

                });

                addBattleLog(battle, `🔥 你释放【召唤火精灵 Lv.${sk.level}】：召唤【火精灵 Lv.${fs.level}】（HP:${fs.maxHp} 攻:${fs.atk}）并对全场造成精神×3伤害！`);

            } else if (sk.id === 'summon_stone_spirit') {
                const ssLv = sk.level * 2;
                const ss = createFriendlySummon('stone_spirit', ssLv, d.spd);
                battle.summons.push(ss);
                const shAdd = Math.round(d.spi * 2);
                battle.playerShield = (battle.playerShield || 0) + shAdd;
                addBattleLog(battle, `🪨 你释放【召唤石灵 Lv.${sk.level}】：召唤【石灵 Lv.${ss.level}】（HP:${ss.maxHp} 防:${ss.def}）并为全队施加 ${shAdd} 点护盾！`);
            } else if (sk.id === 'summon_pursuer') {
                const psLv = sk.level * 2;
                const ps = createFriendlySummon('pursuer', psLv, d.spd);
                battle.summons.push(ps);
                addBattleLog(battle, `⚡ 你释放【召唤追击者 Lv.${sk.level}】：召唤【追击者 Lv.${ps.level}】（HP:${ps.maxHp} 攻:${ps.atk}），我方每次攻击触发追击！`);

            } else if (sk.id === 'despair_devour') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const rawPct = 0.20 + (sk.level - 1) * 0.05;
                    const weakenPct = Math.min(0.80, rawPct);
                    const gainPct = rawPct > 0.50 ? (rawPct * 2 - 0.50) : rawPct;
                    const statPool = [
                        { key: 'atk', dim: 'str', name: '攻击/力量', weight: 3 },
                        { key: 'maxHp', dim: 'vit', name: '生命/体质', weight: 30 },
                        { key: 'spd', dim: 'agi', name: '速度/敏捷', weight: 3 },
                        { key: 'spi', dim: 'wis', name: '精神/智慧', weight: 3 }
                    ];
                    const pick = statPool[Math.floor(Math.random() * statPool.length)];
                    const baseVal = t[pick.key] || 10;
                    const lossVal = Math.max(1, Math.round(baseVal * weakenPct));
                    const gainVal = Math.max(1, Math.round(baseVal * gainPct));
                    if (pick.key === 'maxHp') {
                        t.maxHp = Math.max(1, t.maxHp - lossVal);
                        t.hp = Math.min(t.hp, t.maxHp);
                    } else if (pick.key === 'atk') {
                        t.baseAtk = Math.max(1, t.baseAtk - lossVal);
                    } else if (pick.key === 'spd') {
                        t.baseSpd = Math.max(1, t.baseSpd - lossVal);
                    } else if (pick.key === 'spi') {
                        t.spi = Math.max(0, t.spi - lossVal);
                    }
                    recalcMonstersDynamicStats(battle);
                    if (!battle.playerDimBonus) battle.playerDimBonus = {};
                    const addDim = Math.max(1, Math.round(gainVal / pick.weight));
                    battle.playerDimBonus[pick.dim] = (battle.playerDimBonus[pick.dim] || 0) + addDim;
                    addBattleLog(battle, `🌑 你对【${t.name}】释放【绝望吞噬 Lv.${sk.level}】：削弱其 ${Math.round(weakenPct * 100)}% ${pick.name}（-${lossVal}），自身获取 ${Math.round(gainPct * 100)}% 转化为对应主属性 +${addDim}！`);
                }
            } else if (sk.id === 'purify_soundwave') {
                // 【净化心灵】：消除1个Debuff（超10层减10层，每级+1层上限，每5级自净数+1）+ 挂3回Buff自动净化下1个被施加Debuff（每3级+1回，每10级+1次）
                const maxReduceLayers = 10 + (sk.level - 1);
                const selfCleanCnt = 1 + Math.floor((sk.level - 1) / 5);
                const buffTurns = 3 + Math.floor((sk.level - 1) / 3);
                const buffCharges = (1 + Math.floor((sk.level - 1) / 10)) * (hasPlayerClassPassive(p, 'holy_angel') ? 2 : 1);
                const stackDebuffKeys = new Set([
                    'playerBleedStacks', 'playerPoisonStacks', 'playerMiasmaStacks',
                    'enemyManaMarkStacks', 'enemyManaFlushStacks',
                    'playerPlagueStacks', 'playerFamineStacks', 'playerGuidedStacks',
                    'playerHighTempStacks', 'playerHypoStacks', 'playerImbalanceStacks',
                    'playerBurnDebuffTurns', 'playerUndercurrentTurns'
                ]);
                const debuffKeys = [
                    'playerBleedStacks', 'playerPoisonStacks', 'playerMiasmaStacks',
                    'kingWeakenPct', 'playerSpdDebuffPct', 'playerGayDebuff',
                    'playerDimPenalty', 'enemyManaMarkStacks', 'enemyManaFlushStacks',
                    'forcedTurnBasedTurns', 'playerBloodPoisonTurns', 'playerPlagueStacks',
                    'playerFamineStacks', 'playerGuidedStacks', 'playerHighTempStacks',
                    'playerHypoStacks', 'playerImbalanceStacks', 'playerBurnDebuffTurns', 'playerUndercurrentTurns'
                ];
                const activeDebuffs = debuffKeys.filter(k => {
                    if (k === 'playerDimPenalty') return battle.playerDimPenalty && Object.keys(battle.playerDimPenalty).length > 0;
                    return !!battle[k];
                });
                let purifiedSelf = 0;
                for (let i = 0; i < selfCleanCnt && activeDebuffs.length > 0; i++) {
                    const pickIdx = Math.floor(Math.random() * activeDebuffs.length);
                    const k = activeDebuffs.splice(pickIdx, 1)[0];
                    if (k === 'playerDimPenalty' || k === 'playerGayDebuff') {
                        battle[k] = null;
                    } else if (stackDebuffKeys.has(k) && (battle[k] || 0) > maxReduceLayers) {
                        battle[k] -= maxReduceLayers;
                    } else {
                        battle[k] = 0;
                        if (k === 'enemyManaFlushStacks') battle.enemyManaFlushTurns = 0;
                    }
                    purifiedSelf += 1;
                }
                battle.mindPurifyTurns = Math.max(battle.mindPurifyTurns || 0, buffTurns);
                battle.mindPurifyCharges = Math.max(battle.mindPurifyCharges || 0, buffCharges);
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `✨ 你释放【净化心灵 Lv.${sk.level}】：净化自身 ${purifiedSelf} 项负面（单次上限 ${maxReduceLayers} 层），并获得 ${buffTurns} 回合【心灵庇护】（自动抵消接下来 ${buffCharges} 个负面）！`);
            } else if (sk.id === 'block_shield') {
                const maxAttr = Math.max(p.str || 0, p.vit || 0, p.agi || 0, p.int || 0, p.wis || 0);
                const shVal = Math.max(10, Math.round(maxAttr * 5 * sk.level * getHolyAngelBuffMult(p)));
                battle.playerShield = clampSafeCombatVal((battle.playerShield || 0) + shVal);
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `🛡️ 你释放【格挡 Lv.${sk.level}】：获得 ${shVal} 点护盾（最高主属性×${5 * sk.level}）！`);
            } else if (sk.id === 'ignite_fire') {
                // 法师【引火】：直接引爆敌方【火】（含玩家火与火精灵火），爆发效果 +200%（每5级+1倍）
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const bonusMult = 3 + Math.floor((sk.level - 1) / 5);
                    let totalBurst = 0;
                    const triggerWildfireBonus = (t.wildfirePendingWood || 0) > 0;
                    const wfMult = triggerWildfireBonus ? (1 + (t.wildfireBonusPct || 200) / 100) : 1;
                    const burstCount = triggerWildfireBonus ? 2 : 1;
                    if (triggerWildfireBonus) t.wildfirePendingWood = 0;
                    for (let bIdx = 0; bIdx < burstCount; bIdx++) {
                        if (t.hp <= 0) break;
                        const pFire = t.wx && t.wx.fire;
                        if (pFire && pFire.stacks > 0) {
                            const tLen = Math.max(1, pFire.turns || 3);
                            const dmg = Math.round(d.spi * pFire.stacks * tLen * 2 * bonusMult * wfMult);
                            if (t.id === 'fire_elemental_boss' || t.id === 'five_elements_hero') {
                                t.hp = Math.min(t.maxHp, t.hp + dmg);
                                addBattleLog(battle, `🔥 【${t.name}】元素生命(火)吸收【引火】爆发，回复 ${dmg} 点生命！`);
                            } else {
                                inflictDirectDamageToMonster(battle, t, dmg);
                                totalBurst += dmg;
                            }
                            if ((t.sparkFireTurns || 0) > 0) {
                                pFire.stacks = 1;
                            } else {
                                t.wx.fire = null;
                            }
                        }
                        if ((t.fireSpiritFireStacks || 0) > 0) {
                            const fsSpi = t.fireSpiritFireSpi || 100;
                            const fsDmg = Math.round(fsSpi * t.fireSpiritFireStacks * 3 * 2 * bonusMult * wfMult);
                            inflictDirectDamageToMonster(battle, t, fsDmg);
                            totalBurst += fsDmg;
                            t.fireSpiritFireStacks = (t.sparkFireTurns || 0) > 0 ? 1 : 0;
                        }
                    }
                    checkMonsterDeathOrPhase(battle, t);
                    addBattleLog(battle, `🔥 你释放【引火 Lv.${sk.level}】${triggerWildfireBonus ? '（联动【燎原】双重引爆！）' : ''}直接引爆【${t.name}】身上的【火】，共造成 ${totalBurst} 点爆发伤害！`);
                }
            } else if (sk.id === 'spark_fire') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const dur = 3 + (sk.level - 1);
                    const cap = 10 + Math.floor((sk.level - 1) / 3);
                    t.sparkFireTurns = Math.max(t.sparkFireTurns || 0, dur);
                    t.sparkFireCap = Math.max(t.sparkFireCap || 10, cap);
                    recordAngelBuffDebuff(battle, 1);
                    addBattleLog(battle, `✨ 你对【${t.name}】施加【星火 Lv.${sk.level}】（${dur}回合）：【火】爆发强行保留 1 层，且【火】上限与自然爆发门槛提升至 ${t.sparkFireCap} 层！`);
                }
            } else if (sk.id === 'borrow_fire') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    if (!t.wx) t.wx = {};
                    const fStacks = (t.wx.fire ? t.wx.fire.stacks : 0) + (t.fireSpiritFireStacks || 0);
                    t.wx.fire = null;
                    t.fireSpiritFireStacks = 0;
                    if (fStacks > 0) {
                        if (!t.wx.earth) t.wx.earth = { stacks: 0, turns: 3, double: false };
                        t.wx.earth.stacks += fStacks;
                        t.wx.earth.turns = Math.max(t.wx.earth.turns || 3, 3);
                        recordAngelBuffDebuff(battle, 1);
                    }
                    addBattleLog(battle, `🪨 你释放【借火】：消除【${t.name}】全部 ${fStacks} 层【火】，并转化为等量 ${fStacks} 层【土】！`);
                }
            } else if (sk.id === 'wildfire_spread') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const woodAdd = 3 + (sk.level - 1);
                    const bonusPct = 200 + Math.floor((sk.level - 1) / 5) * 100;
                    t.wildfirePendingWood = (t.wildfirePendingWood || 0) + woodAdd;
                    t.wildfireBonusPct = Math.max(t.wildfireBonusPct || 0, bonusPct);
                    recordAngelBuffDebuff(battle, 1);
                    addBattleLog(battle, `🌿🔥 你释放【燎原 Lv.${sk.level}】：对【${t.name}】施加 ${woodAdd} 层延迟【木】（下回合引爆【火】伤害 +${bonusPct}%；提前引爆将触发双重【燎原】爆发）！`);
                }
            } else if (sk.id === 'interrupt_skill') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    t.interruptedNextSkill = true;
                    recordAngelBuffDebuff(battle, 1);
                    addBattleLog(battle, `🛡️ 你对【${t.name}】释放【打断】：若其下回合使用技能，其行动次数 -5（不足延续至下回合继续扣）！`);
                }
            } else if (sk.id === 'predict_dodge') {
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    t.predictedNextSkill = true;
                    recordAngelBuffDebuff(battle, 1);
                    addBattleLog(battle, `🏹 你对【${t.name}】释放【预判】：若其下回合使用技能，你将必定闪避！`);
                }
            } else if (sk.id === 'mass_purify') {
                const maxLayers = 10 + (sk.level - 1);
                const cleanCnt = 1 + Math.floor((sk.level - 1) / 10);
                const stackKeys = new Set(['playerBleedStacks', 'playerPoisonStacks', 'playerMiasmaStacks', 'enemyManaMarkStacks', 'enemyManaFlushStacks', 'playerPlagueStacks', 'playerFamineStacks', 'playerGuidedStacks', 'playerHighTempStacks', 'playerHypoStacks', 'playerImbalanceStacks', 'playerBurnDebuffTurns', 'playerUndercurrentTurns']);
                const allKeys = [...stackKeys, 'kingWeakenPct', 'playerSpdDebuffPct', 'playerGayDebuff', 'playerDimPenalty', 'forcedTurnBasedTurns', 'playerBloodPoisonTurns'];
                const active = allKeys.filter(k => k === 'playerDimPenalty' ? (battle.playerDimPenalty && Object.keys(battle.playerDimPenalty).length > 0) : !!battle[k]);
                let cleaned = 0;
                for (let i = 0; i < cleanCnt && active.length > 0; i++) {
                    const k = active.splice(Math.floor(Math.random() * active.length), 1)[0];
                    if (k === 'playerDimPenalty' || k === 'playerGayDebuff') battle[k] = null;
                    else if (stackKeys.has(k) && (battle[k] || 0) > maxLayers) battle[k] -= maxLayers;
                    else battle[k] = 0;
                    cleaned++;
                }
                getAliveSummons(battle).forEach(s => { s.plagueStacks = 0; s.famineStacks = 0; s.bleedStacks = 0; });
                addBattleLog(battle, `✨ 你释放【全体净化 Lv.${sk.level}】：净化我方全体 ${cleaned} 项负面状态（单次上限 ${maxLayers} 层）！`);
            } else if (sk.id === 'summon_mass_sword') {
                const lv = sk.level * 2;
                const sw = createFriendlySummon('mass_sword', lv, d.spd);
                battle.summons.push(sw);
                const allSwords = getAliveSummons(battle).filter(s => s.type === 'mass_sword');
                const atkTarget = target || getAliveMonsters(battle)[0];
                let totalSwDmg = 0;
                if (atkTarget) {
                    allSwords.forEach(s => {
                        if (atkTarget.hp <= 0) return;
                        const seg = calcDamageWithDefense(s.atk, atkTarget.def, false, 1.0);
                        if (seg > 0) {
                            inflictDirectDamageToMonster(battle, atkTarget, seg);
                            totalSwDmg += seg;
                        }
                        if (!atkTarget.wx) atkTarget.wx = {};
                        if (!atkTarget.wx.metal) atkTarget.wx.metal = { stacks: 0, turns: 3, double: false };
                        atkTarget.wx.metal.stacks = Math.min(5, atkTarget.wx.metal.stacks + 1);
                        recordAngelBuffDebuff(battle, 1);
                    });
                    checkMonsterDeathOrPhase(battle, atkTarget);
                }
                addBattleLog(battle, `⚔️ 你释放【召唤量产剑 Lv.${sk.level}】：召唤【量产剑 Lv.${sw.level}】，场上共 ${allSwords.length} 把量产剑立即齐射造成 ${totalSwDmg} 点伤害并各叠 1 层【金】！`);
            } else if (sk.id === 'summon_detonate_puppet') {
                const lv = sk.level * 2;
                const dp = createFriendlySummon('detonate_puppet', lv, d.spd);
                battle.summons.push(dp);
                addBattleLog(battle, `🤖 你释放【召唤引爆傀儡 Lv.${sk.level}】：召唤【引爆傀儡 Lv.${dp.level}】（每回合自动攻击并随机引爆目标可爆发 Debuff，爆发 +100%）！`);
            } else if (sk.id === 'holy_judgment') {
                // 神圣天使【神圣审判】：清场上所有 Buff/Debuff 造成 总层数×精神 伤害（每3级保留10%，每10级+100%伤）
                const keepRatio = Math.min(1, Math.floor((sk.level - 1) / 3) * 0.10);
                const dmgMult = 1 + Math.floor((sk.level - 1) / 10);
                let totalLayers = 0;
                const pLayerKeys = ['synergyStacks', 'stressStacks', 'rapidBurstStacks', 'empowerStacks', 'bloodAuraStacks', 'swordMarkStacks', 'magicEnvStacks', 'shadowStealthStacks', 'rapidFireStacks', 'holyBlessingStacks', 'playerBleedStacks', 'playerPoisonStacks', 'playerMiasmaStacks', 'playerPlagueStacks', 'playerFamineStacks', 'playerGuidedStacks', 'playerHighTempStacks', 'playerHypoStacks', 'playerImbalanceStacks'];
                pLayerKeys.forEach(k => {
                    const v = battle[k] || 0;
                    if (v > 0) {
                        totalLayers += v;
                        battle[k] = Math.floor(v * keepRatio);
                    }
                });
                getAliveMonsters(battle).forEach(en => {
                    ['bleedStacks', 'poisonStacks', 'miasmaStacks', 'fireSpiritFireStacks', 'plagueStacks', 'famineStacks', 'strBuffStacks', 'boneDomainStacks'].forEach(k => {
                        const v = en[k] || 0;
                        if (v > 0) {
                            totalLayers += v;
                            en[k] = Math.floor(v * keepRatio);
                        }
                    });
                    if (en.wx) {
                        ['fire', 'water', 'earth', 'metal', 'wood'].forEach(el => {
                            if (en.wx[el] && en.wx[el].stacks > 0) {
                                totalLayers += en.wx[el].stacks;
                                const kept = Math.floor(en.wx[el].stacks * keepRatio);
                                if (kept > 0) en.wx[el].stacks = kept;
                                else en.wx[el] = null;
                            }
                        });
                    }
                });
                const rawJudge = Math.max(1, Math.round(totalLayers * d.spi * dmgMult));
                let sumD = 0;
                getAliveMonsters(battle).forEach(en => {
                    const dealt = dealPlayerDamageToMonster(battle, en, rawJudge, false, 1.0);
                    sumD += dealt;
                    checkMonsterDeathOrPhase(battle, en);
                });
                addBattleLog(battle, `👼⚖️ 【神圣审判 Lv.${sk.level}】清算全场 ${totalLayers} 层状态（保留 ${Math.round(keepRatio * 100)}%），对敌方全体共造成 ${sumD} 点圣光裁决伤害！`);
            } else if (sk.id === 'holy_blessing') {
                const addL = (1 + Math.floor((sk.level - 1) / 3)) * (hasPlayerClassPassive(p, 'holy_angel') ? 2 : 1);
                const dur = 10 + (sk.level - 1);
                battle.holyBlessingStacks = Math.min(10, (battle.holyBlessingStacks || 0) + addL);
                battle.holyBlessingTurns = Math.max(battle.holyBlessingTurns || 0, dur);
                battle.holyBlessingLv = sk.level;
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `👼✨ 你释放【神圣庇佑 Lv.${sk.level}】：叠至 ${battle.holyBlessingStacks}/10 层（持续 ${battle.holyBlessingTurns} 回合，免疫攻击并可吸收状态增层）！`);
            } else if (sk.id === 'shield_bash') {
                const totalSh = (battle.playerShield || 0) + (battle.manaShieldVal || 0) + (battle.bloodShield || 0) + (battle.qiShield || 0);
                battle.playerShield = 0; battle.manaShieldVal = 0; battle.manaShieldDef = 0; battle.bloodShield = 0; battle.qiShield = 0;
                const lostHp = Math.max(0, d.maxHp - p.hp);
                const lostMult = 1.0 + (sk.level - 1) * 0.5;
                const rawDmg = Math.max(1, Math.round(totalSh + lostHp * lostMult));
                const t = target || getAliveMonsters(battle)[0];
                if (t) {
                    const dmg = dealPlayerDamageToMonster(battle, t, rawDmg, false, 1.0);
                    addBattleLog(battle, `⚓ 【盾击 Lv.${sk.level}】：消耗全部 ${totalSh} 护盾并附加已损血量×${Math.round(lostMult * 100)}%，对【${t.name}】造成 ${dmg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, t);
                }
            } else if (sk.id === 'bright_future') {
                const hpPct = Math.max(10, 50 - (sk.level - 1) * 5);
                const hpCost = Math.min(Math.max(0, p.hp - 1), Math.round(d.maxHp * hpPct / 100));
                if (hpCost > 0) {
                    p.hp -= hpCost;
                    onPlayerSpendHp(battle, p, d, hpCost);
                }
                battle.brightFutureTurns = 3 + Math.floor((sk.level - 1) / 3);
                battle.brightFutureHealPct = 30 + Math.floor((sk.level - 1) / 5) * 5;
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `⚓ 【未来可期 Lv.${sk.level}】：消耗 ${hpCost} 生命（${hpPct}%），获得 ${battle.brightFutureTurns} 回合每回回复 ${battle.brightFutureHealPct}% 生命！`);
            } else if (sk.id === 'shadow_devour_buff') {
                battle.shadowDevourTurns = 3 + (sk.level - 1);
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `🌑 【噬影 Lv.${sk.level}】开启（不破隐，持续 ${battle.shadowDevourTurns} 回合）：每次击杀额外叠加 1 层【影子操控】！`);
            } else if (sk.id === 'shadow_reap') {
                const initCount = 1 + getAliveSummons(battle).length + getAliveMonsters(battle).length;
                const lockedRaw = Math.max(1, Math.round(initCount * d.spd));
                const castTimes = 1 + Math.floor((sk.level - 1) / 5);
                const ghostBonusMult = 2.0 + (sk.level - 1) * 0.5;
                let totalSum = 0;
                for (let ci = 0; ci < castTimes; ci++) {
                    let curT = getAliveMonsters(battle).includes(target) ? target : getAliveMonsters(battle)[0];
                    let safety = 12;
                    while (curT && curT.hp > 0 && safety-- > 0) {
                        const hasGhost = !!battle.phantomNextAttackBoost || !!battle._justBrokeStealth;
                        const segRaw = hasGhost ? Math.round(lockedRaw * ghostBonusMult) : lockedRaw;
                        const seg = dealPlayerDamageToMonster(battle, curT, segRaw, false, 1.0);
                        totalSum += seg;
                        checkMonsterDeathOrPhase(battle, curT);
                        if (curT.hp <= 0) {
                            curT = getAliveMonsters(battle)[0];
                        } else {
                            break;
                        }
                    }
                }
                addBattleLog(battle, `🩸 【收割 Lv.${sk.level}】（初始人数 ${initCount}×速度，${castTimes}段）：连环收割共造成 ${totalSum} 点伤害！`);
            } else if (sk.id === 'dharma_body') {
                battle.dharmaBodyTurns = 2 + (p.isAwakened ? Math.floor((sk.level - 1) / 15) : 0);
                battle.dharmaBodyLv = sk.level;
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `✨ 【法身 Lv.${sk.level}】展开【法神姿态】（${battle.dharmaBodyTurns}回合）：精神判定×${2 + Math.floor((sk.level - 1) / 5)}，受击减免精神×${20 + (sk.level - 1) * 10}%，精神不可削弱！`);
            } else if (sk.id === 'demon_realm_domain') {
                battle.demonRealmActive = true;
                battle.demonRealmPeakStacks = Math.max(battle.demonRealmPeakStacks || 0, battle.magicEnvStacks || 0);
                recalcMonstersDynamicStats(battle);
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `🌌 【魔界领域】张开！敌方全体全属性降低 ${battle.demonRealmPeakStacks}%（随【魔力环境】联动${p.isAwakened ? '·觉醒永不消散' : ''}）！`);
            } else if (sk.id === 'qi_level_mountains') {
                const baseMp = d.baseMaxMp || d.maxMp;
                const spend = Math.max(1, Math.round(p.mp * 0.50));
                p.mp = Math.max(0, p.mp - spend);
                const hits = 1 + Math.floor((sk.level - 1) / 3);
                let killedAny = false, sumD = 0;
                getAliveMonsters(battle).forEach(m => {
                    for (let hi = 0; hi < hits && m.hp > 0; hi++) {
                        const seg = dealPlayerDamageToMonster(battle, m, spend, false, 1.0);
                        sumD += seg;
                        checkMonsterDeathOrPhase(battle, m);
                        if (m.hp <= 0) killedAny = true;
                    }
                });
                if (killedAny) {
                    const recMp = Math.max(1, Math.round(baseMp * 0.20));
                    const mpSp = Math.max(0, baseMp - p.mp);
                    const addM = Math.min(mpSp, recMp);
                    p.mp += addM;
                    const ov = recMp - addM;
                    if (ov > 0 && hasPlayerClassPassive(p, 'qi_sovereign')) {
                        battle.qiShield = (battle.qiShield || 0) + ov;
                        battle.qiShieldTurns = 2;
                    }
                    if (hasPlayerClassPassive(p, 'qi_sovereign') && p.isAwakened && p.hp > 0) {
                        const hpSp = Math.max(0, d.maxHp - p.hp);
                        const addH = Math.min(hpSp, recMp);
                        p.hp += addH;
                        const hpOv = recMp - addH;
                        if (hpOv > 0) {
                            battle.qiShield = (battle.qiShield || 0) + hpOv;
                            battle.qiShieldTurns = 2;
                        }
                    }
                    addBattleLog(battle, `☯️ 【气平山河】击杀回气：回复 ${recMp} 点真气${(hasPlayerClassPassive(p, 'qi_sovereign') && p.isAwakened) ? '（觉醒同步回血，溢出转真气护盾）' : ''}！`);
                }
                addBattleLog(battle, `🏔️ 【气平山河 Lv.${sk.level}】（耗气 ${spend}×${hits}段）：对全体敌方共造成 ${sumD} 点伤害！`);
            } else if (sk.id === 'qi_magnanimity') {
                const spentMp = Math.max(0, p.mp || 0);
                const spentQiSh = Math.max(0, battle.qiShield || 0);
                const totalSpend = spentMp + spentQiSh;
                p.mp = 0; battle.qiShield = 0;
                const t = target || getAliveMonsters(battle)[0];
                if (t && totalSpend > 0) {
                    const enMp = Math.max(0, t.mp || 0);
                    const mpBurn = Math.min(enMp, totalSpend);
                    t.mp = Math.max(0, enMp - mpBurn);
                    const hpBurn = totalSpend - mpBurn;
                    if (hpBurn > 0) {
                        inflictDirectDamageToMonster(battle, t, hpBurn);
                        checkMonsterDeathOrPhase(battle, t);
                    }
                    addBattleLog(battle, `🌊 【有气量】倾尽 ${totalSpend} 点真气与护盾：扣除【${t.name}】${mpBurn} 点蓝量与 ${hpBurn} 点生命！`);
                    if (t.hp <= 0) {
                        p.mp = spentMp;
                        if (spentQiSh > 0) { battle.qiShield = spentQiSh; battle.qiShieldTurns = 2; }
                        addBattleLog(battle, `✨ 【有气量】斩杀返还！全额恢复 ${spentMp} 点真气与 ${spentQiSh} 点真气护盾！`);
                    }
                }
            } else if (sk.id === 'pure_sword') {
                const maxStk = 5 + Math.floor((sk.level - 1) / 10);
                const addStk = 1 + (p.isAwakened ? Math.floor((sk.level - 1) / 10) : 0);
                battle.pureSwordStacks = Math.min(maxStk, (battle.pureSwordStacks || 0) + addStk);
                battle.pureSwordTurns = 3 + (sk.level - 1);
                battle.pureSwordLv = sk.level;
                recordAngelBuffDebuff(battle, 1);
                addBattleLog(battle, `⚔️ 【剑 Lv.${sk.level}】叠至 ${battle.pureSwordStacks}/${maxStk} 层（持续 ${battle.pureSwordTurns} 回合，每层每次攻击追加剑气×${5 + Math.floor((sk.level - 1) / 3) * 5}%伤害）！`);
            } else if (sk.id === 'pure_dao') {
                let dur = 3 + (p.isAwakened ? Math.floor((sk.level - 1) / 3) : 0);
                const hasDimPen = !!(battle.playerDimPenalty && Object.keys(battle.playerDimPenalty).length > 0);
                const hasAnyDebuff = (battle.playerBleedStacks || 0) > 0 || (battle.playerPoisonStacks || 0) > 0 || (battle.playerMiasmaStacks || 0) > 0 || (battle.playerPlagueStacks || 0) > 0 || (battle.playerFamineStacks || 0) > 0 || (battle.playerBloodPoisonTurns || 0) > 0 || (battle.playerGuidedStacks || 0) > 0 || (battle.playerHighTempStacks || 0) > 0 || (battle.playerHypoStacks || 0) > 0 || (battle.playerImbalanceStacks || 0) > 0 || (battle.playerBurnDebuffTurns || 0) > 0 || (battle.playerUndercurrentTurns || 0) > 0 || (battle.enemyManaMarkStacks || 0) > 0 || (battle.enemyManaFlushStacks || 0) > 0 || (battle.kingWeakenPct || 0) > 0 || (battle.playerSpdDebuffPct || 0) > 0 || (battle.forcedTurnBasedTurns || 0) > 0 || !!battle.playerGayDebuff || hasDimPen;
                if (hasAnyDebuff) {
                    battle.playerBleedStacks = 0; battle.playerPoisonStacks = 0; battle.playerMiasmaStacks = 0;
                    battle.playerPlagueStacks = 0; battle.playerFamineStacks = 0; battle.playerBloodPoisonTurns = 0;
                    battle.playerGuidedStacks = 0; battle.playerHighTempStacks = 0; battle.playerHypoStacks = 0;
                    battle.playerImbalanceStacks = 0; battle.playerBurnDebuffTurns = 0; battle.playerUndercurrentTurns = 0;
                    battle.enemyManaMarkStacks = 0; battle.enemyManaFlushStacks = 0; battle.kingWeakenPct = 0;
                    battle.playerSpdDebuffPct = 0; battle.forcedTurnBasedTurns = 0; battle.playerGayDebuff = false;
                    if (hasDimPen) battle.playerDimPenalty = {};
                    dur = Math.max(1, dur - 1);
                    addBattleLog(battle, `☯️ 【道】净身！已清除身上所有 Debuff，免控持续 ${dur} 回合！`);
                } else {
                    addBattleLog(battle, `☯️ 【道】开启！接下来 ${dur} 回合免疫一切 Debuff！`);
                }
                battle.pureDaoTurns = Math.max(battle.pureDaoTurns || 0, dur);
                recordAngelBuffDebuff(battle, 1);
            } else if (sk.id === 'mind_sync') {
                const mult = 0.05 * sk.level;
                const boostVal = Math.max(1, Math.round(d.spi * mult));
                battle.mindSyncBonus = (battle.mindSyncBonus || 0) + boostVal;
                getAliveSummons(battle).forEach(s => {
                    s.atk += boostVal;
                    s.def += boostVal;
                    s.spd += boostVal;
                    s.hit = (s.hit || 10) + boostVal;
                    s.eva = (s.eva || 10) + boostVal;
                });
                addBattleLog(battle, `🧠 你释放【精神同步 Lv.${sk.level}】：场上所有友方（含召唤物）全属性提升 +${boostVal}（精神强度×${(mult * 100).toFixed(0)}%）！`);
            } else if (sk.id === 'swift_motion') {
                battle.swiftMotionTurns = 1 + Math.floor(sk.level / 3);
                battle.swiftMotionLv = sk.level;
                addBattleLog(battle, `💨 你开启【速动 Lv.${sk.level}】（持续 ${battle.swiftMotionTurns} 回合）：每次行动/攻击附带高速追击伤害！`);
            } else if (sk.id === 'assassinate') {
                const asProfM = getPublicSkillProfInfo('assassinate').mult;
                const isAss = isSkillExclusiveActive(p, 'assassinate', 'assassin');
                const isArch = isSkillExclusiveActive(p, 'assassinate', 'archer');
                const remActs = Math.max(1, (battle.playerActionsLeft || 1) - 1);
                const effCount = remActs + 2 * (sk.level - 1);
                if (isArch) {
                    let sumD = 0;
                    let curT = target;
                    for (let i = 0; i < effCount; i++) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        let hitBase = (p.classId === 'ballista' ? d.atk * 4 : d.atk) * condenseMult * asProfM;
                        if (battle.arrowRainTurns > 0) {
                            hitBase = Math.round(hitBase * (1.5 + (battle.arrowRainLv - 1) * 0.5));
                        }
                        const segD = dealPlayerDamageToMonster(battle, curT, hitBase, false, 1.0, true);
                        sumD += segD;
                        if (segD > 0 && battle.arrowRainTurns > 0) {
                            const splashPct = 0.30 + (battle.arrowRainLv - 1) * 0.10;
                            const splashDmg = Math.max(1, Math.round(segD * splashPct));
                            getAliveMonsters(battle).forEach(other => {
                                if (other.uid !== curT.uid) {
                                    inflictDirectDamageToMonster(battle, other, splashDmg);
                                    sumD += splashDmg;
                                    const oRect = getElementCenterRect(`monster-card-${other.uid}`);
                                    if (oRect) playSingleImpactVfx(oRect, 'arrow', `🌧️-${splashDmg}`);
                                    checkMonsterDeathOrPhase(battle, other);
                                }
                            });
                        }
                        checkMonsterDeathOrPhase(battle, curT);
                    }
                    addBattleLog(battle, `🏹 射手【暗杀 Lv.${sk.level}】：瞬间射出 ${effCount} 次连续普攻${battle.arrowRainTurns > 0 ? '（含箭雨强化与溅射）' : ''}，共造成 ${sumD} 点伤害！`);
                } else {
                    const savedStealth = battle.stealthTurns;
                    const dmg = dealPlayerDamageToMonster(battle, target, effCount * d.spd * condenseMult * asProfM, false, 1.0);
                    if (isAss && savedStealth > 0) battle.stealthTurns = savedStealth; // 刺客专属：使用后不破隐
                    addBattleLog(battle, `🗡️ 【暗杀 Lv.${sk.level}】（判定${effCount}次×速度${d.spd}）：对【${target.name}】造成 ${dmg} 点伤害${isAss && savedStealth > 0 ? '（刺客专属：未破隐！）' : ''}！`);
                    checkMonsterDeathOrPhase(battle, target);
                }
            } else if (sk.id === 'battle_sense') {
                const evaPct = Math.min(50, 30 + (sk.level - 1) * 5);
                const extraT = sk.level > 5 ? (sk.level - 5) : 0;
                battle.battleSenseTurns = 5 + extraT;
                battle.battleSenseEvaPct = evaPct;
                addBattleLog(battle, `⚡ 你开启【战斗意识 Lv.${sk.level}】：${battle.battleSenseTurns} 回合内独立闪避 +${evaPct}%，每次闪避下回合行动 +1！`);
            } else if (sk.id === 'condense') {
                battle.condenseTurns = 3;
                battle.condenseLv = sk.level;
                const redPct = Math.min(90, 50 + (sk.level - 1) * 5);
                addBattleLog(battle, `🌀 你开启【凝聚 Lv.${sk.level}】（3回合）：蓝耗 -${redPct}%，技能效果 +${50 * sk.level}%！`);
            } else if (sk.id === 'super_armor') {
                battle.superArmorTurns = 3;
                addBattleLog(battle, `🛡️ 你开启稀有技【霸体 Lv.${sk.level}】：3 回合内免疫一切 Debuff 且受到伤害 -30%！`);
            } else if (sk.id === 'five_elements') {
                const isMage = isSkillExclusiveActive(p, 'five_elements', 'mage');
                const isPriest = isSkillExclusiveActive(p, 'five_elements', 'priest');
                const mMult = (isMage ? 2 : 1) * condenseMult * getPublicSkillProfInfo('five_elements').mult;
                const baseTurns = 3 + (sk.level - 1);
                let t = target || getAliveMonsters(battle)[0];
                if (t) {
                    if (!t.wx) t.wx = {};
                    const elems = ['fire', 'water', 'earth', 'metal', 'wood'];
                    const newlyAdded = new Set();
                    battle._lastWxVisualQueue = [];

                    // 辅助函数：触发某一行满层爆发效果（isDouble=true为相生/轮回双倍）
                    const triggerWxMaxBurst = (mObj, elKey, isDouble, keepStacks) => {
                        const db = mObj.wx && mObj.wx[elKey];
                        if (!db) return;
                        const mult2 = (isDouble ? 2 : 1) * mMult;
                        const tLen = Math.max(1, db.turns || baseTurns);
                        if (elKey === 'fire') {
                            const burstDmg = Math.round(d.spi * Math.max(1, db.stacks || 5) * tLen * 2 * mult2);
                            inflictDirectDamageToMonster(battle, mObj, burstDmg);
                            addBattleLog(battle, `🔥 五行【火行】${isDouble ? '相生双倍' : '满层'}引爆！造成 ${burstDmg} 点真伤！`);
                        } else if (elKey === 'water') {
                            const fzTurns = Math.max(1, Math.floor(tLen / 3) * (isDouble ? 2 : 1));
                            mObj.actionDebt = (mObj.actionDebt || 0) + 3 * fzTurns;
                            addBattleLog(battle, `❄️ 五行【水行】${isDouble ? '相生双倍' : '满层'}触发！冻结【${mObj.name}】${fzTurns} 回合！`);
                        } else if (elKey === 'earth') {
                            const brTurns = Math.max(1, Math.floor(tLen / 3) * (isDouble ? 2 : 1));
                            db.breakTurns = (db.breakTurns || 0) + brTurns;
                            db.double = isDouble || db.double;
                            addBattleLog(battle, `🪨 五行【土行】${isDouble ? '相生双倍' : '满层'}触发！【${mObj.name}】防御 -${isDouble ? 200 : 100}%（超100%转增伤）持续 ${brTurns} 回合！`);
                        } else if (elKey === 'metal') {
                            const vTurns = Math.max(1, Math.floor(tLen / 3) * (isDouble ? 2 : 1));
                            db.vulnTurns = (db.vulnTurns || 0) + vTurns;
                            db.double = isDouble || db.double;
                            addBattleLog(battle, `⚔️ 五行【金行】${isDouble ? '相生双倍' : '满层'}触发！【${mObj.name}】受到伤害 +${isDouble ? 200 : 100}% 持续 ${vTurns} 回合！`);
                        } else if (elKey === 'wood') {
                            const healAll = Math.round(d.spi * Math.max(1, db.stacks || 5) * tLen * 2 * mult2);
                            const over = (p.hp + healAll) - d.maxHp;
                            p.hp = Math.min(d.maxHp, p.hp + healAll);
                            if (over > 0) battle.playerShield = (battle.playerShield || 0) + over;
                            if (isPriest || battle.allyChainLinked) {
                                getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + healAll); });
                            }
                            addBattleLog(battle, `🌿 五行【木行】${isDouble ? '相生双倍' : '满层'}触发！回复 ${healAll} 生命（溢出转护盾）！`);
                        }
                        if (!keepStacks) {
                            if (elKey === 'fire' && (mObj.sparkFireTurns || 0) > 0 && mObj.wx[elKey]) {
                                mObj.wx[elKey].stacks = 1;
                            } else {
                                mObj.wx[elKey] = null;
                            }
                        }
                    };

                    // 1. 发出 5 道五行攻击（牧师专属：全为木行）
                    for (let i = 0; i < 5; i++) {
                        const nextFeT = resolveComboTarget(battle, t, p);
                        if (!nextFeT) break;
                        if (nextFeT !== t) { t = nextFeT; if (!t.wx) t.wx = {}; }
                        const el = isPriest ? 'wood' : elems[Math.floor(Math.random() * 5)];
                        newlyAdded.add(el);
                        if (!t.wx[el]) t.wx[el] = { stacks: 0, turns: baseTurns, double: false };
                        const elMaxStk = (el === 'fire' && (t.sparkFireTurns || 0) > 0) ? (t.sparkFireCap || 10) : 5;
                        t.wx[el].stacks = Math.min(elMaxStk, t.wx[el].stacks + 1);
                        battle._lastWxVisualQueue.push({ el, stacks: t.wx[el].stacks });
                        t.wx[el].turns = Math.max(t.wx[el].turns, baseTurns);

                        if (el === 'fire') {
                            const raw = d.spi * (2 + (sk.level - 1)) * mMult;
                            const dmg = dealPlayerDamageToMonster(battle, t, raw, false, 1.0);
                            addBattleLog(battle, `🔥 【火行】命中【${t.name}】造成 ${dmg} 伤害（火:${t.wx.fire.stacks}层）`);
                        } else if (el === 'water') {
                            const hits = 2 + (sk.level - 1);
                            const ratio = 1 + (sk.level - 1) * 0.5;
                            let wSum = 0;
                            for (let h = 0; h < hits; h++) {
                                if (t.hp <= 0) break;
                                wSum += dealPlayerDamageToMonster(battle, t, d.spi * ratio * mMult, false, 1.0);
                            }
                            addBattleLog(battle, `💧 【水行】${hits}连击造成 ${wSum} 伤害（水:${t.wx.water.stacks}层）`);
                        } else if (el === 'earth') {
                            const raw = d.spi * sk.level * mMult;
                            getAliveMonsters(battle).forEach(en => {
                                const dmg = dealPlayerDamageToMonster(battle, en, raw, false, 1.0);
                                if (!en.wx) en.wx = {};
                                if (en.uid !== t.uid) {
                                    if (!en.wx.earth) en.wx.earth = { stacks: 0, turns: baseTurns };
                                    en.wx.earth.stacks = Math.min(5, en.wx.earth.stacks + 1);
                                    en.wx.earth.turns = Math.max(en.wx.earth.turns, baseTurns);
                                }
                                checkMonsterDeathOrPhase(battle, en);
                            });
                            addBattleLog(battle, `🪨 【土行】全体震击（土:${t.wx.earth.stacks}层）`);
                        } else if (el === 'metal') {
                            const raw = d.spi * (1.5 + (sk.level - 1)) * mMult;
                            const dmg = dealPlayerDamageToMonster(battle, t, raw, true, 1.0);
                            addBattleLog(battle, `⚔️ 【金行】无视防御造成 ${dmg} 伤害（金:${t.wx.metal.stacks}层）`);
                        } else if (el === 'wood') {
                            const dmg = dealPlayerDamageToMonster(battle, t, d.spi * 1 * mMult, false, 1.0);
                            const healVal = Math.round(d.spi * sk.level * mMult);
                            const over = (p.hp + healVal) - d.maxHp;
                            p.hp = Math.min(d.maxHp, p.hp + healVal);
                            if (over > 0) battle.playerShield = (battle.playerShield || 0) + over;
                            if (isPriest || battle.allyChainLinked) {
                                getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + healVal); });
                            }
                            addBattleLog(battle, `🌿 【木行】造成 ${dmg} 伤害并回复 ${healVal} 生命（溢出转盾，木:${t.wx.wood.stacks}层）`);
                        }
                        checkMonsterDeathOrPhase(battle, t);
                    }

                    // 2. 所有攻击结束后，结算【五行轮回】与【五行相生】（木→火→土→金→水→木）
                    if (t.hp > 0 && t.wx) {
                        const hasAllFive = elems.every(k => t.wx[k] && t.wx[k].stacks > 0);
                        if (t.wx.cycleActive) {
                            addBattleLog(battle, `☯️ 【五行轮回】共振！所有五行同时双倍触发且层数 +1！`);
                            elems.forEach(k => {
                                if (t.wx[k]) {
                                    t.wx[k].stacks = Math.min(5, t.wx[k].stacks + 1);
                                    triggerWxMaxBurst(t, k, true, true);
                                }
                            });
                            if (elems.every(k => t.wx[k] && t.wx[k].stacks >= 5)) {
                                addBattleLog(battle, `✨ 五行全部抵达 5 层圆满，【五行轮回】结束消散！`);
                                t.wx = {};
                            }
                        } else if (hasAllFive) {
                            t.wx.cycleActive = true;
                            addBattleLog(battle, `☯️ 集齐金木水火土！触发终极隐藏机制【五行轮回】：全属性双倍触发并保留层数！`);
                            elems.forEach(k => triggerWxMaxBurst(t, k, true, true));
                        } else {
                            // 属性相生链：木生火，火生土，土生金，金生水，水生木
                            const genPairs = [['wood', 'fire'], ['fire', 'earth'], ['earth', 'metal'], ['metal', 'water'], ['water', 'wood']];
                            genPairs.forEach(([src, dst]) => {
                                if (t.wx[src] && t.wx[src].stacks > 0 && t.wx[dst] && t.wx[dst].stacks > 0) {
                                    t.wx[src] = null; // 消耗生方，受生方双倍满层触发且保留原层数与回合
                                    triggerWxMaxBurst(t, dst, true, true);
                                }
                            });
                            // 常规满 5 层触发并消失
                            elems.forEach(k => {
                                if (t.wx[k] && t.wx[k].stacks >= 5) {
                                    triggerWxMaxBurst(t, k, false, false);
                                }
                            });
                        }
                        recalcMonstersDynamicStats(battle);
                        checkMonsterDeathOrPhase(battle, t);
                    }
                }
            } else if (sk.id === 'rapid_snipe') {
                const precBefore = (p.mp || 0) + cost;
                const minHits = 1 + Math.floor(sk.level / 3);
                const hits = Math.max(minHits, precBefore);
                const mult = 1.0 + (sk.level - 1) * 0.5;
                let totalDmg = 0;
                let curT = target;
                let fired = 0;
                for (let i = 0; i < hits; i++) {
                    curT = resolveComboTarget(battle, curT, p);
                    if (!curT) break;
                    fired += 1;
                    const curD = getCombatPlayerStats(battle);
                    totalDmg += dealPlayerDamageToMonster(battle, curT, Math.round(curD.spd * mult), false, 1.0);
                    checkMonsterDeathOrPhase(battle, curT);
                }
                battle._lastRapidSnipeHits = Math.max(1, fired);
                addBattleLog(battle, `🎯 【连狙 Lv.${sk.level}】消耗1点精准连射 ${fired}/${hits} 发（每发速度×${mult.toFixed(1)}），共造成 ${totalDmg} 点伤害！`);
            } else if (sk.id === 'one_shot_snipe') {
                const spentPrec = cost;
                p.mp = 0;
                const effPrec = spentPrec + Math.floor(sk.level / 3);
                const mult = 2.0 + (sk.level - 1) * 0.5;
                const dmg = dealPlayerDamageToMonster(battle, target, Math.round(effPrec * mult * d.spd), false, 1.0);
                addBattleLog(battle, `💥 【一枪秒？是狙！Lv.${sk.level}】倾尽 ${spentPrec} 点精准（按 ${effPrec} 点×${mult.toFixed(1)}×速度结算），对【${target.name}】造成 ${dmg} 点狙杀伤害！`);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'hit_intercept') {
                battle.hitInterceptTurns = 3 + (sk.level - 1);
                battle.hitInterceptMult = 1.0 + Math.floor(sk.level / 3) * 0.5;
                addBattleLog(battle, `🛡️ 【命中拦截 Lv.${sk.level}】开启（${battle.hitInterceptTurns}回合）：受击减免 命中×${battle.hitInterceptMult.toFixed(1)}，低于0则反击！`);
            } else if (sk.id === 'precision_hit') {
                battle.precisionHitActive = true;
                addBattleLog(battle, `🎯 【精准命中 Lv.${sk.level}】生效：消耗10点精准，本战每次伤害额外附加 精准×命中 的伤害！`);
            } else if (sk.id === 'occasional_miss') {
                battle.occasionalMissCharges = (battle.occasionalMissCharges || 0) + 5 + (sk.level - 1);
                battle.occasionalMissLv = sk.level;
                addBattleLog(battle, `🎯 【偶尔失误 Lv.${sk.level}】生效：接下来 ${battle.occasionalMissCharges} 次攻击伤害 -90%，每次额外 +${1 + Math.floor((sk.level - 1) / 5)} 精准！`);
            } else if (sk.id === 'destined_hit') {
                const baseHit = Math.max(1, d.hit);
                p.mp = 0; // 消耗全部精准
                let totalDmg = 0;
                let count = 0;
                let curT = target;
                if (p.isAwakened) {
                    // 觉醒版【命中注定】：无限连续攻击直到敌方闪避，所有怪物（含世界意识/0闪避）固定拥有 1% 闪避
                    const maxSafety = 500;
                    while (count < maxSafety) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        count += 1;
                        if (Math.random() < 0.01) {
                            addBattleLog(battle, `💨 【${curT.name}】触发固定 1% 闪避，在第 ${count} 段中断了觉醒【命中注定】！`);
                            if (hasPlayerClassPassive(p, 'destiny_master') && curT.hp > 0) {
                                const wdDmg = inflictDirectDamageToMonster(battle, curT, Math.max(1, Math.round(baseHit * 10)));
                                totalDmg += wdDmg;
                                addBattleLog(battle, `⚡ 被动【我定】触发！【${curT.name}】闪避反受 命中×10 = ${wdDmg} 点伤害！`);
                                checkMonsterDeathOrPhase(battle, curT);
                            }
                            break;
                        }
                        totalDmg += dealPlayerDamageToMonster(battle, curT, baseHit * count, false, 1.0, true, { line: createTriggerLine() });
                        checkMonsterDeathOrPhase(battle, curT);
                    }
                    addBattleLog(battle, `🌌 【觉醒·命中注定 Lv.${sk.level}】倾尽全部精准连续轰击 ${count} 段，共造成 ${totalDmg} 点伤害！`);
                } else {
                    // 未觉醒版【命中注定】：初始 5 段独立攻击，每段 90%（命运加成 95%）概率额外+1段，每次 命中×当前段数
                    let remHits = 5;
                    const addChance = applyDestinyProb(0.90, true, p);
                    const maxSafety = 300;
                    while (remHits > 0 && count < maxSafety) {
                        curT = resolveComboTarget(battle, curT, p);
                        if (!curT) break;
                        remHits -= 1;
                        count += 1;
                        if (Math.random() < 0.01) {
                            addBattleLog(battle, `💨 【${curT.name}】触发固定 1% 闪避，闪过了第 ${count} 段！`);
                            if (hasPlayerClassPassive(p, 'destiny_master') && curT.hp > 0) {
                                const wdDmg = inflictDirectDamageToMonster(battle, curT, Math.max(1, Math.round(baseHit * 10)));
                                totalDmg += wdDmg;
                                addBattleLog(battle, `⚡ 被动【我定】触发！【${curT.name}】闪避反受 命中×10 = ${wdDmg} 点伤害！`);
                                checkMonsterDeathOrPhase(battle, curT);
                            }
                        } else {
                            totalDmg += dealPlayerDamageToMonster(battle, curT, baseHit * count, false, 1.0, true, { line: createTriggerLine() });
                            checkMonsterDeathOrPhase(battle, curT);
                        }
                        if (Math.random() < addChance) remHits += 1;
                    }
                    addBattleLog(battle, `🌌 【命中注定 Lv.${sk.level}】倾尽全部精准连打 ${count} 段（每段 命中×段数），共造成 ${totalDmg} 点伤害！`);
                }
            } else if (sk.id === 'roll_dice') {
                const curPrec = Math.max(1, (p.mp || 0) + cost);
                const allChance = applyDestinyProb(0.01, true, p);
                const allTrigger = Math.random() < allChance;
                const diceRaw = Math.max(1, Math.round(d.hit * curPrec / 10));
                if (allTrigger) {
                    target.eva = 0;
                    target.hit = 0;
                    const dmg = dealPlayerDamageToMonster(battle, target, diceRaw, false, 1.0);
                    addBattleLog(battle, `🎲 【丢骰子 Lv.${sk.level}】触发【全部生效】！清空【${target.name}】全部闪避与命中，并造成 ${dmg} 点（命中×精准/10）伤害！`);
                    checkMonsterDeathOrPhase(battle, target);
                } else {
                    const r = Math.random() * 99;
                    if (r < 20) {
                        target.eva = 0;
                        addBattleLog(battle, `🎲 【丢骰子】扣除【${target.name}】全部闪避！`);
                    } else if (r < 40) {
                        target.hit = 0;
                        addBattleLog(battle, `🎲 【丢骰子】扣除【${target.name}】全部命中！`);
                    } else {
                        const dmg = dealPlayerDamageToMonster(battle, target, diceRaw, false, 1.0);
                        addBattleLog(battle, `🎲 【丢骰子】对【${target.name}】造成 ${dmg} 点（命中×精准/10）伤害！`);
                        checkMonsterDeathOrPhase(battle, target);
                    }
                }
            } else if (sk.id === 'contemplate_all') {
                p.mp = d.maxMp;
                battle.playerActionsLeft = Math.max(1, battle.playerActionsLeft - 2);
                addBattleLog(battle, `🧘 你施展【观想万物】：消耗 3 次行动，瞬间回满 100% 万能（${d.maxMp}）！`);
            } else if (sk.id === 'stress_response') {
                const maxStk = 3 + (sk.level - 1);
                const addStk = 1 + Math.floor(sk.level / 3);
                battle.stressStacks = Math.min(maxStk, (battle.stressStacks || 0) + addStk);
                battle.stressTurns = 2;
                battle.stressMult = 1.5 + Math.floor(sk.level / 5);
                addBattleLog(battle, `🛡️ 【应激 Lv.${sk.level}】叠至 ${battle.stressStacks}/${maxStk} 层（持续2回合，每层反击 攻击×${battle.stressMult.toFixed(1)}）！`);
            } else if (sk.id === 'synergy_strike') {
                const maxStk = 3 + (sk.level - 1);
                const addStk = 1 + Math.floor(sk.level / 3);
                battle.synergyStacks = Math.min(maxStk, (battle.synergyStacks || 0) + addStk);
                battle.synergyTurns = 2;
                battle.synergyMult = 1.5 + Math.floor(sk.level / 5);
                addBattleLog(battle, `⚔️ 【连携 Lv.${sk.level}】叠至 ${battle.synergyStacks}/${maxStk} 层（持续2回合，我方每次攻击追加 ${battle.synergyStacks} 次 攻击×${battle.synergyMult.toFixed(1)}）！`);
            } else if (sk.id === 'arrow_barrage') {
                const hits = (2 + (sk.level - 1)) + (battle.roundAttackCount || 0);
                const dmgMult = 1.0 + Math.floor(sk.level / 3);
                let total = 0;
                for (let i = 0; i < hits; i++) {
                    const alive = getAliveMonsters(battle);
                    if (alive.length === 0) break;
                    const rt = alive[Math.floor(Math.random() * alive.length)];
                    total += dealPlayerDamageToMonster(battle, rt, d.spd * dmgMult, false, 1.0, false, { line: createTriggerLine() });
                    checkMonsterDeathOrPhase(battle, rt);
                }
                addBattleLog(battle, `🏹 【万箭齐发 Lv.${sk.level}】发射 ${hits} 支独立光箭（速度×${dmgMult}），共造成 ${total} 点伤害！`);
            } else if (sk.id === 'rapid_burst') {
                const maxStk = 3 + (sk.level - 1);
                const addStk = 1 + Math.floor(sk.level / 3);
                battle.rapidBurstStacks = Math.min(maxStk, (battle.rapidBurstStacks || 0) + addStk);
                battle.rapidBurstTurns = 2;
                battle.rapidBurstMult = 1.0 + Math.floor(sk.level / 5);
                addBattleLog(battle, `✨ 【连发 Lv.${sk.level}】叠至 ${battle.rapidBurstStacks}/${maxStk} 层（每次攻击追加 ${battle.rapidBurstStacks} 支金色箭矢）！`);
            } else if (sk.id === 'arrow_god') {
                battle.arrowGodTurns = 2;
                battle.arrowGodLv = sk.level;
                battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 4);
                const minActs = 2 + Math.floor(sk.level / 5);
                if (battle.playerActionsLeft < minActs) {
                    const addA = 3 + Math.floor(sk.level / 7);
                    battle.playerActionsLeft += addA;
                }
                addBattleLog(battle, `🏹 你消耗 5 次行动进入【箭神姿态 Lv.${sk.level}】（2回合）：速度+${100 + Math.floor((sk.level - 1) / 3) * 50}%、闪避+90%！`);
            } else if (sk.id === 'arrow_swift_motion') {
                const rawCostPct = 0.40 - (sk.level - 1) * 0.01;
                const bonusActs = rawCostPct <= 0.10 ? Math.floor((sk.level - 31) / 5) : 0;
                battle.playerActionsLeft = Math.max(1, battle.playerActionsLeft * 2 + Math.max(0, bonusActs));
                addBattleLog(battle, `💨 【速动 Lv.${sk.level}】生效：本回合剩余行动次数翻倍（当前 ${battle.playerActionsLeft} 次）！`);
            } else if (sk.id === 'phantom_threat') {
                const hasGhost = battle.stealthTurns > 0 || battle.phantomNextAttackBoost;
                const baseMult = 2.0 + Math.floor(sk.level / 3) * 0.5;
                const extraLvMult = hasGhost ? (1.0 + (sk.level - 1) * 1.0) : 0;
                const dmg = dealPlayerDamageToMonster(battle, target, d.spd * (baseMult + extraLvMult), false, hasGhost ? 2.0 : 1.0, false);
                addBattleLog(battle, `👁️ 【背刺 Lv.${sk.level}】袭杀【${target.name}】${hasGhost ? '（触发鬼影总伤×2！）' : ''}，造成 ${dmg} 点伤害！`);
                checkMonsterDeathOrPhase(battle, target);
            } else if (sk.id === 'phantom_mirage') {
                battle.phantomMirageCharges = (battle.phantomMirageCharges || 0) + 1;
                addBattleLog(battle, `👻 【虚影】展开：下次受击闪避率 +100%（当前 ${battle.phantomMirageCharges} 层）！`);
            } else if (sk.id === 'despair_shield') {
                battle.skipNextTurn = true;
                battle.despairShieldTurns = 2;
                battle.despairShieldDefAdd = 2.0 + (sk.level - 1) * 1.0;
                battle.despairShieldHealPct = 10 + Math.floor(sk.level / 5) * 5;
                addBattleLog(battle, `🏰 【绝望之盾 Lv.${sk.level}】开启：跳过下回合，防御 +${Math.round(battle.despairShieldDefAdd * 100)}%，受击回复 ${battle.despairShieldHealPct}% 最大生命！`);
            } else if (sk.id === 'courting_death') {
                battle.courtingDeathTurns = 1;
                battle.courtingDeathDefAdd = 0.5 + (sk.level - 1) * 0.5;
                battle.courtingDeathExtraPct = Math.max(0.20, 0.80 - Math.floor(sk.level / 3) * 0.05);
                addBattleLog(battle, `😈 【作死 Lv.${sk.level}】开启：本回合防御 +${Math.round(battle.courtingDeathDefAdd * 100)}%，敌方每次攻击将追加 1 次 ${Math.round(battle.courtingDeathExtraPct * 100)}% 伤害的额外攻击！`);
            } else if (sk.id === 'sword_awe') {
                battle.swordAweUsedThisRound = true;
                getAliveMonsters(battle).forEach(m => { m.actionDebt = (m.actionDebt || 0) + 3; });
                addBattleLog(battle, `⚔️ 【剑意震慑】爆发！敌方全体下回合行动次数 -3！`);
            } else if (sk.id === 'enlightened') {
                battle.selfActionPenaltyNextRound = (battle.selfActionPenaltyNextRound || 0) + 3;
                p.mp = d.maxMp;
                addBattleLog(battle, `✨ 【我悟了】发动！下回合行动次数 -3，瞬间回复 100% 剑气（${p.mp}/${d.maxMp}）！`);
            } else if (sk.id === 'qi_pressure') {
                const overLv = Math.max(0, (sk.level - 1) - 10);
                const mult = 5 + overLv;
                let total = 0;
                getAliveMonsters(battle).forEach(m => {
                    total += dealPlayerDamageToMonster(battle, m, d.maxMp * mult, false, 1.0, false, { isAttack: !!(target && m.uid === target.uid) });
                    checkMonsterDeathOrPhase(battle, m);
                });
                addBattleLog(battle, `🌊 【以气压人 Lv.${sk.level}】倾泻满溢真气（真气上限×${mult}），对全体共造成 ${total} 点伤害！`);
            } else if (sk.id === 'slow_heal') {
                const maxStk = 3 + Math.floor(sk.level / 5);
                const addStk = 1 + Math.floor(sk.level / 3);
                const shDur = 3 + (sk.level - 1);
                const mult = 1.0;
                if (forcedSide === 'enemy' && hasPlayerClassPassive(p, 'inquisitor')) {
                    target.slowHealEnemyStacks = (target.slowHealEnemyStacks || 0) + addStk;
                    target.slowHealEnemyTurns = shDur;
                    target.slowHealEnemyMult = mult;
                    if (target.slowHealEnemyStacks >= maxStk) {
                        const burst = Math.max(1, Math.round(target.slowHealEnemyStacks * target.slowHealEnemyTurns * d.spi * mult));
                        inflictDirectDamageToMonster(battle, target, burst);
                        const mpGain = Math.round(burst * 0.2);
                        p.mp = Math.min(d.maxMp, p.mp + mpGain);
                        target.slowHealEnemyStacks = 0; target.slowHealEnemyTurns = 0;
                        addBattleLog(battle, `☠️ 【毒奶·缓慢治疗】叠满爆发！对【${target.name}】造成 ${burst} 点无视防御伤害并回蓝 ${mpGain}！`);
                        checkMonsterDeathOrPhase(battle, target);
                    } else {
                        addBattleLog(battle, `☠️ 【毒奶·缓慢治疗】对【${target.name}】叠至 ${target.slowHealEnemyStacks}/${maxStk} 层（3回合）！`);
                    }
                } else {
                    battle.slowHealAllyStacks = (battle.slowHealAllyStacks || 0) + addStk;
                    battle.slowHealAllyTurns = shDur;
                    battle.slowHealAllyMult = mult;
                    if (battle.slowHealAllyStacks >= maxStk) {
                        const burst = Math.max(1, Math.round(battle.slowHealAllyStacks * battle.slowHealAllyTurns * d.spi * mult));
                        p.hp = Math.min(d.maxHp, p.hp + burst);
                        battle.slowHealAllyStacks = 0; battle.slowHealAllyTurns = 0;
                        addBattleLog(battle, `💚 【缓慢治疗】叠满爆发！立即回复 ${burst} 点生命并清层！`);
                    } else {
                        addBattleLog(battle, `💚 【缓慢治疗】对我方叠至 ${battle.slowHealAllyStacks}/${maxStk} 层（3回合）！`);
                    }
                }
            } else if (sk.id === 'holy_rain') {
                const maxStk = 3 + Math.floor(sk.level / 5);
                const addStk = 1 + Math.floor(sk.level / 3);
                const hrDur = 3 + (sk.level - 1);
                const mult = 1.0;
                if (forcedSide === 'enemy' && hasPlayerClassPassive(p, 'inquisitor')) {
                    target.holyRainEnemyStacks = (target.holyRainEnemyStacks || 0) + addStk;
                    target.holyRainEnemyTurns = hrDur;
                    target.holyRainEnemyMult = mult;
                    if (target.holyRainEnemyStacks >= maxStk) {
                        const burst = Math.max(1, Math.round(target.holyRainEnemyStacks * target.holyRainEnemyTurns * d.spi * mult));
                        const mpLost = Math.min(target.mp || 0, burst);
                        target.mp = Math.max(0, (target.mp || 0) - mpLost);
                        const truePart = burst - mpLost;
                        if (truePart > 0) inflictDirectDamageToMonster(battle, target, truePart);
                        const mpGain = Math.round(burst * 0.2);
                        p.mp = Math.min(d.maxMp, p.mp + mpGain);
                        target.holyRainEnemyStacks = 0; target.holyRainEnemyTurns = 0;
                        addBattleLog(battle, `🌧️ 【毒奶·圣雨】叠满爆发！扣【${target.name}】${mpLost} 蓝量${truePart > 0 ? `+${truePart}真伤` : ''}，我方回蓝 ${mpGain}！`);
                        checkMonsterDeathOrPhase(battle, target);
                    } else {
                        addBattleLog(battle, `🌧️ 【毒奶·圣雨】对【${target.name}】叠至 ${target.holyRainEnemyStacks}/${maxStk} 层（3回合）！`);
                    }
                } else {
                    // 我方回蓝不爆发，只叠层续回合
                    battle.holyRainAllyStacks = Math.min(maxStk, (battle.holyRainAllyStacks || 0) + addStk);
                    battle.holyRainAllyTurns = hrDur;
                    battle.holyRainAllyMult = mult;
                    addBattleLog(battle, `💧 【圣雨】对我方叠至 ${battle.holyRainAllyStacks}/${maxStk} 层（3回合持续回蓝，不爆发）！`);
                }
            } else if (sk.id === 'machine_gun') {
                const floorHits = 1 + Math.floor(sk.level / 3);
                const hits = Math.max(floorHits, Math.floor(d.hit / 100));
                let total = 0;
                for (let i = 0; i < hits; i++) {
                    const alive = getAliveMonsters(battle);
                    if (alive.length === 0) break;
                    const rt = alive[Math.floor(Math.random() * alive.length)];
                    total += dealPlayerDamageToMonster(battle, rt, d.hit * sk.level, false, 1.0, false, { line: createTriggerLine() });
                    checkMonsterDeathOrPhase(battle, rt);
                }
                addBattleLog(battle, `🔫 【机关枪 Lv.${sk.level}】倾泻 ${hits} 发独立扫射（每发 命中×${sk.level}），共造成 ${total} 点伤害！`);
            } else if (sk.id === 'quick_reload') {
                const redPct = Math.max(0, 20 - Math.floor((sk.level - 1) / 5));
                battle.quickReloadTurns = 5;
                battle.quickReloadHitRedPct = redPct;
                const addPrec = 20 + (sk.level - 1);
                p.mp = Math.min(d.maxMp, (p.mp || 0) + addPrec);
                addBattleLog(battle, `🔄 【快速上膛 Lv.${sk.level}】精准 +${addPrec}（${p.mp}/${d.maxMp}），5回合内命中 -${redPct}%（最低保留20%）！`);
            } else if (sk.id === 'all_methods') {
                p.mp = 0;
                const skipTurnIds = ['all_methods', 'contemplate_all', 'despair_shield', 'enlightened', 'meditation', 'arrow_god', 'boundless_sword_qi', 'charged_shot'];
                const otherActives = p.learnedSkills.filter(s => {
                    if (skipTurnIds.includes(s.id)) return false;
                    const c = ALL_SKILLS[s.id];
                    return !(c && c.isPassive);
                });
                addBattleLog(battle, `🌌 【万法 Lv.${sk.level}】倾尽所有万能，万法齐鸣，一次性引爆全部 ${otherActives.length} 个已学主动技能！`);
                const savedMp = p.mp;
                const savedActs = battle.playerActionsLeft;
                let bonusActsFromSubSkills = 0;
                battle.isCastingAllMethods = true;
                for (const subSk of otherActives) {
                    if (!state.run || state.run.phase !== 'battle' || p.hp <= 0 || getAliveMonsters(battle).length === 0) break;
                    p.mp = 999999;
                    battle.playerActionsLeft = 99;
                    playerDoSkill(subSk.id);
                    if (battle.playerActionsLeft > 99) {
                        bonusActsFromSubSkills += (battle.playerActionsLeft - 99);
                    }
                }
                battle.isCastingAllMethods = false;
                p.mp = savedMp;
                battle.playerActionsLeft = savedActs + bonusActsFromSubSkills;
            }
            if (battle.isCastingAllMethods) return;
            // 堕落灵魂被动【魂力共鸣】：玩家释放非自身增益类主动技能时，消耗对应蓝量同步释放反制效果（反制伤害走正常闪避判定）
            const isSelfBuffForFallenResonance = [
                'thorns', 'strength_boost', 'swift_motion', 'battle_sense', 'condense', 'super_armor',
                'piercing_arrow', 'arrow_rain', 'frenzy', 'empower', 'stealth', 'skillful_force', 'sword_heart',
                'khorne_rage', 'blood_aura', 'infinite_vitality', 'slippery_foot', 'rapid_reload', 'meditation',
                'shadow_blessing', 'man_sword_unity', 'burn_origin', 'enhance_summons', 'contemplate_all',
                'hit_intercept', 'precision_hit', 'stress_response', 'synergy_strike', 'rapid_burst',
                'phantom_mirage', 'despair_shield', 'courting_death', 'enlightened', 'quick_reload',
                'wolf_king_call_mutant', 'summon_stone_spirit', 'summon_fire_spirit', 'summon_pursuer',
                'block_shield', 'mass_purify', 'summon_mass_sword', 'summon_detonate_puppet', 'holy_blessing',
                'war_god', 'battle_fervor', 'immortal_cultivation', 'palm_qi', 'dharma_body', 'demon_realm_domain',
                'bright_future', 'pure_sword', 'pure_dao', 'clear_conscience', 'shadow_devour_buff',
                'finishing_blow', 'arrow_swift_motion', 'hold_shield', 'pursuit_link', 'occasional_miss'
            ].includes(sk.id) || (['slow_heal', 'holy_rain'].includes(sk.id) && forcedSide !== 'enemy');
            if (!isSelfBuffForFallenResonance) {
                getAliveMonsters(battle).forEach(fm => {
                    if (fm.id === 'fallen_soul' && fm.mp >= cost && p.hp > 0) {
                        fm.mp = Math.max(0, fm.mp - cost);
                        const effDef = getEffectivePlayerDef(battle, d.def);
                        if (['holy_heal', 'group_heal'].includes(sk.id) && forcedSide !== 'enemy') {
                            const fHeal = Math.round(fm.spi * 5);
                            fm.hp = Math.min(fm.maxHp, fm.hp + fHeal);
                            addBattleLog(battle, `👻 【${fm.name}】触发被动【魂力共鸣】（耗${cost}蓝）：同步释放【${sk.name}】回复 ${fHeal} 生命！`);
                        } else if (['mana_shield', 'group_shield', 'blood_shield'].includes(sk.id)) {
                            const fSh = Math.round(fm.spi * 5);
                            fm.shield = (fm.shield || 0) + fSh;
                            addBattleLog(battle, `👻 【${fm.name}】触发被动【魂力共鸣】（耗${cost}蓝）：同步释放【${sk.name}】获得 ${fSh} 护盾！`);
                        } else {
                            const resHit = checkPlayerDodgeAndReact(battle, fm);
                            if (resHit.isDodged) {
                                playSignatureSfx((battle.battleSenseTurns || 0) > 0 ? 'wuxia_dash' : 'stealth_vanish');
                                const pRect = getPlayerHudRect();
                                spawnFloatingNumber(pRect.cx, pRect.cy - 10, '💨 闪避!', '#38bdf8', '#0284c7', 15);
                                addBattleLog(battle, `💨 【${fm.name}】触发被动【魂力共鸣】（耗${cost}蓝）：同步镜像释放【${sk.name}】，但被你成功闪避！`);
                            } else {
                                const resRaw = Math.max(1, (battle._lastPlayerSkillDmg || Math.max(fm.spi, fm.atk) * 2)) * (resHit.dmgMult || 1.0);
                                const resDmg = calcDamageWithDefense(resRaw, effDef, false, 1.0);
                                const resLogPrefix = `👻 【${fm.name}】触发被动【魂力共鸣】（耗${cost}蓝）：同步镜像释放【${sk.name}】${resHit.tag || ''}`;
                                const resPlaceholder = `${resLogPrefix}…`;
                                addBattleLog(battle, resPlaceholder);
                                const actual = applyIncomingDamageToPlayer(battle, resDmg, fm);
                                const phIdx = battle.logs.lastIndexOf(resPlaceholder);
                                if (phIdx !== -1) {
                                    battle.logs[phIdx] = `${resLogPrefix}，对你造成 ${actual} 点伤害！`;
                                }
                            }
                        }
                    }
                });
            }
            if (isPlayerTrulyDefeated(battle)) {
                handlePlayerDefeated('fallen_soul');
                return;
            }
            battle.phantomSkillBoostActive = false;
            battle._castingActiveSkill = false;
            battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 1);
            const willKillAllSkill = (getAliveMonsters(battle).length === 0 && !hasPendingVampireRevive(battle));

            // 计算多段技能的真实攻击段数（补全魔力连击、万箭齐发、机关枪、箭神、命中注定、影袭收割、气平山河等）
            const dispName = getFormattedSkillName(p, sk.id, sk.name);
            let exactHitCount = 1;
            if (sk.id === 'ten_thousand_swords') exactHitCount = 3 + (sk.level - 1);
            else if (sk.id === 'wild_chop') exactHitCount = 5 + (sk.level - 1);
            else if (sk.id === 'boundless_sword_qi') exactHitCount = 20;
            else if (sk.id === 'rapid_snipe') exactHitCount = Math.max(1, battle._lastRapidSnipeHits || 3);
            else if (sk.id === 'mana_bomb') exactHitCount = 5 + Math.floor((sk.level - 1) / 3);
            else if (sk.id === 'arrow_barrage') exactHitCount = Math.min(10, 3 + (sk.level - 1));
            else if (sk.id === 'machine_gun') exactHitCount = Math.min(10, 5 + (sk.level - 1));
            else if (sk.id === 'arrow_god') exactHitCount = Math.min(10, 5 + Math.floor((sk.level - 1) / 2));
            else if (sk.id === 'destined_hit') exactHitCount = Math.min(10, 3 + Math.floor((sk.level - 1) / 2));
            else if (sk.id === 'shadow_reap') exactHitCount = 1 + Math.floor((sk.level - 1) / 5);
            else if (sk.id === 'qi_level_mountains') exactHitCount = 1 + Math.floor((sk.level - 1) / 3);
            if (sk.id === 'assassinate') exactHitCount = Math.max(2, (battle.playerActionsLeft || 1) + 2 * (sk.level - 1));

            if (willKillAllSkill && typeof applyKillSlowMoCamera === 'function') {
                battle.isEnemyTurnAnimating = true;
                battle._slowMoAlreadyPlayed = true;
                applyKillSlowMoCamera(true);
                renderRunView();
            }

            const totalVfxMs = playPlayerSkillVfxAndSfx(sk.id, capturedTargetRects, exactHitCount, dispName, willKillAllSkill) || 0;
            let _skillFuExtraMs = 0;
            if (Array.isArray(battle._lastFollowUpQueue) && battle._lastFollowUpQueue.length > 0 && typeof playFollowUpQueueVfx === 'function') {
                const _fuSkQueue = battle._lastFollowUpQueue.slice();
                const _rectSnapSk = battle._capturedMonsterRectMap ? Object.assign({}, battle._capturedMonsterRectMap) : {};
                const _fuStartMs = Math.max(140, totalVfxMs + 60);
                _skillFuExtraMs = (_fuStartMs - totalVfxMs) + (typeof calcFollowUpQueueDurationMs === 'function' ? calcFollowUpQueueDurationMs(_fuSkQueue) : 0);
                setTimeout(() => playFollowUpQueueVfx(_fuSkQueue, _rectSnapSk), _fuStartMs);
            }

            // 触发受击怪物卡片专属物理动作（多段残影 / 重创压扁 / 奥术脉冲 / 毒蚀震颤）
            const multiAnimSkills = ['ten_thousand_swords', 'wild_chop', 'boundless_sword_qi', 'assassinate', 'five_elements', 'mana_bomb', 'arrow_barrage', 'machine_gun', 'arrow_god', 'destined_hit', 'shadow_reap', 'qi_level_mountains'];
            const heavyAnimSkills = ['heavy_strike', 'raging_strike', 'cleave_sweep', 'charged_shot', 'dimension_slash', 'assault', 'all_methods', 'shield_bash', 'qi_magnanimity'];
            const magicAnimSkills = ['ignite_fire', 'holy_judgment', 'holy_blessing', 'mass_purify', 'block_shield', 'mana_impact', 'mind_blast', 'chaos_field', 'qigong_wave', 'micro_control', 'purify_soundwave', 'clear_conscience', 'summon_fire_spirit', 'demon_realm_domain'];
            const debuffAnimSkills = ['spark_fire', 'borrow_fire', 'wildfire_spread', 'interrupt_skill', 'predict_dodge', 'mana_erosion', 'poison_arrow', 'ghost_miasma', 'mind_trauma', 'chain_link', 'shadow_erase', 'despair_devour', 'taunt'];
            let hitAnimCls = '';
            if (willKillAllSkill) hitAnimCls = 'monster-heavy-anim';
            else if (multiAnimSkills.includes(sk.id)) hitAnimCls = 'monster-multihit-anim';
            else if (heavyAnimSkills.includes(sk.id)) hitAnimCls = 'monster-heavy-anim';
            else if (magicAnimSkills.includes(sk.id)) hitAnimCls = 'monster-magic-anim';
            else if (debuffAnimSkills.includes(sk.id)) hitAnimCls = 'monster-debuff-anim';
            if (hitAnimCls && vfxTargetMonsters.length > 0) {
                setTimeout(() => {
                    vfxTargetMonsters.forEach(tm => {
                        triggerMonsterCardVisual(tm.uid, hitAnimCls, '<span class="bg-indigo-950 text-amber-300 border-amber-400">✨ ' + dispName + '</span>');
                    });
                }, 35);
            }

            if (willKillAllSkill) {
                const _skTotalWithFu = totalVfxMs + _skillFuExtraMs;
                const settleDelay = state.battleSpeed === 99
                    ? Math.max(120, _skTotalWithFu + 60)
                    : Math.max(540, _skTotalWithFu + 280);
                setTimeout(() => {
                    if (typeof applyKillSlowMoCamera === 'function') applyKillSlowMoCamera(false);
                    if (!state.run || state.run.battle !== battle) return;
                    battle.isEnemyTurnAnimating = false;
                    consumeFriendlyAction();
                }, settleDelay);
            } else {
                consumeFriendlyAction();
            }
        }
        function getEffectivePlayerDef(battle, baseDef) {
            const p = state.run && state.run.player;
            let mult = 1.0;
            if (battle.playerDefStance) mult += 1.0;
            if (battle.playerThornsStance || battle.playerThornsStanceTurns > 0) {
                const isTank = isSkillExclusiveActive(p, 'thorns', 'tank');
                if (isTank) {
                    mult += 1.0 * (battle.playerThornsLevel || 1); // 坦克专属：每级线性 +100%
                } else if (!isSkillExclusiveActive(p, 'thorns', 'warrior')) {
                    mult += 0.5 * (battle.playerThornsLevel || 1);
                }
            }
            if (battle.tauntDefTurns > 0) {
                mult += (battle.tauntDefPct || 50) / 100;
            }
            let flatAdd = (battle.playerThornsStance && battle.playerThornsDefBonus) ? battle.playerThornsDefBonus : 0;
            return Math.round(baseDef * mult + flatAdd);
        }

        function triggerEternalAnchorBlockCounter(battle, attackerMonster) {
            const p = state.run && state.run.player;
            if (!battle || !p || !attackerMonster || attackerMonster.hp <= 0 || !hasPlayerClassPassive(p, 'eternal_anchor')) return;
            if (battle._inAnchorCounter) return;
            battle._inAnchorCounter = true;
            try {
                const d = getCombatPlayerStats(battle);
                const effDef = getEffectivePlayerDef(battle, d.def);
                const cDmg = Math.max(1, effDef);
                inflictDirectDamageToMonster(battle, attackerMonster, cDmg);
                addBattleLog(battle, `⚓ 被动【永恒】完全抵挡反击！对【${attackerMonster.name}】造成 ${cDmg} 点无视闪避与防御伤害！`);
                checkMonsterDeathOrPhase(battle, attackerMonster);
                if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `⚓ 永恒反击 -${cDmg}` });
            } finally {
                battle._inAnchorCounter = false;
            }
        }

        function triggerAllPlayerOnAttackedCounters(battle, attackerMonster, incomingDmg = 0) {
            const p = state.run && state.run.player;
            if (!battle || !p || !attackerMonster || attackerMonster.hp <= 0 || battle._inCounterAttack) return;
            battle._inCounterAttack = true;
            try {
                const d = getCombatPlayerStats(battle);
                const effDef = getEffectivePlayerDef(battle, d.def);
                const guardianSk = p.learnedSkills.find(s => s.id === 'guardian_passive');
                triggerTankPassiveCounter(battle, attackerMonster);
                if (guardianSk && attackerMonster.hp > 0) {
                    const gDmg = calcDamageWithDefense(effDef * guardianSk.level, attackerMonster.def, false, 1.0);
                    if (gDmg > 0) {
                        inflictDirectDamageToMonster(battle, attackerMonster, gDmg);
                        addPublicSkillProficiency('guardian_passive', 1);
                        addBattleLog(battle, `🛡️ 被动【守护 Lv.${guardianSk.level}】反震【${attackerMonster.name}】造成 ${gDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, attackerMonster);
                        if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🛡️ 守护反击 -${gDmg}` });
                    }
                }
                if (battle.playerThornsTurns > 0 && attackerMonster.hp > 0) {
                    const _thWar = typeof isSkillExclusiveActive === 'function' ? isSkillExclusiveActive(p, 'thorns', 'warrior') : hasPlayerClassPassive(p, 'warrior');
                    const _thProfM = typeof getPublicSkillProfInfo === 'function' ? getPublicSkillProfInfo('thorns').mult : 1;
                    const _thBase = _thWar ? d.atk : effDef;
                    const _thLv = battle.playerThornsLevel || 1;
                    const _thDmg = typeof clampSafeCombatVal === 'function' ? clampSafeCombatVal(_thBase * (1 + _thLv) * _thProfM) : Math.round(_thBase * (1 + _thLv) * _thProfM);
                    if (_thDmg > 0) {
                        inflictDirectDamageToMonster(battle, attackerMonster, _thDmg);
                        addBattleLog(battle, `🌵 【反伤 Lv.${_thLv}】触发！对【${attackerMonster.name}】造成 ${_thDmg} 点无视防御反伤！`);
                        checkMonsterDeathOrPhase(battle, attackerMonster);
                        if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🌵 反伤 -${_thDmg}` });
                    }
                }
                if ((battle.stressStacks || 0) > 0 && (battle.stressTurns || 0) > 0 && attackerMonster.hp > 0) {
                    const stRaw = Math.max(1, Math.round(d.atk * (battle.stressMult || 1.5) * battle.stressStacks));
                    const stDmg = calcDamageWithDefense(stRaw, attackerMonster.def, false, 1.0);
                    if (stDmg > 0) {
                        inflictDirectDamageToMonster(battle, attackerMonster, stDmg);
                        addBattleLog(battle, `⚡ 【应激×${battle.stressStacks}】反击【${attackerMonster.name}】造成 ${stDmg} 点伤害！`);
                        checkMonsterDeathOrPhase(battle, attackerMonster);
                        if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `⚡ 应激 -${stDmg}`, kind: 'stress', dmg: stDmg });
                    }
                }
                const qiMirrorSk = p.learnedSkills.find(s => s.id === 'qi_mirror');
                if (qiMirrorSk && hasPlayerClassPassive(p, 'qi_master') && attackerMonster.hp > 0) {
                    const qmLv = qiMirrorSk.level || 1;
                    const isEnemyBasic = !attackerMonster.intentType || attackerMonster.intentType === 'attack';
                    if (!isEnemyBasic) {
                        const refLv = Math.max(1, attackerMonster.lastSkillLv || 1);
                        const basePubCost = 30 + (refLv - 1) * 10;
                        const costScale = Math.max(0.5, 1.0 - (qmLv - 1) * 0.1);
                        const qmCost = Math.max(1, Math.round(basePubCost * costScale * (p.classId === 'wanfa_tianzun' ? 0.5 : 1.0)));
                        if (p.mp >= qmCost) {
                            p.mp -= qmCost;
                            const rawQm = Math.max(1, Math.round(incomingDmg || attackerMonster.atk || 1));
                            const qmDmg = calcDamageWithDefense(rawQm, attackerMonster.def, false, 1.0);
                            if (qmDmg > 0) {
                                inflictDirectDamageToMonster(battle, attackerMonster, qmDmg);
                                checkMonsterDeathOrPhase(battle, attackerMonster);
                                addBattleLog(battle, `☯️ 被动【以形还形 Lv.${qmLv}】耗蓝 ${qmCost} 反击【${attackerMonster.name}】，造成 ${qmDmg} 点伤害！`);
                                if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `☯️ 以形还形 -${qmDmg}` });
                            }
                        }
                    }
                }
            } finally {
                battle._inCounterAttack = false;
            }
        }

        function resolvePlayerEnemyFiveElements(battle, sourceMonster) {
            if (!battle || !state.run || !state.run.player) return;
            const p = state.run.player;
            if ((battle.playerMetalStacks || 0) >= 5) {
                const cnt = Math.floor(battle.playerMetalStacks / 5);
                battle.playerMetalStacks -= cnt * 5;
                battle.playerMetalVulnTurns = Math.max(battle.playerMetalVulnTurns || 0, 2);
                addBattleLog(battle, `⚔️ 天体【金】满 5 层引爆（×${cnt}）：你陷入 2 回合【金易伤】（受到伤害 +30%）！`);
            }
            if ((battle.playerWoodStacks || 0) >= 5) {
                const cnt = Math.floor(battle.playerWoodStacks / 5);
                battle.playerWoodStacks -= cnt * 5;
                const healTarget = (sourceMonster && sourceMonster.hp > 0) ? sourceMonster : getAliveMonsters(battle)[0];
                if (healTarget) {
                    const healAmt = Math.max(1, Math.round(healTarget.maxHp * 0.10 * cnt));
                    const missing = Math.max(0, healTarget.maxHp - healTarget.hp);
                    const actualHeal = Math.min(missing, healAmt);
                    const overflowShield = Math.max(0, healAmt - actualHeal);
                    healTarget.hp += actualHeal;
                    if (overflowShield > 0) healTarget.shield = (healTarget.shield || 0) + overflowShield;
                    addBattleLog(battle, `🌿 天体【木】满 5 层引爆（×${cnt}）：【${healTarget.name}】回复 ${actualHeal} 生命${overflowShield > 0 ? `并转化 ${overflowShield} 护盾` : ''}！`);
                }
            }
            if ((battle.playerWaterStacks || 0) >= 5) {
                const cnt = Math.floor(battle.playerWaterStacks / 5);
                battle.playerWaterStacks -= cnt * 5;
                battle.playerActionDebt = (battle.playerActionDebt || 0) + 3 * cnt;
                addBattleLog(battle, `💧 天体【水】满 5 层引爆（×${cnt}）：你下回合行动次数 -${3 * cnt}！`);
            }
            if ((battle.playerEnemyFireStacks || 0) >= 5) {
                const cnt = Math.floor(battle.playerEnemyFireStacks / 5);
                battle.playerEnemyFireStacks -= cnt * 5;
                const baseAtk = (sourceMonster && sourceMonster.atk) ? sourceMonster.atk : 500;
                const fireTrueDmg = Math.max(1, Math.round(baseAtk * 0.5 * cnt));
                const actFire = applyIncomingDamageToPlayer(battle, fireTrueDmg, null, false);
                addBattleLog(battle, `🔥 天体【火】满 5 层引爆（×${cnt}）：对你造成 ${actFire} 点真伤！`);
            }
            if ((battle.playerEarthStacks || 0) >= 5) {
                const cnt = Math.floor(battle.playerEarthStacks / 5);
                battle.playerEarthStacks -= cnt * 5;
                const dNow = getCombatPlayerStats(battle);
                const defPen = Math.max(1, Math.round(dNow.def * 0.20 * cnt));
                battle.playerDefPenalty = (battle.playerDefPenalty || 0) + defPen;
                addBattleLog(battle, `🪨 天体【土】满 5 层引爆（×${cnt}）：震碎你的防御 -${defPen}！`);
            }
        }

        function applyIncomingDamageToPlayer(battle, dmg, attackerMonster, isAoeHit = false) {
            const p = state.run.player;
            if (dmg > 0 && (battle.playerMetalVulnTurns || 0) > 0) {
                dmg = Math.max(1, Math.round(dmg * 1.30));
            }
            const guardianSk = p.learnedSkills.find(s => s.id === 'guardian_passive');
            // 堡垒【绝望之盾】：受击（含0伤/护盾吸收）回复最大生命百分比
            if (attackerMonster && battle.despairShieldTurns > 0 && (battle.despairShieldHealPct || 0) > 0) {
                const _dsD = getCombatPlayerStats(battle);
                const _dsHeal = Math.max(1, Math.round(_dsD.maxHp * battle.despairShieldHealPct / 100));
                p.hp = Math.min(_dsD.maxHp, p.hp + _dsHeal);
                addBattleLog(battle, `🏰 【绝望之盾】受击触发！回复 ${_dsHeal} 点生命（${battle.despairShieldHealPct}% 最大生命）！`);
            }
            // 影刺【影子庇佑】/ 剑道宗师【人剑合一】：无视敌方普攻与技能伤害；人剑合一在层数耗尽时生成护盾
            if (dmg > 0 && battle.skillfulForceCharges > 0) {
                battle.skillfulForceCharges -= 1;
                addBattleLog(battle, `🌀 【巧劲】生效！免疫本次伤害（剩余 ${battle.skillfulForceCharges} 次）！`);
                return 0;
            }
            if (attackerMonster && dmg > 0 && battle.allHitBlockCharges > 0) {
                battle.allHitBlockCharges -= 1;
                addBattleLog(battle, `🌑 【庇佑/人剑合一】生效！完全无视了【${attackerMonster.name}】的本次攻击（剩余 ${battle.allHitBlockCharges} 次）！`);
                if (battle.allHitBlockCharges === 0 && (battle.swordHeartPendingShield || 0) > 0) {
                    const shGain = battle.swordHeartPendingShield;
                    battle.swordHeartPendingShield = 0;
                    battle.playerShield = (battle.playerShield || 0) + shGain;
                    addBattleLog(battle, `⚔️ 【人剑合一】免伤层数耗尽，剑意凝聚生成 ${shGain} 点护盾！`);
                }
                return 0;
            }
            if (attackerMonster && hasPlayerClassPassive(p, 'war_god_demon')) {
                battle.warGodDemonNextBonusActs = (battle.warGodDemonNextBonusActs || 0) + 1;
            }
            if (attackerMonster && attackerMonster.hp > 0) {
                triggerAllPlayerOnAttackedCounters(battle, attackerMonster, dmg);
            }
            if (attackerMonster && (battle.eternalAnchorInvincTurns || 0) > 0) {
                triggerEternalAnchorBlockCounter(battle, attackerMonster);
                addBattleLog(battle, `⚓ 【锚点无敌】完全免疫了【${attackerMonster.name}】的攻击！`);
                return 0;
            }
            if ((battle.dharmaBodyTurns || 0) > 0 && dmg > 0) {
                const _dbD = getCombatPlayerStats(battle);
                const _dbPct = 20 + ((battle.dharmaBodyLv || 1) - 1) * 10;
                const _dbRed = Math.round(_dbD.spi * _dbPct / 100);
                dmg = Math.max(0, dmg - _dbRed);
                if (dmg <= 0 && attackerMonster) {
                    triggerEternalAnchorBlockCounter(battle, attackerMonster);
                    return 0;
                }
            }
            if (false && attackerMonster && attackerMonster.hp > 0 && !battle._inCounterAttack) {
                battle._inCounterAttack = true;
                try {
                    const d = getCombatPlayerStats(battle);
                    const effDef = getEffectivePlayerDef(battle, d.def);
                    triggerTankPassiveCounter(battle, attackerMonster);
                    if (guardianSk && attackerMonster.hp > 0) {
                        const gDmg = calcDamageWithDefense(effDef * guardianSk.level, attackerMonster.def, false, 1.0);
                        if (gDmg > 0) {
                            inflictDirectDamageToMonster(battle, attackerMonster, gDmg);
                            addPublicSkillProficiency('guardian_passive', 1);
                            addBattleLog(battle, `🛡️ 被动【守护 Lv.${guardianSk.level}】反震【${attackerMonster.name}】造成 ${gDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, attackerMonster);
                            if (battle.pendingCounterVisuals) {
                                battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🛡️ 守护反击 -${gDmg}` });
                            }
                        }
                    }
                    /* THORNS_IN_INCOMING_V35 */
                    if (battle.playerThornsTurns > 0 && attackerMonster.hp > 0) {
                        const _thD = getCombatPlayerStats(battle);
                        const _thDef = getEffectivePlayerDef(battle, _thD.def);
                        const _thWar = typeof isSkillExclusiveActive === 'function' ? isSkillExclusiveActive(p, 'thorns', 'warrior') : hasPlayerClassPassive(p, 'warrior');
                        const _thProfM = typeof getPublicSkillProfInfo === 'function' ? getPublicSkillProfInfo('thorns').mult : 1;
                        const _thBase = _thWar ? _thD.atk : _thDef;
                        const _thLv = battle.playerThornsLevel || 1;
                        const _thDmg = typeof clampSafeCombatVal === 'function'
                            ? clampSafeCombatVal(_thBase * (1 + _thLv) * _thProfM)
                            : Math.round(_thBase * (1 + _thLv) * _thProfM);
                        if (_thDmg > 0) {
                            inflictDirectDamageToMonster(battle, attackerMonster, _thDmg);
                            addBattleLog(battle, `🌵 【反伤 Lv.${_thLv}】触发！对【${attackerMonster.name}】造成 ${_thDmg} 点无视防御反伤！`);
                            checkMonsterDeathOrPhase(battle, attackerMonster);
                            if (battle.pendingCounterVisuals) {
                                battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🌵 反伤 -${_thDmg}` });
                            }
                        }
                    }
                    if ((battle.stressStacks || 0) > 0 && (battle.stressTurns || 0) > 0 && attackerMonster.hp > 0) {
                        const _stD = getCombatPlayerStats(battle);
                        const stRaw = Math.max(1, Math.round(_stD.atk * (battle.stressMult || 1.5) * battle.stressStacks));
                        const stDmg = calcDamageWithDefense(stRaw, attackerMonster.def, false, 1.0);
                        if (stDmg > 0) {
                            inflictDirectDamageToMonster(battle, attackerMonster, stDmg);
                            addBattleLog(battle, `⚡ 【应激×${battle.stressStacks}】反击【${attackerMonster.name}】造成 ${stDmg} 点伤害！`);
                            checkMonsterDeathOrPhase(battle, attackerMonster);
                            if (battle.pendingCounterVisuals) {
                                battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `⚡ 应激 -${stDmg}`, kind: 'stress', dmg: stDmg });
                            }
                        }
                    }
                    // 掌气者被动【以形还形】：受击消耗标准公共蓝耗反击1次攻击（蓝不够不放）
                    const qiMirrorSk = p.learnedSkills.find(s => s.id === 'qi_mirror');
                    if (qiMirrorSk && hasPlayerClassPassive(p, 'qi_master') && attackerMonster.hp > 0) {
                        const qmLv = qiMirrorSk.level || 1;
                        const isEnemyBasic = !attackerMonster.intentType || attackerMonster.intentType === 'attack';
                        const refLv = isEnemyBasic ? qmLv : Math.max(1, attackerMonster.lastSkillLv || 1);
                        const basePubCost = 30 + (refLv - 1) * 10;
                        const costScale = Math.max(0.5, 1.0 - (qmLv - 1) * 0.1);
                        const qmCost = Math.max(1, Math.round(basePubCost * costScale * (p.classId === 'wanfa_tianzun' ? 0.5 : 1.0)));
                        if (p.mp >= qmCost) {
                            p.mp -= qmCost;
                            if (isEnemyBasic) return; // 【以形还形】改为魂力共鸣同款：仅敌方放主动技能时镜像反制
                            const rawQm = Math.max(1, Math.round(dmg)); // 按敌方该技能同等伤害反击
                            const qmDmg = calcDamageWithDefense(rawQm, attackerMonster.def, false, 1.0);
                            if (qmDmg > 0) {
                                inflictDirectDamageToMonster(battle, attackerMonster, qmDmg);
                                checkMonsterDeathOrPhase(battle, attackerMonster);
                                addBattleLog(battle, `☯️ 被动【以形还形 Lv.${qmLv}】耗蓝 ${qmCost} 反击【${attackerMonster.name}】，造成 ${qmDmg} 点伤害！`);
                                if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `☯️ 以形还形 -${qmDmg}` });
                            }
                        }
                    }
                } finally {
                    battle._inCounterAttack = false;
                }
            }

            if (attackerMonster && dmg > 0 && battle.hitInterceptTurns > 0) {
                const dInt = getCombatPlayerStats(battle);
                const interceptVal = Math.round(dInt.hit * (battle.hitInterceptMult || 1));
                const afterInt = dmg - interceptVal;
                if (afterInt < 0) {
                    const counterHitDmg = Math.max(1, interceptVal);
                    inflictDirectDamageToMonster(battle, attackerMonster, counterHitDmg);
                    addBattleLog(battle, `🎯 【命中拦截】完全格挡并反击【${attackerMonster.name}】，造成 ${counterHitDmg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, attackerMonster);
                    if (battle.pendingCounterVisuals) battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🎯 拦截反击 -${counterHitDmg}` });
                    return 0;
                } else {
                    dmg = afterInt;
                    addBattleLog(battle, `🎯 【命中拦截】抵消了 ${interceptVal} 点伤害（剩余 ${dmg} 点）！`);
                }
            }
            if (dmg <= 0) return 0;
            // 【神圣天使】被动【神圣】：非直接物理/怪物直伤的 Debuff 伤害（attackerMonster === null）减免 90%，觉醒后反转为等额回复！
            if (!attackerMonster && p && hasPlayerClassPassive(p, 'holy_angel') && dmg > 0) {
                const _hd = getCombatPlayerStats(battle);
                if (p.isAwakened) {
                    p.hp = Math.min(_hd.maxHp, p.hp + dmg);
                    addBattleLog(battle, `👼 觉醒【神圣】反转负面伤害：回复 ${dmg} 点生命！`);
                    return 0;
                } else {
                    dmg = Math.max(1, Math.round(dmg * 0.10));
                }
            }
            // 自定义测试关锁血开关
            if (state.run && state.run.isCustomSandbox && state.run.customGodMode) {
                addBattleLog(battle, `🧪 【测试锁血】免疫本次 ${dmg} 点伤害！`);
                return 0;
            }
            // 【神圣庇佑】：免疫下次攻击；若该攻击带 Buff/Debuff 额外获得层数
            if ((battle.holyBlessingStacks || 0) > 0 && attackerMonster) {
                battle.holyBlessingStacks -= 1;
                const extraGain = 1 + Math.floor(((battle.holyBlessingLv || 1) - 1) / 10);
                const hasCarryStatus = attackerMonster.intentType === 'debuff' || attackerMonster.intentType === 'buff';
                if (hasCarryStatus) {
                    battle.holyBlessingStacks = Math.min(10, battle.holyBlessingStacks + extraGain);
                    addBattleLog(battle, `👼 【神圣庇佑】免疫攻击并吸收状态，额外获得 +${extraGain} 层（当前 ${battle.holyBlessingStacks}/10 层）！`);
                } else {
                    addBattleLog(battle, `👼 【神圣庇佑】完美免疫本次攻击（剩余 ${battle.holyBlessingStacks} 层）！`);
                }
                return 0;
            }
            if (state.run && state.run.mode === 'survival') {
                state.run.survivalTotalDamageTaken = clampSafeCombatVal((state.run.survivalTotalDamageTaken || 0) + dmg);
            }
            let rem = dmg;
            if (battle.superArmorTurns > 0) {
                rem = Math.max(1, Math.round(rem * 0.70));
            }
            if (battle.pursuitDmgRedPct > 0) {
                rem = Math.max(1, Math.round(rem * (1 - battle.pursuitDmgRedPct / 100)));
            }
            if (battle.allyChainLinked && !battle._inAllyShare) {
                const aliveSums = getAliveSummons(battle);
                if (aliveSums.length > 0) {
                    battle._inAllyShare = true;
                    const split = Math.max(1, Math.round(rem / (aliveSums.length + 1)));
                    aliveSums.forEach(s => { s.hp = Math.max(0, s.hp - split); });
                    rem = split;
                    addBattleLog(battle, `⛓️ 牧师【链接锁链】我方分摊生效：全体 ${aliveSums.length + 1} 名友方各承受 ${split} 点伤害！`);
                    battle._inAllyShare = false;
                }
            }
            let shieldAbsorbed = 0;

            const isAoeBoss = isAoeHit || (attackerMonster && (attackerMonster.id === 'skeleton_king' || attackerMonster.id === 'bandit_chief' || attackerMonster.id === 'visiting_demon_king' || attackerMonster.id === 'bone_emperor'));
            const tauntingStone = getAliveSummons(battle).find(s => s.tauntTurns > 0);
            if (tauntingStone && attackerMonster && !isAoeBoss && battle.tauntDefTurns <= 0) {
                const empMult = 1 + (battle.empowerTurns > 0 ? (battle.empowerPct || 0) / 100 : 0);
                const dNow = getCombatPlayerStats(battle);
                const playerEffDef = getEffectivePlayerDef(battle, dNow.def);
                const sumDef = Math.round((tauntingStone.def || 0) * empMult);
                const reduced = Math.max(0, rem - Math.max(0, sumDef - playerEffDef));
                const stRed = tauntingStone.type === 'stone_spirit' ? 0.5 : 1.0;
                const sumDmg = Math.round((tauntingStone.defStance ? reduced * 0.5 : reduced) * stRed);
                tauntingStone.hp = Math.max(0, tauntingStone.hp - sumDmg);
                addBattleLog(battle, `📣 【${tauntingStone.name}】嘲讽生效（防御${sumDef}${tauntingStone.defStance ? '·防守减半' : ''}），替你硬扛了 ${sumDmg} 点伤害（剩余生命 ${tauntingStone.hp}/${tauntingStone.maxHp}）！`);
                return sumDmg;
            }
            const paladin = getActivePaladin(battle);
            if (paladin && paladin.hp > 0 && !isAoeBoss) {
                const empMult = 1 + (battle.empowerTurns > 0 ? (battle.empowerPct || 0) / 100 : 0);
                const dNow = getCombatPlayerStats(battle);
                const playerEffDef = getEffectivePlayerDef(battle, dNow.def);
                const palDef = Math.round((paladin.def || 0) * empMult);
                const defDiff = Math.max(0, palDef - playerEffDef);
                const reduced = Math.max(0, rem - defDiff);
                const palDefVal = paladin.defStance ? Math.round(reduced * (paladin.paladinDefMult ? (1 / paladin.paladinDefMult) : 0.5)) : reduced;
                const actualPalDmg = palDefVal;
                paladin.hp = Math.max(0, paladin.hp - actualPalDmg);
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `🛡️ 【圣骑士】(防御${palDef})替你承受了 ${actualPalDmg} 点伤害（剩余生命 ${paladin.hp}/${paladin.maxHp}）！`);
                return actualPalDmg;
            }
            const aliveWolves = getAliveSummons(battle).filter(s => s.type === 'wolf_pack' || s.type === 'werewolf');
            const tankableSums = getAliveSummons(battle).filter(s => ['wolf_pack', 'werewolf', 'stone_spirit'].includes(s.type));
            if (!guardianSk && tankableSums.length > 0 && battle.tauntDefTurns <= 0 && attackerMonster && !isAoeBoss) {
                const totalTargets = 1 + tankableSums.length;
                const pickIdx = Math.floor(Math.random() * totalTargets);
                if (pickIdx > 0) {
                    const hitSum = tankableSums[pickIdx - 1];
                    const empMult = 1 + (battle.empowerTurns > 0 ? (battle.empowerPct || 0) / 100 : 0);
                    const dNow = getCombatPlayerStats(battle);
                    const playerEffDef = getEffectivePlayerDef(battle, dNow.def);
                    const sumDef = Math.round((hitSum.def || 0) * empMult);
                    const reduced = Math.max(0, rem - Math.max(0, sumDef - playerEffDef));
                    const stRed2 = hitSum.type === 'stone_spirit' ? 0.5 : 1.0;
                    const sumDmg = Math.round((hitSum.defStance ? reduced * 0.5 : reduced) * stRed2);
                    hitSum.hp = Math.max(0, hitSum.hp - sumDmg);
                    addBattleLog(battle, `🐾 敌方攻击了你的伙伴【${hitSum.name} Lv.${hitSum.level}】(防御${sumDef})，造成 ${sumDmg} 点伤害（剩余生命 ${hitSum.hp}/${hitSum.maxHp}）！`);
                    return sumDmg;
                }
            }

            const extraShieldDef = (battle.playerShieldDef || 0);
            // 1) 独立【魔力护盾】层（魔盾防御仅对魔力护盾生效，可与【气道通神】护盾防御叠加）
            if ((battle.manaShieldVal || 0) > 0 && rem > 0) {
                const totMsDef = (battle.manaShieldDef || 0) + extraShieldDef;
                const msRem = Math.max(0, rem - totMsDef);
                const msAbs = Math.min(battle.manaShieldVal, msRem);
                battle.manaShieldVal -= msAbs;
                rem = Math.max(0, msRem - msAbs);
                shieldAbsorbed += msAbs;
                if (battle.manaShieldVal <= 0) { battle.manaShieldVal = 0; battle.manaShieldDef = 0; }
                if (msAbs > 0) {
                    addBattleLog(battle, `🔮 【魔力护盾】独立抵消了 ${msAbs} 点伤害（剩余魔盾 ${battle.manaShieldVal}）！`);
                } else {
                    addBattleLog(battle, `🔮 【魔力护盾】护盾防御(${totMsDef})完全抵挡了本次伤害（剩余魔盾 ${battle.manaShieldVal}）！`);
                }
            }
            // 2) 独立【血盾】虚假生命层
            if ((battle.bloodShield || 0) > 0 && (battle.bloodShieldTurns || 0) > 0 && rem > 0) {
                const bsRem = Math.max(0, rem - extraShieldDef);
                const bsAbs = Math.min(battle.bloodShield, bsRem);
                battle.bloodShield -= bsAbs;
                rem = Math.max(0, bsRem - bsAbs);
                shieldAbsorbed += bsAbs;
                if (bsAbs > 0) {
                    addBattleLog(battle, `🩸 【血盾】抵消了 ${bsAbs} 点伤害（剩余血盾 ${battle.bloodShield}）！`);
                } else {
                    addBattleLog(battle, `🩸 【血盾】护盾防御(${extraShieldDef})完全抵挡了本次伤害（剩余血盾 ${battle.bloodShield}）！`);
                }
            }
            // 3) 普通护盾层
            if (battle.playerShield > 0 && rem > 0) {
                const shRem = Math.max(0, rem - extraShieldDef);
                const absorbed = Math.min(battle.playerShield, shRem);
                battle.playerShield -= absorbed;
                rem = Math.max(0, shRem - absorbed);
                shieldAbsorbed += absorbed;
                if (absorbed > 0) {
                    addBattleLog(battle, `🛡️ 护盾抵消了 ${absorbed} 点伤害（剩余护盾 ${battle.playerShield}）！`);
                } else {
                    addBattleLog(battle, `🛡️ 护盾防御(${extraShieldDef})完全抵挡了本次伤害（剩余护盾 ${battle.playerShield}）！`);
                }
            }
            if ((battle.playerShield || 0) <= 0 && (battle.manaShieldVal || 0) <= 0 && !((battle.bloodShield || 0) > 0 && (battle.bloodShieldTurns || 0) > 0)) {
                battle.playerShieldDef = 0;
            }

            if ((battle.qiShield || 0) > 0 && rem > 0) {
                const qsRem = Math.max(0, rem - extraShieldDef);
                const qsAbs = Math.min(battle.qiShield, qsRem);
                battle.qiShield -= qsAbs;
                rem = Math.max(0, qsRem - qsAbs);
                shieldAbsorbed += qsAbs;
                if (qsAbs > 0) addBattleLog(battle, `☯️ 【真气护盾】抵消了 ${qsAbs} 点伤害（剩余 ${battle.qiShield}）！`);
            }
            if (rem <= 0) {
                if (attackerMonster) triggerEternalAnchorBlockCounter(battle, attackerMonster);
                return shieldAbsorbed;
            }

            if (hasPlayerClassPassive(p, 'qigong') && p.hp - rem < 1 && p.mp > 0) {
                const fatalPart = rem - (p.hp - 1);
                const mpAbsorb = Math.min(p.mp, fatalPart);
                p.mp -= mpAbsorb;
                rem -= mpAbsorb;
                addClassProficiency(p.classId, 1);
                addBattleLog(battle, `☯️ 被动【血气相连】触发！扣除 ${mpAbsorb} 点真气抵消致命伤害！`);
            }
            const hasBaseDomain = p.learnedSkills.some(s => s.id === 'domain_passive') && !isSkillExclusiveActive(p, 'domain_passive', 'qigong') && !isSkillExclusiveActive(p, 'domain_passive', 'swordsman');
            if (hasBaseDomain && rem > 0 && p.mp > 0) {
                const domAbs = Math.min(p.mp, rem);
                p.mp -= domAbs;
                rem -= domAbs;
                addPublicSkillProficiency('domain_passive', 1);
                addBattleLog(battle, `🌐 被动【领域】自动消耗 ${domAbs} 点蓝量抵消伤害！`);
            }

            const wasPlayerAlive = p.hp > 0;
            p.hp = Math.max(0, p.hp - rem);
            // 战士系被动【生死一线】：生命跌破 0 点强制锁 1 血持续 2 回合
            if (p.hp <= 0 && p.learnedSkills && p.learnedSkills.some(s => s.id === 'life_death_line')) {
                if ((battle.playerUndercurrentTurns || 0) > 0 && p.hp > 0) {
                battle.playerUndercurrentTurns -= 1;
                const ptBoss = getAliveMonsters(battle).find(x => x.id === 'plate_tectonics_disaster');
                const ucSpi = ptBoss ? ptBoss.spi : 300;
                const ucRaw = Math.max(1, Math.round((battle.playerWaterStacks || 1) * ucSpi));
                const ucDef = Math.max(0, getCombatPlayerStats(battle).def - (battle.playerDefPenalty || 0));
                const ucDmg = calcDamageWithDefense(ucRaw, ucDef, false, 1.0);
                if (ucDmg > 0) {
                    applyIncomingDamageToPlayer(battle, ucDmg, null);
                    addBattleLog(battle, `🌊 【暗流涌动】触发（水:${battle.playerWaterStacks || 1}层）：对你造成 ${ucDmg} 点伤害！`);
                }
            }
            if ((battle.playerBurnDebuffTurns || 0) > 0) {
                battle.playerBurnDebuffTurns -= 1;
            }
            if ((battle.lifeDeathLineTurns || 0) > 0) {
                    p.hp = 1;
                } else if (!battle.lifeDeathLineTriggered) {
                    battle.lifeDeathLineTriggered = true;
                    battle.lifeDeathLineTurns = 2;
                    p.hp = 1;
                    addBattleLog(battle, `⚔️ 被动【生死一线】触发！强行锁血 1 点持续 2 回合（2 回合内未获胜将直接死亡）！`);
                }
            }
            // 【烧伤】受伤叠加 1 层【火】（不递归）
            if (rem > 0 && (battle.playerBurnDebuffTurns || 0) > 0 && attackerMonster) {
                battle.playerEnemyFireStacks = (battle.playerEnemyFireStacks || 0) + 1;
            }
            // 【战争】场上玩家受伤也为其回 10%
            if (rem > 0) {
                getAliveMonsters(battle).forEach(wm => {
                    if (wm.id === 'war_calamity' && wm.hp > 0) {
                        wm.hp = Math.min(wm.maxHp, wm.hp + Math.max(1, Math.round(rem * 0.10)));
                    }
                });
            }
            if (rem > 0) {
                if ((battle.stealthTurns || 0) > 0) {
                    breakPlayerStealth(battle, '受到伤害');
                }
                onPlayerSpendHp(battle, p, getCombatPlayerStats(battle), rem);
                triggerHurtShake();
            }
            if (wasPlayerAlive && p.hp <= 0 && (battle.eternalAnchorRevives || 0) > 0) {
                battle.eternalAnchorRevives -= 1;
                const _eaD = getCombatPlayerStats(battle);
                p.hp = _eaD.maxHp;
                battle.eternalAnchorInvincTurns = 1;
                if (hasPlayerClassPassive(p, 'eternal_anchor')) {
                    battle.eternalAnchorNextBonusActs = (battle.eternalAnchorNextBonusActs || 0) + 1;
                }
                addBattleLog(battle, `⚓ 被动【锚点】触发！满血复活（${p.hp}/${_eaD.maxHp}）并获得 1 回合无敌（剩余复活 ${battle.eternalAnchorRevives} 次）！`);
            }

            if (wasPlayerAlive && p.hp <= 0 && paladin && paladin.hp > 0) {
                battle.playerReviveTimer = 0;
                battle.playerActionsLeft = 0;
                battle.activeActorUid = paladin.uid;
                addBattleLog(battle, `💀 你已倒下，但【圣骑士 Lv.${paladin.level}】仍在场！触发【同生共死】：由圣骑士接管战斗，撑过 2 回合后你将满血复活！`);
            }

            return rem + shieldAbsorbed;
        }

        function getSelectableMonstersSafe(battle) {
            const alive = getAliveMonsters(battle);
            if (alive.length <= 1) return alive;
            // 防多保护怪互保死锁：若过滤后无可选目标，则放开全部存活怪物
            const unprotected = alive.filter(m => {
                if (m.id === 'world_consciousness' && alive.some(x => x.uid !== m.uid)) return false;
                if (m.id === 'skeleton_king' && alive.some(x => x.id === 'kings_guard')) return false;
                if ((m.id === 'wolf_king' || m.id === 'mutant_wolf_king' || m.id === 'bei_advisor') && alive.some(x => x.uid !== m.uid && ['lone_wolf', 'wolf_pack', 'werewolf_elite'].includes(x.id))) return false;
                if (m.id !== 'returning_demon_bear' && alive.some(x => x.id === 'returning_demon_bear')) return false;
                return true;
            });
            return unprotected.length > 0 ? unprotected : alive;
        }
        function getValidTargetMonster(battle) {
            const selectable = getSelectableMonstersSafe(battle);
            if (selectable.length === 0) return null;
            let chosen = battle.monsters[battle.selectedTargetIdx];
            if (!chosen || !selectable.includes(chosen)) {
                chosen = selectable[0];
                battle.selectedTargetIdx = battle.monsters.indexOf(chosen);
            }
            return chosen;
        }

        function playerDoBasicDefense() {
            const run = state.run;
            const battle = run.battle;
            if (!battle || battle.isEnemyTurnAnimating || getTotalFriendlyActionsLeft(battle) <= 0) return;

            autoSelectNextAvailableActor(battle);
            if (battle.activeActorUid !== 'player') {
                const sumUnit = getAliveSummons(battle).find(s => s.uid === battle.activeActorUid);
                if (!sumUnit || sumUnit.actionsLeft <= 0) return;
                playBattleSfx('def');
                sumUnit.defStance = true;
                sumUnit.actionsLeft = Math.max(0, sumUnit.actionsLeft - 1);
                addBattleLog(battle, `🛡️ 伙伴【${sumUnit.name}】进入防守姿态（本回合受击伤害减半）！`);
                consumeFriendlyAction();
                return;
            }

            if (battle.playerActionsLeft <= 0) return;
            if (battle.isTutorialFloor2 && battle.round === 1) {
                showToast('新手教学引导：第 1 回合狼处于【迷茫】未发现你，请先点击【🗡️ 普通攻击】！');
                return;
            }

            playBattleSfx('def');
            battle.playerDefStance = true;
            addBattleLog(battle, `🛡️ 你进入了【基础防御姿态】，本回合敌方行动时你的防御力 +100%！`);
            battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 1);
            if (battle.isTutorialFloor2 && battle.round === 2) {
                battle.playerActionsLeft = 0;
            }
            consumeFriendlyAction();
        }
        function getSummonSkillLevel(sumUnit) {
            if (sumUnit && typeof sumUnit.skillLv === 'number' && sumUnit.skillLv > 0) return sumUnit.skillLv;
            const p = state.run && state.run.player;
            const bonus = (p && hasPlayerClassPassive(p, 'summoner')) ? 4 : 0;
            return 1 + Math.floor(Math.max(0, (sumUnit?.level || 1) - 1) / 5) + bonus;
        }

        function getSummonSkillsList(sumUnit) {
            if (!sumUnit) return [];
            const lv = getSummonSkillLevel(sumUnit);
            if (sumUnit.type === 'fire_spirit') {
                return [
                    {
                        id: 'fire_pyroblast',
                        name: '炎爆术',
                        icon: '🔥',
                        cd: 0,
                        singleTarget: true,
                        desc: `无视防御对单体造成 精神强度×${(2.0 + (lv - 1) * 1.0).toFixed(1)} 火焰伤害（被动：火精灵所有伤害均叠1层火精灵【火】）`
                    },
                    {
                        id: 'fire_ignite',
                        name: '点燃',
                        icon: '💥',
                        cd: 1,
                        singleTarget: true,
                        desc: `不清除层数，立即同时触发目标身上的火精灵【火】与玩家【火】（冷却1回）`
                    }
                ];
            } else if (sumUnit.type === 'stone_spirit') {
                return [
                    {
                        id: 'stone_crush',
                        name: '泰山压顶',
                        icon: '🪨',
                        cd: 0,
                        singleTarget: true,
                        desc: `造成 防御×${(2.0 + (lv - 1) * 0.5).toFixed(1)} 重击伤害并沉默目标 ${1 + Math.floor(lv / 3)} 次（被动【石化】受伤-50%）`
                    },
                    {
                        id: 'stone_aegis',
                        name: '大地守护',
                        icon: '🛡️',
                        cd: 2,
                        singleTarget: false,
                        desc: `进入防守姿态并嘲讽敌方2回合，为玩家施加 石灵防御×${lv} 护盾（冷却2回）`
                    }
                ];
            } else if (sumUnit.type === 'paladin') {
                const palBlessCd = lv >= 10 ? 1 : 2;
                return [
                    {
                        id: 'paladin_smite',
                        name: '神圣盾击',
                        icon: '⚔️',
                        cd: 0,
                        singleTarget: true,
                        desc: `造成 (攻+防)×${(2.0 + (lv - 1) * 0.5).toFixed(1)} 伤害并进入防守姿态（每3级防守防御+0.5倍）`
                    },
                    {
                        id: 'paladin_blessing',
                        name: '圣光庇护',
                        icon: '✨',
                        cd: palBlessCd,
                        singleTarget: false,
                        desc: `对我方全体施加 防御×${lv} 护盾并清除所有Debuff（冷却${palBlessCd}回）`
                    }
                ];
            } else if (sumUnit.type === 'mass_sword') {
                return [{ id: 'auto_passive_tip', name: '自动·量产剑', icon: '⚔️', cd: 0, singleTarget: false, desc: '被动【自动】：每回合自动普攻并施加1层【金】，无需手动操作。' }];
            } else if (sumUnit.type === 'detonate_puppet') {
                return [{ id: 'auto_passive_tip', name: '自动·引爆傀儡', icon: '🤖', cd: 0, singleTarget: false, desc: '被动【自动】：每回合自动普攻并随机引爆目标可爆发Debuff（效果+100%）。' }];
            } else if (sumUnit.type === 'pursuer') {
                return [
                    {
                        id: 'pursuer_combo',
                        name: '连续普攻',
                        icon: '⚡',
                        cd: 2,
                        singleTarget: true,
                        desc: `对敌方造成 3 次 攻击×100% 伤害，每次攻击触发所有追击类伤害（冷却2回；被动【追击】）`
                    }
                ];
            } else if (sumUnit.type === 'werewolf') {
                return [
                    {
                        id: 'wolf_bite_sum',
                        name: '撕咬',
                        icon: '🐺',
                        cd: 0,
                        singleTarget: true,
                        desc: `造成 攻击×${(1.0 + (lv - 1) * 0.5).toFixed(1)} 伤害并施加 ${30 + (lv - 1) * 10}% 流血`
                    },
                    {
                        id: 'werewolf_frenzy_claw',
                        name: '狂狼连爪',
                        icon: '🩸',
                        cd: 2,
                        singleTarget: true,
                        desc: `造成 ${3 + (lv - 1)} 次 100% 攻击伤害，并提升自身 ${30 + Math.floor(lv / 5) * 10}% 吸血持续 ${2 + Math.floor(lv / 3)} 回合（冷却2回）`
                    }
                ];
            } else {
                // 友方群狼 (wolf_pack)
                return [
                    {
                        id: 'wolf_bite_sum',
                        name: '撕咬',
                        icon: '🐺',
                        cd: 0,
                        singleTarget: true,
                        desc: `造成 攻击×${(1.0 + (lv - 1) * 0.4).toFixed(1)} 伤害并施加流血`
                    },
                    {
                        id: 'wolf_pack_howl',
                        name: '狼群嚎叫',
                        icon: '📯',
                        cd: 2,
                        singleTarget: false,
                        desc: `激发兽性：己方所有狼族攻击力永久 +${15 * lv}%（最多叠3次，冷却2回）`
                    }
                ];
            }
        }

        function summonDoSkill(sumUid, skillId) {
            const run = state.run;
            const battle = run && run.battle;
            if (!battle || battle.isEnemyTurnAnimating) return;

            const sumUnit = getAliveSummons(battle).find(s => s.uid === sumUid);
            if (!sumUnit || sumUnit.actionsLeft <= 0) {
                showToast('该召唤物本回合已无剩余行动次数！');
                return;
            }
            if (!sumUnit.skillCooldowns) sumUnit.skillCooldowns = {};
            if ((sumUnit.skillCooldowns[skillId] || 0) > 0) {
                showToast(`该技能冷却中，还需等待 ${sumUnit.skillCooldowns[skillId]} 回合！`);
                return;
            }

            const skList = getSummonSkillsList(sumUnit);
            const sk = skList.find(x => x.id === skillId);
            if (!sk) return;

            const target = getValidTargetMonster(battle);
            if (sk.singleTarget) {
                if (!target || !canTargetMonster(battle, target)) return;
                if (typeof scrollMonsterIntoView === 'function') scrollMonsterIntoView(target.uid);
            }

            const p = run.player;
            const d = getCombatPlayerStats(battle);
            const lv = getSummonSkillLevel(sumUnit);
            const empMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);
            const wolfCount = getAliveSummons(battle).filter(s => s.type === 'wolf_pack' || s.type === 'werewolf').length;
            const baseSumAtk = sumUnit.type === 'wolf_pack' ? (sumUnit.atk + wolfCount * 10) : sumUnit.atk;
            const effAtk = Math.max(1, Math.round(baseSumAtk * empMult));
            const effDef = Math.max(0, Math.round((sumUnit.def || 0) * empMult));
            const uncapped = isDebuffCapRemoved(battle);

            const targetRect = target ? getElementCenterRect(`monster-card-${target.uid}`) : null;
            const playerRect = getPlayerHudRect();
            const aliveTargets = getAliveMonsters(battle);

            if (sk.id === 'fire_pyroblast') {
                const fsSpi = Math.max(1, Math.round((sumUnit.spi || sumUnit.atk || 100) * empMult));
                const mult = 2.0 + (lv - 1) * 1.0;
                const dmg = calcDamageWithDefense(fsSpi * mult, target.def, true, 1.0);
                inflictDirectDamageToMonster(battle, target, dmg);
                if (!(target.invincibleTurns > 0)) {
                    target.fireSpiritFireStacks = (target.fireSpiritFireStacks || 0) + 1;
                    target.fireSpiritFireSpi = Math.max(target.fireSpiritFireSpi || 0, fsSpi);
                    recordAngelBuffDebuff(battle, 1);
                }
                addBattleLog(battle, `🔥 伙伴【${sumUnit.name}】释放【炎爆术 Lv.${lv}】，对【${target.name}】造成 ${dmg} 点火焰伤害并叠加 1 层火精灵【火】（当前 ${target.fireSpiritFireStacks || 0} 层）！`);
                triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('arcane_beam');
                playSingleImpactVfx(targetRect, 'magic_explosion', `🔥 -${dmg}`);
                setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-heavy-anim', `<span class="bg-rose-950 text-amber-300 border-amber-400">🔥 炎爆 -${dmg}</span>`), 30);
            } else if (sk.id === 'fire_ignite') {
                const fsSpi = Math.max(1, Math.round((sumUnit.spi || sumUnit.atk || 100) * empMult));
                if (!(target.invincibleTurns > 0)) {
                    target.fireSpiritFireStacks = (target.fireSpiritFireStacks || 0) + 1;
                    target.fireSpiritFireSpi = Math.max(target.fireSpiritFireSpi || 0, fsSpi);
                    recordAngelBuffDebuff(battle, 1);
                }
                let totalIgniteDmg = 0;
                // 触发火精灵独立【火】（不清零层数）
                if ((target.fireSpiritFireStacks || 0) > 0) {
                    const fsDmg = Math.max(1, Math.round((target.fireSpiritFireSpi || fsSpi) * target.fireSpiritFireStacks));
                    inflictDirectDamageToMonster(battle, target, fsDmg);
                    totalIgniteDmg += fsDmg;
                }
                // 若同时挂有玩家【火】，同步触发玩家【火】（不清零层数）
                if (target.wx && target.wx.fire && target.wx.fire.stacks > 0) {
                    const pFireDmg = Math.max(1, Math.round(d.spi * target.wx.fire.stacks));
                    inflictDirectDamageToMonster(battle, target, pFireDmg);
                    totalIgniteDmg += pFireDmg;
                }
                addBattleLog(battle, `💥 伙伴【${sumUnit.name}】释放【点燃 Lv.${lv}】：不清除层数同步触发火精灵【火】(${target.fireSpiritFireStacks || 0}层)${(target.wx && target.wx.fire) ? `+玩家【火】(${target.wx.fire.stacks}层)` : ''}，共造成 ${totalIgniteDmg} 点伤害！`);
                triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('magic_explosion');
                playSingleImpactVfx(targetRect, 'magic_explosion', `🔥-${totalIgniteDmg}`);
            } else if (sk.id === 'stone_crush') {
                const mult = 2.0 + (lv - 1) * 0.5;
                const dmg = calcDamageWithDefense(effDef * mult, target.def, false, 1.0);
                inflictDirectDamageToMonster(battle, target, dmg);
                const silCnt = 1 + Math.floor(lv / 3);
                if (!(target.invincibleTurns > 0)) {
                    target.silencedActions = Math.max(target.silencedActions || 0, silCnt);
                }
                addBattleLog(battle, `🪨 伙伴【${sumUnit.name}】释放【泰山压顶 Lv.${lv}】，对【${target.name}】造成 ${dmg} 点重击伤害并沉默 ${silCnt} 次行动！`);
                triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('punch_heavy');
                playSingleImpactVfx(targetRect, 'fist_smash', `🪨 -${dmg}`);
                setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-heavy-anim', `<span class="bg-amber-950 text-amber-300 border-amber-400">🪨 压顶 -${dmg}</span>`), 30);
            } else if (sk.id === 'stone_aegis') {
                const mult = lv;
                const shVal = Math.max(10, Math.round(effDef * mult));
                sumUnit.defStance = true;
                sumUnit.tauntTurns = 2;
                const nextShield = (battle.playerShield || 0) + shVal;
                battle.playerShield = typeof clampSafeCombatVal === 'function' ? clampSafeCombatVal(nextShield) : nextShield;
                addBattleLog(battle, `🛡️ 伙伴【${sumUnit.name}】释放【大地守护 Lv.${lv}】：进入防守姿态并嘲讽敌方 2 回合，为你施加了 ${shVal} 点岩盾护盾！`);
                playSignatureSfx('taunt_roar');
                triggerPlayerBuffVisual();
                playSingleImpactVfx(playerRect, 'shield', `🛡️ +${shVal}`);
            } else if (sk.id === 'paladin_smite') {
                const mult = 2.0 + (lv - 1) * 0.5;
                const raw = (effAtk + effDef) * mult;
                const dmg = calcDamageWithDefense(raw, target.def, false, 1.0);
                sumUnit.defStance = true;
                sumUnit.paladinDefMult = 1.0 + Math.floor(lv / 3) * 0.5;
                inflictDirectDamageToMonster(battle, target, dmg);
                addBattleLog(battle, `⚔️ 伙伴【${sumUnit.name}】释放【神圣盾击 Lv.${lv}】，对【${target.name}】造成 ${dmg} 点伤害并举盾防守！`);
                triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('punch_heavy');
                playSingleImpactVfx(targetRect, 'heavy_slash', `⚔️ -${dmg}`);
                setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-heavy-anim', `<span class="bg-amber-950 text-amber-200 border-amber-400">⚔️ 盾击 -${dmg}</span>`), 30);
            } else if (sk.id === 'paladin_blessing') {
                const shVal = Math.max(10, Math.round(effDef * lv));
                battle.playerShield = (battle.playerShield || 0) + shVal;
                battle.playerBleedStacks = 0; battle.playerBleedDmg = 0;
                battle.playerPoisonStacks = 0; battle.playerPoisonTurns = 0;
                battle.playerMiasmaStacks = 0; battle.playerMiasmaDmg = 0;
                battle.playerPlagueStacks = 0; battle.playerFamineStacks = 0;
                battle.playerBloodPoisonTurns = 0; battle.playerGuidedStacks = 0;
                battle.playerHighTempStacks = 0; battle.playerHypoStacks = 0;
                battle.playerImbalanceStacks = 0; battle.playerBurnDebuffTurns = 0;
                battle.playerUndercurrentTurns = 0; battle.enemyManaMarkStacks = 0;
                battle.enemyManaFlushStacks = 0; battle.forcedTurnBasedTurns = 0;
                battle.playerSpdDebuffPct = 0; battle.kingWeakenPct = 0;
                battle.playerGayDebuff = null; battle.playerDimPenalty = {};
                addBattleLog(battle, `✨ 伙伴【${sumUnit.name}】释放【圣光庇护 Lv.${lv}】：为我方全体施加 ${shVal} 点圣光护盾并清除全部负面 Debuff！`);
                playSignatureSfx('heal_chime');
                triggerPlayerBuffVisual();
                playSingleImpactVfx(playerRect, 'shield', `✨ +${shVal}`);
            } else if (sk.id === 'pursuer_combo') {
                let totalDmg = 0;
                for (let i = 0; i < 3; i++) {
                    if (target.hp <= 0) break;
                    const seg = calcDamageWithDefense(effAtk, target.def, false, 1.0);
                    inflictDirectDamageToMonster(battle, target, seg);
                    totalDmg += seg;
                    if (typeof triggerFollowUpPursuits === 'function') triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                }
                addBattleLog(battle, `⚡ 伙伴【${sumUnit.name}】释放【连续普攻 Lv.${lv}】连击 3 次，共造成 ${totalDmg} 点伤害！`);
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('slash_single');
                playSingleImpactVfx(targetRect, 'slash', `⚡ -${totalDmg}`);
            } else if (sk.id === 'wolf_bite_sum') {
                const mult = 1.0 + (lv - 1) * (sumUnit.type === 'werewolf' ? 0.5 : 0.4);
                const bleedPct = 0.30 + (lv - 1) * 0.10;
                const dmg = calcDamageWithDefense(effAtk * mult, target.def, false, 1.0);
                inflictDirectDamageToMonster(battle, target, dmg);
                if (dmg > 0 && !(target.invincibleTurns > 0)) {
                    const maxB = uncapped ? 9999 : 3;
                    target.bleedStacks = Math.min(maxB, (target.bleedStacks || 0) + 1);
                    target.bleedDmg = Math.max(1, Math.round(dmg * bleedPct));
                }
                addBattleLog(battle, `🐺 伙伴【${sumUnit.name}】释放【撕咬 Lv.${lv}】，对【${target.name}】造成 ${dmg} 点伤害并叠加流血！`);
                triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                playSignatureSfx('bite_chomp');
                playSingleImpactVfx(targetRect, 'bite', `🐺 -${dmg}`);
                setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-hit-anim', `<span class="bg-rose-950 text-rose-300 border-rose-400">🐺 撕咬 -${dmg}</span>`), 30);
            } else if (sk.id === 'werewolf_frenzy_claw') {
                const hits = 3 + (lv - 1);
                const lsTurns = 2 + Math.floor(lv / 3);
                const lsPct = 30 + Math.floor(lv / 5) * 10;
                sumUnit.lifestealTurns = lsTurns;
                sumUnit.lifestealPct = Math.max(sumUnit.lifestealPct || 0, lsPct);
                let totalDmg = 0;
                const gap = state.battleSpeed === 99 ? 12 : (state.battleSpeed === 4 ? 28 : (state.battleSpeed === 2 ? 55 : 100));
                for (let i = 0; i < hits; i++) {
                    if (target.hp <= 0) break;
                    const seg = calcDamageWithDefense(effAtk, target.def, false, 1.0);
                    inflictDirectDamageToMonster(battle, target, seg);
                    totalDmg += seg;
                    triggerFollowUpPursuits(battle, target, p, { fromSummon: true });
                    setTimeout(() => {
                        playSignatureSfx('shadow_slice');
                        playSingleImpactVfx(targetRect, 'slash', `🩸 -${seg}`);
                    }, i * gap);
                }
                const heal = Math.round(totalDmg * (sumUnit.lifestealPct / 100));
                if (heal > 0) sumUnit.hp = Math.min(sumUnit.maxHp, sumUnit.hp + heal);
                addBattleLog(battle, `🩸 伙伴【${sumUnit.name}】释放【狂狼连爪 Lv.${lv}】连抓 ${hits} 次（吸血+${lsPct}%持续${lsTurns}回），共造成 ${totalDmg} 点伤害并回复 ${heal} 生命！`);
                checkBearCounterAttack(battle, target);
                checkMonsterDeathOrPhase(battle, target);
                setTimeout(() => triggerMonsterCardVisual(target.uid, 'monster-multihit-anim', `<span class="bg-rose-950 text-amber-300 border-rose-400">🩸 ${hits}连爪 -${totalDmg}</span>`), 30);
            } else if (sk.id === 'wolf_pack_howl') {
                const wolves = getAliveSummons(battle).filter(s => s.type === 'wolf_pack' || s.type === 'werewolf');
                const pct = 0.15 * lv;
                wolves.forEach(w => {
                    if ((w.howlStacks || 0) < 3) {
                        w.howlStacks = (w.howlStacks || 0) + 1;
                        w.atk = Math.max(1, Math.round(w.atk * (1 + pct)));
                    }
                });
                addBattleLog(battle, `📯 伙伴【${sumUnit.name}】释放【狼群嚎叫 Lv.${lv}】：场上所有友方狼族攻击力提升 +${Math.round(pct * 100)}%！`);
                playSignatureSfx('taunt_roar');
                triggerPlayerBuffVisual();
                playSingleImpactVfx(playerRect, 'buff', `📯 狼群攻+${Math.round(pct * 100)}%`);
            }

            if (sk.cd > 0) {
                sumUnit.skillCooldowns[sk.id] = sk.cd;
            }
            sumUnit.actionsLeft = Math.max(0, sumUnit.actionsLeft - 1);
            consumeFriendlyAction();
        }

        function playerBattleDrinkPotion(type) {
            const run = state.run;
            const battle = run.battle;
            if (!battle || battle.isEnemyTurnAnimating || battle.playerActionsLeft <= 0) {
                showToast('角色本体当前没有剩余行动次数，无法在战斗中喝药');
                return;
            }
            const p = run.player;
            const d = getCombatPlayerStats(battle);

            if (type === 'red') {
                if (p.bag.redPotion <= 0) return showToast('没有红药了');
                p.bag.redPotion -= 1;
                const val = Math.round(d.maxHp * 0.2);
                p.hp = Math.min(d.maxHp, p.hp + val);
                if (hasPlayerClassPassive(p, 'eternal_anchor')) {
                    battle.eternalAnchorNextBonusActs = (battle.eternalAnchorNextBonusActs || 0) + 1;
                }
                addBattleLog(battle, `🧪 你消耗 1 次行动喝下【红药】，回复了 ${val} 点生命值（20%）！`);
            } else if (type === 'blue') {
                if (isPrecisionPlayer(p)) return showToast('精准系职业无法通过蓝药回复精准（需通过造成伤害获取）！');
                if (p.bag.bluePotion <= 0) return showToast('没有蓝药了');
                p.bag.bluePotion -= 1;
                const val = Math.round(d.maxMp * 0.2);
                p.mp = Math.min(d.maxMp, p.mp + val);
                addBattleLog(battle, `🧪 你消耗 1 次行动喝下【蓝药】，回复了 ${val} 点${p.energyName || '精力'}值（20%）！`);
            } else if (type === 'highRed') {
                if ((p.bag.highRedPotion || 0) <= 0) return showToast('没有高级红药了');
                p.bag.highRedPotion -= 1;
                p.hp = d.maxHp;
                if (hasPlayerClassPassive(p, 'eternal_anchor')) {
                    battle.eternalAnchorNextBonusActs = (battle.eternalAnchorNextBonusActs || 0) + 1;
                }
                addBattleLog(battle, `🍷 你消耗 1 次行动喝下【高级红药】，生命值已 100% 回满（${d.maxHp}）！`);
            } else if (type === 'highBlue') {
                if (isPrecisionPlayer(p)) return showToast('精准系职业无法通过高级蓝药回复精准！');
                if ((p.bag.highBluePotion || 0) <= 0) return showToast('没有高级蓝药了');
                p.bag.highBluePotion -= 1;
                p.mp = d.maxMp;
                addBattleLog(battle, `🍷 你消耗 1 次行动喝下【高级蓝药】，${p.energyName || '精力'}已 100% 回满（${d.maxMp}）！`);
            }

            playBattleSfx('buff_heal');
            triggerPlayerBuffVisual();
            battle.playerActionsLeft = Math.max(0, battle.playerActionsLeft - 1);
            consumeFriendlyAction();
        }

        function triggerEnemyLawAndGayOnPlayerAction(battle) {
            if (!battle || !state.run || state.run.phase === 'defeated') return;
            const p = state.run.player;
            const d = getCombatPlayerStats(battle);

            getAliveMonsters(battle).forEach(m => {
                if (m.id === 'law_manipulator' && p.hp > 0) {
                    const lawDmg = Math.max(1, m.spi - d.spi);
                    applyIncomingDamageToPlayer(battle, lawDmg, null);
                    addBattleLog(battle, `⚖️ 【${m.name}】触发被动【规律】，因你行动对你造成 ${lawDmg} 点精神差伤害！`);
                }
            });

            if (battle.playerGayDebuff && p.hp > 0) {
                const gd = battle.playerGayDebuff;
                if ((battle.gayTriggeredThisRound || 0) < gd.maxTriggers) {
                    battle.gayTriggeredThisRound = (battle.gayTriggeredThisRound || 0) + 1;
                    const gayDmg = Math.max(1, Math.round(Math.max(1, gd.casterSpi - d.spi) * gd.mult));
                    applyIncomingDamageToPlayer(battle, gayDmg, null);
                    addBattleLog(battle, `🌈 Debuff【动的是gay】触发（本回 ${battle.gayTriggeredThisRound}/${gd.maxTriggers} 次），对你造成 ${gayDmg} 点伤害！`);
                }
            }

            if ((battle.playerGuidedStacks || 0) > 0 && (battle.playerGuidedAtk || 0) > 0 && p.hp > 0) {
                const effDef = getEffectivePlayerDef(battle, d.def);
                let totG = 0;
                for (let gi = 0; gi < battle.playerGuidedStacks; gi++) {
                    totG += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(battle.playerGuidedAtk, effDef, false, 1.0), null);
                }
                addBattleLog(battle, `🌀 Debuff【引导(${battle.playerGuidedStacks}层)】因你行动触发，对你造成 ${totG} 点伤害！`);
            }

            if (battle.roundAttackCount > 0 && p.hp > 0) {
                const fools = getAliveMonsters(battle).filter(m => m.id === 'fool_elite');
                if (fools.length > 0 && battle._lastGuidedAtkCount !== battle.roundAttackCount) {
                    battle._lastGuidedAtkCount = battle.roundAttackCount;
                    const effDef = getEffectivePlayerDef(battle, d.def);
                    let fTot = 0;
                    fools.forEach(fl => {
                        fTot += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(fl.atk, effDef, false, 1.0), fl);
                    });
                    addBattleLog(battle, `🤡 【愚者】被动【被引导】反击，对你造成 ${fTot} 点伤害！`);
                }
            }
        }

        function consumeFriendlyAction() {
            const run = state.run;
            const battle = run.battle;
            if (!battle || !state.run || state.run.phase === 'defeated') return;
            const pAct = run.player;
            const dAct = getCombatPlayerStats(battle);
            const curT = getValidTargetMonster(battle);
            battle._justBrokeStealth = false;

            // 1. 剑客专属【领域】：每次行动对敌方全体造成 蓝量上限×1 伤害
            if (isSkillExclusiveActive(pAct, 'domain_passive', 'swordsman') && pAct.learnedSkills.some(s => s.id === 'domain_passive')) {
                const swDomDmg = Math.max(1, Math.round(dAct.maxMp * 1.0 * getPublicSkillProfInfo('domain_passive').mult));
                getAliveMonsters(battle).forEach(m => {
                    inflictDirectDamageToMonster(battle, m, swDomDmg);
                    checkMonsterDeathOrPhase(battle, m);
                });
                addPublicSkillProficiency('domain_passive', 1);
                addBattleLog(battle, `⚔️ 剑客【领域】触发：对敌方全体造成 ${swDomDmg} 点伤害！`);
            }
            // 2. 剑客专属【鬼气蔓延】：每次行动触发一次蔓延伤害
            if (isSkillExclusiveActive(pAct, 'ghost_miasma', 'swordsman') && pAct.learnedSkills.some(s => s.id === 'ghost_miasma')) {
                getAliveMonsters(battle).forEach(m => {
                    if (m.miasmaStacks > 0 && m.miasmaDmg > 0) {
                        const mDmg = Math.max(1, Math.round(m.miasmaDmg * m.miasmaStacks));
                        inflictDirectDamageToMonster(battle, m, mDmg);
                        addBattleLog(battle, `🌊 剑客【剑气蔓延】行动触发：对【${m.name}】造成 ${mDmg} 点真伤！`);
                        checkMonsterDeathOrPhase(battle, m);
                    }
                });
            }
            // 3. 剑客专属【凝聚】：本回合每次行动回复 5% 蓝量
            if (battle.condenseTurns > 0 && isSkillExclusiveActive(pAct, 'condense', 'swordsman')) {
                const rec = Math.max(1, Math.round(dAct.maxMp * 0.05));
                pAct.mp = Math.min(dAct.maxMp, pAct.mp + rec);
            }
            // 4. 通用【速动】（非刺客/非射手）：每次行动对敌方造成 速度×Lv + 力量×(0.5×Lv) 伤害
            if (battle.swiftMotionTurns > 0 && curT && curT.hp > 0 && !isSkillExclusiveActive(pAct, 'swift_motion', 'assassin') && !isSkillExclusiveActive(pAct, 'swift_motion', 'archer')) {
                const sLv = battle.swiftMotionLv || 1;
                const sRaw = Math.round((dAct.spd * sLv + (pAct.str || 0) * 0.5 * sLv) * getPublicSkillProfInfo('swift_motion').mult);
                const sDmg = calcDamageWithDefense(sRaw, curT.def, false, 1.0);
                if (sDmg > 0) {
                    inflictDirectDamageToMonster(battle, curT, sDmg);
                    addBattleLog(battle, `💨 【速动 Lv.${sLv}】行动触发：对【${curT.name}】造成 ${sDmg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, curT);
                }
            }
            // 5. 牧师专属【规律】：只对我方生效，行动后为我方回复 精神×Lv 生命
            const lawSk = pAct.learnedSkills.find(s => s.id === 'law_passive');
            if (lawSk && isSkillExclusiveActive(pAct, 'law_passive', 'priest')) {
                const lHeal = Math.max(1, Math.round(dAct.spi * lawSk.level * getPublicSkillProfInfo('law_passive').mult));
                pAct.hp = Math.min(dAct.maxHp, pAct.hp + lHeal);
                getAliveSummons(battle).forEach(s => { s.hp = Math.min(s.maxHp, s.hp + lHeal); });
                addPublicSkillProficiency('law_passive', 1);
                addBattleLog(battle, `⚖️ 牧师【规律 Lv.${lawSk.level}】生效：为我方全体回复 ${lHeal} 点生命！`);
            }

            triggerEnemyLawAndGayOnPlayerAction(battle);
            if (run.phase === 'defeated' || isPlayerTrulyDefeated(battle)) {
                if (run.phase !== 'defeated') handlePlayerDefeated();
                return;
            }

            if (checkAllMonstersCleared(battle)) return;
            if (battle._flushingInfoDelay) return;

            autoSelectNextAvailableActor(battle);

            if (getTotalFriendlyActionsLeft(battle) <= 0) {
                // 留出真实受击与扣血残影的结算缓冲延迟，避免 0ms 瞬切敌方回合盖掉我方打击感
                battle.isEnemyTurnAnimating = true;
                renderRunView();
                const sp = state && state.battleSpeed;
                const turnHandoverDelay = sp === 99 ? 18 : (sp === 4 ? 95 : (sp === 2 ? 190 : 340));
                setTimeout(() => {
                    if (!state.run || state.run.battle !== battle || state.run.phase === 'defeated') return;
                    battle.isEnemyTurnAnimating = false;
                    if (!battle.enemyActedThisRound) {
                        executeMonstersTurn(false);
                    } else {
                        advanceBattleRound();
                    }
                }, turnHandoverDelay);
            } else {
                renderRunView();
            }
        }
        function checkMonsterDeathOrPhase(battle, m, killedByPlagueDot = false) {
            if (!state.run || !state.run.player) return;
            const p = state.run.player;

            if (battle && battle.isInfoCocoonFirstMeet && m.id === 'info_cocoon_calamity' && m.hp <= 0) {
                m.hp = 1;
                return;
            }
            if (m.hp <= 0 && !m.escaped && m.id === 'info_cocoon_calamity' && battle && battle.infoCocoonActive) {
                if (!getAliveMonsters(battle).some(x => x.id === 'info_cocoon_calamity')) {
                    battle.infoCocoonActive = false;
                    addBattleLog(battle, `🌫️ 【信息茧房】已崩解，视野遮蔽与【信息差】延迟解除！`);
                }
            }

            if (m.hasGhostBody && m.hp <= 0 && m.mp > 0) {
                m.hp = 1;
                return;
            }

            if (m.hp <= 0 && !m.escaped) {
                // 【吸血鬼/血族】被动【真·吸血】：若第二血条 > 0，2回合后复活
                if ((m.id === 'vampire_boss' || m.id === 'blood_clan_hero') && (m.secondHpBar || 0) > 0 && !m.isVampireWaitingRevive) {
                    m.isVampireWaitingRevive = true;
                    m.vampireReviveTimer = 2;
                    addBattleLog(battle, `🦇 【${m.name}】虽被击败，但第二血条尚存 ${Math.round(m.secondHpBar)} 点，2 回合后将复活！`);
                }
                // 【温度失衡】被动【热寂】：场上没有【失衡】Debuff 则满血满蓝无限复活
                if (m.id === 'temp_imbalance_disaster') {
                    const hasImb = (battle.playerImbalanceStacks || 0) > 0 || getAliveMonsters(battle).some(x => (x.imbalanceStacks || 0) > 0);
                    if (!hasImb) {
                        m.hp = m.maxHp;
                        m.mp = m.maxMp;
                        addBattleLog(battle, `🔥 天灾【温度失衡】触发被动【热寂】：场上无【失衡】Debuff，满血满蓝复活！`);
                        return;
                    }
                }
                // 【板块运动】被动【地壳重塑】：死后复活 2 次并随机切换形态（可能变成相同形态）
                if (m.id === 'plate_tectonics_disaster' && (m.plateRevivesLeft || 0) > 0) {
                    m.plateRevivesLeft -= 1;
                    const forms = ['quake', 'volcano', 'tsunami'];
                    const formNames = { quake: '地震', volcano: '火山爆发', tsunami: '海啸' };
                    m.plateForm = forms[Math.floor(Math.random() * 3)];
                    m.name = `板块运动·${formNames[m.plateForm]}（天灾）`;
                    m.hp = m.maxHp;
                    m.mp = m.maxMp;
                    addBattleLog(battle, `🌍 天灾【板块运动】触发【地壳重塑】：满状态复活并切换为【${formNames[m.plateForm]}】形态（剩余复活 ${m.plateRevivesLeft} 次）！`);
                    return;
                }
                // 【双面杀神】通用击杀结算：【噬影】击杀 +1 层【影子操控】 & 【杀神】击杀返还双倍消耗层数
                if (!m._dualSlayerKillCounted) {
                    m._dualSlayerKillCounted = true;
                    if ((battle.shadowDevourTurns || 0) > 0) {
                        battle.shadowStealthStacks = (battle.shadowStealthStacks || 0) + 1;
                        addBattleLog(battle, `🌑 【噬影】击杀触发：额外获得 1 层【影子操控】（当前 ${battle.shadowStealthStacks} 层）！`);
                    }
                    if ((battle._dualSlayerConsumedStacks || 0) > 0) {
                        const addDouble = battle._dualSlayerConsumedStacks * 2;
                        battle.shadowStealthStacks = (battle.shadowStealthStacks || 0) + addDouble;
                        battle._dualSlayerConsumedStacks = 0;
                        addBattleLog(battle, `🩸 被动【杀神】击杀返还：获得双倍 +${addDouble} 层【影子操控】（当前 ${battle.shadowStealthStacks} 层）！`);
                    }
                }
                // 【战争】被动【战争】：场上有人死亡回复其生命上限 10%
                getAliveMonsters(battle).forEach(wm => {
                    if (wm.id === 'war_calamity' && wm.hp > 0 && wm.uid !== m.uid) {
                        const deathHeal = Math.max(1, Math.round((m.maxHp || 100) * 0.10));
                        wm.hp = Math.min(wm.maxHp, wm.hp + deathHeal);
                    }
                });
                // 【战奴】死后【同归于尽】
                if (m.id === 'war_slave_elite' && !battle._inWarCascade && p.hp > 0) {
                    const boomD = Math.max(1, (m.def || 20) * 2);
                    applyIncomingDamageToPlayer(battle, boomD, m, false);
                    addBattleLog(battle, `💥 【战奴】触发【同归于尽】，对你造成 ${boomD} 点伤害！`);
                }
                if (m.id === 'gravity_chaos_disaster') {
                    const formIdMap = { meteorite: 'meteorite_elite', satellite: 'satellite_boss', planet: 'planet_boss', star: 'gravity_star_hero' };
                    const sameId = formIdMap[m.gravityForm || 'meteorite'];
                    const sameUnit = getAliveMonsters(battle).find(x => x.id === sameId && x.uid !== m.uid);
                    if (sameUnit) {
                        sameUnit._evolvedAway = true;
                        sameUnit.hp = 0;
                        m.hp = m.maxHp;
                        addBattleLog(battle, `🌌 【引力缭乱】触发【同态坍缩】：献祭场上【${sameUnit.name}】满血复活！`);
                        return;
                    }
                    if (m.gravityForm === 'meteorite' && !getAliveMonsters(battle).some(x => x.id === 'meteorite_elite') && (m.massStacks || 0) > 0) {
                        const spent = m.massStacks;
                        m.massStacks = 0;
                        m.hp = m.maxHp;
                        addBattleLog(battle, `☄️ 【引力缭乱·陨石】消耗全部 ${spent} 层质量复活！`);
                        return;
                    }
                    if ((m.massStacks || 0) > 0) {
                        const loss = Math.min(m.massStacks, Math.max(1, Math.ceil(m.massStacks * 0.25)));
                        m.massStacks -= loss;
                        syncGravityChaosForm(battle, m, true);
                        m.hp = Math.max(1, Math.round(m.maxHp * 0.30));
                        addBattleLog(battle, `🌌 【引力缭乱】触发【质量永恒】：质量未归零（剩余 ${m.massStacks} 层），强行维持存在！`);
                        return;
                    }
                }
                if (!m._evolvedAway && m.id === 'planet_boss' && (m.massStacks || 0) >= 15) {
                    m.massStacks -= 15;
                    m.hp = m.maxHp;
                    addBattleLog(battle, `🪐 【行星】消耗 15 层质量满血复活（剩余质量 ${m.massStacks} 层）！`);
                    return;
                }
                if (!m._evolvedAway && m.id === 'gravity_star_hero' && (m.massStacks || 0) >= 50) {
                    m.massStacks -= 50;
                    m.hp = m.maxHp;
                    addBattleLog(battle, `⭐ 【恒星】消耗 50 层质量满血复活（剩余质量 ${m.massStacks} 层）！`);
                    return;
                }
                if (m.id === 'info_cocoon_calamity') {
                    battle.monsters.forEach(sub => {
                        if (sub.uid !== m.uid && sub.id === 'virtual_person' && sub.hp > 0) {
                            sub.hp = 0;
                            sub.virtualReviveTimer = 0;
                        }
                    });
                }
                if (m.id === 'star_hero') {
                    if ((battle.playerHighTempStacks || 0) > 0 && p.hp > 0) {
                        const _dStar = getCombatPlayerStats(battle);
                        const _effDefStar = Math.max(0, _dStar.def - (battle.playerDefPenalty || 0));
                        const rawHt = Math.max(1, Math.round((battle.playerHighTempSpi || m.spi || 100) * 0.10 * battle.playerHighTempStacks));
                        const htDmg = calcDamageWithDefense(rawHt, _effDefStar, false, 1.0);
                        if (htDmg > 0) applyIncomingDamageToPlayer(battle, htDmg, null);
                        addBattleLog(battle, `☀️ 【太阳】触发【凋零】：引动你身上的 ${battle.playerHighTempStacks} 层【高温】，造成 ${htDmg} 点伤害！`);
                    }
                    const remStars = getAliveMonsters(battle).filter(x => x.id === 'star_hero' && x.uid !== m.uid);
                    if (remStars.length === 0 && !battle.starAllDeadTriggered) {
                        battle.starAllDeadTriggered = true;
                        if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                            battle.playerHighTempStacks = 0;
                            addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【十日凌天】施加的【失温】！`);
                        } else {
                            battle.playerHypoStacks = (battle.playerHypoStacks || 0) + 10 + (battle.playerHighTempStacks || 0);
                            battle.playerHighTempStacks = 0;
                            addBattleLog(battle, `❄️ 【十日凌天】10 颗太阳全部陨落！施加 10 层【失温】并将所有【高温】转为【失温】（当前 ${battle.playerHypoStacks} 层）！`);
                        }
                    }
                }
                // 【时空行者】被动【逆转时空】：死后满血满蓝复活 1 次
                if (m.id === 'time_walker' && (m.timeRevives || 0) > 0) {
                    m.timeRevives -= 1;
                    m.hp = m.maxHp;
                    m.mp = m.maxMp;
                    m.poisonStacks = 0; m.miasmaStacks = 0; m.erosionStacks = 0;
                    m.heavyWoundTurns = 0; m.silencedActions = 0; m.plagueStacks = 0;
                    addBattleLog(battle, `⏳ 【${m.name}】触发被动【逆转时空】：满血满蓝复活并净化所有负面状态！`);
                    return;
                }
                // 【盲从】被击杀：所有人祸一样，死后下位怪物立即死亡并直接获胜
                if (m.id === 'blind_follow_calamity') {
                    battle.monsters.forEach(sub => {
                        if (sub.uid !== m.uid && sub.hp > 0) {
                            sub.hp = 0;
                            sub.isCorpse = true;
                        }
                    });
                    addBattleLog(battle, `💥 人祸【盲从】被击杀！其所有下位追随者一并溃灭死亡！`);
                }
                // 【瘟疫】被瘟疫毒死：随机【瘟疫眷属】变成【瘟疫】；若被玩家击杀：所有下位怪物立即死亡
                if (m.id === 'plague_calamity') {
                    if (killedByPlagueDot === true) {
                        const kin = getAliveMonsters(battle).find(x => x.id === 'plague_kin');
                        if (kin) {
                            const newPlague = createMonsterInstance('plague_calamity', m.level, 1.0, true);
                            Object.assign(kin, newPlague, { uid: kin.uid, plagueStacks: kin.plagueStacks || 0 });
                            addBattleLog(battle, `☣️ 【瘟疫】被瘟疫毒死！场上【瘟疫眷属】瞬间蜕变为新的【瘟疫】！`);
                            return;
                        }
                    } else {
                        battle.monsters.forEach(sub => {
                            if (sub.uid !== m.uid && ['plague_kin', 'crowd_elite', 'virus', 'virus_puppet'].includes(sub.id) && sub.hp > 0) {
                                sub.hp = 0;
                                sub.isCorpse = true;
                            }
                        });
                        addBattleLog(battle, `💥 人祸【瘟疫】被击杀！其所有下位瘟疫怪物一并溃灭死亡！`);
                    }
                }
                // 【世界意识】被动【救世】：死后复活，降低 1 级，召唤同级首领，最多复活 2 次
                if (m.id === 'world_consciousness' && (m.worldRevives || 0) < 2) {
                    m.worldRevives = (m.worldRevives || 0) + 1;
                    m.level = Math.max(1, m.level - 1);
                    const newRef = createMonsterInstance('world_consciousness', m.level, m.extraScale || 1.0, true);
                    m.maxHp = newRef.maxHp;
                    m.hp = newRef.maxHp;
                    m.maxMp = newRef.maxMp;
                    m.mp = newRef.maxMp;
                    m.spi = newRef.spi;
                    m.baseAtk = newRef.baseAtk;
                    const summonBossPool = ['law_manipulator', 'soul_fallen', 'skeleton_archmage', 'returning_demon_bear', 'mutant_wolf_king', 'bandit_chief', 'ten_thousand_poison_toad'];
                    const pickBossId = summonBossPool[Math.floor(Math.random() * summonBossPool.length)];
                    const summonedBoss = createMonsterInstance(pickBossId, m.level, 1.0, true);
                    battle.monsters.push(summonedBoss);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🌌 【世界意识】触发被动【救世】（第 ${m.worldRevives}/2 次复活）！等级降至 Lv.${m.level} 满血复活，并召唤了同级首领【${summonedBoss.name} Lv.${m.level}】！`);
                    return;
                }

                // 1. 被动【二阶段】（新手末路 / 骨皇 / 未来挑战）
                if ((m.id === 'rookie_doom' || m.id === 'bone_emperor' || m.id === 'future_challenge') && !m.revivedPhase2) {
                    m.revivedPhase2 = true;
                    m.level += 1;
                    const remLv = Math.max(1, m.level - 5);
                    const phaseRef = createMonsterInstance(m.id, remLv, m.extraScale || 1.0, true);
                    m.maxHp = phaseRef.maxHp;
                    m.hp = phaseRef.maxHp;
                    if (m.id === 'rookie_doom') m.baseAtk += 12;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `✨ 【${m.name}】触发被动【二阶段】复活！等级升至 Lv.${m.level}，复活生命值为 Lv.${remLv} 的满生命（${m.hp} 点）！`);
                    return;
                }

                // 2. 未来挑战被动【三阶段】：二阶段后再复活，全属性 +100%，生命为 当前等级-15 的满生命
                if (m.id === 'future_challenge' && m.revivedPhase2 && !m.revivedPhase3) {
                    m.revivedPhase3 = true;
                    m.phase3Mult = true;
                    const remLv = Math.max(1, m.level - 15);
                    const phaseRef = createMonsterInstance('future_challenge', remLv, m.extraScale || 1.0, true);
                    m.maxHp = phaseRef.maxHp * 2;
                    m.hp = m.maxHp;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🔥 【${m.name}】触发被动【三阶段】极限复活！全属性 +100%，复活生命为 Lv.${remLv} 满生命（${m.hp} 点）！`);
                    return;
                }

                // 3. 灵魂沦陷者 / 堕落灵魂 被动【夺舍】：牺牲场上存活下位怪物复活，等级降至该下位等级（最多2次）
                if ((m.id === 'soul_fallen' || (m.id === 'fallen_soul' && !m.isFallenClone)) && (m.possessRevives || 0) < 2) {
                    const lowerTargets = getAliveMonsters(battle).filter(o => o.uid !== m.uid && o.tier !== '英雄' && (m.id === 'fallen_soul' || (o.tier !== '首领' && o.tier !== '终极首领')));
                    if (lowerTargets.length > 0) {
                        const sac = lowerTargets[0];
                        sac.hp = 0;
                        sac.mp = 0;
                        m.possessRevives = (m.possessRevives || 0) + 1;
                        m.level = sac.level;
                        const newRef = createMonsterInstance(m.id, m.level, m.extraScale || 1.0, true);
                        m.maxHp = newRef.maxHp;
                        m.hp = newRef.maxHp;
                        m.maxMp = newRef.maxMp;
                        m.mp = newRef.maxMp;
                        m.baseAtk = newRef.baseAtk;
                        m.baseSpd = newRef.baseSpd;
                        m.spi = newRef.spi;
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `👻 【${m.name}】触发被动【夺舍】（第 ${m.possessRevives}/2 次）：牺牲【${sac.name} Lv.${sac.level}】重生，等级降至 Lv.${m.level}！`);
                        return;
                    }
                }

                // 4. 堕落灵魂【堕落】分体检测：两个 60% 分体全部死亡后，召唤 100% 完全体！
                if (m.id === 'fallen_soul' && m.isFallenClone && !battle.fallenSoulFullSpawned) {
                    const remClones = getAliveMonsters(battle).filter(o => o.isFallenClone && o.uid !== m.uid);
                    if (remClones.length === 0) {
                        battle.fallenSoulFullSpawned = true;
                        const fullBoss = createMonsterInstance('fallen_soul', m.fullLevel || m.level, m.fullScale || 1.0, true);
                        fullBoss.isFallenComplete = true;
                        fullBoss.name = '堕落灵魂·完全体（英雄）';
                        battle.monsters.push(fullBoss);
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `🌑 两具堕落分体均已覆灭！【堕落灵魂·完全体 Lv.${fullBoss.level}（100%全盛形态）】降临战场！`);
                        showToast('🌑 堕落灵魂两具分体覆灭，100%【完全体】降临！');
                    }
                }
                if (m.id === 'robber_elite' && m.stolenCoins > 0) {
                    const ret = m.stolenCoins * 2;
                    p.coins += ret;
                    addBattleLog(battle, `💰 【${m.name}】被击败，归还了双倍被抢铜币 +${ret}！`);
                    m.stolenCoins = 0;
                }
                if (m.id === 'thief_god') {
                    let retCoins = m.stolenCoins || 0;
                    if ((state.thiefGodRevengeCoins || 0) > 0) {
                        const revBonus = state.thiefGodRevengeCoins * 2;
                        retCoins += revBonus;
                        addBattleLog(battle, `🔥 复仇成功！【盗神】额外双倍归还了上次被劫走的铜币 +${revBonus}！`);
                        state.thiefGodRevengeCoins = 0;
                    }
                    if (retCoins > 0) {
                        p.coins += retCoins;
                        addBattleLog(battle, `💰 【${m.name}】被击败，共归还 ${retCoins} 铜币！`);
                    }
                    m.stolenCoins = 0;
                }
                if (m.id === 'tomb_raider' && m.moneyStacks > 0) {
                    addBattleLog(battle, `💰 【${m.name}】被击败！战斗结算时将额外获得其【金钱暴击】层数的 ${m.moneyStacks} 铜币！`);
                }

                addBattleLog(battle, `🎉 【${m.name} Lv.${m.level}】已被击败！`);
                const _wasKilledBefore = state.bestiaryStatus[m.id] === 'killed';
            state.bestiaryStatus[m.id] = 'killed';
            if (!_wasKilledBefore && typeof MONSTER_BESTIARY !== 'undefined' && typeof grantMedalOnce === 'function') {
                const _kCnt = MONSTER_BESTIARY.filter(bm => state.bestiaryStatus && state.bestiaryStatus[bm.id] === 'killed').length;
                const _mPct = Math.floor((_kCnt / Math.max(1, MONSTER_BESTIARY.length)) * 100);
                for (let _st = 10; _st <= _mPct; _st += 10) {
                    grantMedalOnce(`monster_pct_${_st}`, `怪物图鉴达到${_st}%`, false);
                }
            }
                // 被动【鲸落】链式触发：英雄【末地终焉】死后召唤 2 只首领；带鲸落的首领死后继续召唤 2 只精英
                if (m.id === 'end_demise' && !m.whaleFallTriggered) {
                    m.whaleFallTriggered = true;
                    const bossPool = ['end_soundwave', 'law_manipulator', 'soul_fallen', 'skeleton_archmage', 'mutant_wolf_king'];
                    const subLv = Math.max(1, m.level - 2);
                    for (let w = 0; w < 2; w++) {
                        const bId = bossPool[Math.floor(Math.random() * bossPool.length)];
                        const bInst = createMonsterInstance(bId, subLv, 1.0, true);
                        bInst.hasWhaleFall = true;
                        battle.monsters.push(bInst);
                    }
                    addBattleLog(battle, `🐋 【${m.name}】触发被动【鲸落】！死后化生出 2 只首领级怪物（且继承鲸落）！`);
                } else if (m.hasWhaleFall && !m.whaleFallTriggered) {
                    m.whaleFallTriggered = true;
                    const elitePool = ['end_wanderer', 'esper_elite', 'soul_manipulator', 'dart_frog_elite', 'werewolf_elite'];
                    const subLv = Math.max(1, m.level - 2);
                    for (let w = 0; w < 2; w++) {
                        const eId = elitePool[Math.floor(Math.random() * elitePool.length)];
                        const eInst = createMonsterInstance(eId, subLv, 1.0, true);
                        battle.monsters.push(eInst);
                    }
                    addBattleLog(battle, `🐋 首领【${m.name}】触发链式【鲸落】！死后召唤出 2 只下级精英怪！`);
                }
                // 1. 精英怪死后 5% 概率引出上级首领
                const superiorBossId = ELITE_SUPERIOR_BOSS_MAP[m.id];
                if (superiorBossId && !m.superiorTriggered && state.run.mode !== 'tutorial') {
                    m.superiorTriggered = true;
                    const supBossRate = getDestinyBiasFactor(p) >= 0.99 ? 0.01 : (getDestinyBiasFactor(p) > 0 ? 0.025 : 0.05);
                    if (Math.random() < supBossRate) {
                        const bossLv = m.level + 1;
                        const supBoss = createMonsterInstance(superiorBossId, bossLv, 1.0, true);
                        battle.monsters.push(supBoss);
                        addBattleLog(battle, `⚠️ 异变突生！【${m.name}】死后引出了上级首领【${supBoss.name} Lv.${bossLv}】！`);
                        showToast(`⚠️ 触发 5% 精英死后异变！遭遇上级首领【${supBoss.name} Lv.${bossLv}】！`);
                        if (superiorBossId === 'returning_demon_bear') {
                            triggerDemonBearEntrance(battle, supBoss);
                        } else if (superiorBossId === 'ten_thousand_poison_toad') {
                            battle.monsters.push(
                                createMonsterInstance('dart_frog_elite', m.level, 1.0, true),
                                createMonsterInstance('dart_frog_elite', m.level, 1.0, true)
                            );
                        }
                    }
                }

                // 2. 首领怪死后 5% 概率召唤对应【英雄】
                const superiorHeroId = BOSS_SUPERIOR_HERO_MAP[m.id];
                if (superiorHeroId && !m.heroTriggered && state.run.mode !== 'tutorial') {
                    m.heroTriggered = true;
                    const supHeroRate = getDestinyBiasFactor(p) >= 0.99 ? 0.01 : (getDestinyBiasFactor(p) > 0 ? 0.025 : 0.05);
                    if (Math.random() < supHeroRate) {
                        const heroLv = m.level + 2;
                        const supHero = createMonsterInstance(superiorHeroId, heroLv, 1.0, true);
                        battle.monsters.push(supHero);
                        state.run.encounteredHero = true;
                        addBattleLog(battle, `⚡ 英雄降临！【${m.name}】死后触发 5% 终极异变，召唤出了英雄级首领【${supHero.name} Lv.${heroLv}】！`);
                        showToast(`⚡ 触发 5% 首领死后召唤！英雄【${supHero.name} Lv.${heroLv}】降临！`);
                    }
                }

                recalcMonstersDynamicStats(battle);
            } else if (m.hp > 0 && (m.id === 'bandit_normal' || (m.id === 'robber_elite' && !m.noEscape))) {
                if ((m.hp / m.maxHp) < 0.10 && !m.willEscape) {
                    m.willEscape = true;
                    addBattleLog(battle, `⚠️ 【${m.name}】生命低于 10%，触发被动，下回合将会逃跑！`);
                }
            } else if (m.hp > 0 && m.id === 'thief_god' && !m.noEscape) {
                if ((m.hp / m.maxHp) < 0.20 && !m.willEscape) {
                    m.willEscape = true;
                    addBattleLog(battle, `⚠️ 【${m.name}】生命低于 20%，触发被动【真的怕死】，下回合必定逃跑！`);
                }
            }
            if (m.hp <= 0 && !m.escaped && !m._deathEffectsDone) {
                m._deathEffectsDone = true;
                getAliveMonsters(battle).forEach(st => {
                    if (st.id === 'gravity_star_hero' && st.uid !== m.uid) addCelestialMass(battle, st, 1, 'death_absorb');
                });
                if (m.id === 'virtual_person') {
                    m.virtualReviveTimer = 2;
                    battle.infoCocoonCorpseCount = (battle.infoCocoonCorpseCount || 0) + 1;
                    if (battle.infoCocoonCorpseCount > 100 && getAliveMonsters(battle).some(x => x.id === 'info_cocoon_calamity')) {
                        handlePlayerDefeated('info_cocoon_calamity');
                        return;
                    }
                }
                if (m.id === 'civilization_boss') {
                    if (getAliveMonsters(battle).some(x => x.uid === m.parentPlanetUid)) {
                        m.civReviveTimer = 2;
                    }
                }
                if (!m._evolvedAway && m.id === 'meteorite_elite') {
                    const gcSat = getAliveMonsters(battle).find(x => x.id === 'gravity_chaos_disaster' && x.gravityForm === 'satellite');
                    if (gcSat) {
                        addCelestialMass(battle, gcSat, 1, 'meteorite_gain');
                    } else {
                        const allies = getAliveMonsters(battle).filter(x => x.uid !== m.uid);
                        if (allies.length > 0) addCelestialMass(battle, allies[Math.floor(Math.random() * allies.length)], 1, 'meteorite_death');
                    }
                }
                if (!m._evolvedAway && m.id === 'satellite_boss') {
                    summonMeteorites(battle, m.level, 2, m);
                }
                if (!m._evolvedAway && m.id === 'planet_boss') {
                    summonMeteorites(battle, m.level, 5, m);
                    battle.monsters.forEach(cv => {
                        if (cv.id === 'civilization_boss' && cv.parentPlanetUid === m.uid && cv.hp > 0) {
                            cv.hp = 0; cv.civReviveTimer = 0;
                        }
                    });
                }
                if (!m._evolvedAway && m.id === 'gravity_star_hero') {
                    summonMeteorites(battle, m.level, 10, m);
                }
                const plagueAlive = getAliveMonsters(battle).some(x => x.id === 'plague_calamity');
                const blindAlive = getAliveMonsters(battle).some(x => x.id === 'blind_follow_calamity');
                if (plagueAlive || blindAlive) {
                    m.isCorpse = true;
                    if (plagueAlive) {
                        battle.playerPlagueStacks = (battle.playerPlagueStacks || 0) + 1;
                        getAliveMonsters(battle).forEach(x => {
                            if (x.id !== 'plague_kin') x.plagueStacks = (x.plagueStacks || 0) + 1;
                        });
                    }
                    const corpseCnt = battle.monsters.filter(x => x.isCorpse).length;
                    addBattleLog(battle, `🪦 【${m.name}】化为尸体沉底（当前尸体 ${corpseCnt}/100）${plagueAlive ? '，全场叠加 1 层【瘟疫】' : ''}！`);
                    if (corpseCnt > 100) {
                        addBattleLog(battle, `💀 场上尸体数量超过 100 具，触发【人祸】判负机制！`);
                        handlePlayerDefeated(plagueAlive ? 'plague_calamity' : 'blind_follow_calamity');
                        return;
                    }
                }
                if (m.id === 'virus' || m.id === 'virus_puppet') {
                    const addP = 1 + (m.plagueStacks || 0);
                    battle.playerPlagueStacks = (battle.playerPlagueStacks || 0) + addP;
                    getAliveMonsters(battle).forEach(x => {
                        if (x.id !== 'plague_kin') x.plagueStacks = (x.plagueStacks || 0) + addP;
                    });
                    addBattleLog(battle, `🦠 【${m.name}】死亡触发【病毒】，全场额外传染 ${addP} 层【瘟疫】！`);
                }
                if (m.id === 'rich_man') {
                    const civilians = getAliveMonsters(battle).filter(x => x.id === 'starving_civilian');
                    const rioters = civilians.slice(0, 5);
                    if (rioters.length > 0) {
                        const dNow = getCombatPlayerStats(battle);
                        const effDef = getEffectivePlayerDef(battle, dNow.def);
                        let riotTotal = 0;
                        rioters.forEach(c => {
                            const rd = calcDamageWithDefense(c.atk, effDef, false, 1.0);
                            riotTotal += applyIncomingDamageToPlayer(battle, rd, c);
                        });
                        addBattleLog(battle, `🔥 【${m.name}】死亡触发【富得流油】：${rioters.length} 名【饥民】暴动，共造成 ${riotTotal} 点伤害！`);
                    }
                }
                if (m.id === 'starving_civilian') {
                    const skLv = getMonsterSkillLevel(m);
                    const riotTimes = 1 + Math.floor(skLv / 3);
                    const civilians = getAliveMonsters(battle).filter(x => x.id === 'starving_civilian');
                    if (civilians.length > 0) {
                        const dNow = getCombatPlayerStats(battle);
                        const effDef = getEffectivePlayerDef(battle, dNow.def);
                        let riotTotal = 0;
                        for (let rt = 0; rt < riotTimes; rt++) {
                            civilians.forEach(c => {
                                const rd = calcDamageWithDefense(c.atk, effDef, false, 1.0);
                                riotTotal += applyIncomingDamageToPlayer(battle, rd, c);
                            });
                        }
                        addBattleLog(battle, `🔥 【${m.name}】死亡触发【绝望】，全体饥民暴动 ${riotTimes} 次共造成 ${riotTotal} 点伤害！`);
                    }
                }
                // 【人相食】：场上有人死亡时减少 1 层饥荒，并按攻击力获得场上饥荒层数加成
                const totalFamine = (battle.playerFamineStacks || 0) + getAliveMonsters(battle).reduce((s, x) => s + (x.famineStacks || 0), 0);
                if (totalFamine > 0) {
                    if ((battle.playerFamineStacks || 0) > 0) battle.playerFamineStacks -= 1;
                    getAliveMonsters(battle).forEach(x => {
                        if (x.id === 'famine_disaster' || x.id === 'starving_civilian') {
                            x.famineAtkBonus = (x.famineAtkBonus || 0) + totalFamine;
                        }
                    });
                }
            }
        }
        function checkAllMonstersCleared(battle) {
            const alive = getAliveMonsters(battle);
            if (alive.length > 0 || hasPendingVampireRevive(battle)) return false;
            if (battle._finishSlowMoPending) return true;

            const run = state.run;
            const finalizeVictory = () => {
                if (!state.run || state.run !== run) return;
                playBattleSfx('win');
                const p = run.player;
                const d = computePlayerDerived(p);
                if (run.isCustomSandbox) {
                    if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
                    run.battle = null;
                    run.phase = 'completed';
                    renderRunView();
                    return;
                }
                if (run.mode === 'daily') {
                    run.dailyTotalRounds = (run.dailyTotalRounds || 0) + (battle.round || 1);
                }

                if (run.mode === 'tutorial' && run.floor === 3) {
                    p.hp = d.maxHp;
                } else {
                    applyPostBattleHeal(p);
                }

                if (run.mode === 'damage') {
                    const usedRds = battle.round || 1;
                    run.challengeTotalRounds = (run.challengeTotalRounds || 0) + usedRds;
                    const fullD = computePlayerDerived(p);
                    p.hp = fullD.maxHp;
                    p.mp = isPrecisionPlayer(p) ? (p.classId === 'destiny_master' ? 10 : 0) : fullD.maxMp;
                    if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
                    run.battle = null;
                    if (run.floor >= 4) {
                        finishChallengeRun(`🎉 伤害挑战全部 4 关完成！`);
                    } else {
                        run.phase = 'stage_settled';
                        run.currentEvent.settleSummary = `🎉 第 ${run.floor} 关傀儡已在第 ${usedRds} 回合击破！已为您自动回满生命与能量！累计回合：${run.challengeTotalRounds}，累计总伤害：${run.challengeTotalDamage} 点。`;
                        renderRunView();
                    }
                    return;
                }
                if (state.run && state.run.mode === 'endless' && battle && Array.isArray(battle.monsters)) {
                    const newlyEnd = [];
                    if (battle.monsters.some(m => m.tier === '人祸')) unlockAchievement('ach_calamity_slayer', newlyEnd);
                    if (battle.monsters.some(m => m.tier === '天灾')) unlockAchievement('ach_man_conquers_heaven', newlyEnd);
                    if (newlyEnd.length > 0) {
                        savePersistedGameData();
                        showToast(`🏆 无限模式史诗壮举！解锁成就：${newlyEnd.join('、')}！`);
                    }
                }
                settleCurrentStageEvent();
            };

            if (!battle._slowMoAlreadyPlayed && typeof playFinishingBlowSlowMo === 'function' && typeof document !== 'undefined' && document.body) {
                battle._finishSlowMoPending = true;
                battle.isEnemyTurnAnimating = true;
                renderRunView();
                const lastMon = (battle.monsters && battle.monsters[battle.monsters.length - 1]) || null;
                const mRect = (lastMon && typeof getMonsterVfxCenter === 'function') ? getMonsterVfxCenter(lastMon.uid) : null;
                const lastLog = (battle.logs && battle.logs.length > 0) ? battle.logs[battle.logs.length - 1] : (lastMon ? `击败【${lastMon.name}】！` : '击败全部敌人！');
                playFinishingBlowSlowMo(mRect, false, '💥 终结一击 · 胜利结算', lastLog, () => {
                    battle._finishSlowMoPending = false;
                    finalizeVictory();
                });
                return true;
            }
            finalizeVictory();
            return true;
        }

        function playerAttemptEscape() {
            const run = state.run;
            const battle = run && run.battle;
            if (!battle || battle.isEnemyTurnAnimating || getTotalFriendlyActionsLeft(battle) <= 0) return;

            playBattleSfx('buff_heal');
            triggerPlayerBuffVisual();
            const p = run.player;
            const d = getCombatPlayerStats(battle);
            const isPrecCls = isPrecisionPlayer(p);
            const healHp = Math.max(1, Math.round(d.maxHp * 0.30));
            const healMp = isPrecCls ? 0 : Math.max(1, Math.round(d.maxMp * 0.30));
            p.hp = Math.min(d.maxHp, p.hp + healHp);
            if (!isPrecCls) p.mp = Math.min(d.maxMp, p.mp + healMp);
            battle.playerActionsLeft = 0;
            getAliveSummons(battle).forEach(s => { s.actionsLeft = 0; });
            addBattleLog(battle, `💤 你选择【休息】，一键结束我方全队本回合剩余行动，回复了 ${healHp} 点生命（30%）与 ${healMp} 点${p.energyName || '精力'}（30%）！`);
            consumeFriendlyAction();
        }

        function checkBearCounterAttack(battle, target) {
            if (!state.run || state.run.phase === 'defeated' || !battle || !target || target.hp <= 0) return;
            const p = state.run.player;
            const d = getCombatPlayerStats(battle);
            const effDef = getEffectivePlayerDef(battle, d.def);

            if (target.id === 'disturbed_bear' && target.bearAngryTurns > 0) {
                if (Math.random() < 0.30) {
                    const counterDmg = calcDamageWithDefense(target.atk, effDef, false, 1.0);
                    const actual = applyIncomingDamageToPlayer(battle, counterDmg, target);
                    addBattleLog(battle, `🐻 【${target.name}】触发【生闷气】反击，对你造成 ${actual} 点伤害！`);
                    setTimeout(() => {
                        playBattleSfx('counter');
                        triggerMonsterCardVisual(target.uid, 'monster-lunge-anim', '<span class="bg-amber-950 text-amber-300 border-amber-400">🐻 生闷气反击！</span>');
                    }, 180);
                    if (p.hp <= 0) { handlePlayerDefeated(target.id); return; }
                }
            } else if (target.id === 'visiting_demon_king' && target.demonKingBiequTurns > 0) {
                const chance = (target.demonKingCounterChance || 50) / 100;
                if (Math.random() < chance) {
                    const rawCounter = Math.round(target.def * (target.demonKingCounterMult || 1.0));
                    const counterDmg = calcDamageWithDefense(rawCounter, effDef, false, 1.0);
                    const actual = applyIncomingDamageToPlayer(battle, counterDmg, target);
                    addBattleLog(battle, `👑 【${target.name}】触发【憋屈】反击（防御×${target.demonKingCounterMult || 1}），对你造成 ${actual} 点伤害！`);
                    setTimeout(() => {
                        playBattleSfx('counter');
                        triggerMonsterCardVisual(target.uid, 'monster-lunge-anim', '<span class="bg-rose-950 text-amber-300 border-rose-400">👑 憋屈反击！</span>');
                    }, 180);
                    if (p.hp <= 0) { handlePlayerDefeated(target.id); return; }
                }
            }
        }

        function triggerMonsterPoisonOnPlayer(battle, m, addStacks = 1, ignoreCap = false, triggerTimes = 1) {
            if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】生效，免疫了【${m.name}】的剧毒负面！`);
                return;
            }
            const skLv = getMonsterSkillLevel(m);
            const bonusLayers = Math.floor(skLv / 3);
            const finalAdd = addStacks + bonusLayers;
            const maxCap = isDebuffCapRemoved(battle) ? 9999 : (3 + (skLv - 1));
            const baseMult = 0.5 + (skLv - 1) * 0.1;
            const stackMult = 0.5 + (skLv - 1) * 0.1;

            if (ignoreCap || isDebuffCapRemoved(battle)) {
                battle.playerPoisonStacks = (battle.playerPoisonStacks || 0) + finalAdd;
            } else {
                battle.playerPoisonStacks = Math.min(maxCap, (battle.playerPoisonStacks || 0) + finalAdd);
            }

            let totalPoisonDmg = 0;
            for (let i = 0; i < triggerTimes; i++) {
                const pDmg = Math.max(1, Math.round(m.spi * (baseMult + (battle.playerPoisonStacks - 1) * stackMult)));
                applyIncomingDamageToPlayer(battle, pDmg, null);
                totalPoisonDmg += pDmg;
            }
            addBattleLog(battle, `🐸 【${m.name}】触发【剧毒 Lv.${skLv}】（当前 ${battle.playerPoisonStacks} 层），造成 ${totalPoisonDmg} 点无视防御毒伤！`);
        }

        function addArchmageManaMarkOnPlayer(battle, m) {
            if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) return;
            const gain = (battle.enemyManaFlushTurns > 0 && battle.enemyManaFlushStacks > 0)
                ? Math.min(4, Math.pow(2, battle.enemyManaFlushStacks))
                : 1;
            battle.enemyManaMarkStacks = (battle.enemyManaMarkStacks || 0) + gain;
            if (battle.enemyManaMarkStacks >= 4) {
                const bursts = Math.floor(battle.enemyManaMarkStacks / 4);
                battle.enemyManaMarkStacks = battle.enemyManaMarkStacks % 4;
                const markDmg = Math.round(m.spi * 2 * bursts);
                applyIncomingDamageToPlayer(battle, markDmg, null);
                addBattleLog(battle, `💥 【${m.name}】的【魔力印记】叠满 4 层引爆 ${bursts} 次，造成 ${markDmg} 点伤害！`);
            }
        }
        // 坦克被动【反击】：每次被攻击（含成功闪避）均触发，造成 防御力×1 无视防御、无视闪避伤害
        function triggerTankPassiveCounter(battle, attackerMonster) {
            if (!battle || !state.run || !state.run.player || !attackerMonster || attackerMonster.hp <= 0) return;
            const p = state.run.player;
            if (!hasPlayerClassPassive(p, 'tank')) return;
            const d = getCombatPlayerStats(battle);
            const effDef = getEffectivePlayerDef(battle, d.def);
            addClassProficiency(p.classId, 1);
            const rawCounter = Math.max(1, effDef * 1);
            const counterDmg = calcDamageWithDefense(rawCounter, attackerMonster.def, true, 1.0);
            if (counterDmg > 0) {
                inflictDirectDamageToMonster(battle, attackerMonster, counterDmg);
                addBattleLog(battle, `🗡️ 坦克被动【反击】触发！无视防御与闪避对【${attackerMonster.name}】造成 ${counterDmg} 点伤害！`);
                checkMonsterDeathOrPhase(battle, attackerMonster);
                if (battle.pendingCounterVisuals) {
                    battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🗡️ 反击 -${counterDmg}` });
                }
            } else {
                addBattleLog(battle, `🛡️ 坦克被动【反击】触发，但未破防（反击 ${rawCounter} ≤ 敌方防御 ${attackerMonster.def}，造成 0 点伤害）！`);
                if (battle.pendingCounterVisuals) {
                    battle.pendingCounterVisuals.push({ uid: attackerMonster.uid, label: `🛡️ 反击未破防` });
                }
            }
        }

        // 怪物每次/每段攻击独立判定闪避（含属性闪避 + 脚滑 + 战斗意识 + 闪避反击/回血/加行动 + 脚滑受击扣行动）
        function checkPlayerDodgeAndReact(battle, m) {
            const p = state.run.player;
            const combatD = getCombatPlayerStats(battle);
            const skillLayers = getPlayerSkillDodgeLayers(battle);
            const effEnemyHit = hasPlayerClassPassive(p, 'fantasy_archgod') ? 0 : m.hit;
            const hitRes = m.id === 'world_consciousness'
                ? { isDodged: false, dmgMult: 1.0, tag: '' }
                : resolveHitAndEvade(effEnemyHit, combatD.eva, skillLayers, 0, 1, p.classId === 'destiny_master' ? -1 : 0);

            if (hitRes.isDodged) {
                if (m && m.hp > 0) {
                    triggerAllPlayerOnAttackedCounters(battle, m, m.atk || 0);
                }
                if (battle.battleSenseTurns > 0) {
                    battle.battleSenseNextBonusActs = (battle.battleSenseNextBonusActs || 0) + 1;
                    if (isSkillExclusiveActive(p, 'battle_sense', 'warrior') && m.hp > 0) {
                        const cDmg = Math.max(1, Math.round(combatD.atk * getPublicSkillProfInfo('battle_sense').mult));
                        inflictDirectDamageToMonster(battle, m, cDmg);
                        addBattleLog(battle, `⚡ 战士【战斗意识】闪避反击：对【${m.name}】造成 ${cDmg} 点无视防御伤害！`);
                        checkMonsterDeathOrPhase(battle, m);
                    }
                    if (isSkillExclusiveActive(p, 'battle_sense', 'tank')) {
                        const hVal = Math.max(1, Math.round(combatD.maxHp * 0.05 * getPublicSkillProfInfo('battle_sense').mult));
                        p.hp = Math.min(combatD.maxHp, p.hp + hVal);
                        addBattleLog(battle, `🛡️ 坦克【战斗意识】闪避回复：恢复 ${hVal} 点生命（5%）！`);
                    }
                }
            } else {
                // 【脚滑】被命中：下回合行动次数 -1
                if (battle.slipperyFootTurns > 0) {
                    battle.slipperyFootHitsTaken = (battle.slipperyFootHitsTaken || 0) + 1;
                        if (battle.slipperyFootHitsTaken >= (battle.slipperyFootHitThresh || 1)) {
                            battle.slipperyFootHitsTaken = 0;
                            battle.slipperyPenaltyNextActs = (battle.slipperyPenaltyNextActs || 0) + 1;
                        }
                }
            }
            return hitRes;
        }

        async function executeMonstersTurn(isEnemyFirst = false) {
            const run = state.run;
            if (!run || !run.battle) return;
            const battle = run.battle;
            if (battle.isEnemyTurnAnimating) return;

            battle.isEnemyTurnAnimating = true;
            try {

            // 剑圣【剑意震慑】：强制跳过敌方全体本回合行动
            if (battle.enemySkipNextTurn) {
                battle.enemySkipNextTurn = false;
                getAliveMonsters(battle).forEach(m => { m.actionsLeft = 0; });
                addBattleLog(battle, '⚔️ 【剑意震慑】生效！敌方全体本回合行动被强制跳过！');
                battle.enemyActedThisRound = true;
                battle.isEnemyTurnAnimating = false;
                battle.actingMonsterUid = null;
                if (battle.playerActionsLeft > 0) {
                    renderRunView();
                } else {
                    startNewBattleRound();
                    renderRunView();
                }
                return;
            }
            if (!battle.monstersAllocatedThisRound) {
                battle.monstersAllocatedThisRound = true;
                allocateMonstersActions(battle);
            }

            renderRunView();

            if (isEnemyFirst) {
                await combatSleep(260);
                if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
            }

            const p = run.player;
            const refSpd = getBattleRefSpeed(battle);
            const playerHasLaw = p.learnedSkills.some(s => s.id === 'law_passive');

            getAliveMonsters(battle).forEach(m => {
                if ((m.actionsLeft || 0) <= 0) {
                    addBattleLog(battle, `⏳ 【${m.name}】（速度 ${m.spd}）累积速度 ${m.speedAcc || 0}/${refSpd}，本回合速度不足未行动。`);
                }
            });

            let safetyLoop = 0;
            while (safetyLoop < 60) {
                safetyLoop += 1;
                if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                if (p.hp <= 0 && !(getActivePaladin(battle) && getActivePaladin(battle).hp > 0)) break;

                const actor = getAliveMonsters(battle).find(m => (m.actionsLeft || 0) > 0);
                if (!actor) break;

                const m = actor;
                m.actionsLeft = Math.max(0, (m.actionsLeft || 1) - 1);
                m.actedTimesThisRound = (m.actedTimesThisRound || 0) + 1;

                if (m.actedTimesThisRound > 1) {
                    planMonstersIntent(battle);
                }
                // 精神操控师【乱心立场】5回合 Debuff：每回合有概率攻击队友（单怪时可打自己）
                if ((m.mindChaosTurns || 0) > 0 && Math.random() < applyDestinyProb(0.50, true, p)) {
                    const aliveAll = getAliveMonsters(battle);
                    const others = aliveAll.filter(x => x.uid !== m.uid);
                    const victim = others.length > 0 ? others[Math.floor(Math.random() * others.length)] : m;
                    const betrayDmg = Math.max(1, Math.round(m.atk * (m.mindChaosMult || 1.0)));
                    inflictDirectDamageToMonster(battle, victim, betrayDmg);
                    addBattleLog(battle, `🌀 【乱心立场】生效！【${m.name}】精神错乱攻击了${victim.uid === m.uid ? '自己' : `队友【${victim.name}】`}，造成 ${betrayDmg} 点伤害！`);
                    checkMonsterDeathOrPhase(battle, victim);
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }

                if (m.hasSyncPassive || m.id === 'end_demise' || m.id === 'blind_follow_calamity') {
                    getAliveMonsters(battle).forEach(other => {
                        if (other.uid !== m.uid && !(m.id === 'blind_follow_calamity' && other.id === 'wise_man_hero')) {
                            other.actionsLeft = (other.actionsLeft || 0) + 1;
                        }
                    });
                    addBattleLog(battle, `🌌 【${m.name}】触发被动【${m.id === 'blind_follow_calamity' ? '诱导' : '同步'}】：拉动场上所有怪物一同行动！`);
                }

                const hasChief = getAliveMonsters(battle).some(x => x.id === 'bandit_chief');
                const chiefBonusLayers = hasChief ? 10 : 0;

                battle.pendingCounterVisuals = [];
                captureAliveMonsterRectMap(battle);

                const multiActTag = m.actedTimesThisRound > 1 ? ` (连动#${m.actedTimesThisRound})` : '';
                battle.actingMonsterUid = m.uid;
                await focusActingMonster(m.uid);
                if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;

                const mRect = getElementCenterRect(`monster-card-${m.uid}`);
                const pRect = getPlayerHudRect();

                triggerMonsterCardVisual(
                    m.uid,
                    'monster-lunge-anim',
                    `<span class="bg-rose-950 text-amber-300 border-amber-400">⚔️ ${m.intent || '发动攻击'}${multiActTag}</span>`
                );
                await combatSleep(240);
                if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;

                if (m.willEscape || (m.id === 'tomb_raider' && !m.noEscape && battle.round >= 3)) {
                    m.escaped = true;
                    m.actionsLeft = 0;
                    playSignatureSfx('stealth_vanish');
                    playSingleImpactVfx(mRect, 'shadow_blade', '💨 逃跑!');
                    if (m.id === 'tomb_raider') {
                        p.escapedTombRaider = { baseLevel: m.level, escapedFloor: run.floor };
                        addBattleLog(battle, `💨 【${m.name}】满 3 回合触发被动【心虚】与【记仇】逃跑了！下次在【墓地】必定遇到等级提升且不再逃跑的他！`);
                    } else if (m.id === 'thief_god') {
                        p.escapedThiefGod = {
                            targetFloor: run.floor + 10,
                            level: m.level + 10,
                            stolenCoins: m.stolenCoins || 0
                        };
                        addBattleLog(battle, `💨 【${m.name}】触发被动【真的怕死】携款逃跑了！10 关后（第 ${run.floor + 10} 关）将必定遇到不会逃跑且等级+10的他！`);
                    } else {
                        if (m.id === 'robber_elite' && !m.noEscape) {
                            p.escapedRobber = { baseLevel: m.level, escapedFloor: run.floor };
                            addBattleLog(battle, `💨 【${m.name}】因生命低于 10% 逃跑了！之后每前进1层他都会+1级，下次进入【小路】必将遭遇不死不休的追击！`);
                        } else {
                            addBattleLog(battle, `💨 【${m.name}】因生命低于 10% 触发被动逃跑了！`);
                        }
                    }
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }
           // 五行【水行】已统一改为扣减 m.actionDebt（于回合初行动分配时结算）

                if (m.intentType === 'confused') {
                    addBattleLog(battle, `💫 【${m.name}】处于【迷茫】状态（未发现玩家），本次未行动。`);
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }

                if (m.intentType === 'rest') {
                    const healHp = Math.max(1, Math.round(m.maxHp * 0.30));
                    const healMp = Math.max(1, Math.round(m.maxMp * 0.30));
                    m.hp = Math.min(m.maxHp, m.hp + healHp);
                    m.mp = Math.min(m.maxMp, m.mp + healMp);
                    playSignatureSfx('heal_chime');
                    playSingleImpactVfx(mRect, 'heal', `+${healHp}血/+${healMp}蓝`);
                    addBattleLog(battle, `💤 【${m.name}】蓝量不足选择休息，回复 ${healHp} 点生命与 ${healMp} 点蓝量！`);
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }

                if (battle.stealthTurns > 0 && m.id !== 'world_consciousness') {
                    const heal = Math.round(m.maxHp * 0.10);
                    m.hp = Math.min(m.maxHp, m.hp + heal);
                    playSignatureSfx('heal_chime');
                    playSingleImpactVfx(mRect, 'heal', `+${heal}`);
                    addBattleLog(battle, `🌑 你处于【隐身】状态，【${m.name}】无法发现你，选择原地休息（回复 ${heal} 点生命）。`);
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }

                if (m.silencedActions > 0) {
                    m.silencedActions -= 1;
                    m.intentType = 'attack';
                }

                if (battle.skillfulForceCharges > 0 && (m.intentType === 'atk_skill' || m.intentType === 'debuff')) {
                    battle.skillfulForceCharges -= 1;
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(pRect, 'shield', '🌀 巧劲抵消!');
                    addBattleLog(battle, `🌀 【巧劲】触发！直接无视了【${m.name}】的技能 ${m.intent}（剩余 ${battle.skillfulForceCharges} 次）！`);
                    renderRunView();
                    await combatSleep(220);
                    continue;
                }

                if (m.intentType === 'def_skill' || m.intentType === 'summon' || m.intentType === 'debuff' || m.intentType === 'atk_skill' || m.intentType === 'buff') {
                    const mpCost = getMonsterSkillMpCost(m);
                    if (m.mp < mpCost) {
                        m.intentType = 'attack';
                        m.intent = '普通攻击（蓝量不足）';
                    } else if (mpCost > 0) {
                        m.mp = Math.max(0, m.mp - mpCost);
                    }
                }

                const skillLv = getMonsterSkillLevel(m);
                const bonusLayers = Math.floor(skillLv / 3);
                const combatD = getCombatPlayerStats(battle);
                const effDef = getEffectivePlayerDef(battle, combatD.def);

              const applyPlayerLawPassiveToMonster = () => {
               const lawSk = p.learnedSkills.find(s => s.id === 'law_passive');
               if (lawSk && m.hp > 0 && !isSkillExclusiveActive(p, 'law_passive', 'priest')) {
                   const isMageLaw = isSkillExclusiveActive(p, 'law_passive', 'mage');
                   const lawProfM = getPublicSkillProfInfo('law_passive').mult;
                   const lawDmg = isMageLaw
                       ? Math.max(1, Math.round(combatD.spi * lawSk.level * lawProfM))
                       : Math.max(1, Math.round(Math.max(1, combatD.spi - m.spi) * lawSk.level * lawProfM));
                   inflictDirectDamageToMonster(battle, m, lawDmg);
                   playSignatureSfx('magic_bolt');
                   playSingleImpactVfx(mRect, 'magic_bolt', `⚖️ -${lawDmg}`);
                   addPublicSkillProficiency('law_passive', 1);
                   addBattleLog(battle, `⚖️ 被动【规律 Lv.${lawSk.level}】触发：对【${m.name}】造成 ${lawDmg} 点无视防御伤害！`);
                   checkMonsterDeathOrPhase(battle, m);
               }
                    // 连携卫士【应激】：敌方任何行动均触发，叠 N 层反击 N 次 攻击×倍率
                    if ((battle.stressStacks || 0) > 0 && m && m.hp > 0 && p.hp > 0) {
                        const _stD = getCombatPlayerStats(battle);
                        const _stFervor = getBattleFervorPursuitDmgMult(battle);
                        const n = battle.stressStacks;
                        let stTotal = 0;
                        let curT = m;
                        for (let si = 0; si < n; si++) {
                            curT = resolveComboTarget(battle, curT, p);
                            if (!curT) break;
                            stTotal += dealPlayerDamageToMonster(battle, curT, _stD.atk * (battle.stressMult || 1.5) * _stFervor, false, 1.0, false, { line: createTriggerLine(), isFollowUp: true });
                            checkMonsterDeathOrPhase(battle, curT);
                            recordPursuitTrigger(battle);
                        }
                        if (stTotal > 0) addBattleLog(battle, `🛡️ 【应激】触发！反击 ${n} 次共造成 ${stTotal} 点伤害！`);
                    }
           };

// 坦克【打断】：若敌方本回合使用技能，扣除 5 次行动（不足延续至后续回合继续扣）
                        if (m.interruptedNextSkill && m.intentType && m.intentType !== 'attack') {
                            m.interruptedNextSkill = false;
                            const totalPen = 5;
                            const curRem = Math.max(0, (m.actionsLeft || 0));
                            const curCut = Math.min(curRem, totalPen - 1);
                            m.actionsLeft = Math.max(0, curRem - curCut);
                            const debtLeft = Math.max(0, totalPen - 1 - curCut);
                            if (debtLeft > 0) m.actionDebt = (m.actionDebt || 0) + debtLeft;
                            addBattleLog(battle, `🛡️ 【打断】生效！打断【${m.name}】技能并扣除 5 次行动${debtLeft > 0 ? `（剩余 ${debtLeft} 次欠账延续至后续回合）` : ''}！`);
                            if (typeof playSlowMoActionVfx === 'function') playSlowMoActionVfx(mRect, 'shield', '🛡️ 打断 -5行动!', false);
                            renderRunView();
                            await combatSleep(320);
                            continue;
                        }
                        m.interruptedNextSkill = false;
                        // 射手【预判】：若敌方本回合使用技能，必定闪避
                        if (m.predictedNextSkill && m.intentType && m.intentType !== 'attack') {
                            m.predictedNextSkill = false;
                            addBattleLog(battle, `🏹 【预判】生效！完美预判并必定闪避了【${m.name}】的技能！`);
                            if (typeof playSlowMoActionVfx === 'function') playSlowMoActionVfx(pRect, 'slash', '🏹 预判闪避!', false);
                            renderRunView();
                            await combatSleep(300);
                            continue;
                        }
                        m.predictedNextSkill = false;
                                        if (m.intentType === 'summon') {
                    if (m.id === 'wolf_king') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '📯 狼王呼唤');
                        const wCnt = Math.max(1, Math.floor(skillLv / 3));
                        const wLv = skillLv * 2;
                        for (let i = 0; i < wCnt; i++) {
                            battle.monsters.push(createMonsterInstance('wolf_pack', wLv));
                        }
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `📯 【${m.name}】释放【狼王呼唤 Lv.${skillLv}】，召唤了 ${wCnt} 只【群狼 Lv.${wLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'mutant_wolf_king') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '🌕 变异呼唤');
                        const wLv = skillLv * 2;
                        battle.monsters.push(createMonsterInstance('werewolf_elite', wLv, 1.0, true));
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `🌕 【${m.name}】消耗双倍蓝量释放【狼王呼唤(变异) Lv.${skillLv}】，召唤了 1 只【狼人 Lv.${wLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'bandit_chief') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '🏴‍☠️ 召唤山贼');
                        const bLv = skillLv * 2;
                        battle.monsters.push(createMonsterInstance('bandit_normal', bLv));
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `🏴‍☠️ 【${m.name}】释放【召唤山贼 Lv.${skillLv}】，召唤了 1 名【山贼 Lv.${bLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'skeleton_summoner') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '📯 召唤骷髅');
                        const sLv = skillLv * 2;
                        for (let i = 0; i < skillLv; i++) {
                            battle.monsters.push(createMonsterInstance('summoned_skeleton', sLv));
                        }
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `📯 【${m.name}】释放【召唤骷髅怪 Lv.${skillLv}】，召唤了 ${skillLv} 只【骷髅怪 Lv.${sLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'soul_fallen') {
                        playSignatureSfx('ghost_wail');
                        playSingleImpactVfx(mRect, 'summon', '👻 召唤残魂');
                        const rLv = skillLv * 2;
                        for (let i = 0; i < skillLv; i++) {
                            battle.monsters.push(createMonsterInstance('remnant_soul', rLv));
                        }
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `👻 【${m.name}】释放【召唤残魂 Lv.${skillLv}】，召唤了 ${skillLv} 只【残魂 Lv.${rLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'law_manipulator') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '📯 召唤异能者');
                        const eLv = skillLv * 2;
                        battle.monsters.push(createMonsterInstance('esper_elite', eLv, 1.0, true));
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `📯 【${m.name}】释放【召唤异能者 Lv.${skillLv}】，召唤了 1 名【异能者 Lv.${eLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                    if (m.id === 'end_demise') {
                        playSignatureSfx('summon_portal');
                        playSingleImpactVfx(mRect, 'summon', '📯 诡异声波!');
                        const swLv = skillLv * 2;
                        battle.monsters.push(createMonsterInstance('end_soundwave', swLv, 1.0, true));
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `📯 【${m.name}】释放【诡异声波 Lv.${skillLv}】，召唤了首领【末地声波 Lv.${swLv}】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    }
                }
                if (m.id === 'end_wanderer' && m.intentType === 'debuff') {
                    if (battle.superArmorTurns > 0) { addBattleLog(battle, '🛡️ 【霸体】免疫了【绝望吞噬】！'); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('ghost_wail');
                    playSingleImpactVfx(pRect, 'shadow_blade', '🌑 绝望吞噬!');
                    const rawPct = 0.20 + (skillLv - 1) * 0.05;
                    const weakenPct = Math.min(0.50, rawPct);
                    const gainPct = rawPct > 0.50 ? (rawPct * 2 - 0.50) : rawPct;
                    const dimKeys = [
                        { k: 'str', label: '力量', mStat: 'devouredAtk', mult: 3 },
                        { k: 'vit', label: '体质', mStat: 'devouredDef', mult: 2 },
                        { k: 'agi', label: '敏捷', mStat: 'devouredSpd', mult: 3 },
                        { k: 'int', label: '智力', mStat: 'devouredAtk', mult: 2 },
                        { k: 'wis', label: '智慧', mStat: 'devouredAtk', mult: 3 }
                    ];
                    const pick = dimKeys[Math.floor(Math.random() * dimKeys.length)];
                    if (!battle.playerDimPenalty) battle.playerDimPenalty = {};
                    const addPen = Math.round(weakenPct * 100);
                    battle.playerDimPenalty[pick.k] = Math.min(50, (battle.playerDimPenalty[pick.k] || 0) + addPen);
                    const stolenVal = Math.max(1, Math.round((p[pick.k] || 10) * gainPct * pick.mult));
                    m[pick.mStat] = (m[pick.mStat] || 0) + stolenVal;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🌑 【${m.name}】释放【绝望吞噬 Lv.${skillLv}】：削弱你 ${addPen}%【${pick.label}】（封顶50%），并按 ${Math.round(gainPct * 100)}% 转化为自身属性 +${stolenVal}！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'returning_demon_bear' && m.intentType === 'def_skill') {
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(mRect, 'shield', '🐻 护犊子!');
                    const shVal = Math.max(1, Math.round(m.def * 3));
                    getAliveMonsters(battle).forEach(ally => { ally.shield = (ally.shield || 0) + shVal; });
                    addBattleLog(battle, `🐻 【${m.name}】释放【护犊子】：为敌方全体施加 ${shVal} 点（防御×3）护盾！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'bandit_chief' && m.intentType === 'buff') {
                    playSignatureSfx('coin_steal');
                    playSingleImpactVfx(mRect, 'coins', '💰 撒钱!');
                    const addCoinLayers = 10 + (skillLv - 1) * 3;
                    let buffedCnt = 0;
                    getAliveMonsters(battle).forEach(ally => {
                        if (['bandit_normal', 'robber_elite', 'thief_god'].includes(ally.id)) {
                            ally.stolenCoins = (ally.stolenCoins || 0) + addCoinLayers;
                            buffedCnt += 1;
                        } else if (ally.id === 'tomb_raider' || ally.id === 'bandit_chief') {
                            ally.moneyStacks = (ally.moneyStacks || 0) + addCoinLayers;
                            buffedCnt += 1;
                        }
                    });
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `💰 【${m.name}】释放【撒钱 Lv.${skillLv}】：为场上 ${buffedCnt} 名铜币系队友各叠加 ${addCoinLayers} 层铜币被动！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'ten_thousand_poison_toad' && m.intentType === 'summon') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '🐸 召唤毒蛙!');
                    const cnt = Math.max(1, Math.floor(skillLv / 3));
                    const fLv = skillLv * 2;
                    for (let i = 0; i < cnt; i++) {
                        battle.monsters.push(createMonsterInstance('poison_frog', fLv, 1.0, true));
                    }
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🐸 【${m.name}】释放【召唤毒蛙 Lv.${skillLv}】：召唤了 ${cnt} 只【毒蛙 Lv.${fLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'future_challenge' && m.intentType === 'buff') {
                    playSignatureSfx('buff_power');
                    playSingleImpactVfx(mRect, 'buff', '⚡ 连续普攻!');
                    m.contBasicTurns = 3 + (skillLv - 1);
                    m.contBasicPct = 0.30 + Math.floor((skillLv - 1) / 5) * 0.05;
                    addBattleLog(battle, `⚡ 【${m.name}】开启【连续普攻 Lv.${skillLv}】（持续 ${m.contBasicTurns} 回合）：每次普攻追加 1 次无视一切防御/减伤/闪避的固定 ${Math.round(m.contBasicPct * 100)}% 攻击伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'future_challenge' && m.intentType === 'atk_skill') {
                    const hits = 5 + Math.floor((skillLv - 1) / 3);
                    const pct = 0.50 + (skillLv - 1) * 0.05;
                    const segDmgs = [];
                    let totalFiveDmg = 0;
                    for (let h = 0; h < hits; h++) {
                        const segHit = checkPlayerDodgeAndReact(battle, m);
                        const seg = segHit.isDodged ? 0 : calcDamageWithDefense(Math.round(m.atk * pct), effDef, false, segHit.dmgMult);
                        segDmgs.push(seg);
                        if (seg > 0) m.brutalStacks = (m.brutalStacks || 0) + 1;
                    }
                    await playMonsterComboVisual(m, hits, 'blade_combo', segDmgs, `⚔️ 五连击 ×${hits}!`);
                    if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                    for (const seg of segDmgs) {
                        if (p.hp <= 0) break;
                        totalFiveDmg += applyIncomingDamageToPlayer(battle, seg, m);
                        if (m.contBasicTurns > 0 && p.hp > 0) {
                            const fixedDmg = Math.max(1, Math.round(m.atk * (m.contBasicPct || 0.30)));
                            totalFiveDmg += applyIncomingDamageToPlayer(battle, fixedDmg, m);
                        }
                    }
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `⚔️ 【${m.name}】释放【五连击 Lv.${skillLv}】（${hits}段普攻判定${m.contBasicTurns > 0 ? '+连续普攻固定追击' : ''}），共造成 ${totalFiveDmg} 点伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(240); continue;
                }
                if (m.id === 'fallen_soul' && m.intentType === 'debuff') {
                    const drainPct = 0.10 + (skillLv - 1) * 0.02;
                    const drainAmt = Math.max(1, Math.round(combatD.maxMp * drainPct));
                    const actualDrain = Math.min(p.mp, drainAmt);
                    p.mp = Math.max(0, p.mp - drainAmt);
                    const dmg = Math.max(1, Math.round(drainAmt / 2));
                    playSignatureSfx('ghost_wail');
                    playSingleImpactVfx(pRect, 'arcane_beam', `👻 剥夺 -${dmg}`);
                    const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                    addBattleLog(battle, `👻 【${m.name}】释放【魂力剥夺 Lv.${skillLv}】：扣除你 ${actualDrain} 点蓝量（上限${Math.round(drainPct * 100)}%），并造成 ${actual} 点伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(240); continue;
                }
                if (m.id === 'fallen_soul' && m.intentType === 'atk_skill') {
                    const mpSpent = Math.max(1, Math.round(m.maxMp * 0.20));
                    m.mp = Math.max(0, m.mp - mpSpent);
                    playSignatureSfx('doomsday_laser');
                    if (Math.random() < 0.10) {
                        if (battle.superArmorTurns > 0) { addBattleLog(battle, `🛡️ 【霸体】免疫了【${m.name}】的【魂力摆渡】斩杀！`); renderRunView(); await combatSleep(220); continue; }
                        if (hasPlayerClassPassive(p, 'qi_sovereign')) { addBattleLog(battle, `🌌 气压诸天被动【诸天】：免疫了【${m.name}】的【魂力摆渡】机制斩杀！`); renderRunView(); await combatSleep(220); continue; }
                        p.hp = 0;
                        playSingleImpactVfx(pRect, 'doomsday', '💀 魂力摆渡·斩杀!');
                        addBattleLog(battle, `💀 【${m.name}】释放【魂力摆渡】触发 10% 斩杀判定，直接斩杀了你！`);
                        renderRunView();
                        if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    } else {
                        const dmg = Math.max(1, Math.round(mpSpent * 0.10));
                        playSingleImpactVfx(pRect, 'arcane_beam', `👻 摆渡 -${dmg}`);
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        addBattleLog(battle, `👻 【${m.name}】释放【魂力摆渡】（耗蓝 ${mpSpent}，未触发斩杀），造成 ${actual} 点伤害！`);
                    }
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(240); continue;
                }
                if (m.id === 'ten_thousand_curses' && m.intentType === 'debuff') {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【万咒】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('poison_splash');
                    playSingleImpactVfx(pRect, 'poison', '☠️ 万咒降临!');
                    const cnt = 10 + (skillLv - 1) * 3;
                    for (let i = 0; i < cnt; i++) {
                        const r = Math.random();
                        if (r < 0.34) {
                            battle.playerBleedStacks = (battle.playerBleedStacks || 0) + 1;
                            battle.playerBleedDmg = Math.max(battle.playerBleedDmg || 0, Math.max(1, Math.round(m.spi * 0.25)));
                        } else if (r < 0.68) {
                            battle.playerPoisonStacks = (battle.playerPoisonStacks || 0) + 1;
                        } else {
                            battle.playerMiasmaStacks = (battle.playerMiasmaStacks || 0) + 1;
                            battle.playerMiasmaDmg = Math.max(battle.playerMiasmaDmg || 0, Math.max(1, Math.round(m.maxMp * 0.02)));
                        }
                    }
                    addBattleLog(battle, `☠️ 【${m.name}】释放【万咒 Lv.${skillLv}】：对你施加了 ${cnt} 层随机负面 Debuff！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'ten_thousand_curses' && m.intentType === 'atk_skill') {
                    const totalD = (battle.playerBleedStacks || 0) + (battle.playerPoisonStacks || 0) + (battle.playerMiasmaStacks || 0);
                    const keepPct = Math.min(0.50, (skillLv - 1) * 0.10);
                    const extraDmgMult = skillLv > 6 ? (1 + (skillLv - 6) * 0.10) : 1.0;
                    const rawBurst = Math.max(1, Math.round(totalD * m.spi * extraDmgMult));
                    const dmg = calcDamageWithDefense(rawBurst, effDef, false, 1.0);
                    playSignatureSfx('doomsday_laser');
                    playSingleImpactVfx(pRect, 'poison', `💥 咒力爆发 -${dmg}`);
                    const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                    battle.playerBleedStacks = Math.floor((battle.playerBleedStacks || 0) * keepPct);
                    battle.playerPoisonStacks = Math.floor((battle.playerPoisonStacks || 0) * keepPct);
                    battle.playerMiasmaStacks = Math.floor((battle.playerMiasmaStacks || 0) * keepPct);
                    addBattleLog(battle, `💥 【${m.name}】释放【咒力爆发 Lv.${skillLv}】（引爆 ${totalD} 层Debuff，保留 ${Math.round(keepPct * 100)}%），对你造成 ${actual} 点伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(260); continue;
                }
                if (m.id === 'end_soundwave' && m.intentType === 'buff') {
                    playSignatureSfx('sonic_wave');
                    playSingleImpactVfx(mRect, 'sonic', '🔊 净化心灵');
                    playSingleImpactVfx(pRect, 'sonic', '🔊 驱散!');
                    m.erosionStacks = 0; m.bleedStacks = 0; m.poisonStacks = 0; m.miasmaStacks = 0;
                    const pBuffKeys = ['playerShield', 'superArmorTurns', 'empowerTurns', 'frenzyTurns', 'bloodthirstTurns', 'piercingTurns', 'arrowRainTurns', 'playerStrBuff', 'condenseTurns', 'swiftMotionTurns', 'battleSenseTurns', 'slipperyFootTurns'].filter(k => (battle[k] || 0) > 0);
                    const dispelCnt = Math.min(3, 1 + (skillLv - 1));
                    let dispelled = 0;
                    for (let i = 0; i < dispelCnt && pBuffKeys.length > 0; i++) {
                        const idx = Math.floor(Math.random() * pBuffKeys.length);
                        const k = pBuffKeys.splice(idx, 1)[0];
                        battle[k] = 0;
                        dispelled += 1;
                    }
                    addBattleLog(battle, `🔊 【${m.name}】释放【净化心灵 Lv.${skillLv}】：净化自身负面状态，并驱散了你身上 ${dispelled} 个增益 Buff！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'end_soundwave' && m.intentType === 'debuff') {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【诡异波动】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('sonic_wave');
                    playSingleImpactVfx(pRect, 'sonic', '〰️ 诡异波动!');
                    const layers = rollDestinyInt(3, 5, false, p) + (skillLv - 1) * 2;
                    for (let i = 0; i < layers; i++) {
                        const r = Math.random();
                        if (r < 0.35) {
                            battle.playerBleedStacks = (battle.playerBleedStacks || 0) + 1;
                            battle.playerBleedDmg = Math.max(battle.playerBleedDmg || 0, Math.max(1, Math.round(m.spi * 0.3)));
                        } else if (r < 0.70) {
                            battle.playerPoisonStacks = (battle.playerPoisonStacks || 0) + 1;
                        } else {
                            battle.playerMiasmaStacks = (battle.playerMiasmaStacks || 0) + 1;
                            battle.playerMiasmaDmg = Math.max(battle.playerMiasmaDmg || 0, Math.max(1, Math.round(m.maxMp * 0.02)));
                        }
                    }
                    addBattleLog(battle, `〰️ 【${m.name}】释放【诡异波动 Lv.${skillLv}】：为你随机叠加了 ${layers} 层负面 Debuff（流血/剧毒/蔓延）！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'end_soundwave' && m.intentType === 'atk_skill') {
                    const totalDebuffs = Math.max(1, (battle.playerBleedStacks || 0) + (battle.playerPoisonStacks || 0) + (battle.playerMiasmaStacks || 0) + (battle.kingWeakenPct > 0 ? 1 : 0) + (battle.playerSpdDebuffPct > 0 ? 1 : 0));
                    const rawRes = totalDebuffs * m.spi;
                    const dmg = calcDamageWithDefense(rawRes, effDef, false, 1.0);
                    playSignatureSfx('sonic_wave');
                    playSingleImpactVfx(pRect, 'sonic', `💥 -${dmg}`);
                    const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                    addBattleLog(battle, `💥 【${m.name}】释放【共鸣声波】（引爆 ${totalDebuffs} 层Debuff × 精神 ${m.spi}），对你造成 ${actual} 点伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(240); continue;
                }
                if (m.id === 'end_demise' && m.intentType === 'summon') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '📯 诡异声波!');
                    const swLv = skillLv + 5;
                    const summoned = createMonsterInstance('end_soundwave', swLv, 1.0, true);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `📯 【${m.name}】释放【诡异声波 Lv.${skillLv}】，召唤了首领【末地声波 Lv.${swLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'end_demise' && m.intentType === 'buff') {
                    playSignatureSfx('buff_power');
                    playSingleImpactVfx(mRect, 'buff', '🧠 精神同步!');
                    const boost = Math.max(1, Math.round(m.spi));
                    const hpMpBoost = boost * 10;
                    getAliveMonsters(battle).forEach(ally => {
                        if (ally.uid === m.uid) return;
                        if (!ally._endMindSynced) {
                            ally._endMindSynced = true;
                            ally.baseMaxHp = (ally.baseMaxHp || ally.maxHp) + hpMpBoost;
                            ally.maxHp += hpMpBoost;
                            ally.hp += hpMpBoost;
                            ally.maxMp = (ally.maxMp || 0) + hpMpBoost;
                            ally.mp = (ally.mp || 0) + hpMpBoost;
                            ally.baseAtk = (ally.baseAtk || ally.atk) + boost;
                            ally.baseDef = (ally.baseDef || ally.def) + boost;
                            ally.baseSpd = (ally.baseSpd || ally.spd) + boost;
                            ally.baseSpi = (ally.baseSpi || ally.spi) + boost;
                            ally.hit = (ally.hit || 0) + boost;
                            ally.eva = (ally.eva || 0) + boost;
                            ally.enemyMindSyncBonus = boost;
                        }
                    });
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🧠 【${m.name}】释放【精神同步 Lv.${skillLv}】：敌方其他友方全属性 +${boost}（血/蓝 +${hpMpBoost}）！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'end_demise' && m.intentType === 'atk_skill') {
                    const mult = 5 + (skillLv - 1) * 2;
                    const rawFinal = m.spi * mult;
                    const dmg = calcDamageWithDefense(rawFinal, effDef, false, 1.0);
                    playSignatureSfx('doomsday_laser');
                    playSingleImpactVfx(pRect, 'doomsday', `☄️ 终焉 -${dmg}`);
                    const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                    addBattleLog(battle, `☄️ 【${m.name}】释放终极技能【终焉 Lv.${skillLv}】（精神×${mult}），对你造成 ${actual} 点毁灭性伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(320); continue;
                }
                if (m.id === 'esper_elite' && m.intentType === 'debuff') {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【强制回合】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('sonic_wave');
                    playSingleImpactVfx(pRect, 'sonic', '⚖️ 强制回合!');
                    battle.forcedTurnBasedTurns = 3;
                    addBattleLog(battle, `⚖️ 【${m.name}】释放【强制回合】：取消速度的多动影响，强制进行 3 回合回合制！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'esper_elite' && m.intentType === 'atk_skill') {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【动的是gay】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('ghost_wail');
                    playSingleImpactVfx(pRect, 'arcane_beam', '🌈 动的是gay!');
                    battle.playerGayDebuff = {
                        casterSpi: m.spi,
                        mult: 1 + (skillLv - 1) * 0.5,
                        maxTriggers: 3 + (skillLv - 1)
                    };
                    addBattleLog(battle, `🌈 【${m.name}】对你施加 Debuff【动的是gay Lv.${skillLv}】：你每次行动将受到精神差×${battle.playerGayDebuff.mult.toFixed(1)} 伤害（每回合最多触发 ${battle.playerGayDebuff.maxTriggers} 次）！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'law_manipulator' && m.intentType === 'def_skill') {
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(mRect, 'shield', '✨ 无敌!');
                    const invTurns = 1 + Math.floor(skillLv / 3);
                    m.invincibleTurns = invTurns;
                    addBattleLog(battle, `✨ 【${m.name}】释放【无敌 Lv.${skillLv}】：在 ${invTurns} 回合内不受任何伤害与负面效果影响！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'law_manipulator' && m.intentType === 'summon') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '📯 召唤异能者');
                    const summoned = createMonsterInstance('esper_elite', skillLv, 1.0, true);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `📯 【${m.name}】释放【召唤异能者 Lv.${skillLv}】，召唤了 1 名【异能者 Lv.${skillLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'visiting_demon_king' && m.intentType === 'def_skill') {
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(mRect, 'shield', '🛡️ 憋屈反击姿态');
                    m.demonKingBiequTurns = 3;
                    m.demonKingDefPct = 50 + (skillLv - 1) * 20;
                    m.demonKingCounterChance = 50 + (skillLv - 1) * 10;
                    m.demonKingCounterMult = 1.0 + (skillLv - 1) * 0.5;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🛡️ 【${m.name}】释放【憋屈 Lv.${skillLv}】：防御+${m.demonKingDefPct}%，受击有 ${m.demonKingCounterChance}% 几率反击造成防御×${m.demonKingCounterMult} 伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'visiting_demon_king' && m.intentType === 'buff') {
                    playSignatureSfx('taunt_roar');
                    playSingleImpactVfx(mRect, 'buff', '🔥 忆往昔!');
                    m.demonKingBuffUsed = true;
                    m.demonKingAtkPct = (m.demonKingAtkPct || 0) + 100 + (skillLv - 1) * 50;
                    m.critRateBonus = (m.critRateBonus || 0) + 30 + (skillLv - 1) * 10;
                    if (m.critRateBonus >= 100) {
                        m.critDmgBonus = (m.critDmgBonus || 0) + m.critRateBonus;
                        addBattleLog(battle, `🔥 【${m.name}】释放【忆往昔 Lv.${skillLv}】：暴击率达 ${m.critRateBonus}%（已 100% 转换为 +${m.critRateBonus}% 暴击伤害）！`);
                    } else {
                        addBattleLog(battle, `🔥 【${m.name}】释放【忆往昔 Lv.${skillLv}】：攻击力+${m.demonKingAtkPct}%，暴击率提升至 ${m.critRateBonus}%！`);
                    }
                    recalcMonstersDynamicStats(battle);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'wolf_god' && m.intentType === 'summon') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '🐺 封王!');
                    const wkLv = Math.max(1, m.level - 5);
                    const isMutant = Math.random() < 0.05;
                    const summoned = createMonsterInstance(isMutant ? 'mutant_wolf_king' : 'wolf_king', wkLv, 1.0, true);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🐺 【${m.name}】释放【封王】，召唤了 1 只【${summoned.name} Lv.${wkLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'wolf_god' && m.intentType === 'buff') {
                    playSignatureSfx('buff_power');
                    playSingleImpactVfx(mRect, 'buff', '🐺 团结分摊');
                    const top3 = [...getAliveMonsters(battle)].sort((a, b) => b.hp - a.hp).slice(0, 3);
                    top3.forEach(u => { u.unityShared = true; });
                    addBattleLog(battle, `🐺 【${m.name}】释放【团结】：场上最高生命的 ${top3.length} 个单位将平摊受到的伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'thief_god' && m.intentType === 'summon') {
                    if (m.stolenCoins > 0) {
                        playSignatureSfx('coin_steal');
                        playSingleImpactVfx(mRect, 'summon', '🪙 撒豆成兵');
                        const spend = Math.max(1, Math.round(m.stolenCoins * 0.10));
                        m.stolenCoins = Math.max(0, m.stolenCoins - spend);
                        const soldier = createMonsterInstance('bronze_soldier', spend, 1.0, true);
                        battle.monsters.push(soldier);
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `🪙 【${m.name}】释放【撒豆成兵】：消耗 ${spend} 铜币，召唤了【${soldier.name}（HP:${soldier.maxHp} 攻:${soldier.atk}）】！`);
                        applyPlayerLawPassiveToMonster();
                        renderRunView(); await combatSleep(240); continue;
                    } else {
                        m.intentType = 'attack';
                    }
                }
                if (m.id === 'bone_emperor' && m.intentType === 'buff') {
                    playSignatureSfx('doomsday_laser');
                    playSingleImpactVfx(mRect, 'buff', '👑 皇之领域!');
                    m.boneDomainStacks = (m.boneDomainStacks || 0) + 1;
                    m.maxHp = Math.round(m.maxHp * 1.2);
                    m.hp = Math.round(m.hp * 1.2);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `👑 【${m.name}】消耗 50% 蓝量释放【皇之领域】：自身全属性提升 +20%！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'bone_emperor' && m.intentType === 'atk_skill') {
                    playSignatureSfx('buff_power');
                    playSingleImpactVfx(mRect, 'buff', '🧱 力大飞砖!');
                    m.boneBrickBuff = true;
                    addBattleLog(battle, `🧱 【${m.name}】开启【力大飞砖】：普通攻击变为全体伤害，且伤害 +20%！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }

                if (m.intentType === 'def_skill' && m.id === 'disturbed_bear') {
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(mRect, 'shield', '🐻 生闷气!');
                    m.bearAngryTurns = 3;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🛡️ 【${m.name}】消耗蓝量释放【生闷气】：防御力 +50% 持续 3 回合，期间受击有 30% 几率反击！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'summon' && m.id === 'wolf_king') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '📯 狼王呼唤');
                    const summoned = createMonsterInstance('wolf_pack', skillLv);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `📯 【${m.name}】释放【狼王呼唤 Lv.${skillLv}】，召唤了 1 只【群狼 Lv.${skillLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'summon' && m.id === 'mutant_wolf_king') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '🌕 变异呼唤');
                    const summoned = createMonsterInstance('werewolf_elite', skillLv, 1.0, true);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🌕 【${m.name}】消耗双倍蓝量释放【狼王呼唤(变异) Lv.${skillLv}】，召唤了 1 只【狼人 Lv.${skillLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'buff' && m.id === 'mutant_wolf_king') {
                    playSignatureSfx('taunt_roar');
                    playSingleImpactVfx(mRect, 'sonic', '🐺 狼王咆哮!');
                    getAliveMonsters(battle).forEach(ally => {
                        ally.critRateBonus = (ally.critRateBonus || 0) + 30;
                        ally.critDmgBonus = (ally.critDmgBonus || 0) + 50;
                    });
                    if (!(battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0)) battle.playerSpdDebuffPct = 20;
                    addBattleLog(battle, `🐺 【${m.name}】释放【狼王咆哮】：敌方全体暴击率+30%、暴击伤害+50%，我方速度固定 -20%！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'summon' && m.id === 'bandit_chief') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '🏴‍☠️ 召唤山贼');
                    const summoned = createMonsterInstance('bandit_normal', skillLv);
                    battle.monsters.push(summoned);
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `🏴‍☠️ 【${m.name}】释放【召唤山贼 Lv.${skillLv}】，召唤了 1 名【山贼 Lv.${skillLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'summon' && m.id === 'skeleton_summoner') {
                    playSignatureSfx('summon_portal');
                    playSingleImpactVfx(mRect, 'summon', '📯 召唤骷髅');
                    for (let i = 0; i < skillLv; i++) {
                        const summoned = createMonsterInstance('summoned_skeleton', 3);
                        battle.monsters.push(summoned);
                    }
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `📯 【${m.name}】释放【召唤骷髅怪 Lv.${skillLv}】，召唤了 ${skillLv} 只【骷髅怪 Lv.3】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.intentType === 'summon' && m.id === 'soul_fallen') {
                    playSignatureSfx('ghost_wail');
                    playSingleImpactVfx(mRect, 'summon', '👻 召唤残魂');
                    for (let i = 0; i < skillLv; i++) {
                        const summoned = createMonsterInstance('remnant_soul', skillLv);
                        battle.monsters.push(summoned);
                    }
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `👻 【${m.name}】释放【召唤残魂 Lv.${skillLv}】，召唤了 ${skillLv} 只【残魂 Lv.${skillLv}】！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }

                if (m.id === 'skeleton_summoner' && m.intentType === 'debuff') {
                    const chainMult = 3 + (skillLv - 1) * 1;
                    const rawChain = m.spi * chainMult;
                    const dmg = calcDamageWithDefense(rawChain, effDef, false, 1.0);
                    playSignatureSfx('chain_rattle');
                    playSingleImpactVfx(pRect, 'arcane_beam', `⛓️ -${dmg}`);
                    applyIncomingDamageToPlayer(battle, dmg, m);
                    addBattleLog(battle, `⛓️ 【${m.name}】释放【链接锁链 Lv.${skillLv}】（精神×${chainMult}），造成 ${dmg} 点伤害！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (battle.pendingCounterVisuals.length > 0) {
                        for (const cv of battle.pendingCounterVisuals) {
                            await combatSleep(500);
                            if (cv.kind === 'stress' && typeof playFollowUpQueueVfx === 'function') {
                                playFollowUpQueueVfx([{ uid: cv.uid, dmg: cv.dmg || 0, kind: 'stress', color: '#38bdf8', glow: '#0284c7', label: '应激', killed: false }], battle._capturedMonsterRectMap || null);
                            } else {
                                playSignatureSfx('slash_single');
                                const cvRect = typeof resolveMonsterVfxRect === 'function'
                                    ? resolveMonsterVfxRect(cv.uid, battle._capturedMonsterRectMap || null)
                                    : (typeof getElementCenterRect === 'function' ? getElementCenterRect(`monster-card-${cv.uid}`) : null);
                                if (cvRect && typeof playSingleImpactVfx === 'function') playSingleImpactVfx(cvRect, 'slash', cv.label);
                            }
                            triggerMonsterCardVisual(cv.uid, 'counter-hit-anim', `<span class="bg-sky-950 text-sky-300 border-sky-400">${cv.label}</span>`);
                            await combatSleep(300);
                        }
                    }
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    continue;
                }
                if (m.id === 'skeleton_king' && m.intentType === 'debuff' && !m.kingPressureUsed) {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { m.kingPressureUsed = true; addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【王之威压】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('taunt_roar');
                    playSingleImpactVfx(pRect, 'sonic', '👑 王之威压 -20%!');
                    m.kingPressureUsed = true;
                    battle.kingWeakenPct = 20;
                    addBattleLog(battle, `👑 【${m.name}】释放【王之威压】：我方全体全属性固定下降 -20%！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'skeleton_king' && m.intentType === 'buff') {
                    playSignatureSfx('buff_power');
                    playSingleImpactVfx(mRect, 'buff', '💪 力量加强');
                    const addStr = skillLv * 4 * (1 + bonusLayers) + chiefBonusLayers;
                    m.strBuffStacks = (m.strBuffStacks || 0) + addStr;
                    recalcMonstersDynamicStats(battle);
                    addBattleLog(battle, `💪 【${m.name}】释放【力量加强 Lv.${skillLv}】：自身力量主属性 +${addStr}（当前攻击力提升至 ${m.atk}）！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'soul_manipulator' && m.intentType === 'debuff') {
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) { addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【鬼气蔓延】！`); renderRunView(); await combatSleep(200); continue; }
                    playSignatureSfx('ghost_wail');
                    playSingleImpactVfx(pRect, 'poison', '👻 鬼气蔓延!');
                    const pct = 0.02 + (skillLv - 1) * 0.01;
                    const maxCap = isDebuffCapRemoved(battle) ? 9999 : (3 + (skillLv - 1));
                    const addCnt = 1 + bonusLayers;
                    battle.playerMiasmaStacks = Math.min(maxCap, (battle.playerMiasmaStacks || 0) + addCnt);
                    battle.playerMiasmaDmg = Math.max(1, Math.round(m.maxMp * pct));
                    addBattleLog(battle, `👻 【${m.name}】释放【鬼气蔓延 Lv.${skillLv}】：对你叠加至 ${battle.playerMiasmaStacks} 层（每回合造成 ${battle.playerMiasmaDmg * battle.playerMiasmaStacks} 点无视防御伤害）！`);
                    applyPlayerLawPassiveToMonster();
                    renderRunView(); await combatSleep(240); continue;
                }
                if (m.id === 'skeleton_archmage' && m.intentType === 'debuff') {
                    playSignatureSfx('arcane_beam');
                    playSingleImpactVfx(pRect, 'arcane_beam', '🌊 魔力冲刷!');
                    if (battle.enemyManaMarkStacks > 0) {
                        battle.enemyManaMarkStacks = 0;
                        const burstDmg = Math.round(m.spi * 2);
                        applyIncomingDamageToPlayer(battle, burstDmg, m);
                        addBattleLog(battle, `🌊 【${m.name}】释放【魔力冲刷 Lv.${skillLv}】立刻使魔力印记满层引爆，造成 ${burstDmg} 点伤害！`);
                    }
                    if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                        addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【魔力冲刷】Debuff！`);
                    } else {
                        battle.enemyManaFlushStacks = Math.min(2, (battle.enemyManaFlushStacks || 0) + 1);
                        battle.enemyManaFlushTurns = 2 + (skillLv - 1);
                        addBattleLog(battle, `🌀 【魔力冲刷】生效（持续 ${battle.enemyManaFlushTurns} 回合）：每次攻击叠 ${Math.pow(2, battle.enemyManaFlushStacks)} 层魔力印记！`);
                    }
                    applyPlayerLawPassiveToMonster();
                    renderRunView();
                    if (isPlayerTrulyDefeated(battle)) { battle.isEnemyTurnAnimating = false; handlePlayerDefeated(m.id); return; }
                    await combatSleep(240); continue;
                }

           const isSureHitEnemy = (m.id === 'mist_man' || m.id === 'mist_beast' || m.id === 'info_cocoon_calamity' || getAliveMonsters(battle).some(x => x.id === 'trisolaris_hero'));
           const hitRes = isSureHitEnemy ? { isDodged: false, dmgMult: 1.0, tag: '' } : checkPlayerDodgeAndReact(battle, m);

                let critMult = 1.0;
                let critTag = '';
                if (m.critRateBonus && m.critRateBonus > 0 && (Math.random() * 100) < m.critRateBonus) {
                    critMult = 1.5 + ((m.critDmgBonus || 0) / 100);
                    critTag = ` [暴击×${critMult.toFixed(1)}]`;
                }
                const finalHitMult = hitRes.dmgMult * critMult;

                if (hitRes.isDodged) {
                    playSignatureSfx((battle.battleSenseTurns || 0) > 0 ? 'wuxia_dash' : 'stealth_vanish');
                    spawnFloatingNumber(pRect.cx, pRect.cy - 10, '💨 闪避!', '#38bdf8', '#0284c7', 15);
                    addBattleLog(battle, `💨 【${m.name}】发动 ${m.intent}${multiActTag}，被你成功闪避！`);
                    if (hasPlayerClassPassive(p, 'arrow_sun_moon')) {
                        battle.arrowSunMoonNextBonusActs = (battle.arrowSunMoonNextBonusActs || 0) + 1;
                    }
                } else {
                    if (m.id === 'visiting_demon_king' && m.intentType === 'atk_skill') {
                        // 探亲的妖王【妖王三拳】：真实 3 次重拳冲击波演出！
                        const punchMult = 1.5 + (skillLv - 1) * 0.5;
                        const segDmgs = [];
                        let totalPunchDmg = 0;
                        for (let pIdx = 0; pIdx < 3; pIdx++) {
                            const segHit = checkPlayerDodgeAndReact(battle, m);
                            const segDmg = segHit.isDodged ? 0 : calcDamageWithDefense(m.atk * punchMult, effDef, false, segHit.dmgMult * critMult);
                            segDmgs.push(segDmg);
                        }
                        
                        await playMonsterComboVisual(m, 3, 'fist_smash', segDmgs, '👊 妖王三拳 ×3!');
                        if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                        for (const segDmg of segDmgs) {
                            if (p.hp <= 0) break;
                            totalPunchDmg += applyIncomingDamageToPlayer(battle, segDmg, m);
                        }
                        addBattleLog(battle, `👊 【${m.name}】轰出【妖王三拳 Lv.${skillLv}】${multiActTag}，连续 3 拳共造成 ${totalPunchDmg} 点伤害${critTag}！`);
                    } else if ((m.id === 'dart_frog_elite' || m.id === 'ten_thousand_poison_toad') && m.intentType === 'atk_skill') {
                        playSignatureSfx('poison_splash');
                        playSingleImpactVfx(pRect, 'poison', '🐸 毒箭连发!');
                        const addLayers = 3 + (skillLv - 1);
                        const trigCnt = 1 + Math.floor(skillLv / 3);
                        triggerMonsterPoisonOnPlayer(battle, m, addLayers, true, trigCnt);
                    } else if ((m.id === 'wandering_soul' || m.id === 'soul_manipulator') && m.intentType === 'atk_skill') {
                        const mult = 3 + (skillLv - 1);
                        const spiDiff = Math.max(1, m.spi - combatD.spi);
                        const rawDmg = spiDiff * mult;
                        const dmg = calcDamageWithDefense(rawDmg, effDef, false, finalHitMult);
                        playSignatureSfx('ghost_wail');
                        playSingleImpactVfx(pRect, 'shadow_blade', `👻 -${dmg}`);
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        addBattleLog(battle, `👻 【${m.name}】释放【鬼刺 Lv.${skillLv}】${multiActTag}造成 ${actual} 点伤害${critTag}！`);
                    } else if (m.id === 'soul_fallen' && m.intentType === 'atk_skill') {
                        const costPct = 0.10 + (skillLv - 1) * 0.02;
                        const aliveSummons = getAliveSummons(battle);
                        const isSingleTarget = aliveSummons.length === 0;
                        const rawBurst = Math.max(1, Math.round(m.maxMp * costPct * (isSingleTarget ? 2 : 1)));
                        const pDmg = calcDamageWithDefense(rawBurst, effDef, false, finalHitMult);
                        playSignatureSfx('doomsday_laser');
                        playSingleImpactVfx(pRect, 'arcane_beam', `💥 魂力 -${pDmg}`);
                        const actual = applyIncomingDamageToPlayer(battle, pDmg, m, true);
                        aliveSummons.forEach(s => {
                            const sEmpMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);
                            const sDmg = calcDamageWithDefense(rawBurst, Math.round(s.def * sEmpMult), false, 1.0);
                            s.hp = Math.max(0, s.hp - sDmg);
                        });
                        addBattleLog(battle, `💥 【${m.name}】释放【魂力爆发 Lv.${skillLv}】（消耗${Math.round(costPct * 100)}%蓝量${isSingleTarget ? '，单体2倍' : ''}），对你造成 ${actual} 点伤害！`);
                    } else if (m.id === 'skeleton_archmage' && m.intentType === 'atk_skill') {
                        // 骷髅魔导师【魔力乱舞】：真实 1~8 发奥术飞弹逐发演出！
                        const minHits = 2 + Math.floor((skillLv - 1) / 3);
                        const maxHits = 4 + (skillLv - 1);
                        const hits = rollDestinyInt(minHits, maxHits, true, p);
                        const totalRaw = m.spi * (3.0 + (skillLv - 1) * 0.5);
                        const singleRaw = Math.max(1, Math.round(totalRaw / hits));
                        const segDmgs = [];
                        for (let h = 0; h < hits; h++) {
                            const segHit = checkPlayerDodgeAndReact(battle, m);
                            segDmgs.push(segHit.isDodged ? 0 : calcDamageWithDefense(singleRaw, effDef, false, segHit.dmgMult * critMult));
                        }
                        await playMonsterComboVisual(m, hits, 'magic_bolt', segDmgs, `🔮 魔力乱舞 ×${hits}!`);
                        if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                        let totalArchDmg = 0;
                        for (const segDmg of segDmgs) {
                            if (p.hp <= 0) break;
                            const actual = applyIncomingDamageToPlayer(battle, segDmg, m);
                            totalArchDmg += actual;
                            if (actual > 0) addArchmageManaMarkOnPlayer(battle, m);
                        }
                        addBattleLog(battle, `🔮 【${m.name}】释放【魔力乱舞 Lv.${skillLv}(${hits}段)】，共造成 ${totalArchDmg} 点伤害！`);
                    } else if (m.id === 'rookie_doom' && m.intentType === 'atk_skill') {
                        // 新手末路【连击】：真正连续攻击 10 次！（10 道递升刀光 + 10 声连斩 + 10 次跳字！）
                        let totalHitDmg = 0;
                        const singleRaw = Math.max(1, Math.round(m.atk * 0.1));
                        const segDmgs = [];
                        for (let hitIdx = 0; hitIdx < 10; hitIdx++) {
                            const segHit = checkPlayerDodgeAndReact(battle, m);
                            const segDmg = segHit.isDodged ? 0 : calcDamageWithDefense(singleRaw, effDef, false, segHit.dmgMult * critMult);
                            segDmgs.push(segDmg);
                            if (segDmg > 0) {
                                totalHitDmg += segDmg;
                                m.brutalStacks += 1 + chiefBonusLayers;
                            }
                        }
                        await playMonsterComboVisual(m, 10, 'blade_combo', segDmgs, '⚔️ 连击 ×10连斩!');
                        if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                        for (const segDmg of segDmgs) {
                            if (p.hp <= 0) break;
                            applyIncomingDamageToPlayer(battle, segDmg, m);
                        }
                        
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `⚔️ 【${m.name}】释放【连击(10段)】，连续劈砍 10 次共造成 ${totalHitDmg} 点伤害！`);
                    } else if (m.id === 'rookie_doom') {
                        // 新手末路被动【双击】：真实 2 连重斩！
                        let totalDoubleDmg = 0;
                        const segDmgs = [];
                        for (let hitIdx = 0; hitIdx < 2; hitIdx++) {
                            const segHit = checkPlayerDodgeAndReact(battle, m);
                            const segDmg = segHit.isDodged ? 0 : calcDamageWithDefense(m.atk * 1.5, effDef, false, segHit.dmgMult * critMult);
                            segDmgs.push(segDmg);
                            if (segDmg > 0) {
                                totalDoubleDmg += segDmg;
                                m.brutalStacks += 1 + chiefBonusLayers;
                            }
                        }
                        await playMonsterComboVisual(m, 2, 'heavy_slash', segDmgs, '⚔️ 双击 ×2!');
                        if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                        for (const segDmg of segDmgs) {
                            if (p.hp <= 0) break;
                            applyIncomingDamageToPlayer(battle, segDmg, m);
                        }
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `⚔️ 【${m.name}】触发被动【双击】连续攻击 2 次，共造成 ${totalDoubleDmg} 点伤害！`);
                    } else if ((m.id === 'lone_wolf' || m.id === 'werewolf_elite') && m.intentType === 'debuff') {
                        const dmgMult = 1 + (skillLv - 1) * 0.5;
                        const bleedPct = 0.30 + (skillLv - 1) * 0.10;
                        const rawSkillAtk = m.atk * dmgMult;
                        const dmg = calcDamageWithDefense(rawSkillAtk, effDef, false, finalHitMult);
                        playSignatureSfx('bite_chomp');
                        playSingleImpactVfx(pRect, 'bite', dmg > 0 ? `🩸 -${dmg}` : '🛡️0');
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        if (actual > 0) {
                            const maxB = isDebuffCapRemoved(battle) ? 9999 : 3;
                            if (!(battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0)) {
                                battle.playerBleedStacks = Math.min(maxB, battle.playerBleedStacks + 1 + bonusLayers);
                                battle.playerBleedDmg = Math.max(1, Math.round(actual * bleedPct));
                            }
                            addBattleLog(battle, `🐺 【${m.name}】使用【撕咬 Lv.${skillLv}】造成 ${actual} 点伤害${critTag}，并施加【流血(${battle.playerBleedStacks}层，每回${battle.playerBleedDmg}点)】！`);
                        } else {
                            addBattleLog(battle, `🛡️ 【${m.name}】使用【撕咬 Lv.${skillLv}】未破防（造成 0 点伤害）！`);
                        }
                    } else if (m.id === 'bandit_normal' && m.intentType === 'atk_skill') {
                        const dmg = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                        playSignatureSfx('coin_steal');
                        playSingleImpactVfx(pRect, 'coins', dmg > 0 ? `-${dmg}` : '🛡️0');
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        if (actual > 0) {
                            const steal = Math.min(p.coins, Math.round(actual * 0.5));
                            p.coins -= steal;
                            m.stolenCoins += steal;
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `💰 【${m.name}】使用【偷钱】造成 ${actual} 点伤害，偷走 ${steal} 铜币（叠加【赃款】攻击-${steal}）！`);
                        } else {
                            addBattleLog(battle, `🛡️ 【${m.name}】使用【偷钱】未破防（造成 0 点伤害）！`);
                        }
                    } else if (m.id === 'robber_elite' && m.intentType === 'atk_skill') {
                        const dmg = calcDamageWithDefense(m.atk * 1.2, effDef, false, finalHitMult);
                        playSignatureSfx('coin_steal');
                        playSingleImpactVfx(pRect, 'axe_cleave', dmg > 0 ? `🏴‍☠️ -${dmg}` : '🛡️0');
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        if (actual > 0) {
                            const rob = Math.min(p.coins, Math.round(actual * 0.5));
                            p.coins -= rob;
                            m.stolenCoins += rob + chiefBonusLayers;
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `🏴‍☠️ 【${m.name}】使用【打抢】造成 ${actual} 点伤害，抢走 ${rob} 铜币（叠加【见钱眼开】）！`);
                        } else {
                            addBattleLog(battle, `🛡️ 【${m.name}】使用【打抢】未破防（造成 0 点伤害）！`);
                        }
                    } else if (m.id === 'plague_calamity') {
                        const thresh = 5 + (skillLv - 1);
                        const aliveCnt = getAliveMonsters(battle).length;
                        if (aliveCnt < thresh) {
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', '👥 召唤群众 ×10');
                            const sumLv = skillLv * 2;
                            for (let i = 0; i < 10; i++) battle.monsters.push(createMonsterInstance('crowd_elite', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `☣️ 【${m.name}】释放【群众 Lv.${skillLv}】：敌方人数不足 ${thresh} 人，召唤了 10 个【群众 Lv.${sumLv}】！`);
                        } else {
                            const dmg = calcDamageWithDefense(m.spi, effDef, false, finalHitMult);
                            playSignatureSfx('poison_splash');
                            playSingleImpactVfx(pRect, 'poison', `☣️ -${dmg}`);
                            const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                            addBattleLog(battle, `☣️ 【${m.name}】释放瘟疫冲击，造成 ${actual} 点伤害！`);
                        }
                    } else if (m.id === 'plague_kin') {
                        const viruses = getAliveMonsters(battle).filter(x => x.id === 'virus');
                        const corpses = battle.monsters.filter(x => x.isCorpse);
                        if (getAliveMonsters(battle).length < 40) {
                            const sumLv = skillLv * 2;
                            battle.monsters.push(createMonsterInstance('virus', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', '🦠 召唤病毒');
                            addBattleLog(battle, `🦠 【${m.name}】释放【召唤病毒 Lv.${skillLv}】：场上不足40怪，必定召唤 1 只【病毒 Lv.${sumLv}】！`);
                        } else if (viruses.length > 0 && corpses.length > 0 && Math.random() < 0.45) {
                            viruses[0].hp = 0; viruses[0].isCorpse = true;
                            const cIdx = battle.monsters.indexOf(corpses[0]);
                            if (cIdx >= 0) battle.monsters.splice(cIdx, 1);
                            const sumLv = skillLv * 2;
                            battle.monsters.push(createMonsterInstance('virus_puppet', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', '🧬 病毒傀儡');
                            addBattleLog(battle, `🧬 【${m.name}】吞噬 1 个病毒与 1 具尸体，召唤了【病毒傀儡 Lv.${sumLv}】！`);
                        } else if ((m.plagueStacks || 0) > 0 && Math.random() < 0.35) {
                            battle.playerPlagueStacks = (battle.playerPlagueStacks || 0) + m.plagueStacks;
                            getAliveMonsters(battle).forEach(x => { if (x.id !== 'plague_kin') x.plagueStacks = (x.plagueStacks || 0) + m.plagueStacks; });
                            playSignatureSfx('poison_splash');
                            playSingleImpactVfx(pRect, 'poison', `☣️ +${m.plagueStacks}层`);
                            addBattleLog(battle, `☣️ 【${m.name}】释放【瘟疫扩散】：为全场所有人额外施加 ${m.plagueStacks} 层【瘟疫】！`);
                        } else {
                            const sumLv = skillLv * 2;
                            battle.monsters.push(createMonsterInstance('virus', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', '🦠 召唤病毒');
                            addBattleLog(battle, `🦠 【${m.name}】释放【召唤病毒 Lv.${skillLv}】：召唤了 1 只【病毒 Lv.${sumLv}】！`);
                        }
                    } else if (m.id === 'crowd_elite') {
                        if (m.willConvertToKin || m.hp < m.maxHp * 0.30) {
                            const kin = createMonsterInstance('plague_kin', m.level, 1.0, true);
                            Object.assign(m, kin, { uid: m.uid, plagueStacks: m.plagueStacks || 0 });
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('buff_power');
                            playSingleImpactVfx(mRect, 'buff', '☣️ 怕死转化!');
                            addBattleLog(battle, `😱 【群众】生命低于 30% 触发【怕死】，成功转化为首领【瘟疫眷属 Lv.${m.level}】！`);
                        } else {
                            const crowdCnt = getAliveMonsters(battle).filter(x => x.id === 'crowd_elite').length;
                            const rawCrowd = Math.max(1, m.spi * crowdCnt);
                            const cRate = skillLv * 20;
                            let cMult = 1.0;
                            if (cRate >= 100 || Math.random() * 100 < cRate) {
                                cMult = 1.5 + Math.max(0, cRate - 100) / 100;
                            }
                            const dmg = calcDamageWithDefense(rawCrowd * cMult, effDef, false, finalHitMult);
                            playSignatureSfx('sonic_wave');
                            playSingleImpactVfx(pRect, 'sonic', `👥 -${dmg}`);
                            const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                            addBattleLog(battle, `👥 【${m.name}】发动【群众的力量 Lv.${skillLv}】（${crowdCnt}人协同），造成 ${actual} 点伤害！`);
                        }
                    } else if (m.id === 'virus_puppet') {
                        const dmg = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                        const totalPlague = (battle.playerPlagueStacks || 0) + getAliveMonsters(battle).reduce((s, x) => s + (x.plagueStacks || 0), 0);
                        const symDmg = calcDamageWithDefense(m.atk * totalPlague, effDef, false, 1.0);
                        playSignatureSfx('poison_splash');
                        playSingleImpactVfx(pRect, 'poison', `🦠 -${dmg + symDmg}`);
                        const actual = applyIncomingDamageToPlayer(battle, dmg + symDmg, m);
                        battle.playerPlagueStacks = (battle.playerPlagueStacks || 0) + 1;
                        addBattleLog(battle, `🦠 【${m.name}】攻击触发【有病】与【共生】，造成 ${actual} 点伤害并施加 1 层【瘟疫】！`);
                    } else if (m.id === 'time_abandoned') {
                        // 每回合随机移除 1-3 个 Debuff
                        const rmCnt = Math.floor(Math.random() * 3) + 1;
                        for (let rc = 0; rc < rmCnt; rc++) {
                            if (m.poisonStacks > 0) m.poisonStacks = Math.max(0, m.poisonStacks - 1);
                            else if (m.miasmaStacks > 0) m.miasmaStacks = Math.max(0, m.miasmaStacks - 1);
                            else if (m.erosionStacks > 0) m.erosionStacks = Math.max(0, m.erosionStacks - 1);
                            else if (m.plagueStacks > 0) m.plagueStacks = Math.max(0, m.plagueStacks - 1);
                        }
                        const dmg = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                        playSignatureSfx('shadow_blade');
                        playSingleImpactVfx(pRect, 'shadow_blade', `⏳ -${dmg}`);
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        addBattleLog(battle, `⏳ 【${m.name}】触发【时间冲刷】净化自身，并斩击造成 ${actual} 点伤害！`);
                    } else if (m.id === 'time_walker') {
                        const maxTrace = 3 + skillLv;
                        if ((m.timeTraceStacks || 0) < maxTrace && Math.random() < 0.5) {
                            m.timeTraceStacks = (m.timeTraceStacks || 0) + 1;
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('buff_power');
                            playSingleImpactVfx(mRect, 'buff', `⏳ 时间痕迹 ×${m.timeTraceStacks}`);
                            addBattleLog(battle, `⏳ 【${m.name}】释放【时间痕迹 Lv.${skillLv}】：攻击力大幅提升（${m.timeTraceStacks}/${maxTrace}层）！`);
                        } else {
                            const dmg = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                            playSignatureSfx('slash_heavy');
                            playSingleImpactVfx(pRect, 'sword_qi', `⏳ -${dmg}`);
                            const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                            addBattleLog(battle, `⏳ 【${m.name}】时空斩击对你造成 ${actual} 点伤害！`);
                        }
                    } else if (m.id === 'famine_disaster') {
                        const richList = getAliveMonsters(battle).filter(x => x.id === 'rich_man');
                        const starvList = getAliveMonsters(battle).filter(x => x.id === 'starving_civilian');
                        const anyOver10 = (battle.playerFamineStacks || 0) > 10 || getAliveMonsters(battle).some(x => (x.famineStacks || 0) > 10);
                        if (richList.length > starvList.length / 5 && richList.length >= 2) {
                            const killCnt = Math.floor(richList.length / 2);
                            for (let k = 0; k < killCnt; k++) { richList[k].hp = 0; }
                            const sumLv = skillLv * 2;
                            for (let k = 0; k < killCnt * 2; k++) battle.monsters.push(createMonsterInstance('starving_civilian', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', '⚖️ 平衡转化');
                            addBattleLog(battle, `⚖️ 【${m.name}】释放【平衡】：处决 ${killCnt} 个富人，召唤 ${killCnt * 2} 个【饥民 Lv.${sumLv}】！`);
                        } else if (anyOver10 && Math.random() < 0.30) {
                            const fDmg = calcDamageWithDefense(m.spi * Math.max(1, m.famineStacks || 1), effDef, false, finalHitMult);
                            playSignatureSfx('doomsday_laser');
                            playSingleImpactVfx(pRect, 'doomsday', `🍂 -${fDmg}`);
                            const actual = applyIncomingDamageToPlayer(battle, fDmg, m);
                            addBattleLog(battle, `🍂 【${m.name}】释放【饥荒之力】（自身 ${m.famineStacks || 1} 层），造成 ${actual} 点伤害！`);
                        } else if (Math.random() < 0.5) {
                            const sumLv = skillLv * 2;
                            const room = Math.max(0, 100 - getAliveMonsters(battle).length);
                            const addCnt = Math.min(5, room);
                            for (let k = 0; k < addCnt; k++) battle.monsters.push(createMonsterInstance('rich_man', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', addCnt > 0 ? `💰 召唤富人 ×${addCnt}` : '💰 场上已满');
                            addBattleLog(battle, addCnt > 0 ? `💰 【${m.name}】释放【召唤富人 Lv.${skillLv}】：召唤了 ${addCnt} 个【富人 Lv.${sumLv}】！` : `💰 【${m.name}】尝试召唤富人，但场上怪物已达100上限！`);
                        } else {
                            const sumLv = skillLv * 2;
                            const room = Math.max(0, 100 - getAliveMonsters(battle).length);
                            const addCnt = Math.min(10, room);
                            for (let k = 0; k < addCnt; k++) battle.monsters.push(createMonsterInstance('starving_civilian', sumLv, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            playSignatureSfx('summon_portal');
                            playSingleImpactVfx(mRect, 'summon', addCnt > 0 ? `🔥 召唤饥民 ×${addCnt}` : '🔥 场上已满');
                            addBattleLog(battle, addCnt > 0 ? `🔥 【${m.name}】释放【召唤饥民 Lv.${skillLv}】：召唤了 ${addCnt} 个【饥民 Lv.${sumLv}】！` : `🔥 【${m.name}】尝试召唤饥民，但场上怪物已达上限！`);
                        }
                    } else if (m.id === 'rich_man') {
                        const richCnt = getAliveMonsters(battle).filter(x => x.id === 'rich_man').length;
                        const starvListR = getAliveMonsters(battle).filter(x => x.id === 'starving_civilian');
                        const starvCnt = starvListR.length;
                        const castRate = starvCnt > richCnt * 2 ? 0.50 : (starvCnt > richCnt ? 0.30 : 0);
                        if (castRate > 0 && Math.random() < castRate) {
                            battle.playerFamineStacks = 0;
                            const rioters = starvListR.slice(0, 5);
                            let riotTotal = 0;
                            rioters.forEach(c => {
                                const rd = calcDamageWithDefense(c.atk, effDef, false, 1.0);
                                riotTotal += applyIncomingDamageToPlayer(battle, rd, c);
                            });
                            playSignatureSfx('taunt_roar');
                            playSingleImpactVfx(pRect, 'coins', `🍖 暴动 -${riotTotal}`);
                            addBattleLog(battle, `🍖 【${m.name}】释放【何不食肉糜】：驱使 ${rioters.length} 个【饥民】暴动造成 ${riotTotal} 点伤害！`);
                        } else {
                            const dmgR = calcDamageWithDefense(m.atk || m.spi || 1, effDef, false, finalHitMult);
                            const actualR = applyIncomingDamageToPlayer(battle, dmgR, m);
                            addBattleLog(battle, `💰 【${m.name}】攻击造成 ${actualR} 点伤害！`);
                        }
                    } else if (m.id === 'vampire_boss' || m.id === 'blood_clan_hero') {
                        const vampHeal = (rawAmt) => {
                            const lsPct = 0.50 + ((m.bloodFormTurns || 0) > 0 ? 0.50 : 0);
                            const g = Math.max(0, Math.round(rawAmt * lsPct));
                            if (g > 0) {
                                m.secondHpBar = (m.secondHpBar || 0) + g;
                                addBattleLog(battle, `🦇 【${m.name}】【真·吸血】吸收 ${g} 点生命转为第二血条（当前 ${Math.round(m.secondHpBar)}）！`);
                            }
                            return g;
                        };
                        if (m.id === 'blood_clan_hero' && m.intentType === 'buff') {
                            m.bloodFormTurns = 2;
                            addBattleLog(battle, `🩸 【${m.name}】开启【化血】（2回合）：【初拥】保底造成伤害，受伤 -50%，吸血 +50%！`);
                        } else if (m.intentType === 'atk_skill' && m.intent && m.intent.includes('初拥')) {
                            const mult = 1.0 + (skillLv - 1) * 0.10;
                            const rawEm = Math.max(1, Math.round((m.secondHpBar || 10) * mult));
                            let emDmg = calcDamageWithDefense(rawEm, effDef, false, finalHitMult);
                            if ((m.bloodFormTurns || 0) > 0 && emDmg <= 0) emDmg = 1;
                            const actual = applyIncomingDamageToPlayer(battle, emDmg, m);
                            if (actual > 0) {
                                vampHeal(actual);
                                const poisonT = (m.bloodFormTurns || 0) > 0 ? 20 : 10;
                                if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                    addBattleLog(battle, `🩸 【${m.name}】释放【初拥 Lv.${skillLv}】造成 ${actual} 点伤害，但【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【血毒】！`);
                                } else {
                                    battle.playerBloodPoisonTurns = battle.playerBloodPoisonTurns > 0 ? Math.min(battle.playerBloodPoisonTurns, poisonT) : poisonT;
                                    addBattleLog(battle, `🩸 【${m.name}】释放【初拥 Lv.${skillLv}】造成 ${actual} 点伤害，施加【血毒】（${poisonT} 回合后死亡）！`);
                                }
                            } else {
                                addBattleLog(battle, `🛡️ 【${m.name}】释放【初拥】，但未破防（0 伤害）！`);
                            }
                        } else if (m.id === 'vampire_boss' && m.intentType === 'atk_skill') {
                            const reqPct = Math.max(0.10, 0.70 - Math.floor((skillLv - 1) / 5) * 0.05);
                            const pStr = combatD.str || p.str || 1;
                            if (m.spd >= combatD.spd * reqPct && (m.dims?.str || m.atk) >= pStr * reqPct) {
                                const barPct = 0.10 + Math.floor((skillLv - 1) / 10) * 0.05;
                                const atkMult = 1.0 + (skillLv - 1) * 0.50;
                                const barDmg = calcDamageWithDefense(Math.round((m.secondHpBar || 0) * barPct), effDef, false, 1.0);
                                const trueAtkDmg = Math.max(1, Math.round(m.atk * atkMult));
                                const perHit = barDmg + trueAtkDmg;
                                let tot = 0;
                                for (let hi = 0; hi < 10; hi++) tot += applyIncomingDamageToPlayer(battle, perHit, m);
                                vampHeal(tot);
                                addBattleLog(battle, `🩸 【${m.name}】释放【死缠烂打 Lv.${skillLv}】判定成功，10 连击（第二血条扣防 + 攻击无视防御）共造成 ${tot} 点伤害！`);
                            } else {
                                addBattleLog(battle, `💨 【${m.name}】尝试【死缠烂打】，但速度/力量判定未达标！`);
                            }
                        } else if (m.id === 'blood_clan_hero' && m.intentType === 'atk_skill') {
                            const dmgMult = 1.0 + (skillLv - 1) * 0.50;
                            const rawD = calcDamageWithDefense(m.atk * dmgMult, effDef, false, finalHitMult);
                            const actual = applyIncomingDamageToPlayer(battle, rawD, m);
                            if (actual > 0) {
                                const bonusLs = 3.0 + Math.floor((skillLv - 1) / 10) * 0.50;
                                const extraH = Math.round(actual * (0.50 + ((m.bloodFormTurns || 0) > 0 ? 0.50 : 0)) * (1 + bonusLs));
                                m.secondHpBar = (m.secondHpBar || 0) + extraH;
                                addBattleLog(battle, `🩸 【${m.name}】释放【想喝血了 Lv.${skillLv}】造成 ${actual} 点伤害，吸血效果增幅吸取 ${extraH} 点至第二血条！`);
                            }
                        } else {
                            const rawB = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                            const actual = applyIncomingDamageToPlayer(battle, rawB, m);
                            if (actual > 0) vampHeal(actual);
                            addBattleLog(battle, `🦇 【${m.name}】攻击造成 ${actual} 点伤害！`);
                        }
                    } else if (m.id === 'blind_follow_calamity') {
                        const extraMpBase = getMonsterSkillMpCost(m);
                        if (m.intentType === 'summon' && m.intent && m.intent.includes('智者')) {
                            m.mp = Math.max(0, m.mp - extraMpBase * 2);
                            for (let k = 0; k < 3; k++) battle.monsters.push(createMonsterInstance('wise_man_hero', m.level, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `🧠 【盲从】消耗蓝量×3 召唤了 3 名【"智者"】！`);
                        } else if (m.intentType === 'summon') {
                            m.mp = Math.max(0, m.mp - extraMpBase * 9);
                            for (let k = 0; k < 10; k++) battle.monsters.push(createMonsterInstance('fool_elite', m.level, 1.0, true));
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `🤡 【盲从】消耗蓝量×10 召唤了 10 名【愚者】！`);
                        } else if (m.intentType === 'debuff') {
                            if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【盲从】的【引导】Debuff！`);
                            } else {
                                const maxG = 3 + Math.floor((skillLv - 1) / 5);
                                const addG = 1 + Math.floor((skillLv - 1) / 10);
                                battle.playerGuidedStacks = Math.min(maxG, (battle.playerGuidedStacks || 0) + addG);
                                battle.playerGuidedAtk = Math.round(m.atk * (1 + (skillLv - 1) * 0.5));
                                addBattleLog(battle, `🌀 【盲从】释放【引导 Lv.${skillLv}】：你被施加 ${addG} 层【引导】（当前 ${battle.playerGuidedStacks}/${maxG} 层）！`);
                            }
                        } else {
                            const rawB = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                            const actual = applyIncomingDamageToPlayer(battle, rawB, m);
                            addBattleLog(battle, `👁️ 【盲从】攻击造成 ${actual} 点伤害！`);
                        }
                    } else if (m.id === 'wise_man_hero') {
                        const fools = getAliveMonsters(battle).filter(x => x.id === 'fool_elite');
                        if (m.intentType === 'buff' && m.intent && m.intent.includes('指引')) {
                            const times = 3 + Math.floor((skillLv - 1) / 10);
                            let totF = 0;
                            fools.forEach(fl => {
                                const reps = times + (fl.expStacks || 0);
                                for (let r = 0; r < reps; r++) {
                                    if ((fl.blindFollowUsedThisRound || 0) < 5) {
                                        fl.blindFollowUsedThisRound = (fl.blindFollowUsedThisRound || 0) + 1;
                                        totF += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(fl.atk, effDef, false, 1.0), fl);
                                    }
                                }
                            });
                            addBattleLog(battle, `🧠 【"智者"】释放【指引】：触发全部【愚者】盲从攻击共造成 ${totF} 点伤害！`);
                        } else if (m.intentType === 'buff') {
                            fools.forEach(fl => { fl.expStacks = Math.min(3, (fl.expStacks || 0) + 1); });
                            addBattleLog(battle, `🧠 【"智者"】释放【亲身经历】：所有【愚者】盲从追加次数 +1（最高3层）！`);
                        } else {
                            const hits = 1 + fools.length;
                            let totW = 0;
                            for (let hi = 0; hi < hits; hi++) totW += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `🧠 【"智者"】触发【案例】${hits} 连击，造成 ${totW} 点伤害！`);
                        }
                    } else if (m.id === 'fire_elemental_boss') {
                        const rawFire = Math.max(1, Math.round(m.spi * (2 + (skillLv - 1) * 0.5)));
                        battle.playerEnemyFireStacks = (battle.playerEnemyFireStacks || 0) + 5;
                        recordAngelBuffDebuff(battle, 1);
                        const dFire = calcDamageWithDefense(rawFire, effDef, false, finalHitMult);
                        const actF = applyIncomingDamageToPlayer(battle, dFire, m);
                        addBattleLog(battle, `🔥 【火元素】释放【玩火 Lv.${skillLv}】：施加 5 层【火】（当前 ${battle.playerEnemyFireStacks} 层）并造成 ${actF} 点伤害！`);
                    } else if (m.id === 'five_elements_hero') {
                        const isCycle = Math.random() < 0.35;
                        const mult5 = isCycle ? 3.0 : 1.8;
                        const raw5 = Math.max(1, Math.round(m.spi * mult5));
                        const d5 = calcDamageWithDefense(raw5, effDef, false, finalHitMult);
                        const act5 = applyIncomingDamageToPlayer(battle, d5, m, true);
                        recordAngelBuffDebuff(battle, isCycle ? 1 : 5);
                        addBattleLog(battle, `☯️ 【元素生命（五行）】释放【${isCycle ? '五行轮回' : '五行'} Lv.${skillLv}】：对你造成 ${act5} 点元素重击！`);
                    } else if (m.id === 'war_calamity') {
                        const aliveM = getAliveMonsters(battle);
                        const slaves = aliveM.filter(x => x.id === 'war_slave_elite').length;
                        const generals = aliveM.filter(x => x.id === 'war_general_boss').length;
                        const gods = aliveM.filter(x => x.id === 'war_god_hero').length;
                        if (aliveM.length < 100 && (slaves < 5 || generals < 2 || gods < 1)) {
                            if (gods < 1 && aliveM.length < 100) {
                                battle.monsters.push(createMonsterInstance('war_god_hero', Math.max(1, m.level), 'normal'));
                                addBattleLog(battle, `⚔️ 人祸【战争】召唤了英雄【战神】！`);
                            } else if (generals < 2 && aliveM.length < 100) {
                                battle.monsters.push(createMonsterInstance('war_general_boss', Math.max(1, m.level), 'normal'));
                                addBattleLog(battle, `⚔️ 人祸【战争】召唤了首领【战将】！`);
                            } else {
                                const toAdd = Math.min(5, 100 - aliveM.length);
                                for (let si = 0; si < toAdd; si++) battle.monsters.push(createMonsterInstance('war_slave_elite', Math.max(1, m.level), 'normal'));
                                addBattleLog(battle, `⚔️ 人祸【战争】召唤了 ${toAdd} 名【战奴】！`);
                            }
                        } else {
                            const wDmg = calcDamageWithDefense(Math.max(1, m.def * 2), effDef, false, finalHitMult);
                            const actW = applyIncomingDamageToPlayer(battle, wDmg, m);
                            addBattleLog(battle, `⚔️ 人祸【战争】发动铁蹄碾压，对你造成 ${actW} 点伤害！`);
                        }
                    } else if (m.id === 'war_god_hero') {
                        const aliveM = getAliveMonsters(battle);
                        if (!aliveM.some(x => x.unityShared) && Math.random() < 0.45) {
                            [...aliveM].sort((a, b) => b.hp - a.hp).slice(0, 3).forEach(x => { x.unityShared = true; });
                            recordAngelBuffDebuff(battle, 1);
                            addBattleLog(battle, `🛡️ 【战神】释放【团结】：我方生命最高的 3 个单位平摊所有伤害！`);
                        } else if (m.mp >= Math.round(m.maxMp * 0.5)) {
                            m.mp -= Math.round(m.maxMp * 0.5);
                            const rawJz = Math.max(1, aliveM.length * m.def);
                            const actJz = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawJz, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `⚔️ 【战神】耗蓝 50% 释放【军阵】（${aliveM.length}人）：对你造成 ${actJz} 点伤害！`);
                        } else {
                            const actG = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.def, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `⚔️ 【战神】重击对你造成 ${actG} 点伤害！`);
                        }
                    } else if (m.id === 'war_general_boss') {
                        const slaves = getAliveMonsters(battle).filter(x => x.id === 'war_slave_elite');
                        if (slaves.length > 0 && Math.random() < 0.65) {
                            slaves.forEach(sl => {
                                sl.hp = Math.max(0, sl.hp - Math.max(1, Math.round(sl.maxHp * 0.10)));
                                if (sl.hp <= 0) checkMonsterDeathOrPhase(battle, sl);
                            });
                            const rawCmd = Math.max(1, slaves.length * m.def);
                            const actCmd = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawCmd, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `📯 【战将】释放【指挥】：压榨 ${slaves.length} 名战奴对你造成 ${actCmd} 点伤害！`);
                        } else if (slaves.length > 0) {
                            const sac = slaves[0];
                            const healVal = Math.max(1, Math.round(sac.maxHp * 0.10));
                            sac.hp = 0;
                            checkMonsterDeathOrPhase(battle, sac);
                            m.hp = Math.min(m.maxHp, m.hp + healVal);
                            addBattleLog(battle, `🩸 【战将】释放【消耗】：斩杀 1 名战奴回复 ${healVal} 点生命！`);
                        } else {
                            const actGe = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.def, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `⚔️ 【战将】冲锋对你造成 ${actGe} 点伤害！`);
                        }
                    } else if (m.id === 'mist_man') {
                        const mHit = Math.max(1, m.hit || 90);
                        const mpCost = getMonsterSkillMpCost(m);
                        const isAoeM = (m.mistFormTurns || 0) > 0;
                        const effDefUse = isAoeM ? 0 : effDef;
                        if (m.intentType === 'buff' && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            m.mistFormTurns = 3;
                            addBattleLog(battle, `🌫️ 【迷雾人】释放【雾化】：3回合闪避+30%，攻击变为全体且无视防御！`);
                        } else if (m.intentType === 'debuff' && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            battle.playerMistMarkTurns = 3;
                            addBattleLog(battle, `🌫️ 【迷雾人】释放【迷雾印记】：3回合内你每回合行动次数 -1！`);
                        } else if (m.intentType === 'atk_skill' && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            const rawOp = Math.round(mHit * (1 + Math.max(0, skillLv - 1)));
                            const actOp = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawOp, effDefUse, false, 1.0), m, isAoeM);
                            if (isAoeM) getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - rawOp); });
                            addBattleLog(battle, `🌫️ 【迷雾人】释放【基本操作 Lv.${skillLv}】（无视闪避隐身）：对你造成 ${actOp} 点伤害！`);
                        } else {
                            const actWk = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(mHit, effDefUse, false, 1.0), m, isAoeM);
                            if (isAoeM) getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - mHit); });
                            addBattleLog(battle, `🌫️ 【迷雾人】发动【雾击】，对你造成 ${actWk} 点伤害！`);
                        }
                    } else if (m.id === 'mist_beast') {
                        const bHit = Math.max(1, m.hit || 250);
                        const mpCost = getMonsterSkillMpCost(m);
                        if (m.intentType === 'buff' && m.intent.includes('野兽本能') && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            m.beastInstinctTurns = 3 + Math.max(0, skillLv - 1);
                            recalcMonstersDynamicStats(battle);
                            addBattleLog(battle, `🐺 【雾兽】释放【野兽本能 Lv.${skillLv}】（${m.beastInstinctTurns}回合）：闪避与命中大幅飙升！`);
                        } else if (m.intentType === 'buff' && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            m.mistBodyTurns = 2;
                            addBattleLog(battle, `🌫️ 【雾兽】释放【雾身 Lv.${skillLv}】（2回合）：免疫/减免低额伤害！`);
                        } else if (m.intentType === 'atk_skill' && m.mp >= mpCost) {
                            m.mp -= mpCost;
                            const hits = 1 + Math.floor(skillLv / 5);
                            const perHit = Math.round(bHit * (2 + Math.max(0, skillLv - 1)));
                            let sumMb = 0;
                            for (let hi = 0; hi < hits; hi++) {
                                sumMb += applyIncomingDamageToPlayer(battle, perHit, m, false);
                            }
                            addBattleLog(battle, `🐺 【雾兽】释放【雾噬 Lv.${skillLv}】(${hits}段·无视防御减伤)：共造成 ${sumMb} 点伤害！`);
                        } else {
                            const actBw = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(bHit, effDef, false, 1.0), m, false);
                            addBattleLog(battle, `🐺 【雾兽】发动【雾击】，对你造成 ${actBw} 点伤害！`);
                        }
                    } else if (m.id === 'info_cocoon_calamity') {
                        const perHit = Math.max(1, calcDamageWithDefense(m.atk || 200, effDef, false, 1.0));
                        const totalDeal = perHit * 2;
                        battle.infoCocoonHiddenDmg = (battle.infoCocoonHiddenDmg || 0) + totalDeal;
                        const totalPlayerPool = (p.hp || 0) + (battle.playerShield || 0) + (battle.manaShieldVal || 0) + (battle.bloodShield || 0);
                        if (battle.infoCocoonHiddenDmg >= totalPlayerPool) {
                            const burst = battle.infoCocoonHiddenDmg;
                            battle.infoCocoonHiddenDmg = 0;
                            applyIncomingDamageToPlayer(battle, burst, m, false);
                        }
                    } else if (m.id === 'virtual_person') {
                        const vpDmg = calcDamageWithDefense(Math.max(1, m.atk || 10), effDef, false, finalHitMult);
                        applyIncomingDamageToPlayer(battle, vpDmg, m, false);
                    } else if (m.id === 'gravity_chaos_disaster') {
                        const tideCost = Math.max(1, Math.round(m.maxMp * 0.10));
                        if (getAliveMonsters(battle).length < 10 && m.mp >= tideCost) {
                            m.mp -= tideCost;
                            const multS = (m.gravityForm === 'meteorite' || m.gravityForm === 'star') ? 2 : 1;
                            for (let ti = 0; ti < 5; ti++) {
                                summonMeteorites(battle, m.level, 1 * multS, m);
                                if (Math.random() < 0.20 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('satellite_boss', m.level, 1.0, true));
                                if (Math.random() < 0.10 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('planet_boss', m.level, 1.0, true));
                                if (Math.random() < 0.05 && getAliveMonsters(battle).length < 60) battle.monsters.push(createMonsterInstance('gravity_star_hero', m.level, 1.0, true));
                            }
                            addBattleLog(battle, `🌊 天灾【引力缭乱】释放【引力潮汐】：连续触发 5 次【引力捕捉】！`);
                        } else if (m.gravityForm === 'meteorite') {
                            const gcDmg = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            battle.playerEarthStacks = (battle.playerEarthStacks || 0) + 1;
                            const gotMetal = Math.random() < 0.10;
                            if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                            addBattleLog(battle, `☄️ 【引力缭乱·陨石态】撞击造成 ${gcDmg} 点伤害并叠加 1 层【土】${gotMetal ? '+1 层【金】' : ''}！`);
                        } else if (m.gravityForm === 'satellite') {
                            const mets = getAliveMonsters(battle).filter(x => x.id === 'meteorite_elite');
                            battle.playerWoodStacks = (battle.playerWoodStacks || 0) + 1;
                            const gotMetal = Math.random() < 0.10;
                            if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                            if (mets.length > 0) {
                                const rawPg = Math.max(1, Math.round(mets.length * ((m.massStacks || 5) / 5) * m.atk));
                                mets.forEach(mt => { mt.hp = 0; checkMonsterDeathOrPhase(battle, mt); });
                                const actPg = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawPg, effDef, false, finalHitMult), m);
                                addBattleLog(battle, `🛰️ 【引力缭乱·卫星态】粉碎 ${mets.length} 颗陨石造成 ${actPg} 点伤害并叠 1 层【木】${gotMetal ? '+1 层【金】' : ''}！`);
                            } else {
                                const actSat = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                                addBattleLog(battle, `🛰️ 【引力缭乱·卫星态】轨道撞击造成 ${actSat} 点伤害并叠 1 层【木】${gotMetal ? '+1 层【金】' : ''}！`);
                            }
                        } else if (m.gravityForm === 'planet') {
                            const actPl = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            battle.playerWaterStacks = (battle.playerWaterStacks || 0) + 1;
                            const gotMetal = Math.random() < 0.10;
                            if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                            const sats = getAliveMonsters(battle).filter(x => x.id === 'satellite_boss');
                            let satFollow = 0;
                            if (sats.length > 0) {
                                const pickSat = sats[Math.floor(Math.random() * sats.length)];
                                satFollow = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(pickSat.atk, effDef, false, 1.0), pickSat);
                                battle.playerWoodStacks = (battle.playerWoodStacks || 0) + 1;
                            }
                            addBattleLog(battle, `🪐 【引力缭乱·行星态】引力冲击造成 ${actPl} 点伤害（叠【水】${gotMetal ? '+【金】' : ''}）${satFollow > 0 ? `，联动【卫星】追击 ${satFollow} 点` : ''}！`);
                        } else if (m.gravityForm === 'star') {
                            addCelestialMass(battle, m, -5, 'star_action');
                            const actSt = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            battle.playerEnemyFireStacks = (battle.playerEnemyFireStacks || 0) + 1;
                            let plFollow = 0;
                            getAliveMonsters(battle).filter(x => x.id === 'planet_boss').slice(0, 3).forEach(pl => {
                                plFollow += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(pl.atk, effDef, false, 1.0), pl);
                                battle.playerWaterStacks = (battle.playerWaterStacks || 0) + 1;
                            });
                            addBattleLog(battle, `⭐ 【引力缭乱·恒星态】释放耀斑（质量-5，叠【火】）造成 ${actSt} 点伤害${plFollow > 0 ? `，牵引行星联动追击 ${plFollow} 点` : ''}！`);
                        } else {
                            const gcDmg = calcDamageWithDefense(Math.max(1, m.atk * (1 + Math.min(5, (m.massStacks || 1) * 0.05))), effDef, false, finalHitMult);
                            const actGc = applyIncomingDamageToPlayer(battle, gcDmg, m, false);
                            addBattleLog(battle, `🌌 【${m.name}】发动引力坍缩打击，对你造成 ${actGc} 点伤害！`);
                        }
                        resolvePlayerEnemyFiveElements(battle, m);
                    } else if (m.id === 'meteorite_elite') {
                        const metDmg = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                        battle.playerEarthStacks = (battle.playerEarthStacks || 0) + 1;
                        const gotMetal = Math.random() < 0.10;
                        if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                        addBattleLog(battle, `☄️ 【陨石】撞击造成 ${metDmg} 点伤害并叠加 1 层【土】${gotMetal ? '+1 层【金】' : ''}！`);
                        resolvePlayerEnemyFiveElements(battle, m);
                    } else if (m.id === 'satellite_boss') {
                        const mets = getAliveMonsters(battle).filter(x => x.id === 'meteorite_elite');
                        battle.playerWoodStacks = (battle.playerWoodStacks || 0) + 1;
                        const gotMetal = Math.random() < 0.10;
                        if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                        if (m.intentType === 'atk_skill' && m.intent.includes('自曝') && (m.massStacks || 0) >= 5) {
                            addCelestialMass(battle, m, -5, 'self_expose');
                            getAliveMonsters(battle).forEach(pl => { if (pl.id === 'planet_boss') addCelestialMass(battle, pl, 5, 'absorb_expose'); });
                            let sumEx = 0;
                            mets.forEach(mt => {
                                sumEx += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.max(1, (mt.massStacks || 1) * mt.atk), effDef, false, 1.0), mt);
                                addCelestialMass(battle, mt, -1, 'pulled');
                            });
                            summonMeteorites(battle, m.level, 2, m);
                            addBattleLog(battle, `💥 【卫星】释放【自曝】：消耗 5 质量强行引爆 ${mets.length} 颗陨石造成 ${sumEx} 点伤害（叠【木】${gotMetal ? '+【金】' : ''}），并召唤 2 颗新陨石！`);
                        } else if (mets.length > 0) {
                            const rawPg = Math.max(1, Math.round(mets.length * ((m.massStacks || 5) / 5) * m.atk));
                            mets.forEach(mt => { mt.hp = 0; checkMonsterDeathOrPhase(battle, mt); });
                            const actPg = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawPg, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `🛰️ 【卫星】触发【行星守护者】：粉碎 ${mets.length} 颗陨石对你造成 ${actPg} 点伤害（叠【木】${gotMetal ? '+【金】' : ''}）！`);
                        } else {
                            const actSat = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `🛰️ 【卫星】轨道撞击对你造成 ${actSat} 点伤害（叠【木】${gotMetal ? '+【金】' : ''}）！`);
                        }
                        resolvePlayerEnemyFiveElements(battle, m);
                    } else if (m.id === 'planet_boss') {
                        const actPl = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                        battle.playerWaterStacks = (battle.playerWaterStacks || 0) + 1;
                        const civ = getAliveMonsters(battle).find(c => c.id === 'civilization_boss' && c.parentPlanetUid === m.uid);
                        const gotMetal = civ ? true : (Math.random() < 0.10);
                        if (gotMetal) battle.playerMetalStacks = (battle.playerMetalStacks || 0) + 1;
                        let civFollow = 0;
                        if (civ && (m.techStacks || 0) > 0) {
                            civFollow = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.techStacks * civ.atk, effDef, false, 1.0), civ);
                        }
                        const sats = getAliveMonsters(battle).filter(x => x.id === 'satellite_boss');
                        let satFollow = 0;
                        if (sats.length > 0) {
                            const pickSat = sats[Math.floor(Math.random() * sats.length)];
                            satFollow = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(pickSat.atk, effDef, false, 1.0), pickSat);
                            battle.playerWoodStacks = (battle.playerWoodStacks || 0) + 1;
                        }
                        addBattleLog(battle, `🪐 【行星】引力冲击造成 ${actPl} 点伤害（叠【水】${gotMetal ? '+【金】' : ''}）${civFollow > 0 ? `，【文明·母星】追击 ${civFollow} 点` : ''}${satFollow > 0 ? `，联动【卫星】追击 ${satFollow} 点` : ''}！`);
                        resolvePlayerEnemyFiveElements(battle, m);
                    } else if (m.id === 'civilization_boss') {
                        const par = getAliveMonsters(battle).find(x => x.uid === m.parentPlanetUid);
                        const tStacks = par ? (par.techStacks || 1) : 1;
                        const cCost = Math.max(1, Math.round(m.maxMp * 0.50));
                        if (m.mp >= cCost) {
                            m.mp -= cCost;
                            const rawTech = Math.max(1, tStacks * m.atk);
                            const actTech = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawTech, effDef, false, 1.0), m, true);
                            getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - rawTech); });
                            addBattleLog(battle, `🏛️ 【文明】释放【科技的力量】（无视闪避·全体）：造成 ${actTech} 点伤害！`);
                        } else {
                            const actCv = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `🏛️ 【文明】发动打击，对你造成 ${actCv} 点伤害！`);
                        }
                    } else if (m.id === 'gravity_star_hero') {
                        addCelestialMass(battle, m, -5, 'star_action');
                        const actSt = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, finalHitMult), m);
                        battle.playerEnemyFireStacks = (battle.playerEnemyFireStacks || 0) + 1;
                        let plFollow = 0;
                        getAliveMonsters(battle).filter(x => x.id === 'planet_boss').slice(0, 3).forEach(pl => {
                            plFollow += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(pl.atk, effDef, false, 1.0), pl);
                            battle.playerWaterStacks = (battle.playerWaterStacks || 0) + 1;
                        });
                        if (!getAliveMonsters(battle).some(x => x.id === 'satellite_boss')) {
                            getAliveMonsters(battle).filter(x => x.id === 'meteorite_elite').slice(0, 3).forEach(mt => {
                                applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.max(1, (mt.massStacks || 1) * mt.atk), effDef, false, 1.0), mt);
                                addCelestialMass(battle, mt, -1, 'pulled');
                            });
                        }
                        addBattleLog(battle, `⭐ 【恒星】释放【太阳耀斑】（质量-5，剩余 ${m.massStacks} 层，叠【火】），对你造成 ${actSt} 点伤害${plFollow > 0 ? `，牵引行星联动追击 ${plFollow} 点` : ''}！`);
                        resolvePlayerEnemyFiveElements(battle, m);
                    } else if (m.id === 'trisolaris_hero') {
                        const mpCost = getMonsterSkillMpCost(m);
                        if (m.mp >= mpCost) {
                            m.mp -= mpCost;
                            const rawDrop = clampSafeCombatVal(Math.max(1, (m.techStacks || 1) * m.atk));
                            const actDrop = applyIncomingDamageToPlayer(battle, rawDrop, m, false);
                            addBattleLog(battle, `💧 【三体文明】发射【水滴】（科技 ${m.techStacks} 层·无视防御/闪避）：对你造成 ${actDrop} 点穿透伤害！`);
                        } else {
                            const actTri = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk, effDef, false, 1.0), m);
                            addBattleLog(battle, `🛸 【三体文明】发动打击，对你造成 ${actTri} 点伤害！`);
                        }
                    } else if (m.id === 'neutron_star_hero') {
                        const rawNs = clampSafeCombatVal(m.atk * 2);
                        const actNs = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawNs, effDef, false, finalHitMult), m, true);
                        getAliveSummons(battle).forEach(s => { s.hp = Math.max(0, s.hp - rawNs); });
                        addBattleLog(battle, `💫 【中子星】触发【扭曲空间】：对敌方全体造成 ${actNs} 点伤害！`);
                    } else if (m.id === 'black_hole_disaster') {
                        addBattleLog(battle, `🕳️ 天灾【黑洞】视界吞噬！敌方全体瞬间归零！`);
                        getAliveSummons(battle).forEach(s => { s.hp = 0; });
                        p.hp = 0;
                        handlePlayerDefeated('black_hole_disaster');
                        return;
                    } else if (m.id === 'war_slave_elite') {
                        // 战奴速度 0 无主动行动
                    } else if (m.id === 'plate_tectonics_disaster') {
                        const form = m.plateForm || 'quake';
                        const roll = Math.random();
                        if (form === 'quake') {
                            if (roll < 0.35) {
                                // 【地动山摇】5次 0.1*精（每级+0.1，每5级+1次），土爆额外+5次（每10级+1次）
                                const hits = 5 + Math.floor((skillLv - 1) / 5);
                                const multQ = 0.1 + (skillLv - 1) * 0.1;
                                const extraH = 5 + Math.floor((skillLv - 1) / 10);
                                battle.playerEarthStacks = (battle.playerEarthStacks || 0) + 1;
                                const totHits = (battle.playerEarthStacks % 5 === 0) ? (hits + extraH) : hits;
                                let sumQ = 0;
                                for (let qi = 0; qi < totHits; qi++) {
                                    sumQ += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.round(m.spi * multQ), effDef, false, finalHitMult), m);
                                }
                                recordAngelBuffDebuff(battle, 1);
                                addBattleLog(battle, `🌍 【板块运动·地震】释放【地动山摇 Lv.${skillLv}】(${totHits}段)：共造成 ${sumQ} 点伤害（土:${battle.playerEarthStacks}层）！`);
                            } else if (roll < 0.65 && (battle.playerEarthStacks || 0) > 0) {
                                // 【崩山裂地】土层×精神（每级+0.5倍）
                                const rawCr = Math.round(battle.playerEarthStacks * m.spi * (1 + (skillLv - 1) * 0.5));
                                const actCr = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawCr, effDef, false, finalHitMult), m);
                                addBattleLog(battle, `🪨 【板块运动·地震】释放【崩山裂地 Lv.${skillLv}】：引动 ${battle.playerEarthStacks} 层【土】造成 ${actCr} 点重击！`);
                            } else {
                                // 地震普攻：2次 0.6×精 叠无限【土】
                                battle.playerEarthStacks = (battle.playerEarthStacks || 0) + 2;
                                recordAngelBuffDebuff(battle, 1);
                                let sumB = 0;
                                for (let bi = 0; bi < 2; bi++) sumB += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.round(m.spi * 0.6), effDef, false, finalHitMult), m, true);
                                addBattleLog(battle, `🌍 【板块运动·地震】发动双段震击，叠加无限【土】至 ${battle.playerEarthStacks} 层，共造成 ${sumB} 点伤害！`);
                            }
                        } else if (form === 'volcano') {
                            if (roll < 0.35 && (battle.playerEnemyFireStacks || 0) > 0) {
                                // 【火山爆发】引爆火并补齐到下个5的倍数，超10层乘 层数/10
                                const curF = battle.playerEnemyFireStacks;
                                const nextMul5 = Math.ceil(curF / 5) * 5;
                                battle.playerEnemyFireStacks = Math.max(curF, nextMul5);
                                const overMult = battle.playerEnemyFireStacks > 10 ? (battle.playerEnemyFireStacks / 10) : 1;
                                const rawV = Math.round(m.spi * battle.playerEnemyFireStacks * overMult);
                                const actV = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(rawV, effDef, false, finalHitMult), m);
                                addBattleLog(battle, `🌋 【板块运动·火山爆发】引爆【火】（层数补齐至 ${battle.playerEnemyFireStacks} 层），造成 ${actV} 点毁灭伤害！`);
                            } else if (roll < 0.65) {
                                // 【烧伤】3回+每级+1回
                                if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                    addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【烧伤】Debuff！`);
                                } else {
                                    battle.playerBurnDebuffTurns = Math.max(battle.playerBurnDebuffTurns || 0, 3 + (skillLv - 1));
                                    recordAngelBuffDebuff(battle, 1);
                                    addBattleLog(battle, `🔥 【板块运动·火山爆发】施加【烧伤】（${battle.playerBurnDebuffTurns}回合）：每次受伤叠加【火】！`);
                                }
                            } else {
                                battle.playerEnemyFireStacks = (battle.playerEnemyFireStacks || 0) + 1;
                                recordAngelBuffDebuff(battle, 1);
                                const actVb = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.spi, effDef, false, finalHitMult), m, true);
                                addBattleLog(battle, `🌋 【板块运动·火山爆发】熔岩喷涌，叠加无限【火】至 ${battle.playerEnemyFireStacks} 层，造成 ${actVb} 点伤害！`);
                            }
                        } else {
                            // 海啸形态
                            if (roll < 0.35 && (battle.playerWaterStacks || 0) > 0) {
                                const wHits = Math.min(20, battle.playerWaterStacks);
                                const wMult = 1 + (skillLv - 1);
                                let sumTs = 0;
                                for (let wi = 0; wi < wHits; wi++) sumTs += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.round(m.spi * wMult), effDef, false, finalHitMult), m, true);
                                addBattleLog(battle, `🌊 【板块运动·海啸】释放【怒海狂涛 Lv.${skillLv}】（${battle.playerWaterStacks}层水连击），共造成 ${sumTs} 点伤害！`);
                            } else if (roll < 0.65) {
                                if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                    addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【暗流涌动】Debuff！`);
                                } else {
                                    battle.playerUndercurrentTurns = Math.max(battle.playerUndercurrentTurns || 0, 2 + Math.floor((skillLv - 1) / 3));
                                    recordAngelBuffDebuff(battle, 1);
                                    addBattleLog(battle, `🌊 【板块运动·海啸】施加【暗流涌动】（${battle.playerUndercurrentTurns}回合）：每回合造成【水】层数×精神伤害！`);
                                }
                            } else {
                                battle.playerWaterStacks = (battle.playerWaterStacks || 0) + 1;
                                recordAngelBuffDebuff(battle, 1);
                                const actTb = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(Math.round(m.spi * 0.8), effDef, false, finalHitMult), m, true);
                                addBattleLog(battle, `🌊 【板块运动·海啸】巨浪席卷全体，叠加无限【水】至 ${battle.playerWaterStacks} 层，造成 ${actTb} 点伤害！`);
                            }
                        }
                    } else if (m.id === 'temp_imbalance_disaster') {
                        const triggerHighTemp = (mult = 1) => {
                            if ((battle.playerHighTempStacks || 0) <= 0) return 0;
                            const rawHt = Math.max(1, Math.round(m.spi * 0.10 * battle.playerHighTempStacks * mult));
                            const dHt = calcDamageWithDefense(rawHt, effDef, false, 1.0);
                            return dHt > 0 ? applyIncomingDamageToPlayer(battle, dHt, null) : 0;
                        };
                        const triggerHypo = (mult = 1) => {
                            if ((battle.playerHypoStacks || 0) <= 0) return 0;
                            const pct = 0.10 + Math.floor((skillLv - 1) / 3) * 0.05;
                            const rawHy = Math.max(1, Math.round(m.spi * pct * battle.playerHypoStacks * mult));
                            const dHy = calcDamageWithDefense(rawHy, effDef, false, 1.0);
                            return dHy > 0 ? applyIncomingDamageToPlayer(battle, dHy, null) : 0;
                        };
                        if (m.intent && m.intent.includes('失衡')) {
                            if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【温度失衡】的【失衡】Debuff！`);
                            } else {
                            const maxImb = Math.max(1, 10 - Math.floor((skillLv - 1) / 5));
                            battle.playerImbalanceStacks = (battle.playerImbalanceStacks || 0) + 1;
                            const oldHt = battle.playerHighTempStacks || 0;
                            const oldHy = battle.playerHypoStacks || 0;
                            battle.playerHighTempStacks = oldHy;
                            battle.playerHypoStacks = oldHt;
                            const tDmg = triggerHighTemp(1) + triggerHypo(1);
                            addBattleLog(battle, `🌡️ 【温度失衡】释放【失衡】：高温/失温互转并触发 ${tDmg} 点伤害（失衡 ${battle.playerImbalanceStacks}/${maxImb} 层）！`);
                            if (battle.playerImbalanceStacks >= maxImb) {
                                const burstMult = 2 + Math.floor((skillLv - 1) / 10);
                                const bDmg = triggerHighTemp(burstMult) + triggerHypo(burstMult);
                                battle.playerImbalanceStacks = 0;
                                addBattleLog(battle, `💥 【失衡】叠满爆发！${burstMult} 倍触发所有高/失温造成 ${bDmg} 点伤害并清空失衡！`);
                            }
                            }
                        } else {
                            if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                                addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了【温度失衡】的【失温】Debuff！`);
                            } else {
                            const maxHy = Math.max(1, 10 - Math.floor((skillLv - 1) / 10));
                            battle.playerHypoStacks = (battle.playerHypoStacks || 0) + 1;
                            battle.playerHypoSpi = m.spi;
                            const hyDmg = triggerHypo(1);
                            addBattleLog(battle, `❄️ 【温度失衡】释放【失温】：叠加至 ${battle.playerHypoStacks}/${maxHy} 层，造成 ${hyDmg} 点伤害！`);
                            if (battle.playerHypoStacks >= maxHy) {
                                battle.playerHypoStacks = 0;
                                const penA = 3 + Math.floor((skillLv - 1) / 15);
                                battle.playerHypoPenActs = (battle.playerHypoPenActs || 0) + penA;
                                addBattleLog(battle, `🧊 【失温】叠满爆发！下回合你的行动次数 -${penA}（不足则跳过回合）！`);
                            }
                            }
                        }
                    } else if (m.id === 'star_hero') {
                        if (m.intentType === 'atk_skill' && (battle.playerHighTempStacks || 0) > 0) {
                            const fDmg = Math.max(1, Math.round(battle.playerHighTempStacks * m.spi));
                            const actual = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(fDmg, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `☀️ 【太阳】释放【太阳耀斑】（${battle.playerHighTempStacks}层高温×精神），造成 ${actual} 点伤害！`);
                        } else {
                            const actual = applyIncomingDamageToPlayer(battle, calcDamageWithDefense(m.atk || m.spi, effDef, false, finalHitMult), m);
                            addBattleLog(battle, `☀️ 【太阳】攻击造成 ${actual} 点伤害！`);
                        }
                        if ((battle.playerHighTempStacks || 0) > 0) {
                            const rawHtTick = Math.max(1, Math.round((battle.playerHighTempSpi || m.spi) * 0.10 * battle.playerHighTempStacks));
                            const htTick = calcDamageWithDefense(rawHtTick, effDef, false, 1.0);
                            if (htTick > 0) applyIncomingDamageToPlayer(battle, htTick, null);
                            addBattleLog(battle, `🔥 【太阳】被动【火热】引爆高温造成 ${htTick} 点伤害！`);
                        }
                        if ((battle.playerImbalanceStacks || 0) > 0 && (battle.playerHypoStacks || 0) > 0) {
                            battle.playerHighTempStacks = (battle.playerHighTempStacks || 0) + battle.playerHypoStacks;
                            battle.playerHypoStacks = 0;
                            addBattleLog(battle, `⚖️ 【太阳】被动【打破平衡】将所有【失温】转换为【高温】（当前 ${battle.playerHighTempStacks} 层）！`);
                        }
                    } else if (m.id === 'starving_civilian') {
                        const richList = getAliveMonsters(battle).filter(x => x.id === 'rich_man');
                        if (richList.length >= 5) {
                            // 反抗：饥民按饥荒层数从高到低依次死亡，每死10个带走1个富人
                            const allCivs = getAliveMonsters(battle).filter(x => x.id === 'starving_civilian').sort((a, b) => (b.famineStacks || 0) - (a.famineStacks || 0));
                            const deadCount = allCivs.length;
                            allCivs.forEach(c => { c.hp = 0; });
                            const killRich = Math.min(richList.length, Math.floor(deadCount / 10));
                            for (let kr = 0; kr < killRich; kr++) richList[kr].hp = 0;
                            playSignatureSfx('doomsday_laser');
                            playSingleImpactVfx(mRect, 'axe_cleave', `🔥 反抗!`);
                            addBattleLog(battle, `🔥 【饥民】触发【反抗】：${deadCount} 名饥民依次倒下，带走了 ${killRich} 名【富人】！`);
                        } else {
                            const dmg = calcDamageWithDefense(m.atk, effDef, false, finalHitMult);
                            playSignatureSfx('slash_single');
                            playSingleImpactVfx(pRect, 'slash', `-${dmg}`);
                            const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                            addBattleLog(battle, `🥢 【${m.name}】扑击造成 ${actual} 点伤害！`);
                        }
                    } else {
                        const boneBrickMult = m.id === 'bone_emperor' ? (2.0 + (skillLv - 1) * 0.50) : 1.0;
                        const rawBasic = Math.round(m.atk * boneBrickMult);
                        const dmg = calcDamageWithDefense(rawBasic, effDef, false, finalHitMult);
                        const MONSTER_VFX_SFX_MAP = {
                            lone_wolf: ['wolf_howl', 'bite'],
                            bei_advisor: ['wolf_howl', 'shadow_blade'],
                            wolf_pack: ['wolf_howl', 'bite'],
                            wolf_king: ['wolf_howl', 'bite'],
                            werewolf_elite: ['wolf_howl', 'bite'],
                            mutant_wolf_king: ['wolf_howl', 'bite'],
                            wolf_god: ['wolf_howl', 'sword_qi'],
                            bandit_normal: ['coin_steal', 'coins'],
                            robber_elite: ['coin_steal', 'axe_cleave'],
                            tomb_raider: ['coin_steal', 'coins'],
                            bandit_chief: ['axe_chop', 'coins'],
                            thief_god: ['coin_steal', 'coins'],
                            bronze_soldier: ['slash_single', 'coins'],
                            bear_cub: ['axe_chop', 'bite'],
                            disturbed_bear: ['axe_chop', 'axe_cleave'],
                            returning_demon_bear: ['axe_chop', 'axe_cleave'],
                            visiting_demon_king: ['axe_chop', 'axe_cleave'],
                            poison_frog: ['poison_splash', 'poison'],
                            dart_frog_elite: ['poison_splash', 'poison'],
                            ten_thousand_poison_toad: ['poison_splash', 'poison'],
                            ten_thousand_curses: ['plague_miasma', 'poison'],
                            wandering_soul: ['ghost_wail', 'shadow_blade'],
                            remnant_soul: ['ghost_wail', 'arcane_beam'],
                            soul_manipulator: ['ghost_wail', 'shadow_blade'],
                            soul_fallen: ['ghost_wail', 'arcane_beam'],
                            fallen_soul: ['ghost_wail', 'arcane_beam'],
                            skeleton: ['bone_crack', 'slash'],
                            summoned_skeleton: ['bone_crack', 'slash'],
                            skeleton_summoner: ['bone_crack', 'arcane_beam'],
                            skeleton_king: ['bone_crack', 'axe_cleave'],
                            skeleton_archmage: ['arcane_beam', 'arcane_beam'],
                            kings_guard: ['bone_crack', 'shield'],
                            bone_emperor: ['bone_crack', 'axe_cleave'],
                            rookie_doom: ['slash_heavy', 'sword_qi'],
                            future_challenge: ['slash_heavy', 'sword_qi'],
                            esper_elite: ['cosmic_chime', 'arcane_beam'],
                            law_manipulator: ['cosmic_chime', 'arcane_beam'],
                            world_consciousness: ['cosmic_chime', 'doomsday'],
                            end_wanderer: ['void_pulse', 'shadow_blade'],
                            end_soundwave: ['sonic_wave', 'sonic'],
                            end_demise: ['doomsday_laser', 'doomsday'],
                            plague_calamity: ['plague_miasma', 'poison'],
                            plague_kin: ['plague_miasma', 'poison'],
                            crowd_elite: ['sonic_wave', 'sonic'],
                            virus: ['plague_miasma', 'poison'],
                            virus_puppet: ['plague_miasma', 'poison'],
                            time_abandoned: ['time_rift', 'shadow_blade'],
                            time_walker: ['time_rift', 'sword_qi'],
                            famine_disaster: ['famine_wail', 'doomsday'],
                            rich_man: ['coin_steal', 'coins'],
                            starving_civilian: ['famine_wail', 'slash']
                        };
                        const mFx = MONSTER_VFX_SFX_MAP[m.id] || ['slash_single', 'slash'];
                        playSignatureSfx(mFx[0]);
                        playSingleImpactVfx(pRect, mFx[1], dmg > 0 ? `-${dmg}` : '🛡️0');
                        if (m.id === 'skeleton_king' || m.id === 'bandit_chief' || m.id === 'visiting_demon_king' || m.id === 'bone_emperor') {
                            const cleaveLabel = m.id === 'visiting_demon_king' ? '大掌' : (m.id === 'bone_emperor' ? '力大飞砖' : '大剑');
                            getAliveSummons(battle).forEach(s => {
                                const sEmpMult = 1 + (battle.empowerTurns > 0 ? battle.empowerPct / 100 : 0);
                                const sDmg = calcDamageWithDefense(rawBasic, Math.round(s.def * sEmpMult), false, finalHitMult);
                                s.hp = Math.max(0, s.hp - sDmg);
                                addBattleLog(battle, `🗡️ 【${m.name}】【${cleaveLabel}】顺劈【${s.name}】造成 ${sDmg} 点伤害！`);
                            });
                        }
                        const actual = applyIncomingDamageToPlayer(battle, dmg, m);
                        if (actual > 0) {
                            addBattleLog(battle, `⚔️ 【${m.name}】${multiActTag}对你造成 ${actual} 点伤害${critTag}（我方防御 ${effDef} 已抵消部分伤害）！`);
                            if (m.id === 'future_challenge') {
                                m.brutalStacks = (m.brutalStacks || 0) + 1;
                                recalcMonstersDynamicStats(battle);
                            }
                        } else {
                            addBattleLog(battle, `🛡️ 【${m.name}】${multiActTag}的攻击未破防（我方防御 ${effDef} ≥ 敌方攻击，免伤 0 点）！`);
                        }
                        // 未来挑战【连续普攻】追加无视防御/减伤/闪避但不无视护盾的攻击
                        if (m.id === 'future_challenge' && m.contBasicTurns > 0 && p.hp > 0) {
                            const fixedDmg = Math.max(1, Math.round(m.atk * (m.contBasicPct || 0.30)));
                            const actFix = applyIncomingDamageToPlayer(battle, fixedDmg, m);
                            addBattleLog(battle, `⚡ 【${m.name}】【连续普攻】追加攻击（无视防御/减伤/闪避，不无视护盾），造成 ${actFix} 点伤害！`);
                        }
                        // 堡垒【作死】：敌方每次攻击追加 1 次 80%(-5%/3级) 伤害的额外攻击
                        if ((battle.courtingDeathTurns || 0) > 0 && p.hp > 0 && m.hp > 0) {
                            const cdRaw = Math.max(1, Math.round(m.atk * (battle.courtingDeathExtraPct || 0.80)));
                            const cdDmg = calcDamageWithDefense(cdRaw, effDef, false, 1.0);
                            const cdAct = applyIncomingDamageToPlayer(battle, cdDmg, m);
                            addBattleLog(battle, `😈 【作死】触发：【${m.name}】追加 1 次额外攻击，造成 ${cdAct} 点伤害！`);
                        }
                        // 变异的狼王被动【狼王合击】：全场下位狼族同步发动攻击
                        if (m.id === 'mutant_wolf_king' && p.hp > 0) {
                            const subWolves = getAliveMonsters(battle).filter(w => w.uid !== m.uid && ['lone_wolf', 'wolf_pack', 'werewolf_elite', 'wolf_king'].includes(w.id));
                            subWolves.forEach(sw => {
                                if (p.hp <= 0) return;
                                const swDmg = calcDamageWithDefense(sw.atk, effDef, false, 1.0);
                                const swAct = applyIncomingDamageToPlayer(battle, swDmg, sw);
                                addBattleLog(battle, `🐺 【狼王合击】触发：【${sw.name}】同步协同攻击，造成 ${swAct} 点伤害！`);
                            });
                        }
                        // 万咒概念被动【剧毒】与【诅咒】（普攻附带 Debuff总数/5 次追加普攻）
                        if (m.id === 'poison_frog' || m.id === 'dart_frog_elite' || m.id === 'ten_thousand_poison_toad' || m.id === 'ten_thousand_curses') {
                            playSignatureSfx('poison_splash');
                            playSingleImpactVfx(pRect, 'poison', '🐸 剧毒');
                            triggerMonsterPoisonOnPlayer(battle, m, 1, false, 1);
                        }
                        if (m.id === 'ten_thousand_curses' && p.hp > 0) {
                            const totalDebuffs = (battle.playerBleedStacks || 0) + (battle.playerPoisonStacks || 0) + (battle.playerMiasmaStacks || 0);
                            const extraHits = Math.floor(totalDebuffs / 5);
                            if (extraHits > 0) {
                                let sumExtra = 0;
                                for (let eh = 0; eh < extraHits; eh++) {
                                    if (p.hp <= 0) break;
                                    const eDmg = calcDamageWithDefense(m.atk, effDef, false, 1.0);
                                    sumExtra += applyIncomingDamageToPlayer(battle, eDmg, m);
                                }
                                addBattleLog(battle, `☠️ 【${m.name}】触发被动【诅咒】（${totalDebuffs}层Debuff）：追加 ${extraHits} 次普攻，共造成 ${sumExtra} 点伤害！`);
                            }
                        }
                        if (m.id === 'skeleton_archmage' && actual > 0) {
                            addArchmageManaMarkOnPlayer(battle, m);
                        }
                    }

                    // 旧反伤判定已迁移至 applyIncomingDamageToPlayer
                }

                if (['attack', 'atk_skill'].includes(m.intentType) && p.hp > 0) {
                    const bfAll = getAliveMonsters(battle).filter(x => x.id === 'blind_follow_calamity' || x.id === 'fool_elite');
                    bfAll.forEach(bf => {
                        if (p.hp <= 0) return;
                        if (bf.id === 'fool_elite') {
                            if ((bf.blindFollowUsedThisRound || 0) >= 5) return;
                            bf.blindFollowUsedThisRound = (bf.blindFollowUsedThisRound || 0) + 1;
                        }
                        const reps = 1 + (bf.expStacks || 0);
                        for (let r = 0; r < reps; r++) {
                            if (bf.id === 'fool_elite' && r > 0 && (bf.blindFollowUsedThisRound || 0) >= 5) break;
                            if (bf.id === 'fool_elite' && r > 0) bf.blindFollowUsedThisRound += 1;
                            const bfDmg = calcDamageWithDefense(bf.atk, effDef, false, 1.0);
                            const bfAct = applyIncomingDamageToPlayer(battle, bfDmg, bf);
                            addBattleLog(battle, `👁️ 【${bf.name}】触发【盲从】追加攻击，对你造成 ${bfAct} 点伤害！`);
                        }
                    });
                }
                applyPlayerLawPassiveToMonster();
                renderRunView();

                if (battle.pendingCounterVisuals && battle.pendingCounterVisuals.length > 0) {
                    for (const cv of battle.pendingCounterVisuals) {
                        await combatSleep(500);
                        if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
                        if (cv.kind === 'stress' && typeof playFollowUpQueueVfx === 'function') {
                            playFollowUpQueueVfx([{ uid: cv.uid, dmg: cv.dmg || 0, kind: 'stress', color: '#38bdf8', glow: '#0284c7', label: '应激', killed: false }], battle._capturedMonsterRectMap || null);
                        } else {
                            playSignatureSfx('slash_single');
                            const cvRect = typeof resolveMonsterVfxRect === 'function'
                                ? resolveMonsterVfxRect(cv.uid, battle._capturedMonsterRectMap || null)
                                : getElementCenterRect(`monster-card-${cv.uid}`);
                            if (cvRect) playSingleImpactVfx(cvRect, 'slash', cv.label);
                        }
                        triggerMonsterCardVisual(
                            cv.uid,
                            'counter-hit-anim',
                            `<span class="bg-sky-950 text-amber-300 border-sky-400">⚡ ${cv.label}</span>`
                        );
                        await combatSleep(300);
                    }
                } else {
                    await combatSleep(220);
                }

                if (isPlayerTrulyDefeated(battle)) {
                    battle.isEnemyTurnAnimating = false;
                    handlePlayerDefeated(m.id);
                    return;
                }
            }

            getAliveMonsters(battle).forEach(m => {
                m.actedTimesThisRound = 0;
            });

            getAliveMonsters(battle).forEach(m => {
                if (m.id === 'remnant_soul' && m.hp > 0) {
                    if (m.justSummoned) {
                        m.justSummoned = false;
                        addBattleLog(battle, `👻 【${m.name}】正在蓄能，将于下回合末触发【残缺】自爆！`);
                    } else {
                        const explodeDmg = Math.max(1, Math.round(m.maxMp * 0.10));
                        m.hp = 0;
                        m.mp = 0;
                        playSignatureSfx('ghost_wail');
                        playSingleImpactVfx(getPlayerHudRect(), 'arcane_beam', `💥 自爆 -${explodeDmg}`);
                        applyIncomingDamageToPlayer(battle, explodeDmg, null);
                        addBattleLog(battle, `💥 【${m.name}】触发回合末被动【残缺】自爆死亡，对你造成 ${explodeDmg} 点无视防御伤害！`);
                    }
                }
            });
            battle.actingMonsterUid = null;
            battle.isEnemyTurnAnimating = false;

            if (p.hp <= 0 && !(getActivePaladin(battle) && getActivePaladin(battle).hp > 0)) {
                handlePlayerDefeated('remnant_soul');
                return;
            }

            battle.playerDefStance = false;
            battle.playerThornsStance = false;
            if (battle.playerThornsTurns > 0) battle.playerThornsTurns -= 1;
            if (battle.piercingTurns > 0) battle.piercingTurns -= 1;
            if (battle.arrowRainTurns > 0) battle.arrowRainTurns -= 1;
            if (battle.rapidReloadFreeTurns > 0) battle.rapidReloadFreeTurns -= 1;
            if (battle.bloodthirstTurns > 0) battle.bloodthirstTurns -= 1;
            if (battle.frenzyTurns > 0) battle.frenzyTurns -= 1;
            if (battle.tauntDefTurns > 0) battle.tauntDefTurns -= 1;
            if (battle.empowerTurns > 0) battle.empowerTurns -= 1;
            if (battle.stealthTurns > 0) battle.stealthTurns -= 1;
            if (battle.slipperyFootTurns > 0) battle.slipperyFootTurns -= 1;
       if (battle.playerThornsStanceTurns > 0) {
           battle.playerThornsStanceTurns -= 1;
           if (battle.playerThornsStanceTurns > 0) battle.playerThornsStance = true;
       }
       if (battle.superArmorTurns > 0) battle.superArmorTurns -= 1;
            runAutoSummonsAndRoundEndHooks(battle);
       if (battle.condenseTurns > 0) battle.condenseTurns -= 1;
       if (battle.swiftMotionTurns > 0) battle.swiftMotionTurns -= 1;
       if (battle.battleSenseTurns > 0) battle.battleSenseTurns -= 1;
       if (battle.hitInterceptTurns > 0) battle.hitInterceptTurns -= 1;
            if (battle.forcedTurnBasedTurns > 0) battle.forcedTurnBasedTurns -= 1;
            getAliveMonsters(battle).forEach(m => {
                if (m.bearAngryTurns > 0) m.bearAngryTurns -= 1;
                if (m.demonKingBiequTurns > 0) m.demonKingBiequTurns -= 1;
                if (m.invincibleTurns > 0) m.invincibleTurns -= 1;
                if (m.contBasicTurns > 0) m.contBasicTurns -= 1;
            });
            if (battle.enemyManaFlushTurns > 0) {
                battle.enemyManaFlushTurns -= 1;
                if (battle.enemyManaFlushTurns === 0) battle.enemyManaFlushStacks = 0;
            }

            if (checkAllMonstersCleared(battle)) return;

            if (run.mode === 'damage' && run.floor === 4) {
                getAliveMonsters(battle).forEach(dm => {
                    if (dm.id === 'damage_dummy') {
                        dm.eva = clampSafeCombatVal((dm.eva || 300) + 100);
                    }
                });
                addBattleLog(battle, `💨 第 4 关测试傀儡闪避 +100（当前闪避 ${getAliveMonsters(battle)[0]?.eva || 300}）！`);
            }
            // Round 2 回合末机制：【时空行者】每10回合状态刷新；【瘟疫】DoT；【饥荒】全员叠1层
            getAliveMonsters(battle).forEach(m => {
                if (m.id === 'time_walker' && battle.round % 10 === 0 && m.hp > 0) {
                    m.hp = m.maxHp; m.mp = m.maxMp;
                    m.poisonStacks = 0; m.miasmaStacks = 0; m.erosionStacks = 0; m.plagueStacks = 0;
                    addBattleLog(battle, `⏳ 【${m.name}】第 ${battle.round} 回合触发【逆转时空】：状态完全刷新！`);
                }
                if (m.id === 'crowd_elite' && m.hp > 0) {
                    m.crowdAliveTurns = (m.crowdAliveTurns || 0) + 1;
                    if (m.hp < m.maxHp * 0.30) m.willConvertToKin = true;
                }
            });
            const _endDef = Math.max(0, getCombatPlayerStats(battle).def - (battle.playerDefPenalty || 0));
            const tempDisBoss = getAliveMonsters(battle).find(m => m.id === 'temp_imbalance_disaster');
            if (tempDisBoss && p.hp > 0) {
                if (battle.superArmorTurns > 0 || (battle.pureDaoTurns || 0) > 0) {
                    addBattleLog(battle, `🛡️ 【${battle.superArmorTurns > 0 ? '霸体' : '道'}】免疫了天灾【温度失衡】的【高温】叠加！`);
                } else {
                    battle.playerHighTempStacks = (battle.playerHighTempStacks || 0) + 1;
                    battle.playerHighTempSpi = tempDisBoss.spi;
                    const rawHt = Math.max(1, Math.round(tempDisBoss.spi * 0.10 * battle.playerHighTempStacks));
                    const htDmg = calcDamageWithDefense(rawHt, _endDef, false, 1.0);
                    if (htDmg > 0) applyIncomingDamageToPlayer(battle, htDmg, null);
                    addBattleLog(battle, `🔥 天灾【温度失衡】被动【高温】：叠至 ${battle.playerHighTempStacks} 层，造成 ${htDmg} 点伤害！`);
                }
            }
            const plagueBoss = getAliveMonsters(battle).find(m => m.id === 'plague_calamity');
            if (plagueBoss) {
                const corpseCnt = battle.monsters.filter(x => x.isCorpse).length;
                const dmgPerStack = Math.max(1, Math.round(plagueBoss.spi * 0.10 * (1 + corpseCnt)));
                if ((battle.playerPlagueStacks || 0) > 0) {
                    const rawPlagueDmg = clampSafeCombatVal(dmgPerStack * battle.playerPlagueStacks);
                    const pPlagueDmg = calcDamageWithDefense(rawPlagueDmg, _endDef, false, 1.0);
                    if (pPlagueDmg > 0) applyIncomingDamageToPlayer(battle, pPlagueDmg, null);
                    addBattleLog(battle, `☣️ 【瘟疫】发作（${battle.playerPlagueStacks}层，尸体加成×${1 + corpseCnt}）：对你造成 ${formatBigNum(pPlagueDmg)} 点伤害！`);
                }
                getAliveMonsters(battle).forEach(m => {
                    if (m.id === 'plague_kin' || (m.plagueStacks || 0) <= 0) return;
                    const mPlagueDmg = clampSafeCombatVal(dmgPerStack * m.plagueStacks);
                    if (m.id === 'crowd_elite' && (m.crowdAliveTurns || 0) <= 3) {
                        m.hp = Math.max(1, m.hp - mPlagueDmg);
                    } else {
                        m.hp = Math.max(0, m.hp - mPlagueDmg);
                        if (m.hp <= 0) checkMonsterDeathOrPhase(battle, m, true);
                    }
                });
            }
            const famineBoss = getAliveMonsters(battle).find(m => m.id === 'famine_disaster');
            if (famineBoss) {
                battle.playerFamineStacks = (battle.playerFamineStacks || 0) + 1;
                const dimPool = ['str', 'vit', 'agi', 'int', 'wis'];
                const pk = dimPool[Math.floor(Math.random() * dimPool.length)];
                if (!battle.playerDimPenalty) battle.playerDimPenalty = {};
                battle.playerDimPenalty[pk] = Math.min(80, (battle.playerDimPenalty[pk] || 0) + 10);
                getAliveMonsters(battle).forEach(m => {
                    if (m.id !== 'rich_man') m.famineStacks = (m.famineStacks || 0) + 1;
                });
                addBattleLog(battle, `🍂 天灾【饥荒】蔓延：全场饥荒 +1 层，你随机 1 项主属性永久 -10%（当前 ${battle.playerFamineStacks} 层）！`);
                const starvAll = getAliveMonsters(battle).filter(m => m.id === 'starving_civilian');
                if ((battle.playerFamineStacks || 0) >= 10 && starvAll.length > 0) {
                    const dNow = getCombatPlayerStats(battle);
                    const effDef = getEffectivePlayerDef(battle, dNow.def);
                    let rTot = 0;
                    starvAll.forEach(c => { rTot += applyIncomingDamageToPlayer(battle, calcDamageWithDefense(c.atk, effDef, false, 1.0), c); });
                    addBattleLog(battle, `🔥 饥荒达 10 层触发【暴动】：${starvAll.length} 名【饥民】集体攻击造成 ${rTot} 点伤害！`);
                }
            }
            if (run.mode === 'damage' && battle.round >= 10) {
                run.challengeTotalRounds = (run.challengeTotalRounds || 0) + 10;
                if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;
                finishChallengeRun('伤害挑战限时 10 回合已到！');
                return;
            }

            if (run.mode === 'survival') {
                const roundStep = Math.max(1, Math.floor(refSpd / 10));
                battle.lastSurvivalRoundStep = roundStep;
                run.survivalTotalRounds = (run.survivalTotalRounds || 0) + roundStep;
                const nextRoundNum = battle.round + roundStep;
                if (run.floor === 4) {
                    // 第 4 关无限生存：只要活着就继续，每满 100 回合傀儡攻/速/命永久 +初始50%
                    const curTier = Math.floor((nextRoundNum - 1) / 100);
                    const prevTier = battle.survivalScaleTier || 0;
                    if (curTier > prevTier) {
                        battle.survivalScaleTier = curTier;
                        const mult = 1 + curTier * 1.0;
                        getAliveMonsters(battle).forEach(dm => {
                            if (!dm.initSurvAtk) { dm.initSurvAtk = dm.baseAtk; dm.initSurvSpd = dm.baseSpd; dm.initSurvHit = dm.hit; dm.initSurvDef = dm.baseDef || 0; dm.initSurvEva = dm.eva || 0; dm.initSurvSpi = dm.spi || 0; }
                            dm.baseAtk = clampSafeCombatVal(dm.initSurvAtk * mult);
                            dm.baseSpd = clampSafeCombatVal(dm.initSurvSpd * mult);
                            dm.hit = clampSafeCombatVal(dm.initSurvHit * mult);
                            dm.baseDef = clampSafeCombatVal(dm.initSurvDef * mult);
                            dm.eva = clampSafeCombatVal(dm.initSurvEva * mult);
                            dm.spi = clampSafeCombatVal(dm.initSurvSpi * mult);
                            dm.intent = `狂暴连击（${formatBigNum(dm.baseAtk)}攻击 / ${formatBigNum(dm.baseSpd)}速度 / ${formatBigNum(dm.hit)}命中）`;
                        });
                        recalcMonstersDynamicStats(battle);
                        addBattleLog(battle, `🔥 【无限生存 · 第 ${curTier * 100} 回合突破】傀儡全属性 +100%（已达初始的 ${Math.round(mult * 100)}%）！`);
                    }
                } else if (nextRoundNum > 100 && p.hp > 0) {
                    playBattleSfx('win');
                    const fullD = computePlayerDerived(p);
                    p.hp = fullD.maxHp;
                    p.mp = isPrecisionPlayer(p) ? (p.classId === 'destiny_master' ? 10 : 0) : fullD.maxMp;
                    if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;
                    run.phase = 'stage_settled';
                    run.currentEvent.settleSummary = `🎉 成功撑过第 ${run.floor} 关 100 回合！已为您自动回满生命与能量！当前累计撑过 ${run.survivalTotalRounds} 回合，累计承伤 ${run.survivalTotalDamageTaken || 0} 点。`;
                    renderRunView();
                    return;
                }
            }

            } catch (err) {
                console.error('executeMonstersTurn error:', err);
            } finally {
                if (battle) {
                    battle.isEnemyTurnAnimating = false;
                    battle.actingMonsterUid = null;
                }
            }

            if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;
            if (isEnemyFirst) {
                allocatePlayerActions(battle);
                if (getTotalFriendlyActionsLeft(battle) === 0) {
                    advanceBattleRound();
                } else {
                    renderRunView();
                }
            } else {
                advanceBattleRound();
            }
        }
        function advanceBattleRound() {
            const battle = state.run && state.run.battle;
            if (!battle) return;
            if (state.run.mode === 'survival') {
                const step = battle.lastSurvivalRoundStep || Math.max(1, Math.floor(getBattleRefSpeed(battle) / 10));
                battle.round += step;
            } else {
                battle.round += 1;
            }
            startNewBattleRound();
        }

        const CHALLENGE_DIFF_WEIGHT = { easy: 1, normal: 2, hard: 3, challenge: 4, hell: 5, inhuman: 6, transcend: 7 };

        // 判定新伤害挑战记录是否优于旧记录（挑战模式已取消难度选择，按纯成绩比较：1.关卡数 -> 2.回合数越少越好 -> 3.总伤害越高越好）
        function isBetterDamageRecord(cand, old, ignoreDiffWeight = true) {
            if (!cand || (cand.maxDamage || 0) <= 0) return false;
            if (!old || (old.maxDamage || 0) <= 0) return true;
            const stgA = cand.maxStage || 1;
            const stgB = old.maxStage || 1;
            if (stgA !== stgB) return stgA > stgB;
            const rdsA = cand.bestRounds || 999;
            const rdsB = old.bestRounds || 999;
            if (rdsA !== rdsB) return rdsA < rdsB;
            return (cand.maxDamage || 0) > (old.maxDamage || 0);
        }

        // 判定新生存挑战记录是否优于旧记录（挑战模式已取消难度选择，按纯成绩比较：1.关卡数 -> 2.撑过回合越多越好 -> 3.承受伤害越高越好）
        function isBetterSurvivalRecord(cand, old, ignoreDiffWeight = true) {
            if (!cand || (cand.maxRounds || 0) <= 0) return false;
            if (!old || (old.maxRounds || 0) <= 0) return true;
            const stgA = cand.maxStage || 1;
            const stgB = old.maxStage || 1;
            if (stgA !== stgB) return stgA > stgB;
            if ((cand.maxRounds || 0) !== (old.maxRounds || 0)) {
                return (cand.maxRounds || 0) > (old.maxRounds || 0);
            }
            return (cand.totalDamageTaken || 0) > (old.totalDamageTaken || 0);
        }

        // 判定新无限模式记录是否优于旧记录（无限模式已取消手动难度选择，按最高层数比较）
        function isBetterEndlessRecord(cand, old, ignoreDiffWeight = true) {
            if (!cand || (cand.maxFloor || 0) <= 0) return false;
            if (!old || (old.maxFloor || 0) <= 0) return true;
            return (cand.maxFloor || 0) > (old.maxFloor || 0);
        }

        function recordEndlessBestProgress(run) {
            if (!run || run.mode !== 'endless') return false;
            if (run.usedInsiderBuff || isInsiderBuffActive()) return false;
            const diffId = run.difficultyId || state.selectedDifficultyId || 'normal';
            if (!state.challengeRecords) state.challengeRecords = {};
            if (!state.challengeRecords.endless) {
                state.challengeRecords.endless = { maxFloor: 0, diffId: 'normal', byDiff: {} };
            }
            if (!state.challengeRecords.endless.byDiff) state.challengeRecords.endless.byDiff = {};

            const runClassId = (run.player && run.player.classId) || state.selectedClassId || 'freelancer';
            const newRec = { maxFloor: run.floor || 1, diffId, classId: runClassId };
            const curBest = state.challengeRecords.endless;
            const diffBest = curBest.byDiff[diffId];
            let updated = false;
            if (isBetterEndlessRecord(newRec, diffBest, true)) {
                curBest.byDiff[diffId] = { ...newRec };
                updated = true;
            }
            if (isBetterEndlessRecord(newRec, curBest, false)) {
                curBest.maxFloor = newRec.maxFloor;
                curBest.diffId = diffId;
                curBest.classId = runClassId;
                updated = true;
            } else if ((curBest.maxFloor || 0) === newRec.maxFloor && !curBest.classId && runClassId) {
                curBest.classId = runClassId;
            }
            savePersistedGameData();
            return updated;
        }

        function mergeBestChallengeRecords(localChal, cloudChal) {
            const res = {
                damage: { maxDamage: 0, bestRounds: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                endless: { maxFloor: 0, diffId: 'normal', byDiff: {} },
                daily: null
            };
            const sources = [localChal, cloudChal];
            sources.forEach(src => {
                if (!src) return;
                if (src.damage) {
                    if (isBetterDamageRecord(src.damage, res.damage, false)) {
                        res.damage.maxDamage = src.damage.maxDamage || 0;
                        res.damage.bestRounds = src.damage.bestRounds || 0;
                        res.damage.maxStage = src.damage.maxStage || 1;
                        res.damage.diffId = src.damage.diffId || 'normal';
                        if (src.damage.classId) res.damage.classId = src.damage.classId;
                    } else if (!res.damage.classId && src.damage.classId && (src.damage.maxDamage || 0) === (res.damage.maxDamage || 0)) {
                        res.damage.classId = src.damage.classId;
                    }
                    if (src.damage.byDiff) {
                        Object.entries(src.damage.byDiff).forEach(([dKey, dRec]) => {
                            if (isBetterDamageRecord(dRec, res.damage.byDiff[dKey], true)) {
                                res.damage.byDiff[dKey] = { ...dRec, diffId: dKey, maxStage: dRec.maxStage || 1 };
                            }
                            if (isBetterDamageRecord(res.damage.byDiff[dKey], res.damage, false)) {
                                res.damage.maxDamage = res.damage.byDiff[dKey].maxDamage;
                                res.damage.bestRounds = res.damage.byDiff[dKey].bestRounds;
                                res.damage.maxStage = res.damage.byDiff[dKey].maxStage || 1;
                                res.damage.diffId = dKey;
                                if (res.damage.byDiff[dKey].classId) res.damage.classId = res.damage.byDiff[dKey].classId;
                            }
                        });
                    }
                }
                if (src.survival) {
                    if (isBetterSurvivalRecord(src.survival, res.survival, false)) {
                        res.survival.maxRounds = src.survival.maxRounds || 0;
                        res.survival.totalDamageTaken = src.survival.totalDamageTaken || 0;
                        res.survival.maxStage = src.survival.maxStage || 1;
                        res.survival.diffId = src.survival.diffId || 'normal';
                        if (src.survival.classId) res.survival.classId = src.survival.classId;
                    } else if (!res.survival.classId && src.survival.classId && (src.survival.maxRounds || 0) === (res.survival.maxRounds || 0)) {
                        res.survival.classId = src.survival.classId;
                    }
                    if (src.survival.byDiff) {
                        Object.entries(src.survival.byDiff).forEach(([dKey, dRec]) => {
                            if (isBetterSurvivalRecord(dRec, res.survival.byDiff[dKey], true)) {
                                res.survival.byDiff[dKey] = { ...dRec, diffId: dKey, maxStage: dRec.maxStage || 1 };
                            }
                            if (isBetterSurvivalRecord(res.survival.byDiff[dKey], res.survival, false)) {
                                res.survival.maxRounds = res.survival.byDiff[dKey].maxRounds;
                                res.survival.totalDamageTaken = res.survival.byDiff[dKey].totalDamageTaken;
                                res.survival.maxStage = res.survival.byDiff[dKey].maxStage || 1;
                                res.survival.diffId = dKey;
                                if (res.survival.byDiff[dKey].classId) res.survival.classId = res.survival.byDiff[dKey].classId;
                            }
                        });
                    }
                }
                if (src.endless) {
                    if (isBetterEndlessRecord(src.endless, res.endless, false)) {
                        res.endless.maxFloor = src.endless.maxFloor || 0;
                        res.endless.diffId = src.endless.diffId || 'normal';
                        if (src.endless.classId) res.endless.classId = src.endless.classId;
                    } else if (!res.endless.classId && src.endless.classId && (src.endless.maxFloor || 0) === (res.endless.maxFloor || 0)) {
                        res.endless.classId = src.endless.classId;
                    }
                    if (src.endless.byDiff) {
                        Object.entries(src.endless.byDiff).forEach(([dKey, dRec]) => {
                            if (isBetterEndlessRecord(dRec, res.endless.byDiff[dKey], true)) {
                                res.endless.byDiff[dKey] = { ...dRec, diffId: dKey };
                            }
                            if (isBetterEndlessRecord(res.endless.byDiff[dKey], res.endless, false)) {
                                res.endless.maxFloor = res.endless.byDiff[dKey].maxFloor;
                                res.endless.diffId = dKey;
                                if (res.endless.byDiff[dKey].classId) res.endless.classId = res.endless.byDiff[dKey].classId;
                            }
                        });
                    }
                }
                if (src.daily && src.daily.dateStr && (src.daily.minRounds || 0) > 0) {
                    if (!res.daily || src.daily.dateStr > res.daily.dateStr) {
                        res.daily = { ...src.daily };
                    } else if (src.daily.dateStr === res.daily.dateStr) {
                        res.daily.minRounds = Math.min(res.daily.minRounds || 999999, src.daily.minRounds);
                    }
                }
            });
            return res;
        }

        function finishChallengeRun(reasonText = '') {
            const run = state.run;
            if (!run) return;
            if (run.player) {
                state.lastDefeatClassId = run.isAdTrialRun ? (run.adTrialFromClassId || null) : run.player.classId;
                savePersistedGameData();
            }
            if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;
            run.challengeEndReason = reasonText;
            run.phase = 'challenge_finished';
            if (run.usedInsiderBuff || isInsiderBuffActive()) {
                run.challengeEndReason = `${reasonText || '挑战结束'}（已开启【内部玩家】×10加成，本次成绩不计入排行榜）`;
                showToast('⚡ 本局使用了【内部玩家】×10 加成，成绩不计入排行榜！');
                renderRunView();
                return;
            }

            const diffId = run.difficultyId || state.selectedDifficultyId || 'normal';
            if (!state.challengeRecords) {
                state.challengeRecords = {
                    damage: { maxDamage: 0, bestRounds: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                    survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0, diffId: 'normal', byDiff: {} }
                };
            }
            if (!state.challengeRecords.damage.byDiff) state.challengeRecords.damage.byDiff = {};
            if (!state.challengeRecords.survival.byDiff) state.challengeRecords.survival.byDiff = {};

            const runClassId = (run.player && run.player.classId) || state.selectedClassId || 'freelancer';
            let isNewRecord = false;
            if (run.mode === 'damage') {
                const newRec = {
                    maxDamage: clampChallengeSettlementVal(run.challengeTotalDamage || 0),
                    bestRounds: run.challengeTotalRounds || 1,
                    maxStage: run.floor || 1,
                    diffId,
                    classId: runClassId
                };
                const curBest = state.challengeRecords.damage;
                const diffBest = curBest.byDiff[diffId];
                if (isBetterDamageRecord(newRec, diffBest, true)) {
                    curBest.byDiff[diffId] = { ...newRec };
                    isNewRecord = true;
                }
                if (isBetterDamageRecord(newRec, curBest, false)) {
                    curBest.maxDamage = newRec.maxDamage;
                    curBest.bestRounds = newRec.bestRounds;
                    curBest.maxStage = newRec.maxStage;
                    curBest.diffId = diffId;
                    curBest.classId = runClassId;
                    isNewRecord = true;
                }
            } else if (run.mode === 'survival') {
                const newRec = {
                    maxRounds: run.survivalTotalRounds || 0,
                    totalDamageTaken: clampChallengeSettlementVal(run.survivalTotalDamageTaken || 0),
                    maxStage: run.floor || 1,
                    diffId,
                    classId: runClassId
                };
                const curBest = state.challengeRecords.survival;
                const diffBest = curBest.byDiff[diffId];
                if (isBetterSurvivalRecord(newRec, diffBest, true)) {
                    curBest.byDiff[diffId] = { ...newRec };
                    isNewRecord = true;
                }
                if (isBetterSurvivalRecord(newRec, curBest, false)) {
                    curBest.maxRounds = newRec.maxRounds;
                    curBest.totalDamageTaken = newRec.totalDamageTaken;
                    curBest.maxStage = newRec.maxStage;
                    curBest.diffId = diffId;
                    curBest.classId = runClassId;
                    isNewRecord = true;
                }
            }

            savePersistedGameData();
            showToast(isNewRecord ? '🏆 刷新个人最高纪录！已同步至全服排行榜！' : '📊 挑战结束（历史最高纪录已为您保留）！');
            renderRunView();
        }

        function handlePlayerDefeated(killerId) {
            const _pDef = state.run && state.run.player;
            const _bDef = state.run && state.run.battle;
            if (_pDef && _bDef && _pDef.learnedSkills && _pDef.learnedSkills.some(s => s.id === 'life_death_line')) {
                if ((_bDef.lifeDeathLineTurns || 0) > 0) {
                    _pDef.hp = 1;
                    renderRunView();
                    return;
                } else if (!_bDef.lifeDeathLineTriggered) {
                    _bDef.lifeDeathLineTriggered = true;
                    _bDef.lifeDeathLineTurns = 2;
                    _pDef.hp = 1;
                    addBattleLog(_bDef, `⚔️ 被动【生死一线】触发！强行锁血 1 点持续 2 回合（2 回合内未获胜将直接死亡）！`);
                    renderRunView();
                    return;
                }
            }
            if (state.run && state.run.battle && Array.isArray(state.run.battle.monsters)) {
                const tg = state.run.battle.monsters.find(m => m.id === 'thief_god' && (m.stolenCoins || 0) > 0);
                if (tg) state.thiefGodRevengeCoins = (state.thiefGodRevengeCoins || 0) + tg.stolenCoins;
            }
            const run = state.run;
            if (!run) return;
            if (run.player) {
                state.lastDefeatClassId = run.isAdTrialRun ? (run.adTrialFromClassId || null) : run.player.classId;
            }
            if (run.battle && run.battle.isInfoCocoonFirstMeet) {
                state.infoCocoonFirstMeetDone = true;
                if (!state.bestiaryStatus) state.bestiaryStatus = {};
                if (!state.bestiaryStatus['info_cocoon_calamity'] || state.bestiaryStatus['info_cocoon_calamity'] === 'unmet') {
                    state.bestiaryStatus['info_cocoon_calamity'] = 'met_name_only';
                }
                state.run = null;
                savePersistedGameData(true);
                showToast('🌫️ 【初见杀】你倒在了未知的【信息茧房】面前，已返回关卡选择！');
                if (typeof switchView === 'function') switchView('view-home');
                if (typeof renderStageList === 'function') renderStageList();
                return;
            }

            // 圣骑士【同生共死】终极保底：只要圣骑士还活着，绝不结束战斗！
            if (run.battle) {
                const alivePal = getActivePaladin(run.battle);
                if (alivePal && alivePal.hp > 0) {
                    run.battle.playerActionsLeft = 0;
                    if (run.battle.playerReviveTimer === undefined) {
                        run.battle.playerReviveTimer = 0;
                        addBattleLog(run.battle, `💀 你已倒下，但【圣骑士 Lv.${alivePal.level}】仍在场！触发【同生共死】：撑过 2 回合后你将满血复活！`);
                    }
                    autoSelectNextAvailableActor(run.battle);
                    renderRunView();
                    return;
                }
            }

            if (run.mode === 'survival' || run.mode === 'damage') {
                finishChallengeRun(`在第 ${run.floor} 关力竭阵亡，挑战结算！`);
                return;
            }
            if (run.mode === 'endless') {
                const isNew = recordEndlessBestProgress(run);
                const newly = [];
                if (run.encounteredHero) unlockAchievement('ach_god_slayer', newly);
                if (newly.length > 0) savePersistedGameData();
                showToast(isNew ? `🏆 无限挑战止步于第 ${run.floor} 层，刷新个人最高层数纪录并已上传全服排行！` : `📊 无限挑战结束（第 ${run.floor} 层），您的历史最高纪录已保留！`);
            }
            
            let killerName = '未知伤害 / 状态持续伤害';
            if (killerId && (!state.bestiaryStatus[killerId] || state.bestiaryStatus[killerId] === 'unmet')) {
                state.bestiaryStatus[killerId] = (killerId === 'info_cocoon_calamity') ? 'met_name_only' : 'defeated_by';
            }
            if (run.battle) {
                run.battle.monsters.forEach(m => {
                    if (!state.bestiaryStatus[m.id] || state.bestiaryStatus[m.id] === 'unmet') {
                        state.bestiaryStatus[m.id] = (m.id === 'info_cocoon_calamity') ? 'met_name_only' : 'defeated_by';
                    }
                    if (m.id === killerId) {
                        killerName = `${m.name} Lv.${m.level}（${m.tier}）`;
                    }
                });
            }
            if (!killerId && run.battle && run.battle.playerBleedStacks > 0) {
                killerName = `流血持续伤害（${run.battle.playerBleedStacks}层）`;
            }

            run.defeatSummary = {
                killerName,
                finalLogs: run.battle ? run.battle.logs.slice(-15).reverse() : ['在非战斗事件中生命归零'],
                monstersSnapshot: run.battle ? run.battle.monsters.map(m => `${m.name} Lv.${m.level} (剩余HP: ${m.hp}/${m.maxHp})`) : []
            };
            const finishDefeat = () => {
                if (!state.run || state.run !== run) return;
                run.phase = 'defeated';
                savePersistedGameData();
                showToast('💔 你的生命值归零，请查看战败死因复盘报告！');
                renderRunView();
            };
            if (run.battle && !run.battle._playerDeathSlowMoPending && typeof playFinishingBlowSlowMo === 'function' && typeof document !== 'undefined' && document.body) {
                run.battle._playerDeathSlowMoPending = true;
                run.battle.isEnemyTurnAnimating = true;
                renderRunView();
                const pRect = typeof getPlayerVfxCenter === 'function' ? getPlayerVfxCenter() : null;
                const lastLog = (run.battle.logs && run.battle.logs.length > 0) ? run.battle.logs[run.battle.logs.length - 1] : `致命来源：${killerName}`;
                playFinishingBlowSlowMo(pRect, true, '💀 致命一击 · 阵亡结算', `${killerName}｜${lastLog}`, () => {
                    if (run.battle) run.battle._playerDeathSlowMoPending = false;
                    finishDefeat();
                });
                return;
            }
            finishDefeat();
        }



        // 自动召唤物（量产剑 / 引爆傀儡）回合自动攻击 + 延迟【燎原】引爆 + 【生死一线】倒计时
        function runAutoSummonsAndRoundEndHooks(battle) {
            if (!battle || !state.run || !state.run.player) return;
            const p = state.run.player;
            const d = getCombatPlayerStats(battle);
            // 1. 自动召唤物（量产剑 & 引爆傀儡）
            const autoSums = getAliveSummons(battle).filter(s => s.autoAttack);
            autoSums.forEach(s => {
                const t = getValidTargetMonster(battle) || getAliveMonsters(battle)[0];
                if (!t || t.hp <= 0) return;
                const dmg = calcDamageWithDefense(s.atk, t.def, false, 1.0);
                if (dmg > 0) inflictDirectDamageToMonster(battle, t, dmg);
                if (s.type === 'mass_sword') {
                    if (!t.wx) t.wx = {};
                    if (!t.wx.metal) t.wx.metal = { stacks: 0, turns: 3, double: false };
                    t.wx.metal.stacks = Math.min(5, t.wx.metal.stacks + 1);
                    recordAngelBuffDebuff(battle, 1);
                    addBattleLog(battle, `⚔️ 自动召唤物【量产剑】自动攻击【${t.name}】造成 ${dmg} 点伤害并施加 1 层【金】！`);
                } else if (s.type === 'detonate_puppet') {
                    const burstable = [];
                    if (t.wx) ['fire', 'water', 'earth', 'metal', 'wood'].forEach(el => { if (t.wx[el] && t.wx[el].stacks > 0) burstable.push(el); });
                    if ((t.fireSpiritFireStacks || 0) > 0) burstable.push('fs_fire');
                    if (burstable.length > 0) {
                        const pick = burstable[Math.floor(Math.random() * burstable.length)];
                        if (pick === 'fs_fire') {
                            const bd = Math.round((t.fireSpiritFireSpi || 100) * t.fireSpiritFireStacks * 3 * 2 * 2);
                            inflictDirectDamageToMonster(battle, t, bd);
                            t.fireSpiritFireStacks = (t.sparkFireTurns || 0) > 0 ? 1 : 0;
                            addBattleLog(battle, `🤖 【引爆傀儡】攻击并引爆【火精灵之火】（效果+100%），造成 ${bd} 点爆发伤害！`);
                        } else {
                            const db = t.wx[pick];
                            const bd = Math.round(d.spi * db.stacks * Math.max(1, db.turns || 3) * 2 * 2);
                            inflictDirectDamageToMonster(battle, t, bd);
                            if (pick === 'fire' && (t.sparkFireTurns || 0) > 0) db.stacks = 1;
                            else t.wx[pick] = null;
                            addBattleLog(battle, `🤖 【引爆傀儡】攻击并随机引爆【${pick}】（效果+100%），造成 ${bd} 点爆发伤害！`);
                        }
                    } else {
                        addBattleLog(battle, `🤖 自动召唤物【引爆傀儡】攻击【${t.name}】造成 ${dmg} 点伤害（暂无可爆发 Debuff）！`);
                    }
                }
                checkMonsterDeathOrPhase(battle, t);
            });

            // 2. 延迟【燎原】下回合自动引爆【火】 + 【星火】/【毒箭】回合倒计时
            getAliveMonsters(battle).forEach(m => {
                if ((m.wildfirePendingWood || 0) > 0 && m.hp > 0) {
                    const wfMult = 1 + (m.wildfireBonusPct || 200) / 100;
                    let wfDmg = 0;
                    if (m.wx && m.wx.fire && m.wx.fire.stacks > 0) {
                        const bd = Math.round(d.spi * m.wx.fire.stacks * Math.max(1, m.wx.fire.turns || 3) * 2 * wfMult);
                        inflictDirectDamageToMonster(battle, m, bd);
                        wfDmg += bd;
                        if ((m.sparkFireTurns || 0) > 0) m.wx.fire.stacks = 1;
                        else m.wx.fire = null;
                    }
                    if ((m.fireSpiritFireStacks || 0) > 0) {
                        const bd2 = Math.round((m.fireSpiritFireSpi || 100) * m.fireSpiritFireStacks * 3 * 2 * wfMult);
                        inflictDirectDamageToMonster(battle, m, bd2);
                        wfDmg += bd2;
                        m.fireSpiritFireStacks = (m.sparkFireTurns || 0) > 0 ? 1 : 0;
                    }
                    m.wildfirePendingWood = 0;
                    if (wfDmg > 0) {
                        addBattleLog(battle, `🌿🔥 【燎原】延迟引爆生效！对【${m.name}】造成 ${wfDmg} 点火焰爆发伤害！`);
                        checkMonsterDeathOrPhase(battle, m);
                    }
                }
                if ((m.sparkFireTurns || 0) > 0) m.sparkFireTurns -= 1;
                if ((m.poisonTurns || 0) > 0) {
                    m.poisonTurns -= 1;
                    if (m.poisonTurns <= 0) m.poisonStacks = 0;
                }
                if ((m.warCrimeDrTurns || 0) > 0) m.warCrimeDrTurns -= 1;
            });

            // 3. 失温 10 层满层立即引爆扣行动并清层
            if ((battle.playerHypoStacks || 0) >= 10) {
                battle.playerHypoStacks = 0;
                battle.playerHypoPenActs = (battle.playerHypoPenActs || 0) + 3;
                addBattleLog(battle, `❄️ 【失温】叠满 10 层引爆并清零：下回合行动次数 -3（不足则跳过回合）！`);
            }

            // 4. 【净化心灵】与【神圣庇佑】与【生死一线】倒计时
            if ((battle.mindPurifyTurns || 0) > 0) {
                battle.mindPurifyTurns -= 1;
                if (battle.mindPurifyTurns <= 0) battle.mindPurifyCharges = 0;
            }
            if ((battle.holyBlessingTurns || 0) > 0) {
                battle.holyBlessingTurns -= 1;
                if (battle.holyBlessingTurns <= 0) battle.holyBlessingStacks = 0;
            }
            if ((battle.lifeDeathLineTurns || 0) > 0) {
                battle.lifeDeathLineTurns -= 1;
                if (battle.lifeDeathLineTurns <= 0 && getAliveMonsters(battle).length > 0 && p.hp > 0) {
                    if (hasPlayerClassPassive(p, 'qi_sovereign')) {
                        addBattleLog(battle, `🌌 气压诸天被动【诸天】：免疫了【生死一线】倒计时机制死亡！`);
                    } else {
                        p.hp = 0;
                        addBattleLog(battle, `💀 【生死一线】2 回合锁血期限已到且仍未获胜，力竭倒下！`);
                    }
                }
            }
        }


        const ADMOB_REWARDED_UNIT_ID = 'ca-app-pub-7120916508902237/4124091455';
        const IAP_REMOVE_ADS_PRODUCT_ID = 'remove_ads';

        function hasAdFreePrivilege() {
            return !!(state.adFreePurchased || (state.unlockedAchievements && state.unlockedAchievements['ach_insider']));
        }

        function grantRemoveAdsPrivilege(fromRestore = false) {
            state.adFreePurchased = true;
            if (!state.unlockedAchievements) state.unlockedAchievements = {};
            state.unlockedAchievements['ach_insider'] = true;
            savePersistedGameData();
            if (typeof renderMedalShopPanel === 'function') renderMedalShopPanel();
            showToast(fromRestore
                ? '🔄 已恢复【免广告特权】与【内部玩家】称号！'
                : '👑 购买成功！已永久免广告，并解锁炫彩成就【内部玩家】（可在【🏆 成就】开关 ×10 属性）！');
        }

        async function buyRemoveAds() {
            if (hasAdFreePrivilege()) {
                grantRemoveAdsPrivilege(true);
                return true;
            }
            try {
                const np = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases)
                    ? window.Capacitor.Plugins.NativePurchases
                    : null;
                if (np && typeof np.purchaseProduct === 'function') {
                    const res = await np.purchaseProduct({ productIdentifier: IAP_REMOVE_ADS_PRODUCT_ID, productType: 'inapp' });
                    if (res && (res.transactionId || res.purchaseState === 1 || res.ok)) {
                        grantRemoveAdsPrivilege(false);
                        return true;
                    }
                    return false;
                }
            } catch (err) {
                showToast('🛒 购买已取消或暂不可用');
                return false;
            }
            const okSim = typeof window !== 'undefined' && typeof window.confirm === 'function'
                ? window.confirm('🛒 [网页预览模式] 正式安卓版将调起 Google Play 内购购买【免广告特权（remove_ads）】。\n是否模拟购买成功并解锁免广告 +【内部玩家】称号？')
                : false;
            if (okSim) {
                grantRemoveAdsPrivilege(false);
                return true;
            }
            return false;
        }

        async function restoreRemoveAds() {
            if (hasAdFreePrivilege()) {
                grantRemoveAdsPrivilege(true);
                return true;
            }
            try {
                const np = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases)
                    ? window.Capacitor.Plugins.NativePurchases
                    : null;
                if (np && typeof np.restorePurchases === 'function') {
                    const res = await np.restorePurchases();
                    const list = (res && Array.isArray(res.purchases)) ? res.purchases : [];
                    if (list.some(x => x && x.productIdentifier === IAP_REMOVE_ADS_PRODUCT_ID)) {
                        grantRemoveAdsPrivilege(true);
                        return true;
                    }
                    showToast('未检测到历史【免广告特权】购买记录');
                    return false;
                }
            } catch (err) {
                showToast('🔄 恢复购买失败，请稍后再试');
                return false;
            }
            showToast('📱 仅安卓正式版支持从 Google Play 恢复购买记录');
            return false;
        }

        async function showRewardedAd(reasonLabel = '激励奖励') {
            if (hasAdFreePrivilege()) {
                return true;
            }
            try {
                const admob = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob)
                    ? window.Capacitor.Plugins.AdMob
                    : null;
                if (admob) {
                    if (typeof admob.initialize === 'function') {
                        await admob.initialize({ initializeForTesting: false }).catch(() => {});
                    }
                    if (typeof admob.prepareRewardInterstitialAd === 'function' && typeof admob.showRewardInterstitialAd === 'function') {
                        await admob.prepareRewardInterstitialAd({ adId: ADMOB_REWARDED_UNIT_ID });
                        const res = await admob.showRewardInterstitialAd();
                        return !!(res && (res.type || res.amount !== undefined || res.rewarded !== false));
                    }
                    if (typeof admob.prepareRewardVideoAd === 'function' && typeof admob.showRewardVideoAd === 'function') {
                        await admob.prepareRewardVideoAd({ adId: ADMOB_REWARDED_UNIT_ID });
                        const res = await admob.showRewardVideoAd();
                        return !!(res && (res.type || res.amount !== undefined || res.rewarded !== false));
                    }
                }
            } catch (err) {
                showToast('📺 广告加载失败，请稍后再试');
                return false;
            }

            // 网页/本地预览模式：模拟 2 秒激励广告播放
            return await new Promise(resolve => {
                if (typeof document === 'undefined' || !document.body) { resolve(true); return; }
                const ov = document.createElement('div');
                ov.className = 'fixed inset-0 z-[9999] bg-black/85 flex items-center justify-center p-4';
                ov.innerHTML = `
                    <div class="w-full max-w-xs rounded-2xl bg-slate-900 border border-amber-500/60 p-5 text-center space-y-3 shadow-2xl">
                        <div class="text-3xl">📺</div>
                        <div class="text-sm font-black text-amber-400">激励广告播放中（网页预览）</div>
                        <div class="text-xs text-slate-300">目标奖励：${reasonLabel}</div>
                        <div id="ad-sim-cd" class="text-xs font-bold text-sky-400">还需 2 秒即可领取奖励…</div>
                    </div>
                `;
                document.body.appendChild(ov);
                let sec = 2;
                const timer = setInterval(() => {
                    sec -= 1;
                    const cdEl = ov.querySelector('#ad-sim-cd');
                    if (sec > 0) {
                        if (cdEl) cdEl.textContent = `还需 ${sec} 秒即可领取奖励…`;
                    } else {
                        clearInterval(timer);
                        ov.remove();
                        resolve(true);
                    }
                }, 1000);
            });
        }

        async function revivePlayerByAd() {
            const run = state.run;
            if (!run || run.phase !== 'defeated' || run.adReviveUsed || run.isCustomSandbox || run.mode === 'pvp') return;
            if (run.battle && run.battle.isInfoCocoonFirstMeet) return;
            const ok = await showRewardedAd('满血满蓝复活继续战斗');
            if (!ok) return;
            run.adReviveUsed = true;
            const p = run.player;
            const d = run.battle ? getCombatPlayerStats(run.battle) : computePlayerDerived(p);
            p.hp = d.maxHp;
            p.mp = d.maxMp;
            if (run.battle) {
                run.battle._playerDeathSlowMoPending = false;
                run.battle.isEnemyTurnAnimating = false;
                run.battle.activeActorUid = 'player';
                if ((run.battle.playerActionsLeft || 0) <= 0) {
                    allocatePlayerActions(run.battle);
                }
                run.phase = 'battle';
                addBattleLog(run.battle, `📺 【广告复活】你观看了激励视频，满血满状态（${p.hp}/${d.maxHp} · ${p.energyName || '精力'} ${p.mp}/${d.maxMp}）重返战场！`);
            } else {
                run.phase = run.currentEvent ? 'event' : 'road_select';
            }
            savePersistedGameData();
            saveActiveRunSnapshot();
            showToast('📺 复活成功！已恢复满血满状态！');
            renderRunView();
        }
