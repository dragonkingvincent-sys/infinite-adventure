        const PUBLIC_SKILLS = {
            thorns: {
                id: 'thorns',
                name: '反伤',
                isPublic: true,
                allowedClasses: ['tank', 'warrior'],
                dropSource: '被打扰的熊（精英 5%）',
                desc: '（坦克/战士）防守姿态并5回合受击反伤防御×(1+Lv)真伤。',
                exclusiveDesc: '【战士】防守改为提升 攻击力×(1+0.5×Lv) 防御，反伤按攻击力结算；【坦克】防守姿态持续2回合，每级防御加成线性+100%。'
            },
            mana_erosion: {
                id: 'mana_erosion',
                name: '魔力侵蚀',
                isPublic: true,
                allowedClasses: ['mage', 'priest'],
                dropSource: '骷髅魔导师（首领 20%）',
                desc: '（法师/牧师）固定每层造成精神×1真伤；初始叠2层、持续3回合、上限6层；叠满6层引爆造成 6×持续回合×2×精神 真伤（每级+1回合，每3级+1层）。',
                exclusiveDesc: '【法师】所有数值翻倍且初始叠3层；【牧师】引爆时对场上所有敌方各叠1层，并回复我方 精神×1 生命。'
            },
            heavy_strike: {
                id: 'heavy_strike',
                name: '重击',
                isPublic: true,
                allowedClasses: ['warrior', 'tank'],
                dropSource: '新手末路（首领 20%）/ 探亲的妖王（英雄 50%）',
                desc: '（战士/坦克）造成重创伤害并施加3回合【重伤】（血上限-20%，每级+5%），低于斩杀线直接斩杀。',
                exclusiveDesc: '【战士】初始2倍攻击伤害（每级+1倍），且可触发吸血；【坦克】伤害属性替换为防御力（初始2倍防御，每级+1倍）。'
            },
            holy_heal: {
                id: 'holy_heal',
                name: '圣愈术',
                isPublic: true,
                allowedClasses: ['priest', 'mage'],
                dropSource: '末地声波（首领 20%）',
                desc: '（牧师/法师）立即回复精神×5生命，随后2回合持续回复30%（初耗精神×2，每级-0.5倍最低1倍）。',
                exclusiveDesc: '【法师】蓝耗减半，持续效果改为提升该数值30%的造成伤害；【牧师】蓝耗减半，可对友方施展且持续效果翻倍(60%)。'
            },
            wolf_king_call_mutant: {
                id: 'wolf_king_call_mutant',
                name: '狼王呼唤（变异）',
                isPublic: true,
                isMutantSkill: true,
                allowedClasses: null,
                dropSource: '狼王（精英 5%）/ 狼神（英雄 50%）',
                desc: '（全职业通用·蓝耗×2）召唤 1 只【友方狼人（Lv = 技能等级×2，5回合后变身全属性+50%）】加入己方阵营。'
            },
            chain_link: {
                id: 'chain_link',
                name: '链接锁链',
                isPublic: true,
                allowedClasses: ['mage', 'priest'],
                maxLevelBase: 1,
                dropSource: '骷髅召唤师（精英 5%）',
                desc: '（法师/牧师）敌方全体施加5回合锁链（不可叠加）：受击等额传导，单体2倍伤害（基础不可升级）。',
                exclusiveDesc: '【法师】触发锁链时全场所有敌方(含受击者)同时触发，附加精神×(1+0.5×(Lv-1))伤害且可升级；【牧师】可对我方释放，全体平摊伤害并共享治疗。'
            },
            poison_arrow: {
                id: 'poison_arrow',
                name: '毒箭',
                isPublic: true,
                allowedClasses: ['archer', 'assassin'],
                dropSource: '喷箭毒蛙（精英 5%）',
                desc: '（射手/刺客）无视上限施加3层剧毒（每3级+1层）并立即触发1次毒伤，倍率每级+0.2。',
                exclusiveDesc: '【射手】每次造成伤害均会自动触发1次剧毒；【刺客】破隐后的攻击触发剧毒，且触发伤害×2。'
            },
            ghost_miasma: {
                id: 'ghost_miasma',
                name: '鬼气蔓延',
                isPublic: true,
                allowedClasses: ['swordsman', 'qigong'],
                dropSource: '灵魂操控者（精英 5%）/ 堕落灵魂（英雄 50%）',
                desc: '（剑客/气功师）对敌方全体施加蔓延，每回合造成蓝量上限×(2%+1%×(Lv-1))无视防御伤害。',
                exclusiveDesc: '【剑客】每次行动均额外触发1次蔓延伤害；【气功师】蔓延造成的伤害×2。'
            },
            guardian_passive: {
                id: 'guardian_passive',
                name: '守护',
                isPublic: true,
                isPassive: true,
                tankExclusiveOnly: true,
                maxLevelBase: 1,
                allowedClasses: ['tank'],
                dropSource: '归家的妖熊（首领 20%）',
                desc: '（坦克唯一专属被动·不可升级）本体阵亡前保护己方召唤物不受攻击，且受击额外反震防御力×1伤害。'
            },
            great_sword_passive: {
                id: 'great_sword_passive',
                name: '大剑',
                isPublic: true,
                isPassive: true,
                toggleable: true,
                allowedClasses: ['warrior', 'assassin'],
                dropSource: '王之护卫（精英 5%）',
                desc: '（战士/刺客被动·可随时开关）普攻全体顺劈，每级提升+0.3倍伤害。',
                exclusiveDesc: '【战士】主动技能同样可触发全体顺劈；【刺客】改为只对单体触发，伤害为 敌方总数×被动伤害。'
            },
            ten_thousand_poisons: {
                id: 'ten_thousand_poisons',
                name: '万毒',
                isPublic: true,
                isPassive: true,
                maxLevelBase: 1,
                allowedClasses: null,
                dropSource: '万毒金蟾（首领 20%）/ 万咒概念（英雄 50%）',
                desc: '（全职业通用被动·不可升级）解除我方施加的 Debuff 叠层上限；面对【智子】锁上限时按熟练度优先级判定（【智子】等同熟练，大成/出神入化可压过）。'
            },
            strength_boost: {
                id: 'strength_boost',
                name: '力量加强',
                isPublic: true,
                allowedClasses: null,
                dropSource: '骷髅王（首领 20%）',
                desc: '（全职业通用Buff）本场战斗增加 技能等级×4 的【力量】主属性（每满3级每次叠加层数+1）。'
            },
            absolute_first: {
                id: 'absolute_first',
                name: '绝对先手',
                isPublic: true,
                isPassive: true,
                allowedClasses: null,
                dropSource: '异能者（精英 5%）',
                desc: '（全职业通用被动）第 1 回合必定优先行动！'
            },
            law_passive: {
                id: 'law_passive', maxLevelBase: 1,
                name: '规律',
                isPublic: true,
                isPassive: true,
                allowedClasses: ['mage', 'priest'],
                dropSource: '终末徘徊者（精英 5%）',
                desc: '（法师/牧师被动）敌方每次行动后造成精神差×Lv无视防御伤害。',
                exclusiveDesc: '【法师】改为直接造成 自身精神×Lv 伤害（不减敌方精神）；【牧师】改为只对我方生效，行动后为我方回复 精神×Lv 生命。'
            },
            purify_soundwave: {
                id: 'purify_soundwave',
                name: '净化心灵',
                isPublic: true,
                allowedClasses: null,
                dropSource: '强盗（精英 5%）/ 自选技能书',
                desc: '（全职业通用）对自己释放：消除1个Debuff（超10层减10层），并挂3回合Buff自动净化接下来第1个被施加的Debuff；每级净化层数+1、每3级持续+1回、每5级自净数+1、每10级Buff净化数+1。'
            },
            mind_sync: {
                id: 'mind_sync',
                name: '精神同步',
                isPublic: true,
                isPassive: true,
                maxLevelBase: 1,
                allowedClasses: ['mage', 'priest'],
                dropSource: '末地终焉（英雄 50%）',
                desc: '（法师/牧师被动·基础不可升级）为场上所有友方（不含自己）提升精神×1全属性（血/蓝×10）。',
                exclusiveDesc: '【法师】可以升级，每级额外+0.5倍；【牧师】可对自己生效，但对自己仅提升生命、蓝量与速度。'
            },
            // ==================== 7 大新增公共技能 ====================
            swift_motion: {
                id: 'swift_motion',
                name: '速动',
                isPublic: true,
                allowedClasses: ['assassin', 'archer'],
                dropSource: '盗墓贼（精英 5%）',
                desc: '（刺客/射手）施加Buff（每3级+1回合）：本回合每次行动对敌方造成 速度×Lv + 力量×(0.5×Lv) 伤害。',
                exclusiveDesc: '【刺客】改为速度×(2×Lv)，仅破隐后触发且伤害×2；【射手】同刺客倍率，且每次攻击（含连发/附加攻击）均附带。'
            },
            assassinate: {
                id: 'assassinate',
                name: '暗杀',
                isPublic: true,
                allowedClasses: ['assassin', 'archer'],
                dropSource: '变异的狼王（首领 20%）/ 盗神（英雄 50%）',
                desc: '（刺客/射手）造成（剩余行动次数 + 保底2×(Lv-1)）× 速度 的伤害。',
                exclusiveDesc: '【刺客】使用后不会破隐；【射手】改为对敌方连续发出（剩余行动次数 + 保底2×(Lv-1)）次普通攻击！'
            },
            battle_sense: {
                id: 'battle_sense',
                name: '战斗意识',
                isPublic: true,
                allowedClasses: ['tank', 'warrior'],
                dropSource: '狼人（精英 5%）',
                desc: '（坦克/战士）5回合内+30%独立闪避（每级+5%最高50%，满后每级+1回合），每次闪避下回合行动+1。',
                exclusiveDesc: '【战士】每次闪避对敌方造成 攻击力×1 无视防御伤害；【坦克】每次闪避回复最大生命 5% 的生命。'
            },
            five_elements: {
                id: 'five_elements',
                name: '五行',
                isPublic: true,
                allowedClasses: ['mage', 'priest'],
                dropSource: '规律操控家（首领 20%）/ 新手第2关二选一',
                desc: '（法师/牧师）随机发出5道金木水火土攻击并挂对应Debuff（含隐藏相生：木→火→土→金→水→木 双倍触发，集齐5行触发【五行轮回】；土行超100%破防转同比例增伤）。',
                exclusiveDesc: '【法师】五行所有数值全部翻倍；【牧师】5道全为【木行】且每次触发对全体友方生效。'
            },
            domain_passive: {
                id: 'domain_passive', maxLevelBase: 1,
                name: '领域',
                isPublic: true,
                isPassive: true,
                allowedClasses: ['qigong', 'swordsman'],
                dropSource: '骨皇 / 世界意识 / 未来挑战（英雄 50%）',
                desc: '（气功师/剑客被动）蓝量自动抵消伤害，且每回合对敌方造成 剩余蓝量×0.1 伤害。',
                exclusiveDesc: '【气功师】取消自动抵消伤害，改为每回合造成 蓝量上限×0.3 伤害；【剑客】改为造成 蓝量上限×1 伤害且每次行动触发一次。'
            },
            condense: {
                id: 'condense',
                name: '凝聚',
                isPublic: true,
                allowedClasses: ['qigong', 'swordsman'],
                dropSource: '灵魂沦陷者（首领 20%）',
                desc: '（气功师/剑客）3回合内蓝耗-50%（每级-5%最多-90%），耗蓝技能效果+50%（每级+50%）。',
                exclusiveDesc: '【气功师】对除本技能外的所有技能生效；【剑客】附加本回合每次行动回复 5% 蓝量。'
            },
            super_armor: {
                id: 'super_armor',
                name: '霸体',
                isPublic: true,
                highSelectOnly: true,
                maxLevelBase: 1,
                allowedClasses: null,
                dropSource: '仅限【三级自选技能书】自选学习',
                desc: '（高级稀有·不可升级·仅三级自选）开局自动触发1回合；主动使用后3回合内免疫一切 Debuff 与斩杀，且受到的所有类型伤害 -30%。'
            },
            pursuit_combo: {
                id: 'pursuit_combo',
                name: '追击连击',
                isPublic: true,
                isPassive: true,
                maxLevelBase: 1,
                allowedClasses: null,
                dropSource: '自选技能书',
                desc: '（全职业通用被动·不可升级）所有连击型攻击若当前目标阵亡且仍有剩余次数，自动转火下一个存活敌人继续打出。'
            },
            skillful_force: {
                id: 'skillful_force',
                name: '巧劲',
                isPublic: true,
                highSelectOnly: true,
                allowedClasses: null,
                dropSource: '仅限【三级自选技能书】自选学习',
                desc: '（高级稀有·仅三级自选）消耗50%最大蓝量与50%最大生命，免疫接下来10次所有类型伤害，并获得最高主属性×1的护盾；每级-5%血蓝消耗（最低10%），每3级护盾+1倍。'
            },
            block_shield: {
                id: 'block_shield',
                name: '格挡',
                isPublic: true,
                allowedClasses: null,
                dropSource: '自选技能书',
                desc: '（全职业通用）对自己施加 最高五维主属性×5 的护盾；每级提高 1 倍效果，达到 15 级时开局自动施加 1 次。'
            },
            life_death_line: {
                id: 'life_death_line',
                name: '生死一线',
                isPublic: true,
                isPassive: true,
                classExclusiveTier2: true,
                maxLevelBase: 1,
                allowedClasses: ['warrior'],
                dropSource: '仅限【二级及以上自选技能书】（战士体系专属）',
                desc: '（战士系被动·不可升级·二级自选+）生命跌破 0 点时强制锁定在 1 血持续 2 回合，2 回合过后若仍未胜利则直接死亡。'
            },
            ignite_fire: {
                id: 'ignite_fire',
                name: '引火',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['mage'],
                dropSource: '仅限【二级及以上自选技能书】（法师体系专属）',
                desc: '（法师系专属·二级自选+）直接引爆敌人身上的【火】，由此技能导致的爆发效果 +200%；每 5 级额外 +1 倍爆发效果。'
            },
            spark_fire: {
                id: 'spark_fire',
                name: '星火',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['mage'],
                dropSource: '仅限【二级及以上自选技能书】（法师体系专属）',
                desc: '（法师系专属·二级自选+）施加1层Debuff持续3回合（不可叠加）：每次【火】爆发强行保留1层【火】，且【火】叠加上限与自然爆发门槛提至10层；每级+1回合，每3级上限+1。'
            },
            borrow_fire: {
                id: 'borrow_fire',
                name: '借火',
                isPublic: true,
                classExclusiveTier2: true,
                maxLevelBase: 1,
                allowedClasses: ['mage'],
                dropSource: '仅限【二级及以上自选技能书】（法师体系专属）',
                desc: '（法师系专属·不可升级·二级自选+）消除敌方身上所有【火】，并为其叠加同等层数的【土】。'
            },
            wildfire_spread: {
                id: 'wildfire_spread',
                name: '燎原',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['mage'],
                dropSource: '仅限【二级及以上自选技能书】（法师体系专属）',
                desc: '（法师系专属·二级自选+）对敌方施加3层【木】，延迟到下回合才引爆【火】；若此前被其他效果引爆则立刻同步再爆一次且两次均算本技引爆，由此【木】导致的【火】爆发伤害 +200%；每级+1层【木】，每5级火爆发+100%。'
            },
            interrupt_skill: {
                id: 'interrupt_skill',
                name: '打断',
                isPublic: true,
                classExclusiveTier2: true,
                maxLevelBase: 1,
                allowedClasses: ['tank'],
                dropSource: '仅限【二级及以上自选技能书】（坦克体系专属）',
                desc: '（坦克系专属·不可升级·二级自选+）选定 1 名敌方，若其下回合使用的是技能，使其行动次数 -5（不足部分延续至后续回合继续扣除）。'
            },
            predict_dodge: {
                id: 'predict_dodge',
                name: '预判',
                isPublic: true,
                classExclusiveTier2: true,
                maxLevelBase: 1,
                allowedClasses: ['archer'],
                dropSource: '仅限【二级及以上自选技能书】（射手体系专属）',
                desc: '（射手系专属·不可升级·二级自选+）选定 1 名敌方，若其下回合使用的是技能，则必定闪避该技能。'
            },
            mass_purify: {
                id: 'mass_purify',
                name: '全体净化',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['priest'],
                dropSource: '仅限【二级及以上自选技能书】（牧师体系专属）',
                desc: '（牧师系专属·二级自选+）净化我方全体 1 个 Debuff（超 10 层只减 10 层）；每级净化层数上限 +1，每 10 级净化数量 +1。'
            },
            summon_mass_sword: {
                id: 'summon_mass_sword',
                name: '召唤量产剑',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['priest'],
                dropSource: '仅限【二级及以上自选技能书】（牧师体系专属）',
                desc: '（牧师系专属·二级自选+）召唤1把【量产剑（每级100血/20攻/10速/10闪/10命）】：被动【自动】每回合自动普攻，【剑】每次攻击施加1层【金】；每次召唤时场上所有量产剑立即自动攻击1次。'
            },
            summon_detonate_puppet: {
                id: 'summon_detonate_puppet',
                name: '召唤引爆傀儡',
                isPublic: true,
                classExclusiveTier2: true,
                allowedClasses: ['priest'],
                dropSource: '仅限【二级及以上自选技能书】（牧师体系专属）',
                desc: '（牧师系专属·二级自选+）召唤1只【引爆傀儡（每级200血/15速/10攻）】：被动【自动】每回合自动普攻，【引爆】每次攻击随机引爆目标身上1个可爆发Debuff且本次爆发效果 +100%。'
            },
            summon_pursuer: {
                id: 'summon_pursuer',
                name: '召唤追击者',
                isPublic: true,
                allowedClasses: null,
                dropSource: '自选技能书',
                desc: '（全职业通用）召唤1只【追击者（每级100血/20攻/10速/8命/2闪）】：我方每次攻击时对同目标追击1次；自带2冷却技能【连续普攻】。'
            }
        };

        const CLASS_SKILLS = {
            mana_shield: {
                id: 'mana_shield', classId: 'mage', name: '魔力护盾',
                desc: '标准公共蓝耗，生成 精神强度×2 的魔力护盾，护盾自带 精神强度×1 的防御；每级+1倍护盾、每3级+0.5倍护盾防御。'
            },
            mana_bomb: {
                id: 'mana_bomb', classId: 'mage', name: '魔力连击',
                desc: '对敌方造成 5 次 精神强度×1 伤害的攻击；每级+0.5倍精神伤害、每3级攻击次数+1。'
            },
            piercing_arrow: {
                id: 'piercing_arrow', classId: 'archer', name: '穿甲箭',
                desc: '持续5回合Buff：攻击无视对方40%防御，同回合每次攻击叠+20%无视防御；超100%后20%几率暴击造成150%伤害。每级+10%暴击率、+20%暴伤、+20%初始无视防御。'
            },
            arrow_rain: {
                id: 'arrow_rain', classId: 'archer', name: '箭雨',
                desc: '持续5回合Buff：普攻强化至1.5倍，同时每次普攻对其他怪物造成此次普攻30%伤害。每级普攻+0.5倍、溅射+10%。'
            },
            raging_strike: {
                id: 'raging_strike', classId: 'warrior', name: '怒击',
                desc: '造成基础攻击150%伤害，吸收50%回复生命，并附加【嗜血】（持续3回合，攻击吸血+30%）。每级+1回合、每3级+50%伤害、每5级持续吸血+10%且技能吸血+20%。'
            },
            frenzy: {
                id: 'frenzy', classId: 'warrior', name: '暴怒',
                desc: '（Buff类）攻击力提升100%，持续3回合，并提升30%攻击吸血。每级+10%吸血、每3级+50%攻击、每5级+1回合。'
            },
            hold_shield: {
                id: 'hold_shield', classId: 'tank', name: '持盾',
                desc: '对自己施加Buff持续2回合：防御+100%，每回合回复 防御力×1 生命；每级+1回合、每3级+0.5倍防御回复、每5级+50%防御。'
            },
            taunt: {
                id: 'taunt', classId: 'tank', name: '嘲讽',
                desc: '强制敌方全体攻击自己，沉默目标3次行动，并提升自身50%防御；每级+1回合(次)、每3级+50%防御。'
            },
            group_heal: {
                id: 'group_heal', classId: 'priest', name: '群体治疗',
                desc: '标准公共蓝耗，回复己方全体 精神强度×1 的生命；每升1级提升 +1倍治疗量。'
            },
            empower: {
                id: 'empower', classId: 'priest', name: '强化',
                desc: '提升己方全体 全属性 +50%（上限3层）；每级上限+1层、每3级施加层数+1、每5级每层+50%。'
            },
            stealth: {
                id: 'stealth', classId: 'assassin', name: '强隐',
                desc: '开局自动隐身；主动开启强制隐身2回合（期间野怪休息或防御），攻击前退出隐身；每级提升+1持续回合。'
            },
            assault: {
                id: 'assault', classId: 'assassin', name: '强袭',
                desc: '不跳过下回合、不退出隐身，对单体造成 速度×2 伤害；每升1级额外 +1倍速度伤害。'
            },
            qigong_wave: {
                id: 'qigong_wave', classId: 'qigong', name: '气功波',
                desc: '消耗10%真气，造成等于所消耗真气的伤害；每升1级提升伤害转换率 +1倍。'
            },
            burn_origin: {
                id: 'burn_origin', classId: 'qigong', name: '燃烧本源',
                desc: '消耗50%最大蓝量，对自身施加 真气上限×2 的【真气护盾】（可同步计入蓝量上限）；每升1级提升 1 倍护盾。'
            },
            ten_thousand_swords: {
                id: 'ten_thousand_swords', classId: 'swordsman', name: '万剑',
                desc: '固定消耗5%剑气，造成剑气上限5%的伤害，连续3次；每级次数+1、每3级+5%伤害。'
            },
            sword_heart: {

                id: 'sword_heart', classId: 'swordsman', name: '剑心',

                desc: '开局自动叠加1层Buff（回合行动+1）；主动消耗40%剑气使本回合行动次数+3（一回合限用1次）。每级开局+1层、每3级主动行动+1次。'

            },

            // ==================== 狂战士专属技能（上限6级） ====================

            khorne_rage: {

                id: 'khorne_rage', classId: 'berserker', isAdvSkill: true, name: '恐虐',

                desc: '对自己施加Buff：提升攻击与吸血；每减少5%生命值，额外使攻击力+5%、速度+5%（每级提升基础吸血与增幅）。'

            },

            cleave_sweep: {

                id: 'cleave_sweep', classId: 'berserker', isAdvSkill: true, name: '横扫',

                desc: '消耗10%最大生命（不足时可扣护盾），对所有敌方造成攻击力 300% 的伤害；每升1级提升 100% 伤害。'

            },

            wild_chop: {

                id: 'wild_chop', classId: 'berserker', isAdvSkill: true, name: '乱劈',

                desc: '消耗5%最大生命（不足时可扣护盾），随机发出 3 道攻击力 100% 的攻击（每道均触发【超限】护盾附伤）；每级+1道、每5级+50%倍率。'

            },

            // ==================== 骑士专属技能（上限6级） ====================

            blood_shield: {

                id: 'blood_shield', classId: 'knight', isAdvSkill: true, name: '血盾',

                desc: '消耗50%最大生命，对自己施加一个最大生命值 2 倍的独立虚假生命（血盾）持续2回合，可加成所有生命类技能；每升1级提升 1 倍。'

            },

            blood_aura: {

                id: 'blood_aura', classId: 'knight', isAdvSkill: true, name: '气血光环',

                desc: '对自己施加Buff，每回合对所有敌方造成 生命上限×0.1 的伤害，最高叠加3层；每升1级提升1层上限。'

            },

            infinite_vitality: {

                id: 'infinite_vitality', classId: 'knight', isAdvSkill: true, name: '无限血气',

                desc: '对自己施加Buff持续3回合，每次血量减少时回复 5% 最大生命；每级+1持续回合、每10级+5%回复。'

            },

            // ==================== 弩炮手专属技能（上限6级） ====================

            slippery_foot: {

                id: 'slippery_foot', classId: 'ballista', isAdvSkill: true, name: '脚滑',
                desc: '下回合获得 90% 独立技能闪避几率（每5级+1%最高99%），若依然被命中则下回合行动次数 -1（每20级+1次受击才扣行动）。'
            },

            rapid_reload: {

                id: 'rapid_reload', classId: 'ballista', isAdvSkill: true, name: '快速装填',

                desc: '1回合内普攻消耗行动次数-1，Buff消失后仍可快速装填5次攻击；每升1级额外提升5次快速装填攻击。'

            },

            charged_shot: {

                id: 'charged_shot', classId: 'ballista', isAdvSkill: true, name: '蓄力一击',

                desc: '消耗3次行动次数，对敌方单体造成攻击力 1000% 的伤害（每3级减少1次消耗行动，每级+200%伤害）。'

            },

            // ==================== 大魔导师专属技能（上限6级） ====================

            dimension_slash: {

                id: 'dimension_slash', classId: 'archmage', isAdvSkill: true, name: '空间斩',

                desc: '消耗5%蓝量斩杀全场精英以下小怪；升级后对精英以上造成每级100%精神伤害，满级(6级)可直接斩杀精英(耗10%蓝量)。'

            },

            meditation: {

                id: 'meditation', classId: 'archmage', isAdvSkill: true, name: '冥想',

                desc: '对自己施加Buff持续3回合，每回合回复 精神强度×1 蓝量；每级+0.5倍回复量、每3级+1持续回合、每5级持续期行动次数+1。'

            },

            mana_impact: {

                id: 'mana_impact', classId: 'archmage', isAdvSkill: true, name: '魔力冲击',

                desc: '消耗50%最大蓝量锁定单体，无视其所有状态（含无敌/鬼身/护盾）与防御/闪避，造成精神强度1000%伤害；每级+200%伤害。'

            },

            // ==================== 精神操控师专属技能（上限6级） ====================

            chaos_field: {

                id: 'chaos_field', classId: 'mind_controller', isAdvSkill: true, name: '乱心立场',

                desc: '对敌方全体施加持续5回合的精神错乱Debuff：每回合有概率错乱攻击队友（单怪时会打自己），内讧伤害倍率 1+0.5×(Lv-1)。'

            },

            mind_blast: {

                id: 'mind_blast', classId: 'mind_controller', isAdvSkill: true, name: '精神冲击',

                desc: '无视防御，对所有敌方造成（我方精神强度×2 - 敌方精神强度）伤害；每升1级自身精神强度倍率 +1倍。'

            },

            mind_trauma: {

                id: 'mind_trauma', classId: 'mind_controller', isAdvSkill: true, name: '精神创伤',

                desc: '无视防御，对敌方施加Debuff，每回合造成（我方精神强度 - 敌方精神强度）伤害（上限5层）；每级+0.5倍自身精神判定、每3级上限+1层、每5级施加数量+1。'

            },

            // ==================== 影刺专属技能（上限6级） ====================

            shadow_flurry: {

                id: 'shadow_flurry', classId: 'shadow_assassin', isAdvSkill: true, name: '噬主之影',

                desc: '对敌人造成 职业被动层数×速度 的伤害，无视闪避且不会退出隐身；杀死敌人后行动次数+1，每5级击杀回行动+1。'

            },

            shadow_blessing: {

                id: 'shadow_blessing', classId: 'shadow_assassin', isAdvSkill: true, name: '影子庇佑',

                desc: '对自己施加Buff无视接下来 5 次任意攻击（面对多段技能每段扣1层）；每升1级无视次数+1。'

            },

            shadow_erase: {

                id: 'shadow_erase', classId: 'shadow_assassin', isAdvSkill: true, name: '影子抹除',

                desc: '对敌方施加Debuff使其闪避率 -100%，持续3回合；每升1级持续回合+1。'

            },

            // ==================== 剑道宗师专属技能（上限6级） ====================

            man_sword_unity: {

                id: 'man_sword_unity', classId: 'sword_grandmaster', isAdvSkill: true, name: '人剑合一',

                desc: '对自己施加5层Buff，每层抵消1次伤害；层数耗尽时获得 层数×10% 最大剑气的护盾（每级+5%护盾、每3级+1次抵消）。'

            },

            clear_conscience: {

                id: 'clear_conscience', classId: 'sword_grandmaster', isAdvSkill: true, name: '无愧于心',

                desc: '消耗10%剑气清除自身Debuff与敌方全部Buff（不可叠加），全属性+50%；每级-1%消耗（最低1%）、每5级+50%全属性。'

            },

            boundless_sword_qi: {

                id: 'boundless_sword_qi', classId: 'sword_grandmaster', isAdvSkill: true, name: '无边剑气',

                desc: '消耗3次行动，对敌方造成 剑气上限×10% 的伤害 20 次；每升1级提升 5% 伤害。'

            },

            // ==================== 练气期专属技能（上限6级） ====================

            micro_control: {

                id: 'micro_control', classId: 'qi_refining', isAdvSkill: true, name: '操控入微',

                desc: '消耗10%真气，对所有敌方造成 消耗真气×2 的伤害（每级+2倍）；若直接斩杀敌人则回复20%真气（溢出转护盾）。'

            },

            compressed_qi: {

                id: 'compressed_qi', classId: 'qi_refining', isAdvSkill: true, name: '压缩真气',

                desc: '消耗30%最大真气，下回合开始对所有敌方造成 消耗真气×1.5 的伤害；每级-1%消耗（最低1%）、每3级+0.5倍伤害。'

            },

            immortal_cultivation: {

                id: 'immortal_cultivation', classId: 'qi_refining', isAdvSkill: true, name: '修仙',

                desc: '对自己施加Buff（不可叠加）：全属性+50%，每回合回复10%最大蓝量，持续3回合；每级+1回合、每5级+50%属性且+5%回蓝。'

            },

            // ==================== 召唤师专属技能（上限6级） ====================

            enhance_summons: {

                id: 'enhance_summons', classId: 'summoner', isAdvSkill: true, name: '强化召唤物',
                desc: '对己方所有召唤物进行线性强化（上限3层）：基于初始属性每次额外 +1倍；每级上限+1层、每5级每次强化+1倍。'
            },

            summon_fire_spirit: {

                id: 'summon_fire_spirit', classId: 'summoner', isAdvSkill: true, name: '召唤火精灵',

                desc: '召唤1只【火精灵】（全属性×召唤物等级）参战，并对全场怪兽造成 精神强度×3 的伤害；每升1级火精灵等级+2。自带被动【火焰的宠儿】（所有伤害叠1层火精灵【火】）与主动【炎爆术】【点燃】。'

            },

            summon_stone_spirit: {
                id: 'summon_stone_spirit', classId: 'summoner', isAdvSkill: true, name: '召唤石灵',
                desc: '召唤1个【石灵】（全属性×召唤物等级）参战，并对全体友方施加 精神强度×2 的护盾；每升1级石灵等级+2。自带被动【石化】（受伤-50%）与主动【泰山压顶】（重击+沉默）【大地守护】（嘲讽+给玩家套盾）。'
            },
            // ==================== 万法天尊专属技能 ====================
            all_methods: {
                id: 'all_methods', maxLevelBase: 1, classId: 'wanfa_tianzun', isHighSkill: true, name: '万法',
                desc: '仅满万能(100%)时可用，消耗当前所有万能一次性释放所有已学其他主动技（自动过滤削减我方行动及跳过回合类技能）；觉醒后额外使全技能等级上限 +10！'
            },
            contemplate_all: {
                id: 'contemplate_all', maxLevelBase: 1, classId: 'wanfa_tianzun', isHighSkill: true, name: '观想万物',
                desc: '消耗 3 次行动，立即回复 100% 所有万能！'
            },
            // ==================== 狙击手 / 神枪手 / 命运我定 专属技能 ====================
            rapid_snipe: {
                id: 'rapid_snipe', classId: 'sniper', name: '连狙',
                desc: '消耗1点精准，攻击次数等于当前精准数量（每3级保底次数+1），每次造成 速度×1 伤害（每级+0.5倍）。'
            },
            one_shot_snipe: {
                id: 'one_shot_snipe', classId: 'sniper', name: '一枪秒？是狙！',
                desc: '消耗所有精准，造成 消耗精准数×2×速度 的伤害（每级+0.5倍，每3级保底结算精准+1）。'
            },
            hit_intercept: {
                id: 'hit_intercept', classId: 'gunslinger', isAdvSkill: true, name: '命中拦截',
                desc: '施加3回合Buff：敌方每次造成伤害时减免 命中×1 伤害，若低于0则反击造成 命中×1 伤害；每级+1回合、每3级+0.5倍。'
            },
            precision_hit: {
                id: 'precision_hit', maxLevelBase: 1, classId: 'gunslinger', isAdvSkill: true, name: '精准命中',
                desc: '消耗10点精准施加本战Buff：每次造成伤害额外附加 精准数×命中 的伤害。'
            },
            destined_hit: {
                id: 'destined_hit', maxLevelBase: 1, classId: 'destiny_master', isHighSkill: true, name: '命中注定',
                desc: '仅满精准可用，消耗全部精准：未觉醒时发动5段独立攻击且每段90%(命运95%)概率追加1段；觉醒后无限连续攻击直到敌方闪避（所有怪物固定保留1%闪避），第N段造成 命中×N 伤害！'
            },
            roll_dice: {
                id: 'roll_dice', maxLevelBase: 1, classId: 'destiny_master', isHighSkill: true, name: '丢骰子',
                desc: '消耗10点精准：20%扣光敌方闪避，20%扣光敌方命中，59%造成 命中×精准/10 伤害，1%全部效果同时触发（受【命运】偏向加成！）。'
            },
            // ==================== 新增 8 个进阶职业专属技能 ====================
            stress_response: {
                id: 'stress_response', classId: 'combo_guard', isAdvSkill: true, name: '应激',
                desc: '施加2回合Buff（上限3层，每级上限+1；每3级开局自动获1层且每次施放+1层，每5级倍率+1）：敌方任何行动均触发，叠N层反击N次 攻击×1.5 的攻击。'
            },
            synergy_strike: {
                id: 'synergy_strike', classId: 'combo_guard', isAdvSkill: true, name: '连携',
                desc: '施加2回合Buff（上限3层，升级成长同应激）：我方（含召唤物）每次攻击均触发，叠N层追加N次 攻击×1.5 的攻击。'
            },
            arrow_barrage: {
                id: 'arrow_barrage', classId: 'myriad_arrows', isAdvSkill: true, name: '万箭齐发',
                desc: '随机对敌方发动多段独立攻击（初始2段，本回合每攻击1次+1段；每级基础+1段，每3级倍率+1），每段造成 速度×1 伤害。'
            },
            rapid_burst: {
                id: 'rapid_burst', classId: 'myriad_arrows', isAdvSkill: true, name: '连发',
                desc: '施加2回合Buff（上限3层，升级成长同应激）：叠N层后每次攻击追加N次独立 速度×1 攻击（同线不套娃）。'
            },
            phantom_threat: {
                id: 'phantom_threat', classId: 'phantom_shadow', isAdvSkill: true, name: '背刺',
                desc: '对敌方造成 速度×2 伤害（破隐触发【鬼影】时总伤害额外×2）；每级额外伤害+1倍、每3级基础+0.5倍速度。'
            },
            phantom_mirage: {
                id: 'phantom_mirage', classId: 'phantom_shadow', isAdvSkill: true, name: '虚影',
                desc: '（不可升级）下一次受击闪避率 +100%（进入正常闪避池，可被高命中/无视闪避反制）；开局自动自带 1 层。'
            },
            despair_shield: {
                id: 'despair_shield', classId: 'fortress', isAdvSkill: true, name: '绝望之盾',
                desc: '跳过下回合，防御 +200%（每级+100%，加法叠加），且期间每次被攻击（含0伤/护盾吸收）回复 10% 最大生命（每5级+5%）。'
            },
            courting_death: {
                id: 'courting_death', classId: 'fortress', isAdvSkill: true, name: '作死',
                desc: '本回合防御 +50%（每级+50%，加法叠加），且本回合敌方每次攻击都会追加 1 次 80% 伤害的额外攻击（每3级-5%）。'
            },
            sword_awe: {
                id: 'sword_awe', classId: 'sword_saint', isAdvSkill: true, name: '剑意震慑',
                desc: '（不可升级·限每回合1次）消耗 30% 剑气上限，使敌方全体下回合行动次数 -3！'
            },
            enlightened: {
                id: 'enlightened', classId: 'sword_saint', isAdvSkill: true, name: '我悟了',
                desc: '（不可升级）下回合行动次数 -3，立即回复 100% 剑气！'
            },
            qi_mirror: {
                id: 'qi_mirror', maxLevelBase: 1, classId: 'qi_master', isAdvSkill: true, isPassive: true, name: '以形还形',
                desc: '（被动·不可升级）敌方释放主动技能时，消耗对应蓝量同步镜像反制，造成与敌方该技能同等的伤害。'
            },
            qi_pressure: {
                id: 'qi_pressure', classId: 'qi_master', isAdvSkill: true, name: '以气压人',
                desc: '仅可在 100% 满真气时释放：发动 1 次全体攻击，造成 真气上限×5 伤害；每级消耗-5%最低50%，达最低后每级+1倍真气伤害。'
            },
            slow_heal: {
                id: 'slow_heal', classId: 'inquisitor', isAdvSkill: true, name: '缓慢治疗',
                desc: '施加3回合Buff（上限3层）：每次行动回/伤 精神×1；叠满立即爆发 层数×剩余回合×精神×倍率 并清层。每级+1回合、每3级施加层数+1、每5级上限+1。'
            },
            holy_rain: {
                id: 'holy_rain', classId: 'inquisitor', isAdvSkill: true, name: '圣雨',
                desc: '施加3回合Buff（上限3层，每回合回/扣 精神×1，升级同缓慢治疗）：对我方持续回蓝且不爆发；经【毒奶】对敌方则扣蓝（无蓝转等额真伤），叠满爆发并清层。'
            },
            machine_gun: {
                id: 'machine_gun', classId: 'rifleman', isAdvSkill: true, name: '机关枪',
                desc: '消耗 1 点精准，对随机敌方发动 max(1+floor(Lv/3), floor(命中/100)) 次独立攻击，每发造成 命中×Lv 伤害。'
            },
            quick_reload: {
                id: 'quick_reload', classId: 'rifleman', isAdvSkill: true, name: '快速上膛',
                desc: '命中-20%（最低保留原命中20%），持续5回合，精准+20；每级额外+1精准，每5级减少1%所扣除命中比例。'
            },
            group_shield: {
                id: 'group_shield', classId: 'fortress', isAdvSkill: true, name: '群体护盾',
                desc: '对我方所有人施加 防御力×2 的护盾（若只有自己效果×2）；每级提升 1 倍护盾。'
            },
            pursuit_link: {
                id: 'pursuit_link', classId: 'combo_guard', isAdvSkill: true, name: '追击',
                desc: '对自己施加1层Buff（不可叠加）：每次追击额外追击1次；每5级额外追击次数+1。'
            },
            rapid_fire_passive: {
                id: 'rapid_fire_passive', maxLevelBase: 1, classId: 'myriad_arrows', isAdvSkill: true, isPassive: true, name: '速射',
                desc: '（被动）每对敌方发出10次攻击叠加1层Buff（速度+20%），持续至某个回合结束时攻击次数少于10次则清零。'
            },
            finishing_blow: {
                id: 'finishing_blow', classId: 'phantom_shadow', isAdvSkill: true, name: '补刀',
                desc: '对自己施加Buff持续3回合（不可叠加）：使用技能将敌人打到低于5%生命后直接斩杀；每级+1%斩杀线、每5级额外+50%速度。'
            },
            myriad_swords_one: {
                id: 'myriad_swords_one', classId: 'sword_saint', isAdvSkill: true, name: '万剑合一',
                desc: '（不可升级·标准消耗）无视闪避、护盾、防御与无敌等一切干扰，对敌方造成【万剑】攻击次数×10%剑气上限的伤害。'
            },
            palm_qi: {
                id: 'palm_qi', classId: 'qi_master', isAdvSkill: true, name: '掌气',
                desc: '对自己施加Buff持续3回合（不可叠加）：每次消耗蓝量时回复5%最大蓝量；每级+1回合、每10级+5%回复。'
            },
            occasional_miss: {
                id: 'occasional_miss', classId: 'gunslinger', isAdvSkill: true, name: '偶尔失误',
                desc: '消耗1点精准，接下来5次攻击伤害-90%且每次攻击额外+1精准；每级+1次攻击、每5级额外+1精准。'
            },
            battle_fervor: {
                id: 'battle_fervor', classId: 'war_god_demon', isHighSkill: true, name: '战意沸腾',
                desc: '对自己施加Buff持续3回合：每5次追击行动次数+1；每级+1回合、每3级所需追击-1（最低1），之后每3级追击伤害+50%。'
            },
            war_god: {
                id: 'war_god', classId: 'war_god_demon', isHighSkill: true, name: '战神',
                desc: '消耗50%最大生命进入【战神姿态】2回合：行动+3、吸血+100%、攻击+100%；每3级行动+1、每5级攻/吸+50%、每7级+1回合（觉醒入场1回，每10级+1回）。'
            },
            arrow_god: {
                id: 'arrow_god', classId: 'arrow_sun_moon', isHighSkill: true, name: '箭神',
                desc: '消耗5次行动进入【箭神姿态】2回合：入场若行动<2则+3、速度+100%、闪避+90%、每攻击10次下回合行动+1；每3级+50%速、每5级阈值+1、每7级+1行动（觉醒入场1回，每15级次数-1）。'
            },
            arrow_swift_motion: {
                id: 'arrow_swift_motion', classId: 'arrow_sun_moon', isHighSkill: true, name: '速动',
                desc: '消耗40%最大蓝量，本回合行动次数×2；每级-1%消耗（最低10%），达最低后每5级额外获得1次行动次数。'
            },
            holy_judgment: {
                id: 'holy_judgment', classId: 'holy_angel', isHighSkill: true, name: '神圣审判',
                desc: '清除场上所有 Buff 与 Debuff，对敌方造成 场上总层数×精神强度 的伤害；每3级保留10% Buff/Debuff，每10级伤害 +100%。'
            },
            holy_blessing: {
                id: 'holy_blessing', classId: 'holy_angel', isHighSkill: true, name: '神圣庇佑',
                desc: '施加1层Buff（上限10层，持续10回合）：免疫下次受到的攻击，若该攻击带有Buff/Debuff则额外获得1层【神圣庇佑】；每级+1回合、每3级施加+1层、每10级额外获得+1层（觉醒：持有期间被施加的Debuff持续无限且不爆发）。'
            },
            shield_bash: {
                id: 'shield_bash', classId: 'eternal_anchor', isHighSkill: true, name: '盾击',
                desc: '消耗当前所有护盾，对敌方造成 消耗护盾 + 已损血量×100% 的攻击伤害；每升1级已损血量伤害额外 +50%。'
            },
            bright_future: {
                id: 'bright_future', classId: 'eternal_anchor', isHighSkill: true, name: '未来可期',
                desc: '消耗50%生命，施加1层不可叠加Buff，每回合回复30%最大生命，持续3回合；每级消耗生命-5%（最低10%）、每3级持续回合+1、每5级回复血量+5%（觉醒：开局自动叠加1层）。'
            },
            shadow_devour_buff: {
                id: 'shadow_devour_buff', classId: 'dual_slayer', isHighSkill: true, name: '噬影',
                desc: '不破隐，对自己施加Buff持续3回合（不可叠加）：期间每次击杀额外叠加1层【影子操控】；每级持续回合+1，10级起开局自动获得1层。'
            },
            shadow_reap: {
                id: 'shadow_reap', classId: 'dual_slayer', isHighSkill: true, name: '收割',
                desc: '对敌方造成 场上总人数（含我方与敌方）×速度 的伤害，每次击杀对下一人追加同等伤害（不随人数减少而衰减）；触发【鬼影】时伤害额外+100%，每级+50%鬼影伤害，每5级技能攻击次数+1。'
            },
            dharma_body: {
                id: 'dharma_body', classId: 'fantasy_archgod', isHighSkill: true, name: '法身',
                desc: '对自己施加【法神姿态】2回合（不可叠加）：所有精神判定×2、每次受击减免精神强度×20%、精神强度不会被削弱；每级减伤+10%、每5级精神判定+1倍（觉醒：开局自带1层，每15级持续回合+1）。'
            },
            demon_realm_domain: {
                id: 'demon_realm_domain', classId: 'fantasy_archgod', isHighSkill: true, name: '魔界领域', maxLevelBase: 1,
                desc: '（不可叠加·不可升级）对敌方施加Debuff，持续至【魔力环境】清0，减少【魔力环境】层数×1%的全属性（觉醒：不会消失，【魔力环境】超过原记录层数时继续加强）。'
            },
            qi_level_mountains: {
                id: 'qi_level_mountains', classId: 'qi_sovereign', isHighSkill: true, name: '气平山河',
                desc: '消耗50%真气，对所有敌方造成1次同等伤害；若击杀敌方回复20%真气；每升3级增加1次伤害段数。'
            },
            qi_magnanimity: {
                id: 'qi_magnanimity', classId: 'qi_sovereign', isHighSkill: true, name: '有气量', maxLevelBase: 1,
                desc: '（不可升级）消耗自身所有蓝量（含【真气护盾】），同步扣除敌方同等蓝量（不足扣血量）；若敌方因此死亡，全额返还消耗的所有蓝量与【真气护盾】。'
            },
            pure_sword: {
                id: 'pure_sword', classId: 'pure_sword_dao', isHighSkill: true, name: '剑',
                desc: '对自己施加1层Buff，持续3回合，上限5层：每层使每次攻击追加1次 剑气×5% 伤害；每级持续回合+1、每3级+5%伤害、每10级层数上限+1（觉醒：上限+30级、初始等级+10、每10级每次施加层数+1）。'
            },
            pure_dao: {
                id: 'pure_dao', classId: 'pure_sword_dao', isHighSkill: true, name: '道', maxLevelBase: 1,
                desc: '（不可叠加·未觉醒不可升级）施加3回合免控Buff，不会被施加Debuff；若释放时身上已有Debuff则持续回合-1并清除所有Debuff（觉醒：可升级，每3级持续回合+1）。'
            }
        };
        const ALL_SKILLS = { ...PUBLIC_SKILLS, ...CLASS_SKILLS };

        // 怪物 10 类行动意图图标分类（第二章【先知】设定）
        const INTENT_ICONS = {
            confused: { icon: '💫', label: '迷茫' },
            attack: { icon: '⚔️', label: '普通攻击' },
            atk_skill: { icon: '🔥', label: '攻击技能' },
            def_skill: { icon: '🛡️', label: '防御技能' },
            rest: { icon: '💤', label: '休息(回10%生命)' },
            debuff: { icon: '☠️', label: '施加负面效果' },
            buff: { icon: '⬆️', label: '施加正面效果' },
            transform: { icon: '🔄', label: '转换形态/逃跑' },
            revive: { icon: '✨', label: '复活' },
            summon: { icon: '📯', label: '召唤' }
        };

        // 全部怪物图鉴数据（第八章完整设定）
