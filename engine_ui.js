        function openPrepScreen() {
            state.prepStep = 1;
            state.prepClassTier = 'basic'; // 'basic' | 'advanced' | 'high'
            state.prepBaseClassId = 'freelancer';
            state.prepAdvClassId = null;
            state.selectedClassId = 'freelancer';
            state.selectedStartLevel = 1;
            state.selectedTalentIds = ['double_reward', 'prophet'];
            renderPrepScreen();
            switchView('view-prep');
        }

        function getPrepInheritedChain() {
            const chain = [];
            const curCls = getClassConfig(state.selectedClassId);
            if (curCls.isHighTier) {
                if (state.prepBaseClassId && state.prepBaseClassId !== 'freelancer') chain.push(state.prepBaseClassId);
                if (state.prepAdvClassId) chain.push(state.prepAdvClassId);
            } else if (curCls.isAdvanced && curCls.baseClassId) {
                chain.push(curCls.baseClassId);
            }
            return chain;
        }

        function renderPrepScreen() {
            const titleEl = document.getElementById('prep-step-title');
            const subEl = document.getElementById('prep-step-sub');
            const classStep = document.getElementById('prep-class-step');
            const talentStep = document.getElementById('prep-talent-step');
            const nextBtn = document.getElementById('btn-prep-next');
            const isChallenge = state.selectedStageId === 'damage' || state.selectedStageId === 'survival';
            const isDaily = state.selectedStageId === 'daily';
            const dailyMods = isDaily ? getDailyChallengeMods() : null;
            const noTalentAllowed = isChallenge || (dailyMods && dailyMods.talentCount === 0);

            if (state.prepStep === 1) {
                const curCls = getClassConfig(state.selectedClassId);
                const _alvs = getClassAllowedStartLevels(curCls.id);
                const startLv = isChallenge ? 10 : (_alvs.includes(state.selectedStartLevel) ? state.selectedStartLevel : 1);
                const routeNames = [...getPrepInheritedChain().map(id => getClassConfig(id).name), curCls.name].join(' → ');

                titleEl.textContent = isChallenge
                    ? '挑战准备：阶梯选择出战职业（禁用天赋）'
                    : (isDaily ? `每日挑战（${dailyMods.dateStr}）：阶梯选择职业` : '第一步：职业晋升链选择');
                subEl.textContent = `当前路线：【${routeNames}】（Lv.${startLv}）· 选初阶后可继续选进阶与高级职业`;
                classStep.classList.remove('hidden');
                talentStep.classList.add('hidden');
                nextBtn.textContent = isChallenge
                    ? `⚔️ 以【${curCls.name} Lv.10】直接开始挑战`
                    : (noTalentAllowed ? `⚔️ 以【${curCls.name} Lv.${startLv}】直接${(state.selectedStageId === 'endless' && (state.selectedEndlessStartFloor || 1) >= 100) ? `进入第 ${state.selectedEndlessStartFloor} 层` : '进入第 1 关'}` : `下一步：以【${curCls.name} Lv.${startLv}】进入天赋抽取`);

                classStep.innerHTML = '';

                if (isDaily && dailyMods) {
                    if (!state.dailyCustomConfig) state.dailyCustomConfig = { enabled: false, stageId: 'story_5', modIds: [] };
                    const dcCfg = state.dailyCustomConfig;
                    const unlockedStagesForDc = STAGES.filter(s => !s.noDiffSelect && s.id !== 'daily' && isStageUnlocked(s));
                    const banner = document.createElement('div');
                    banner.className = 'p-3 rounded-2xl bg-slate-950 border border-amber-500/50 space-y-2 text-xs mb-2';
                    banner.innerHTML = `
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-black text-amber-400">${dcCfg.enabled ? '🛠️ 每日挑战（自定义模式）' : `📅 今日固定词条（${dailyMods.dateStr}）`}</span>
                            <button id="btn-prep-toggle-daily-custom" type="button" class="px-2.5 py-1 rounded-lg text-[10px] font-black transition ${dcCfg.enabled ? 'bg-indigo-500 text-white shadow' : 'bg-slate-800 text-indigo-300 border border-indigo-500/40'}">
                                ${dcCfg.enabled ? '切换回今日固定' : '🛠️ 自定义关卡与词条'}
                            </button>
                        </div>
                        ${dcCfg.enabled ? `
                            <div class="space-y-2 pt-1 border-t border-slate-800">
                                <div class="text-[10px] text-slate-400">选择要挑战的已解锁关卡：</div>
                                <div class="flex flex-wrap gap-1">
                                    ${unlockedStagesForDc.map(st => `<button type="button" data-prep-dc-stage="${st.id}" class="btn-prep-dc-stage px-2 py-1 rounded-lg text-[10px] font-bold ${dcCfg.stageId === st.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-700'}">${st.name.split('（')[0]}</button>`).join('')}
                                </div>
                                <div class="text-[10px] text-slate-400 pt-0.5">选择挑战难度：</div>
                                <div class="flex flex-wrap gap-1">
                                    ${(() => {
                                        const stObjDc = STAGES.find(s => s.id === dcCfg.stageId);
                                        const availDiffsDc = (stObjDc && stObjDc.isEpic)
                                            ? DIFFICULTIES.filter(df => ['hard', 'challenge', 'hell', 'inhuman', 'transcend'].includes(df.id))
                                            : DIFFICULTIES.filter(df => ['easy', 'normal', 'hard', 'challenge', 'hell'].includes(df.id));
                                        if (!availDiffsDc.some(df => df.id === state.selectedDifficultyId) && availDiffsDc[0]) {
                                            state.selectedDifficultyId = availDiffsDc[0].id;
                                        }
                                        return availDiffsDc.map(df => `<button type="button" data-prep-dc-diff="${df.id}" class="btn-prep-dc-diff px-2 py-1 rounded-lg text-[10px] font-bold ${state.selectedDifficultyId === df.id ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-700'}">${df.shortName}</button>`).join('');
                                    })()}
                                </div>
                                <div class="text-[10px] text-slate-400">自由勾选每日词条（可多选，自定义不计入每日榜）：</div>
                                <div class="flex flex-wrap gap-1 max-h-28 overflow-y-auto scroll-container">
                                    ${[...DAILY_NEGATIVE_POOL, ...DAILY_POSITIVE_POOL].map(m => {
                                        const on = dcCfg.modIds.includes(m.id);
                                        return `<button type="button" data-prep-dc-mod="${m.id}" title="${m.desc}" class="btn-prep-dc-mod px-2 py-0.5 rounded-lg text-[10px] font-bold border ${on ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-900 text-slate-400 border-slate-700'}">${m.name}</button>`;
                                    }).join('')}
                                </div>
                            </div>
                        ` : `
                            <div class="space-y-1">
                                <div class="text-rose-400">🔻 负面 1：<b>${dailyMods.negs[0].name}</b> — ${dailyMods.negs[0].desc}</div>
                                <div class="text-rose-400">🔻 负面 2：<b>${dailyMods.negs[1].name}</b> — ${dailyMods.negs[1].desc}</div>
                                <div class="text-emerald-400">🔺 正面：<b>${dailyMods.pos.name}</b> — ${dailyMods.pos.desc}</div>
                            </div>
                        `}
                    `;
                    classStep.appendChild(banner);
                    banner.querySelector('#btn-prep-toggle-daily-custom').onclick = () => {
                        playClickSfx();
                        dcCfg.enabled = !dcCfg.enabled;
                        renderPrepScreen();
                    };
                    banner.querySelectorAll('.btn-prep-dc-stage').forEach(b => {
                        b.onclick = () => {
                            playClickSfx();
                            dcCfg.stageId = b.getAttribute('data-prep-dc-stage');
                            renderPrepScreen();
                        };
                    });
                    banner.querySelectorAll('.btn-prep-dc-diff').forEach(b => {
                        b.onclick = () => {
                            playClickSfx();
                            state.selectedDifficultyId = b.getAttribute('data-prep-dc-diff');
                            renderPrepScreen();
                        };
                    });
                    banner.querySelectorAll('.btn-prep-dc-mod').forEach(b => {
                        b.onclick = () => {
                            playClickSfx();
                            const mid = b.getAttribute('data-prep-dc-mod');
                            const idx = dcCfg.modIds.indexOf(mid);
                            if (idx >= 0) dcCfg.modIds.splice(idx, 1);
                            else dcCfg.modIds.push(mid);
                            renderPrepScreen();
                        };
                    });
                }

                // 顶部路线导航条
                const navBar = document.createElement('div');
                navBar.className = 'p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-[11px] gap-2';
                const baseClsObj = getClassConfig(state.prepBaseClassId || 'freelancer');
                const advClsObj = state.prepAdvClassId ? getClassConfig(state.prepAdvClassId) : null;
                navBar.innerHTML = `
                    <div class="truncate text-slate-300">
                        路线：<b class="text-amber-400">${routeNames}</b>
                    </div>
                    ${state.prepClassTier !== 'basic' ? `<button id="btn-prep-tier-back" type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold flex-shrink-0">← 重选上一阶</button>` : '<span class="text-slate-500 flex-shrink-0">第1阶：初阶职业</span>'}
                `;
                classStep.appendChild(navBar);

                const backTierBtn = document.getElementById('btn-prep-tier-back');
                if (backTierBtn) {
                    backTierBtn.onclick = () => {
                        playClickSfx();
                        if (state.prepClassTier === 'high') {
                            state.prepClassTier = 'advanced';
                            state.selectedClassId = state.prepAdvClassId || state.prepBaseClassId;
                        } else {
                            state.prepClassTier = 'basic';
                            state.prepAdvClassId = null;
                            state.selectedClassId = state.prepBaseClassId || 'freelancer';
                            state.selectedStartLevel = 1;
                        }
                        renderPrepScreen();
                    };
                }

                // 若当前在进阶或高级选择阶段，提供【直接以当前阶开始】提示卡片 + Lv.1/Lv.10 切换
                if (state.prepClassTier === 'advanced' || state.prepClassTier === 'high') {
                    const keepCls = state.prepClassTier === 'advanced' ? baseClsObj : advClsObj;
                    const keepCard = document.createElement('div');
                    keepCard.className = `p-3 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                        state.selectedClassId === keepCls.id ? 'stage-card-active' : 'bg-slate-950 border-slate-700 hover:border-amber-500/50'
                    }`;
                    keepCard.onclick = () => {
                        playClickSfx();
                        state.selectedClassId = keepCls.id;
                        if (!keepCls.isAdvanced && !keepCls.isHighTier && !isChallenge) state.selectedStartLevel = 1;
                        renderPrepScreen();
                    };
                    keepCard.innerHTML = `
                        <div>
                            <div class="text-xs font-black text-emerald-400">✅ 直接使用【${keepCls.name}】开始（不继续转职）</div>
                            <div class="text-[11px] text-slate-400 mt-0.5">${keepCls.passiveText}</div>
                        </div>
                        <span class="text-xs font-black text-amber-400 flex-shrink-0">${state.selectedClassId === keepCls.id ? '已选 ✓' : '选用'}</span>
                    `;
                    classStep.appendChild(keepCard);
                }

                // 根据当前职业星级显示可选开局等级（初阶 0-3星:1/3/5；进阶 0-3星:1/3/5/7/10；高级:1/10）
                const allowedStartLvs = getClassAllowedStartLevels(curCls.id);
                if (!isChallenge && allowedStartLvs.length > 1) {
                    if (!allowedStartLvs.includes(state.selectedStartLevel)) {
                        state.selectedStartLevel = allowedStartLvs[allowedStartLvs.length - 1];
                    }
                    const clsProf = getClassProfInfo(curCls.id);
                    const lvBox = document.createElement('div');
                    lvBox.className = 'p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2';
                    lvBox.innerHTML = `
                        <div class="flex items-center justify-between text-xs">
                            <span class="text-amber-300 font-bold">⚡ 选择开局入场等级（${curCls.name} · ${curCls.isHighTier ? '高级' : clsProf.label}）：</span>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            ${allowedStartLvs.map(lv => `
                                <button type="button" data-start-lv="${lv}" class="btn-pick-start-lv px-2.5 py-1 rounded-lg text-xs font-black transition ${
                                    state.selectedStartLevel === lv ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300 border border-slate-700'
                                }">Lv.${lv} 入场</button>
                            `).join('')}
                        </div>
                    `;
                    classStep.appendChild(lvBox);
                    lvBox.querySelectorAll('.btn-pick-start-lv').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            state.selectedStartLevel = parseInt(btn.getAttribute('data-start-lv'), 10) || 1;
                            renderPrepScreen();
                        };
                    });
                }

                // 挑战关卡直跳第4关 & 无限关卡跳层起手选择器
                if (isChallenge) {
                    const chalMode = state.selectedStageId;
                    const rec = state.challengeRecords && state.challengeRecords[chalMode];
                    const hasStage4Rec = !!((rec && (rec.maxStage >= 4)) || (state.challengeRecords && state.challengeRecords.endless && state.challengeRecords.endless.maxFloor >= 4));
                    if (hasStage4Rec) {
                        const skipBox = document.createElement('div');
                        skipBox.className = 'p-3 rounded-xl bg-sky-500/10 border border-sky-500/40 space-y-1.5';
                        skipBox.innerHTML = `
                            <div class="text-xs font-bold text-sky-300">⚡ 选择挑战起手关卡：</div>
                            <div class="grid grid-cols-2 gap-1.5">
                                <button type="button" data-cskip="1" class="btn-cskip py-1.5 rounded-lg text-xs font-black ${(state.selectedChallengeStartFloor || 1) === 1 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}">从第 1 关开始</button>
                                <button type="button" data-cskip="4" class="btn-cskip py-1.5 rounded-lg text-xs font-black ${state.selectedChallengeStartFloor === 4 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}">直跳第 4 关（无限关）</button>
                            </div>
                        `;
                        classStep.appendChild(skipBox);
                        skipBox.querySelectorAll('.btn-cskip').forEach(btn => {
                            btn.onclick = () => {
                                playClickSfx();
                                state.selectedChallengeStartFloor = parseInt(btn.getAttribute('data-cskip'), 10) || 1;
                                renderPrepScreen();
                            };
                        });
                    } else {
                        state.selectedChallengeStartFloor = 1;
                    }
                } else if (state.selectedStageId === 'endless') {
                    const maxEndFl = (state.challengeRecords && state.challengeRecords.endless && state.challengeRecords.endless.maxFloor) || 0;
                    const skipOpts = [1];
                    if (maxEndFl >= 100) skipOpts.push(100);
                    for (let kf = 1000; kf <= maxEndFl; kf += 1000) skipOpts.push(kf);
                    if (skipOpts.length > 1) {
                        if (!skipOpts.includes(state.selectedEndlessStartFloor)) state.selectedEndlessStartFloor = 1;
                        const eSkipBox = document.createElement('div');
                        eSkipBox.className = 'p-3 rounded-xl bg-purple-500/10 border border-purple-500/40 space-y-1.5';
                        eSkipBox.innerHTML = `
                            <div class="text-xs font-bold text-purple-300">🚀 无限跳层起手（历史最高 ${maxEndFl} 层）：</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${skipOpts.map(fl => `<button type="button" data-eskip="${fl}" class="btn-eskip px-2.5 py-1 rounded-lg text-xs font-black ${(state.selectedEndlessStartFloor || 1) === fl ? 'bg-purple-500 text-slate-950' : 'bg-slate-800 text-slate-300 border border-slate-700'}">${fl === 1 ? '从1层开打' : fl + '层起手'}</button>`).join('')}
                            </div>
                        `;
                        classStep.appendChild(eSkipBox);
                        eSkipBox.querySelectorAll('.btn-eskip').forEach(btn => {
                            btn.onclick = () => {
                                playClickSfx();
                                state.selectedEndlessStartFloor = parseInt(btn.getAttribute('data-eskip'), 10) || 1;
                                renderPrepScreen();
                            };
                        });
                    } else {
                        state.selectedEndlessStartFloor = 1;
                    }
                }
                // 若当前选中的高级职业已在圣地觉醒过，允许开局直接选择【觉醒形态】出战！
                const canStartAwakened = !!(curCls && curCls.isHighTier && state.unlockedAwakenedClasses && state.unlockedAwakenedClasses[curCls.id]);
                if (!canStartAwakened) state.selectedAwakenedStart = false;
                if (canStartAwakened) {
                    const awBox = document.createElement('div');
                    awBox.className = `p-3 rounded-xl border-2 cursor-pointer transition flex items-center justify-between ${
                        state.selectedAwakenedStart
                            ? 'bg-gradient-to-r from-amber-950/90 via-fuchsia-950/80 to-amber-950/90 border-yellow-300 shadow-lg'
                            : 'bg-slate-950 border-amber-500/40 hover:border-yellow-300/70'
                    }`;
                    awBox.onclick = () => {
                        playClickSfx();
                        state.selectedAwakenedStart = !state.selectedAwakenedStart;
                        renderPrepScreen();
                    };
                    awBox.innerHTML = `
                        <div class="pr-2">
                            <div class="text-xs font-black text-yellow-300">🌟 以【${curCls.name}·觉醒】形态开局</div>
                            <div class="text-[10px] text-amber-100/80 mt-0.5">${({
                                wanfa_tianzun: '等级上限 300 级 · 全技能等级上限 +10',
                                war_god_demon: '等级上限 200 级 · 乘胜95%减伤+100%血盾 & 开局自动战神',
                                arrow_sun_moon: '等级上限 200 级 · 连发+3 / 100%无视防闪 / 速度3段×1.5 & 开局箭神',
                                holy_angel: '等级上限 200 级 · 觉醒【神圣】反转Debuff & 觉醒【神圣庇佑】无限回合不爆发',
                                eternal_anchor: '等级上限 200 级 · 锚点复活次数 +3（共5次）& 开局自动获得【未来可期】',
                                dual_slayer: '等级上限 200 级 · 继承双下位进阶天赋与全部被动，且3个下位被动效果×2',
                                fantasy_archgod: '等级上限 200 级 · 开局获得【法身】每15级+1回合 & 【魔界领域】永不消失且随峰值增强',
                                qi_sovereign: '等级上限 200 级 · 真气上限再+100% / 每回合再+5% & 回气同步回血溢出转真气护盾',
                                pure_sword_dao: '等级上限 200 级 · 【剑】上限+30初始+10每10级多叠1层 & 【道】可升级每3级+1回合',
                                destiny_master: '等级上限 200 级 · 命运 99% 天衍四九 & 无限命中注定'
                            }[curCls.id] || '等级上限 200 级 · 至高觉醒形态')}</div>
                        </div>
                        <span class="px-2.5 py-1 rounded-lg text-[11px] font-black flex-shrink-0 ${state.selectedAwakenedStart ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-300'}">${state.selectedAwakenedStart ? '已启用 ✓' : '点击启用'}</span>
                    `;
                    classStep.appendChild(awBox);
                }

                // 根据当前阶段渲染对应列表
                let listToRender = [];
                let sectionHint = '';
                if (state.prepClassTier === 'basic') {
                    listToRender = CLASSES.filter(c => !c.isAdvanced && !c.isHighTier);
                    sectionHint = '选择 1 个初阶职业（点击非散人职业可继续查看其进阶与高级分支）：';
                } else if (state.prepClassTier === 'advanced') {
                    listToRender = CLASSES.filter(c => c.isAdvanced && c.baseClassId === state.prepBaseClassId);
                    sectionHint = `【${baseClsObj.name}】可晋升的进阶职业（选定后可继续选择高级职业）：`;
                } else {
                    const advId = state.prepAdvClassId;
                    const canAdvanceToHigh = (c) => {
                        if (!c || !c.isHighTier) return false;
                        if (c.id === 'destiny_master') return ['gunslinger', 'rifleman'].includes(advId);
                        if (c.id === 'war_god_demon') return ['berserker', 'combo_guard'].includes(advId);
                        if (c.id === 'arrow_sun_moon') return ['ballista', 'myriad_arrows'].includes(advId);
                        if (c.id === 'holy_angel') return ['summoner', 'inquisitor'].includes(advId);
                        if (c.id === 'eternal_anchor') return ['knight', 'fortress'].includes(advId);
                        if (c.id === 'dual_slayer') return ['shadow_assassin', 'phantom_shadow'].includes(advId);
                        if (c.id === 'fantasy_archgod') return ['archmage', 'mind_controller'].includes(advId);
                        if (c.id === 'qi_sovereign') return ['qi_refining', 'qi_master'].includes(advId);
                        if (c.id === 'pure_sword_dao') return ['sword_grandmaster', 'sword_saint'].includes(advId);
                        return true; // 万法天尊：万能职业，任意职业均可晋升
                    };
                    listToRender = CLASSES.filter(canAdvanceToHigh);
                    if (curCls && curCls.isHighTier && !canAdvanceToHigh(curCls)) {
                        state.selectedClassId = advId || state.prepBaseClassId || 'freelancer';
                    }
                    sectionHint = `由【${baseClsObj.name} → ${advClsObj?.name || ''}】可晋升的高级职业（仅显示符合下位职业血脉的高级职业）：`;
                }

                const getNextTierClassesForTrial = (cid) => {
                    if (!cid || cid === 'freelancer') return [];
                    const cObj = getClassConfig(cid);
                    if (!cObj) return [];
                    if (!cObj.isAdvanced && !cObj.isHighTier) {
                        return CLASSES.filter(c => c.isAdvanced && c.baseClassId === cObj.id);
                    }
                    if (cObj.isAdvanced && cObj.baseClassId) {
                        return CLASSES.filter(c => c.isHighTier && c.baseClassId === cObj.baseClassId);
                    }
                    return [];
                };
                if (state.prepClassTier === 'basic' && state.lastDefeatClassId) {
                    const lastCls = getClassConfig(state.lastDefeatClassId);
                    const nextBranches = getNextTierClassesForTrial(state.lastDefeatClassId);
                    if (lastCls && nextBranches.length > 0) {
                        const cdMs = 30 * 60 * 1000;
                        const remainMs = Math.max(0, (state.adTrialLastUsedAt || 0) + cdMs - Date.now());
                        const trialCard = document.createElement('div');
                        trialCard.className = 'p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/70 to-slate-950 border border-amber-500/60 space-y-2';
                        trialCard.innerHTML = `
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-xs font-black text-amber-300">📺 战败特权 · 临时体验【${lastCls.name}】下一阶</span>
                                <span class="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/40">30分钟限1次</span>
                            </div>
                            <p class="text-[11px] text-slate-300">上局使用【${lastCls.name}】阵亡，可看广告自选体验下一阶职业（本局不解锁职业与成就）。</p>
                            ${remainMs > 0
                                ? `<div class="text-[11px] font-bold text-rose-300">⏳ 冷却中：还需等待 ${Math.ceil(remainMs / 60000)} 分钟</div>`
                                : `<div class="grid ${nextBranches.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                                    ${nextBranches.map(nb => `<button type="button" data-trial-cls="${nb.id}" class="btn-ad-trial-cls py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition active:scale-95">${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? '👑 免广告体验' : '📺 体验'}【${nb.name}】</button>`).join('')}
                                   </div>`
                            }
                        `;
                        classStep.appendChild(trialCard);
                        trialCard.querySelectorAll('.btn-ad-trial-cls').forEach(btn => {
                            btn.onclick = async () => {
                                const tid = btn.getAttribute('data-trial-cls');
                                const tCls = getClassConfig(tid);
                                if (!tCls) return;
                                btn.disabled = true;
                                const ok = await showRewardedAd(`临时体验【${tCls.name}】`);
                                btn.disabled = false;
                                if (!ok) return;
                                state.adTrialLastUsedAt = Date.now();
                                state.adTrialActive = { fromClassId: state.lastDefeatClassId, trialClassId: tCls.id };
                                state.selectedClassId = tCls.id;
                                state.selectedStartLevel = 10;
                                if (tCls.isHighTier) {
                                    state.prepBaseClassId = tCls.baseClassId || state.lastDefeatClassId;
                                    state.prepAdvClassId = (lastCls && lastCls.isAdvanced) ? lastCls.id : (CLASSES.find(c => c.isAdvanced && c.baseClassId === tCls.baseClassId)?.id || null);
                                } else if (tCls.isAdvanced) {
                                    state.prepBaseClassId = tCls.baseClassId || state.lastDefeatClassId;
                                    state.prepAdvClassId = tCls.id;
                                }
                                state.prepStep = 'talent';
                                savePersistedGameData();
                                showToast(`📺 已开启【${tCls.name}】临时体验（本局不计永久解锁与成就）！`);
                                renderPrepScreen();
                            };
                        });
                    }
                }

                const hintEl = document.createElement('div');
                hintEl.className = 'text-[11px] font-bold text-slate-400 px-1 pt-1';
                hintEl.textContent = sectionHint;
                classStep.appendChild(hintEl);

                listToRender.forEach(cls => {
                    const isUnlocked = cls.unlockedDefault || !!state.unlockedClasses[cls.id];
                    const isSelected = state.selectedClassId === cls.id;
                    const div = document.createElement('div');
                    if (isUnlocked) {
                        div.className = `p-3.5 rounded-2xl border cursor-pointer transition ${
                            isSelected ? 'stage-card-active' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`;
                        div.onclick = () => {
                            playClickSfx();
                            if (state.prepClassTier === 'basic') {
                                state.prepBaseClassId = cls.id;
                                state.prepAdvClassId = null;
                                state.selectedClassId = cls.id;
                                state.selectedStartLevel = isChallenge ? 10 : 1;
                                const hasAdv = CLASSES.some(c => c.isAdvanced && c.baseClassId === cls.id);
                                if (hasAdv) state.prepClassTier = 'advanced';
                            } else if (state.prepClassTier === 'advanced') {
                                state.prepAdvClassId = cls.id;
                                state.selectedClassId = cls.id;
                                state.selectedStartLevel = 10;
                                state.prepClassTier = 'high';
                            } else {
                                state.selectedClassId = cls.id;
                                state.selectedStartLevel = 10;
                            }
                            renderPrepScreen();
                        };
                    } else {
                        div.className = 'p-3.5 rounded-2xl border border-slate-800/60 bg-slate-950/50 opacity-55 cursor-not-allowed';
                        div.onclick = () => {
                            playClickSfx();
                            showToast(cls.isHighTier
                                ? `🔒 高级职业【${cls.name}】未解锁（需在无限模式第100层圣地转职解锁）`
                                : (cls.isAdvanced
                                    ? `🔒 进阶职业【${cls.name}】未解锁（需在第40关中心城镇转职解锁）`
                                    : `🔒 初阶职业【${cls.name}】未解锁（需在第10关村庄导师处转职解锁）`));
                        };
                    }

                    const skillNames = (cls.exclusiveSkills || []).map(id => ALL_SKILLS[id] ? `【${ALL_SKILLS[id].name}】` : '').filter(Boolean);
                    div.innerHTML = `
                        <div class="flex items-center justify-between">
                            <div class="space-y-1 pr-3">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="text-sm font-black ${isUnlocked ? 'text-amber-400' : 'text-slate-400'}">【${cls.name}】</span>
                                    <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">能量：${cls.energyName}</span>
                                    <span class="text-[10px] px-2 py-0.5 rounded ${isUnlocked ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950/80 text-rose-400'}">
                                        ${isUnlocked ? '已解锁' : '未解锁'}
                                    </span>
                                </div>
                                <p class="text-xs text-slate-400 leading-relaxed">${cls.passiveText}</p>
                                ${skillNames.length > 0 ? `<p class="text-[11px] text-indigo-300">✨ 专属自带技能：${skillNames.join('、')}</p>` : ''}
                            </div>
                            <div class="text-xs font-bold text-amber-400 flex-shrink-0">${isUnlocked ? (isSelected ? '已选 ✓' : '选择 ▸') : '🔒'}</div>
                        </div>
                    `;
                    classStep.appendChild(div);
                });
            } else {
                const isDoubleTalent = dailyMods && dailyMods.talentCount === 2;
                titleEl.textContent = isDoubleTalent ? '第二步：选择 2 个初始天赋（【双重天赋】生效）' : '第二步：天赋抽取界面';
                subEl.textContent = isDoubleTalent ? '今日正面词条【双重天赋】生效，可同时携带 2 个天赋！' : '抽取或选择本局携带的初始肉鸽天赋';
                classStep.classList.add('hidden');
                talentStep.classList.remove('hidden');
                const cls = getClassConfig(state.selectedClassId);
                const _alvs2 = getClassAllowedStartLevels(cls.id);
                const startLv = _alvs2.includes(state.selectedStartLevel) ? state.selectedStartLevel : 1;
                nextBtn.textContent = `以【${cls.name} Lv.${startLv}】${(state.selectedStageId === 'endless' && (state.selectedEndlessStartFloor || 1) >= 100) ? `进入第 ${state.selectedEndlessStartFloor} 层` : '进入第 1 关'}`;

                const listEl = document.getElementById('talent-cards-list');
                listEl.innerHTML = '';
                TALENTS.forEach(t => {
                    const isSelected = isDoubleTalent
                        ? (state.selectedTalentIds && state.selectedTalentIds.includes(t.id))
                        : (state.selectedTalentId === t.id);
                    const card = document.createElement('div');
                    card.className = `p-4 rounded-2xl border cursor-pointer transition space-y-1.5 ${
                        isSelected ? 'stage-card-active' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`;
                    card.onclick = () => {
                        playClickSfx();
                        if (isDoubleTalent) {
                            if (!Array.isArray(state.selectedTalentIds)) state.selectedTalentIds = ['double_reward', 'prophet'];
                            if (state.selectedTalentIds.includes(t.id)) {
                                if (state.selectedTalentIds.length > 1) {
                                    state.selectedTalentIds = state.selectedTalentIds.filter(x => x !== t.id);
                                }
                            } else {
                                if (state.selectedTalentIds.length >= 2) state.selectedTalentIds.shift();
                                state.selectedTalentIds.push(t.id);
                            }
                            state.selectedTalentId = state.selectedTalentIds[0];
                        } else {
                            state.selectedTalentId = t.id;
                        }
                        renderPrepScreen();
                    };
                    card.innerHTML = `
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-black text-amber-400">${t.name}</span>
                            <span class="text-xs font-bold ${isSelected ? 'text-amber-400' : 'text-slate-500'}">${isSelected ? '已携带 ✓' : '点击选择'}</span>
                        </div>
                        <p class="text-xs text-slate-300 leading-relaxed">${t.desc}</p>
                    `;
                    listEl.appendChild(card);
                });
            }
        }

        function hasPlayerTalent(p, tid) {
            if (!p) return false;
            if (Array.isArray(p.talentIds)) return p.talentIds.includes(tid);
            return p.talentId === tid;
        }

        function startGameRun() {
            const isChallenge = state.selectedStageId === 'damage' || state.selectedStageId === 'survival';
            const isDaily = state.selectedStageId === 'daily';
            const isCustomDaily = isDaily && state.dailyCustomConfig && state.dailyCustomConfig.enabled;
            const dailyMods = isDaily ? (isCustomDaily ? getCustomDailyChallengeMods() : getDailyChallengeMods()) : null;
            if (state.selectedStageId === 'epic_1' || state.selectedStageId === 'epic_2' || state.selectedStageId === 'epic_3' || state.selectedStageId === 'epic_4') {
                if (!['hard', 'challenge', 'hell', 'inhuman', 'transcend'].includes(state.selectedDifficultyId)) {
                    state.selectedDifficultyId = 'hard';
                }
            } else if (isChallenge || state.selectedStageId === 'endless') {
                state.selectedDifficultyId = 'normal';
            }

            const chosenClass = state.selectedClassId || 'freelancer';
            const cls = getClassConfig(chosenClass);
            const allowedInitLvs = getClassAllowedStartLevels(chosenClass);
            const startLv = isChallenge ? 10 : (allowedInitLvs.includes(state.selectedStartLevel) ? state.selectedStartLevel : 1);

            let chosenTalent = isChallenge ? null : state.selectedTalentId;
            let chosenTalentIds = chosenTalent ? [chosenTalent] : [];
            if (isDaily && dailyMods) {
                if (dailyMods.talentCount === 0) {
                    chosenTalent = null;
                    chosenTalentIds = [];
                } else if (dailyMods.talentCount === 2) {
                    chosenTalentIds = (state.selectedTalentIds && state.selectedTalentIds.length === 2)
                        ? [...state.selectedTalentIds]
                        : ['double_reward', 'prophet'];
                    chosenTalent = chosenTalentIds[0];
                }
            }

            const _adTrialInfo = (state.adTrialActive && state.adTrialActive.trialClassId === chosenClass) ? state.adTrialActive : null;
            state.adTrialActive = null;
            state.lastDefeatClassId = null;
            const inheritedChain = getPrepInheritedChain();
            const p = initPlayerStats(chosenTalent, chosenClass, startLv, inheritedChain);
            if (state.selectedAwakenedStart && cls.isHighTier && state.unlockedAwakenedClasses && state.unlockedAwakenedClasses[chosenClass]) {
                p.isAwakened = true;
                p.className = `${cls.name}·觉醒`;
            }
            p.talentIds = chosenTalentIds;
            if (isChallenge) {
                p.bag.selectSkillBook3 = 10;
            }
            // 无限跳层起手自动升级 + 技能升满 + 赠送对应技能书（含散人专属公式）
            const endlessSkipFloor = (state.selectedStageId === 'endless' && (state.selectedEndlessStartFloor || 1) >= 100) ? state.selectedEndlessStartFloor : 1;
            if (endlessSkipFloor >= 100) {
                const isFree = p.classId === 'freelancer';
                let targetLv = 60;
                if (endlessSkipFloor >= 1000) {
                    if (isFree) {
                        targetLv = Math.floor(endlessSkipFloor / 1000) * 400;
                        const extraK = Math.max(0, Math.floor((endlessSkipFloor - 1000) / 1000));
                        p.bag.selectSkillBook3 = (p.bag.selectSkillBook3 || 0) + 40 + extraK * 50;
                    } else {
                        const highCap = p.isAwakened ? (p.classId === 'wanfa_tianzun' ? 300 : 200) : 150;
                        targetLv = cls.isHighTier ? highCap : (cls.isAdvanced ? 80 : 20);
                        p.bag.selectSkillBook3 = (p.bag.selectSkillBook3 || 0) + 20;
                    }
                } else {
                    targetLv = 60;
                    p.bag.selectSkillBook2 = (p.bag.selectSkillBook2 || 0) + (isFree ? 20 : 10);
                }
                if (targetLv > p.level) {
                    const lvDiff = targetLv - p.level;
                    const dimGain = (cls.isHighTier || cls.isAdvanced) ? 2 : 1;
                    const freeGain = cls.isHighTier ? 10 : (cls.isAdvanced ? 7 : 5);
                    p.level = targetLv;
                    p.bonusHp += lvDiff * 100;
                    p.str += lvDiff * dimGain; p.vit += lvDiff * dimGain; p.agi += lvDiff * dimGain; p.int += lvDiff * dimGain; p.wis += lvDiff * dimGain;
                    p.freePoints += lvDiff * freeGain;
                }
                if (!isFree) {
                    p.learnedSkills.forEach(sk => {
                        const cap = getSkillMaxLevelCap(p, sk);
                        if (cap > 1 && cap < 9999) sk.level = Math.max(sk.level, cap);
                    });
                }
                const dFull = computePlayerDerived(p);
                p.hp = dFull.maxHp;
                p.mp = dFull.maxMp;
            }

            const targetModeForFloor = isCustomDaily ? (state.dailyCustomConfig.stageId || 'story_5') : state.selectedStageId;
            const maxFl = isChallenge
                ? 4
                : (targetModeForFloor === 'endless'
                    ? 999999
                    : ((targetModeForFloor === 'epic_1' || targetModeForFloor === 'epic_2' || targetModeForFloor === 'epic_3' || targetModeForFloor === 'epic_4')
                        ? 110
                        : ((targetModeForFloor === 'story_5' || targetModeForFloor === 'daily')
                            ? 60
                            : (targetModeForFloor === 'story_4'
                                ? 50
                                : (targetModeForFloor === 'story_3' ? 40 : (targetModeForFloor === 'story_2' ? 30 : (targetModeForFloor === 'story_1' ? 20 : 10)))))));

            state.run = {
                mode: state.selectedStageId,
                effectiveStageMode: targetModeForFloor,
                isCustomDaily: !!isCustomDaily,
                difficultyId: state.selectedDifficultyId,
                dailyMods,
                uncappedExpFloorsLeft: 0,
                floor: isChallenge ? (state.selectedChallengeStartFloor || 1) : endlessSkipFloor,
                maxFloor: maxFl,
                phase: 'road_select',
                roads: [],
                currentEvent: null,
                battle: null,
                player: p,
                rewindLeft: hasPlayerTalent(p, 'rewind') ? 3 : 0,
                doubleLeft: hasPlayerTalent(p, 'double_reward') ? 5 : 0,
                currentStageMultiplier: 1,
                forcedMonsterChoicesLeft: 0,
                forcedOtherworldChoicesLeft: 0,
                encounteredHero: false,
                usedAchBonus: !!state.achievementStatsEnabled,
                isAdTrialRun: !!_adTrialInfo,
                adTrialFromClassId: _adTrialInfo ? _adTrialInfo.fromClassId : null,
                adReviveUsed: false,
                challengeStageDamage: 0,
                challengeTotalDamage: 0,
                challengeTotalRounds: 0,
                survivalTotalRounds: 0,
                survivalTotalDamageTaken: 0,
                previousStageSnapshot: null,
                fixedFloors: {},
                fixedEncounters: {}
            };

            const derived = computePlayerDerived(p);
            p.hp = hasDailyMod('kidney_deficiency') ? Math.max(1, Math.round(derived.maxHp * 0.70)) : derived.maxHp;
            p.mp = derived.maxMp;

            const finishEnterRun = () => {
                if (state.run && state.run.mode === 'epic_4' && !state.infoCocoonFirstMeetDone && !state.run.isCustomSandbox) {
                    const pFm = state.run.player;
                    const clsFm = getClassConfig(pFm.classId);
                    if (pFm.level < 100) {
                        const lvDiff = 100 - pFm.level;
                        const dimGain = (clsFm.isHighTier || clsFm.isAdvanced) ? 2 : 1;
                        const freeGain = clsFm.isHighTier ? 10 : (clsFm.isAdvanced ? 7 : 5);
                        pFm.level = 100;
                        pFm.bonusHp += lvDiff * 100;
                        pFm.str += lvDiff * dimGain; pFm.vit += lvDiff * dimGain; pFm.agi += lvDiff * dimGain; pFm.int += lvDiff * dimGain; pFm.wis += lvDiff * dimGain;
                        pFm.freePoints += lvDiff * freeGain;
                    }
                    pFm.bag.selectSkillBook3 = (pFm.bag.selectSkillBook3 || 0) + 30;
                    const dFm = computePlayerDerived(pFm);
                    pFm.hp = dFm.maxHp;
                    pFm.mp = dFm.maxMp;
                    const fmBoss = createMonsterInstance('info_cocoon_calamity', 100, 1.0, true);
                    state.run.currentEvent = {
                        type: 'boss_encounter',
                        title: '??? · 未知遭遇',
                        monsters: [fmBoss],
                        desc: '浓雾骤然笼罩视野，一股无法解析的信息流瞬间封锁了你的感官……'
                    };
                    state.run.phase = 'info_cocoon_prep';
                    switchView('view-run');
                    renderRunView();
                    showToast('🌫️ 【初见杀】已临时提升至 Lv.100 并发放 30 本三级自选技能书！请先加点学技能再迎战！');
                    return;
                }
                prepareFloor(state.run.floor);
                switchView('view-run');
                renderRunView();
                if (isChallenge) {
                    showToast('🎁 已发放 Lv.10 属性点与 10 本【三级自选技能书】！请先加点与学技能后再开战！');
                } else if (isDaily && dailyMods) {
                    const modText = isCustomDaily
                        ? `自定义词条（共 ${(dailyMods.all || []).length} 项）`
                        : `${dailyMods.negs[0].name}${dailyMods.negs[1].name} + ${dailyMods.pos.name}`;
                    showToast(`📅 每日挑战开启！${modText}`);
                }
            };

            if (isChallenge) {
                finishEnterRun();
            } else {
                showTowerPreloadScreen(state.run, finishEnterRun);
            }
        }

        function getStoryFloorLevelRange(floor, mode = 'story_1') {
            const idx = Math.floor(Math.max(0, floor - 1) / 5);
            if (idx === 0) return { min: 1, max: 3 };
            return { min: idx * 3, max: (idx + 1) * 3 };
        }

        function adjustMonstersForDailyCap(monsters, fillMonsterId, fillLevel) {
            if (!state.run || state.run.mode !== 'daily' || !Array.isArray(monsters) || monsters.length === 0) return monsters;
            const hasSwarm = hasDailyMod('swarm');
            const hasSolo = hasDailyMod('one_on_one');
            if (hasSolo && !hasSwarm) {
                const mainBoss = monsters.find(m => { const t = String(m.tier || ''); return t.includes('天灾') || t.includes('人祸') || t.includes('英雄') || t.includes('首领'); }) || monsters[0];
                return [mainBoss];
            }
            if (hasSwarm) {
                const cap = hasSolo ? 4 : 6;
                const fId = fillMonsterId || monsters[0].id;
                const fLv = fillLevel || monsters[0].level;
                while (monsters.length < cap) {
                    monsters.push(createMonsterInstance(fId, fLv));
                }
            }
            return monsters;
        }

        const TOWER_PRELOAD_TIPS = [
            '💡 高阶职业在 Lv.150 后会触发专属觉醒或质变节点，合理保留属性点与技能书非常关键！',
            '💡 战斗中右上角「速:当前(累积/基准)」决定行动次数，速度达到对手 2 倍即可单回合连动 2 次！',
            '💡 公共技能熟练度达到【出神入化】后，将永久解锁对应的职业专属强化效果。',
            '💡 本局所有楼层的道路与事件已在进塔时固定生成，【时光回溯】回到上一层将保留完全一致的路线！',
            '💡 道路选择界面右上角可直接点击【药水】与【技能书】快速整备，无需翻找底部菜单。',
            '💡 想要测试高阶职业连招或极端数值？进入【自定义训练营】后点右上角【调整战术】即可实时调试！',
            '💡 技能书分为一级、二级、三级，越强力或高阶的技能需要越高等级的技能书才能学习。',
            '💡 【三级技能书】极为稀有，通常只能在【圣所】中获得，或击败怪物时以超低几率掉落！',
            '💡 不要只依靠攻击，面对高难怪物与机制 Boss 时，护盾、回血、闪避、霸体等保命技能往往更重要！'
        ];

        function pregenerateSingleFloorRoads(run, floor) {
            if (!run || !run.fixedFloors) return;
            if (run.fixedFloors[floor]) return;
            const savedFloor = run.floor;
            const savedPhase = run.phase;
            const savedRoads = run.roads;
            const savedEvent = run.currentEvent;
            const savedBattle = run.battle;
            const savedMult = run.currentStageMultiplier;
            const savedEscRobber = run.player ? run.player.escapedRobber : null;
            const savedEscRaider = run.player ? run.player.escapedTombRaider : null;
            run._isPregenerating = true;
            try {
                if (run.mode === 'tutorial') {
                    prepareTutorialFloor(floor);
                } else {
                    prepareStoryFloor(floor);
                }
                if (Array.isArray(run.roads) && run.roads.length > 0) {
                    run.fixedFloors[floor] = JSON.parse(JSON.stringify(run.roads));
                }
            } finally {
                run._isPregenerating = false;
                if (run.player) {
                    run.player.escapedRobber = savedEscRobber;
                    run.player.escapedTombRaider = savedEscRaider;
                }
                run.floor = savedFloor;
                run.phase = savedPhase;
                run.roads = savedRoads;
                run.currentEvent = savedEvent;
                run.battle = savedBattle;
                run.currentStageMultiplier = savedMult;
            }
        }

        function pregenerateFloorBatch(run, startFloor, count) {
            if (!run) return;
            if (!run.fixedFloors) run.fixedFloors = {};
            const endFloor = Math.min(run.maxFloor || (startFloor + count - 1), startFloor + count - 1);
            for (let fl = startFloor; fl <= endFloor; fl++) {
                pregenerateSingleFloorRoads(run, fl);
            }
        }

        function showTowerPreloadScreen(run, onStart) {
            const modal = document.getElementById('tower-preload-modal');
            if (!modal) {
                const startFl = run.floor || 1;
                const batchSize = run.mode === 'endless' ? 100 : Math.max(1, (run.maxFloor || 20) - startFl + 1);
                pregenerateFloorBatch(run, startFl, batchSize);
                onStart();
                return;
            }
            if (!run.fixedFloors) run.fixedFloors = {};
            const startFl = run.floor || 1;
            const totalToGen = run.mode === 'endless' ? 100 : Math.max(1, (run.maxFloor || 20) - startFl + 1);
            const endFl = Math.min(run.maxFloor || (startFl + totalToGen - 1), startFl + totalToGen - 1);

            const titleEl = document.getElementById('tower-preload-title');
            const subEl = document.getElementById('tower-preload-sub');
            const rectEl = document.getElementById('tower-fill-rect');
            const pctEl = document.getElementById('tower-preload-pct');
            const startBtn = document.getElementById('btn-tower-preload-start');
            const tipBox = document.getElementById('tower-preload-tip-box');
            const tipText = document.getElementById('tower-preload-tip-text');

            const stgObj = STAGES.find(s => s.id === run.mode);
            if (titleEl) titleEl.textContent = `🏰 正在构筑【${stgObj ? stgObj.name.split('（')[0] : '冒险之塔'}】`;
            if (subEl) subEl.textContent = run.mode === 'endless'
                ? `正在预生成第 ${startFl} ~ ${endFl} 层固定路线与事件...`
                : `正在预生成全 ${totalToGen} 关固定路线、怪物与奇遇...`;

            let tipIdx = Math.floor(Math.random() * TOWER_PRELOAD_TIPS.length);
            if (tipText) tipText.textContent = TOWER_PRELOAD_TIPS[tipIdx];
            if (tipBox) {
                tipBox.onclick = () => {
                    playClickSfx();
                    if (TOWER_PRELOAD_TIPS.length > 1) {
                        let nextIdx = tipIdx;
                        while (nextIdx === tipIdx) {
                            nextIdx = Math.floor(Math.random() * TOWER_PRELOAD_TIPS.length);
                        }
                        tipIdx = nextIdx;
                    }
                    if (tipText) tipText.textContent = TOWER_PRELOAD_TIPS[tipIdx];
                };
            }

            const updateVisual = (pct) => {
                const clamped = Math.max(0, Math.min(100, Math.round(pct)));
                const fillH = Math.round((clamped / 100) * 180);
                if (rectEl) {
                    rectEl.setAttribute('y', String(180 - fillH));
                    rectEl.setAttribute('height', String(fillH));
                }
                if (pctEl) pctEl.textContent = `${clamped}%`;
                if (startBtn) {
                    if (clamped >= 100) {
                        startBtn.disabled = false;
                        startBtn.className = 'w-56 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-sm transition shadow-[0_0_20px_rgba(245,158,11,0.5)] active:scale-95';
                        startBtn.textContent = '100% 点击开始 ▸';
                    } else {
                        startBtn.disabled = true;
                        startBtn.className = 'w-56 py-3 rounded-2xl bg-slate-800 text-slate-400 border border-slate-700 font-black text-sm transition shadow-lg';
                        startBtn.textContent = `加载中 ${clamped}%...`;
                    }
                }
            };

            updateVisual(0);
            modal.classList.remove('hidden');

            let curFl = startFl;
            const stepFloors = Math.max(1, Math.ceil(totalToGen / 18));
            const tick = () => {
                const batchEnd = Math.min(endFl, curFl + stepFloors - 1);
                for (let fl = curFl; fl <= batchEnd; fl++) {
                    pregenerateSingleFloorRoads(run, fl);
                }
                curFl = batchEnd + 1;
                const done = Math.min(totalToGen, curFl - startFl);
                const pct = (done / totalToGen) * 100;
                updateVisual(pct);
                if (curFl <= endFl) {
                    setTimeout(tick, 28);
                } else {
                    updateVisual(100);
                    if (subEl) subEl.textContent = run.mode === 'endless'
                        ? `第 ${startFl} ~ ${endFl} 层固定地图已构筑完毕，点击开始冒险！`
                        : `整局共 ${totalToGen} 关固定地图已构筑完毕，点击开始冒险！`;
                }
            };
            setTimeout(tick, 35);

            if (startBtn) {
                startBtn.onclick = () => {
                    if (startBtn.disabled) return;
                    playClickSfx();
                    modal.classList.add('hidden');
                    onStart();
                };
            }
        }

        function prepareFloor(floor) {
            const run = state.run;
            if (floor > 1 && (floor - 1) % 10 === 0 && run.player) {
                if (hasPlayerTalent(run.player, 'rewind')) run.rewindLeft = 3;
                if (hasPlayerTalent(run.player, 'double_reward')) run.doubleLeft = 5;
            }
            if (run.mode === 'endless') {
                run.difficultyId = getEffectiveDifficultyId(run);
                state.selectedDifficultyId = run.difficultyId;
                recordEndlessBestProgress(run);
                if (!run._isPregenerating && run.fixedFloors && !run.fixedFloors[floor]) {
                    pregenerateFloorBatch(run, floor, 100);
                }
            }
            if (run.mode === 'damage' || run.mode === 'survival') {
                run.floor = floor;
                run.phase = 'road_select';
                run.currentStageMultiplier = 1;
                run.currentEvent = null;
                if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;
                if (run.mode === 'damage') {
                    const hpText = floor === 1 ? '10 万HP / 100闪避' : (floor === 2 ? '100 万HP / 200闪避' : (floor === 3 ? '1000 万HP / 300闪避' : '无限生命 / 300闪避(每回+100)'));
                    run.roads = [{
                        type: floor === 4 ? `无限输出傀儡 · 第 4 关` : `输出傀儡 · 第 ${floor} 关`,
                        icon: '💥',
                        guide: true,
                        preview: `迎战【测试傀儡（${hpText} / 100速度 / 1攻击）】· 限时傀儡行动10回合`
                    }];
                } else {
                    const atkText = floor === 1 ? '1000攻 / 300速 / 200命中' : (floor === 2 ? '3000攻 / 500速 / 400命中' : '5000攻 / 1000速 / 800命中');
                    run.roads = [{
                        type: floor === 4 ? `无限生存傀儡 · 第 4 关` : `生存傀儡 · 第 ${floor} 关`,
                        icon: '🛡️',
                        guide: true,
                        preview: floor === 4
                            ? `迎战【无限进攻傀儡（初始${atkText}）】· 无回合上限，每100回合全属性+100%`
                            : `迎战【进攻傀儡（无限生命 / ${atkText}）】· 10速度=1回合，撑过100回合过关`
                    }];
                }
                return;
            }
            if (run.mode === 'tutorial') {
                prepareTutorialFloor(floor);
            } else {
                prepareStoryFloor(floor);
            }
        }

        function prepareTutorialFloor(floor) {
            const run = state.run;
            run.floor = floor;
            run.phase = 'road_select';
            run.currentStageMultiplier = 1;
            run.currentEvent = null;
            if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;

            if (floor === 1) {
                run.roads = [
                    { type: '山洞', icon: '⛰️', guide: false, preview: '75%精英熊 / 25%宝箱' },
                    { type: '树林', icon: '🌲', guide: false, preview: '50%狼 / 10%狼王或狼人 / 30%果树 / 10%宝箱' },
                    { type: '小路', icon: '🛤️', guide: true, preview: '新手第1关引导：必定触发奇遇祝福Buff' }
                ];
            } else if (floor === 2) {
                const pool = ['山洞', '小路'];
                const r1 = pool[Math.floor(Math.random() * pool.length)];
                const r2 = pool[Math.floor(Math.random() * pool.length)];
                run.roads = [
                    { type: '树林', icon: '🌲', guide: true, preview: '新手第2关引导：迎战固定敌人【落单的狼 Lv.1】' },
                    { type: r1, icon: r1 === '山洞' ? '⛰️' : '🛤️', guide: false, preview: '随机探索道路' },
                    { type: r2, icon: r2 === '山洞' ? '⛰️' : '🛤️', guide: false, preview: '随机探索道路' }
                ];
            } else if (floor === 3) {
                run.roads = [
                    { type: '小路', icon: '🛤️', guide: true, preview: '新手第3关引导：遭遇属性调低30%的【强盗 Lv.1（精英）】' },
                    { type: '山洞', icon: '⛰️', guide: false, preview: '随机探索道路' },
                    { type: '树林', icon: '🌲', guide: false, preview: '随机探索道路' }
                ];
            } else if (floor === 5) {
                const lv5 = state.selectedDifficultyId === 'easy' ? 1 : 3;
                run.roads = [
                    { type: '固定精英关', icon: '⚔️', guide: true, preview: `第5关固定迎战【强盗 Lv.${lv5}（精英）】` }
                ];
            } else if (floor === 10) {
                const lv10 = state.selectedDifficultyId === 'easy' ? 1 : 5;
                run.roads = [
                    { type: '首领决战关', icon: '👑', guide: true, preview: `第10关固定迎战【新手末路 Lv.${lv10}（首领）】` }
                ];
            } else {
                if (!run._isPregenerating && run.fixedFloors && Array.isArray(run.fixedFloors[floor]) && run.fixedFloors[floor].length > 0) {
                    run.roads = JSON.parse(JSON.stringify(run.fixedFloors[floor]));
                } else {
                    const types = ['山洞', '树林', '小路'];
                    run.roads = [0, 1, 2].map(() => {
                        const t = types[Math.floor(Math.random() * types.length)];
                        const icon = t === '山洞' ? '⛰️' : (t === '树林' ? '🌲' : '🛤️');
                        const outcome = rollRoadOutcome(t, floor);
                        return {
                            type: t,
                            icon,
                            guide: false,
                            rolledOutcome: outcome,
                            preview: outcome.summary
                        };
                    });
                    if (!run._isPregenerating) {
                        if (!run.fixedFloors) run.fixedFloors = {};
                        run.fixedFloors[floor] = JSON.parse(JSON.stringify(run.roads));
                    }
                }
            }
        }

        function prepareStoryFloor(floor) {
            const run = state.run;
            const p = run.player;
            run.floor = floor;
            run.phase = 'road_select';
            run.currentStageMultiplier = 1;
            run.currentEvent = null;
            if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;

            const effMode = run.effectiveStageMode || run.mode;
            const isS2 = effMode === 'story_2';
            const isS3 = effMode === 'story_3';
            const isS4 = effMode === 'story_4';
            const isEndless = effMode === 'endless';
            const isEpic1 = effMode === 'epic_1';
            const isEpic2 = effMode === 'epic_2';
            const isEpic3 = effMode === 'epic_3';
            const isEpic4 = effMode === 'epic_4';
            const isEpic = isEpic1 || isEpic2 || isEpic3 || isEpic4;
            const isS5 = effMode === 'story_5' || effMode === 'daily' || effMode === 'endless' || isEpic;
            const range = getStoryFloorLevelRange(floor, run.mode);
            const eliteLv = range.max + 1;
            const bossLv = range.max + 2;

            if (p.escapedThiefGod && floor >= p.escapedThiefGod.targetFloor && floor < run.maxFloor && floor % 10 !== 0) {
                run.roads = [
                    {
                        type: '盗神宿命追击',
                        icon: '💰',
                        guide: true,
                        preview: `满10关必遇：迎战不会逃跑的【盗神 Lv.${p.escapedThiefGod.level}（英雄）】，击败归还全部被偷铜币！`
                    }
                ];
                return;
            }

            if (floor % 10 === 5) {
                run.roads = [
                    {
                        type: '固定精英关',
                        icon: '⚔️',
                        guide: true,
                        preview: `第 ${floor} 关必定遇到精英（等级上限+1 = Lv.${eliteLv}）`
                    }
                ];
            } else if (floor === 10) {
                run.roads = [
                    {
                        type: '第10关首领战',
                        icon: '👑',
                        guide: true,
                        preview: (isS2 || isS3 || isS4 || isS5)
                            ? `迎战随机首领（Lv.${bossLv}）+ 护卫（通关后进入【村庄】并解锁【废墟】【沼泽】）`
                            : `迎战首领【新手末路 Lv.${bossLv}】+ 护卫（通关后进入【村庄】）`
                    }
                ];
            } else if (floor === 20) {
                run.roads = [
                    {
                        type: (isS2 || isS3 || isS4 || isS5) ? '第20关首领战' : '终极首领决战',
                        icon: '💀',
                        guide: true,
                        preview: (isS3 || isS4 || isS5)
                            ? `迎战第20关随机首领（Lv.${bossLv}）+ 护卫（通关后解锁【墓地】道路）`
                            : (isS2
                                ? `迎战第20关随机首领（Lv.${bossLv}）+ 护卫`
                                : '迎战终极首领【骷髅王 Lv.12】+【王之护卫 Lv.11（精英）】')
                    }
                ];
            } else if (floor === 30) {
                run.roads = [
                    {
                        type: (isS3 || isS4 || isS5) ? '第30关首领战' : '终极首领决战',
                        icon: '🔮',
                        guide: true,
                        preview: (isS3 || isS4 || isS5)
                            ? `迎战第30关随机首领（Lv.${bossLv}）+ 护卫（通关后解锁【异界】道路）`
                            : `迎战剧情～2终极首领【骷髅魔导师 Lv.${bossLv}】+ 护卫`
                    }
                ];
            } else if (floor === 40 && (isS3 || isS4 || isS5)) {
                run.roads = [
                    {
                        type: (isS4 || isS5) ? '第40关首领战' : '终极首领决战',
                        icon: '👻',
                        guide: true,
                        preview: (isS4 || isS5)
                            ? `迎战第40关首领【灵魂沦陷者 Lv.${bossLv}】（通关后进入【中心城镇】并解锁【末地】道路）`
                            : `迎战剧情～3终极首领【灵魂沦陷者 Lv.${bossLv}】+ 护卫`
                    }
                ];
            } else if (floor === 50 && (isS4 || isS5)) {
                run.roads = [
                    {
                        type: isS5 ? '第50关英雄首领战' : '终极英雄决战',
                        icon: '🌌',
                        guide: true,
                        preview: `迎战第50关英雄首领【世界意识 Lv.${bossLv}】+ 2名【规律操控家】！`
                    }
                ];
            } else if (floor === 60 && isS5) {
                run.roads = [
                    {
                        type: '第60关终焉决战',
                        icon: '🌑',
                        guide: true,
                        preview: `迎战第60关固定终极Boss【末地终焉 Lv.${bossLv}（英雄）】+ 2名【末地声波】！`
                    }
                ];
            } else if (floor === 110 && isEpic) {
                const epDiff = getEffectiveDifficultyId(run);
                let epBossPreview;
                if (isEpic4) {
                    epBossPreview = epDiff === 'transcend'
                        ? `迎战史诗4超越终极【天灾 · 引力缭乱 Lv.${floor + 15}】！`
                        : (epDiff === 'inhuman'
                            ? `迎战史诗4非人终极【人祸 · 信息茧房 Lv.${floor + 10}】！`
                            : `迎战史诗4终极英雄【雾兽 Lv.${floor + 10}】！`);
                } else if (isEpic3) {
                    epBossPreview = epDiff === 'transcend'
                        ? `迎战史诗3超越终极【天灾 · 板块运动 Lv.${floor + 15}】！`
                        : (epDiff === 'inhuman'
                            ? `迎战史诗3非人终极【人祸 · 战争 Lv.${floor + 10}】！`
                            : `迎战史诗3终极英雄【五行之灵 Lv.${floor + 10}】！`);
                } else if (isEpic2) {
                    epBossPreview = epDiff === 'transcend'
                        ? `迎战史诗2超越终极【天灾 · 温度失衡 Lv.${floor + 15}】+ 10【太阳】！`
                        : (epDiff === 'inhuman'
                            ? `迎战史诗2非人终极【人祸 · 盲从 Lv.${floor + 10}】！`
                            : `迎战史诗2终极英雄【血族 Lv.${bossLv + 2}】！`);
                } else {
                    epBossPreview = epDiff === 'transcend'
                        ? `迎战史诗超越终极【天灾 · 饥荒 Lv.${floor + 15}】（单独生成）！`
                        : (epDiff === 'inhuman'
                            ? `迎战史诗非人终极【人祸 · 瘟疫 Lv.${floor + 10}】及其瘟疫大军！`
                            : `迎战史诗终极英雄【时空行者 Lv.${bossLv + 2}】！`);
                }
                run.roads = [{ type: '第110关史诗终极决战', icon: '⚡', guide: true, preview: epBossPreview }];
            } else if (floor > 60 && floor % 10 === 0 && (isEndless || isEpic)) {

                const isSanctuaryBoss = floor >= 100 && (floor - 100) % 50 === 0;
                run.roads = [
                    {
                        type: isSanctuaryBoss ? `第${floor}关圣地英雄决战` : `第${floor}关无尽首领战`,
                        icon: isSanctuaryBoss ? '🏛️' : '👑',
                        guide: true,
                        preview: isSanctuaryBoss
                            ? `迎战第 ${floor} 关英雄首领（Lv.${bossLv}），通关后进入【圣地】休整与转职高级职业！`
                            : `迎战第 ${floor} 关无尽首领/英雄（Lv.${bossLv}）+ 护卫！`
                    }
                ];
            } else {
                let types = ['山洞', '树林', '小路'];
                if (floor >= 11) {
                    types = (isS2 || isS3 || isS4 || isS5) ? ['山洞', '树林', '小路', '废墟', '沼泽'] : ['山洞', '树林', '小路', '废墟'];
                }
                if (floor >= 21 && (isS3 || isS4 || isS5)) {
                    types = ['山洞', '树林', '小路', '废墟', '沼泽', '墓地'];
                }
                if (floor >= 31 && (isS3 || isS4 || isS5)) {
                    types = ['山洞', '树林', '小路', '废墟', '沼泽', '墓地', '异界'];
                }
                if (floor >= 41 && (isS4 || isS5)) {
                    types = ['山洞', '树林', '小路', '废墟', '沼泽', '墓地', '异界', '末地'];
                }
                if (floor > 50 && isS5) {
                    types = ['山洞', '树林', '小路', '废墟', '沼泽', '墓地', '异界', '末地', '时空乱流'];
                }
                if (floor > 80 && isS5) {
                    types.push('废弃教堂');
                    if (floor >= 90) types.push('迷雾森林');
                    if (floor >= 100) types.push('魔界');
                }
                if (run.forcedOtherworldChoicesLeft && run.forcedOtherworldChoicesLeft > 0) {
                    types = ['异界'];
                }
                const iconMap = { '山洞': '⛰️', '树林': '🌲', '小路': '🛤️', '废墟': '🏚️', '沼泽': '🐸', '墓地': '🪦', '异界': '🌌', '末地': '🌑', '时空乱流': '⏳', '废弃教堂': '⛪', '迷雾森林': '🌫️', '魔界': '😈' };
                const canUseFixed = !run._isPregenerating && !(run.forcedOtherworldChoicesLeft && run.forcedOtherworldChoicesLeft > 0) && run.fixedFloors && Array.isArray(run.fixedFloors[floor]) && run.fixedFloors[floor].length > 0;
                if (canUseFixed) {
                    run.roads = JSON.parse(JSON.stringify(run.fixedFloors[floor]));
                } else {
                    run.roads = [0, 1, 2].map(() => {
                        const t = types[Math.floor(Math.random() * types.length)];
                        const outcome = rollRoadOutcome(t, floor);
                        return {
                            type: t,
                            icon: iconMap[t] || '🛤️',
                            guide: false,
                            rolledOutcome: outcome,
                            preview: outcome.summary
                        };
                    });
                    if (!run._isPregenerating && !(run.forcedOtherworldChoicesLeft && run.forcedOtherworldChoicesLeft > 0)) {
                        if (!run.fixedFloors) run.fixedFloors = {};
                        run.fixedFloors[floor] = JSON.parse(JSON.stringify(run.roads));
                    }
                }
            }
        }

        function rollUniversalAdventure(floor, isOtherworld = false) {
            if (isOtherworld && Math.random() < 0.5) {
                return { kind: 'strange_esper_blessing', summary: '异界奇遇【奇怪的异能】：得到异能者祝福，本局可无视条件学习任何技能（含全职业专属技能）！' };
            }
            const pool = [
                { kind: 'senior_blessing', summary: '通用奇遇【前辈祝福】：可自由选择 永久攻击+30 / 防御+30 / 速度+30' },
                { kind: 'blessing', summary: '通用奇遇【奇遇祝福】：战后回复30%生命，关卡奖励+30%' },
                { kind: 'ruins_ascendant', summary: '通用奇遇【飞升者的馈赠】：经验获取永久 +200%' },
                { kind: 'ruins_sword_immortal', summary: '通用奇遇【剑仙遗留】：领悟风之意境，速度永久 +50%' }
            ];
            if (floor >= 30) {
                pool.push({ kind: 'strange_esper_blessing', summary: '奇遇【奇怪的异能】：得到异能者祝福，本局可无视条件学习任何技能（含全职业专属技能）！' });
            }
            return pool[Math.floor(Math.random() * pool.length)];
        }

        function rollUniversalDanger() {
            const r = Math.random();
            if (r < 1 / 3) {
                return { kind: 'ruins_danger', summary: '遭遇通用危险【坍塌陷阱】：扣除 20% 生命值' };
            } else if (r < 2 / 3) {
                return { kind: 'swamp_danger', summary: '遭遇通用危险【毒瘴迷失】：接下来 3 次选择必定遇到怪物！' };
            }
            return { kind: 'robbery_danger', summary: '遭遇通用危险【打劫】：被劫走了当前 30% 铜币！' };
        }
        
        function rollRoadOutcome(roadType, floor) {
            const run = state.run;
            const p = run.player;
            const isStory = run.mode !== 'tutorial';
            const range = isStory ? getStoryFloorLevelRange(floor, run.mode) : { min: 1, max: (floor === 4 || state.selectedDifficultyId === 'easy') ? 1 : 3 };
            const lvl = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
            const eliteLv = isStory ? (range.max + 1) : lvl;
            const bossLv = isStory ? (range.max + 2) : (lvl + 1);
            let count = Math.floor(Math.random() * 3) + 1; // 1~3只完全均等（各1/3几率）
            if (hasDailyMod('swarm')) count = hasDailyMod('one_on_one') ? 4 : 6;
            else if (hasDailyMod('one_on_one')) count = 1;

            const forceMonster = state.selectedDifficultyId === 'challenge' || (run.forcedMonsterChoicesLeft && run.forcedMonsterChoicesLeft > 0);

            if (roadType === '迷雾森林') {
                const rMf = Math.random() * 100;
                if (rMf < 60) {
                    return { kind: 'monster', monsters: [createMonsterInstance('mist_man', bossLv, 1.0, true)], summary: '迷雾森林遭遇首领【迷雾人】！' };
                } else if (rMf < 70) {
                    return { kind: 'monster', monsters: [createMonsterInstance('mist_beast', floor + 10, 1.0, true)], summary: '迷雾森林遭遇英雄【雾兽】！' };
                } else if (rMf < 80) {
                    return rollUniversalDanger();
                } else if (rMf < 85) {
                    return { kind: 'mist_lost', summary: '专属危险【迷路】：接下来 3 次道路选择无法查看道路种类！' };
                } else if (rMf < 95) {
                    return { kind: 'otherworld_shop', isHighShop: true, summary: '迷雾森林高级商店（出售高阶药水、技能破限书与永久强化）' };
                } else {
                    return rollUniversalAdventure(floor, false);
                }
            }
            if (roadType === '魔界') {
                // 【魔界】100层后出现：首领60%(火元素)、英雄10%(元素生命·五行)、魔法传承5%、高级商店10%、危险5%、奇遇5%、魔力剥夺5%
                const rM = Math.random() * 100;
                if (rM < 60) {
                    return { kind: 'monster', monsters: [createMonsterInstance('fire_elemental_boss', floor + 5, 1.0, true)], summary: '魔界遭遇首领【火元素】（法师被动在魔界叠加×2）' };
                } else if (rM < 70) {
                    return { kind: 'monster', monsters: [createMonsterInstance('five_elements_hero', floor + 10, 1.0, true)], summary: '魔界遭遇英雄【元素生命（五行）】！' };
                } else if (rM < 75) {
                    return { kind: 'mage_inheritance', summary: '专属奇遇【魔法传承】：非法师职业解锁法师系技能，可从自选技能书学习魔法技能！' };
                } else if (rM < 85) {
                    return { kind: 'otherworld_shop', isHighShop: true, summary: '魔界高级商店（出售高阶药水、技能破限书与永久强化）' };
                } else if (rM < 90) {
                    return { kind: 'ruins_danger', summary: '魔界危险区域（突发魔力风暴或陷阱）' };
                } else if (rM < 95) {
                    return { kind: 'blessing', summary: '魔界奇遇（随机获得属性祝福或稀有技能书）' };
                } else {
                    return { kind: 'mana_deprivation', summary: '专属危险【魔力剥夺】：仅法师职业触发，法师被动加成 -90%！' };
                }
            }
            if (roadType === '废弃教堂') {
                const r = Math.random();
                if (forceMonster) {
                    if (r < 0.70) {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('vampire_boss', bossLv)], 'vampire_boss', bossLv);
                        return { kind: 'monster', summary: `遭遇教堂首领【吸血鬼 Lv.${bossLv}】`, monsters: list };
                    }
                    const list = adjustMonstersForDailyCap([createMonsterInstance('blood_clan_hero', bossLv + 2, 1.0, true)], 'blood_clan_hero', bossLv + 2);
                    return { kind: 'monster', summary: `遭遇教堂英雄【血族 Lv.${bossLv + 2}】！`, monsters: list };
                }
                if (r < 0.50) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('vampire_boss', bossLv)], 'vampire_boss', bossLv);
                    return { kind: 'monster', summary: `遭遇教堂首领【吸血鬼 Lv.${bossLv}】`, monsters: list };
                } else if (r < 0.70) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('blood_clan_hero', bossLv + 2, 1.0, true)], 'blood_clan_hero', bossLv + 2);
                    return { kind: 'monster', summary: `遭遇教堂英雄【血族 Lv.${bossLv + 2}】！`, monsters: list };
                } else if (r < 0.80) {
                    return { kind: 'otherworld_shop', summary: '发现教堂密室【高级商店】（破限书 / 永久强化）' };
                } else if (r < 0.90) {
                    return { kind: 'disguised_shop', summary: '发现教堂秘阁【高级商店】（破限书 / 永久强化）' };
                } else if (r < 0.95) {
                    return rollUniversalDanger();
                } else {
                    return rollUniversalAdventure(floor);
                }
            } else if (roadType === '时空乱流') {
                const r = Math.random();
                if (forceMonster) {
                    if (r < 0.90) {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('time_abandoned', bossLv)], 'time_abandoned', bossLv);
                        return { kind: 'monster', summary: `遭遇时空首领【时空遗弃者 Lv.${bossLv}】`, monsters: list };
                    }
                    const list = adjustMonstersForDailyCap([createMonsterInstance('time_walker', bossLv + 2, 1.0, true)], 'time_abandoned', bossLv);
                    return { kind: 'monster', summary: `遭遇时空英雄【时空行者 Lv.${bossLv + 2}】！`, monsters: list };
                }
                if (r < 0.25) {
                    return rollUniversalDanger();
                } else if (r < 0.84) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('time_abandoned', bossLv)], 'time_abandoned', bossLv);
                    return { kind: 'monster', summary: `遭遇时空首领【时空遗弃者 Lv.${bossLv}】`, monsters: list };
                } else if (r < 0.89) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('time_walker', bossLv + 2, 1.0, true)], 'time_abandoned', bossLv);
                    return { kind: 'monster', summary: `遭遇时空英雄【时空行者 Lv.${bossLv + 2}】！`, monsters: list };
                } else if (r < 0.99) {
                    return rollUniversalAdventure(floor);
                } else {
                    const targetRewindFl = Math.max(1, floor - 20);
                    return {
                        kind: 'time_turbulence_rewind',
                        targetFloor: targetRewindFl,
                        summary: `触发专属奇遇【时空乱流】：可选择回到第 ${targetRewindFl} 关（20关之前），未来 20 关无视等级获得全部经验！`
                    };
                }
            } else if (roadType === '末地') {
                const r = Math.random();
                if (forceMonster) {
                    if (r < 0.75) {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('end_wanderer', eliteLv)], 'end_wanderer', eliteLv);
                        return { kind: 'monster', summary: `遭遇末地精英【终末徘徊者 Lv.${eliteLv}】`, monsters: list };
                    } else if (r < 0.93) {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('end_soundwave', bossLv)], 'end_wanderer', eliteLv);
                        return { kind: 'monster', summary: `遭遇末地首领【末地声波 Lv.${bossLv}】`, monsters: list };
                    } else {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('end_demise', bossLv + 2, 1.0, true)], 'end_soundwave', bossLv);
                        return { kind: 'monster', summary: `遭遇末地英雄【末地终焉 Lv.${bossLv + 2}】！`, monsters: list };
                    }
                }
                if (r < 0.60) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('end_wanderer', eliteLv)], 'end_wanderer', eliteLv);
                    return { kind: 'monster', summary: `遭遇末地精英【终末徘徊者 Lv.${eliteLv}】`, monsters: list };
                } else if (r < 0.75) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('end_soundwave', bossLv)], 'end_wanderer', eliteLv);
                    return { kind: 'monster', summary: `遭遇末地首领【末地声波 Lv.${bossLv}】`, monsters: list };
                } else if (r < 0.85) {
                    return rollUniversalDanger();
                } else if (r < 0.95) {
                    const nextBossFloor = Math.min(run.maxFloor, Math.ceil((floor + 1) / 10) * 10);
                    return { kind: 'end_portal', targetFloor: nextBossFloor, summary: `遭遇末地专属危险【末地传送门】：直接传送到第 ${nextBossFloor} 关首领关卡！` };
                } else {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('end_demise', bossLv + 2, 1.0, true)], 'end_soundwave', bossLv);
                    return { kind: 'monster', summary: `遭遇末地英雄【末地终焉 Lv.${bossLv + 2}】！`, monsters: list };
                }
            } else if (roadType === '异界') {
                const r = Math.random();
                if (forceMonster) {
                    if (Math.random() < 0.85) {
                        const list = adjustMonstersForDailyCap([createMonsterInstance('esper_elite', eliteLv)], 'esper_elite', eliteLv);
                        return { kind: 'monster', summary: `遭遇异界精英【异能者 Lv.${eliteLv}】`, monsters: list };
                    }
                    const list = adjustMonstersForDailyCap([createMonsterInstance('law_manipulator', bossLv)], 'esper_elite', eliteLv);
                    return { kind: 'monster', summary: `遭遇异界首领【规律操控家 Lv.${bossLv}】`, monsters: list };
                }
                if (r < 0.30) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('esper_elite', eliteLv)], 'esper_elite', eliteLv);
                    return { kind: 'monster', summary: `遭遇异界精英【异能者 Lv.${eliteLv}】`, monsters: list };
                } else if (r < (0.30 + (getDestinyBiasFactor(p) >= 0.99 ? 0.19 : (getDestinyBiasFactor(p) > 0 ? 0.15 : 0.10)))) {
                    return rollUniversalAdventure(floor, true);
                } else if (r < 0.50) {
                    return rollUniversalDanger();
                } else if (r < 0.70) {
                    return { kind: 'shop', summary: '遇到【野外商店】（售卖/回收技能书、武器附魔、红蓝药）' };
                } else if (r < 0.80) {
                    return { kind: 'otherworld_shop', summary: '遇到【异界特化商店】（高级红蓝药、技能破限书、永久攻防速血蓝强化）' };
                } else if (r < 0.90) {
                    return { kind: 'chest', level: eliteLv, summary: `发现【异界宝箱 Lv.${eliteLv}】（铜币、经验与随机技能书）` };
                } else if (r < 0.95) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('law_manipulator', bossLv)], 'esper_elite', eliteLv);
                    return { kind: 'monster', summary: `遭遇异界首领【规律操控家 Lv.${bossLv}】`, monsters: list };
                } else {
                    return { kind: 'otherworld_lost', summary: '触发异界专属事件【迷失】：接下来 10 次道路选择全部变为【异界】！' };
                }
            } else if (roadType === '墓地') {
                if (p && p.escapedTombRaider && !(run && run._isPregenerating)) {
                    const chasedLv = p.escapedTombRaider.baseLevel + Math.max(1, floor - p.escapedTombRaider.escapedFloor);
                    p.escapedTombRaider = null;
                    const tr = createMonsterInstance('tomb_raider', chasedLv);
                    tr.noEscape = true;
                    return {
                        kind: 'monster',
                        summary: `遭遇记仇的精英【盗墓贼 Lv.${chasedLv}】（不会逃跑，击败掉大量铜币）`,
                        monsters: adjustMonstersForDailyCap([tr], 'wandering_soul', lvl)
                    };
                }
                const r = Math.random();
                if (forceMonster) {
                    if (Math.random() < 0.70) {
                        const list = [];
                        for (let i = 0; i < count; i++) list.push(createMonsterInstance('wandering_soul', lvl));
                        return { kind: 'monster', summary: `遭遇 ${list.length} 只墓地【游魂 Lv.${lvl}】`, monsters: list };
                    }
                    const list = adjustMonstersForDailyCap([createMonsterInstance('soul_manipulator', eliteLv)], 'wandering_soul', lvl);
                    return { kind: 'monster', summary: `遭遇墓地精英【灵魂操控者 Lv.${eliteLv}】`, monsters: list };
                }
                if (r < 0.50) {
                    const list = [];
                    for (let i = 0; i < count; i++) list.push(createMonsterInstance('wandering_soul', lvl));
                    return { kind: 'monster', summary: `遭遇 ${list.length} 只墓地【游魂 Lv.${lvl}】`, monsters: list };
                } else if (r < 0.70) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('soul_manipulator', eliteLv)], 'wandering_soul', lvl);
                    return { kind: 'monster', summary: `遭遇墓地精英【灵魂操控者 Lv.${eliteLv}】`, monsters: list };
                } else if (r < 0.80) {
                    return { kind: 'chest', level: eliteLv, summary: `发现【墓地宝箱 Lv.${eliteLv}】（铜币、经验与随机技能书）` };
                } else if (r < 0.85) {
                    return rollUniversalAdventure(floor);
                } else {
                    return {
                        kind: 'tomb_raider_event',
                        level: eliteLv,
                        summary: `墓地专属事件：遭遇【盗墓贼 Lv.${eliteLv}】（可选是否发起攻击，攻击必定先手）`
                    };
                }
            } else if (roadType === '沼泽') {
                const r = Math.random();
                if (forceMonster) {
                    if (Math.random() < 0.70) {
                        const list = [];
                        for (let i = 0; i < count; i++) list.push(createMonsterInstance('poison_frog', lvl));
                        return { kind: 'monster', summary: `遭遇 ${list.length} 只沼泽【毒蛙 Lv.${lvl}】`, monsters: list };
                    }
                    const list = adjustMonstersForDailyCap([createMonsterInstance('dart_frog_elite', eliteLv)], 'poison_frog', lvl);
                    return { kind: 'monster', summary: `遭遇沼泽精英【喷箭毒蛙 Lv.${eliteLv}】`, monsters: list };
                }
                if (r < 0.50) {
                    const list = [];
                    for (let i = 0; i < count; i++) list.push(createMonsterInstance('poison_frog', lvl));
                    return { kind: 'monster', summary: `遭遇 ${list.length} 只沼泽【毒蛙 Lv.${lvl}】`, monsters: list };
                } else if (r < 0.70) {
                    const list = adjustMonstersForDailyCap([createMonsterInstance('dart_frog_elite', eliteLv)], 'poison_frog', lvl);
                    return { kind: 'monster', summary: `遭遇沼泽精英【喷箭毒蛙 Lv.${eliteLv}】`, monsters: list };
                } else if (r < 0.90) {
                    return rollUniversalDanger();
                } else {
                    return { kind: 'chest', level: eliteLv, summary: `发现【沼泽宝箱 Lv.${eliteLv}】（铜币、经验与随机技能书）` };
                }
            } else if (roadType === '废墟') {
                const r = Math.random();
                if (forceMonster || r < 0.80) {
                    if (Math.random() < 0.30) {
                        const sumLv = Math.max(6, eliteLv);
                        const list = adjustMonstersForDailyCap([createMonsterInstance('skeleton_summoner', sumLv)], 'skeleton', Math.max(3, lvl));
                        return {
                            kind: 'monster',
                            summary: `遭遇废墟精英【骷髅召唤师 Lv.${sumLv}】`,
                            monsters: list
                        };
                    } else {
                        const skelLv = Math.max(3, lvl);
                        const list = adjustMonstersForDailyCap([
                            createMonsterInstance('skeleton', skelLv),
                            createMonsterInstance('skeleton', skelLv),
                            createMonsterInstance('skeleton', skelLv)
                        ], 'skeleton', skelLv);
                        return {
                            kind: 'monster',
                            summary: `遭遇 ${list.length} 只【骷髅 Lv.${skelLv}】`,
                            monsters: list
                        };
                    }
                } else if (r < 0.90) {
                    return rollUniversalAdventure(floor);
                } else {
                    return rollUniversalDanger();
                }
            } else if (roadType === '山洞') {
                if (forceMonster || Math.random() < 0.75) {
                    let list = [createMonsterInstance('disturbed_bear', eliteLv)];
                    if (Math.random() < 0.35) list.push(createMonsterInstance('bear_cub', lvl));
                    if (Math.random() < 0.35) list.push(createMonsterInstance
('bear_cub', lvl));
                    list = adjustMonstersForDailyCap(list, 'bear_cub', lvl);
                    const cubCnt = list.length - 1;
                    return {
                        kind: 'monster',
                        summary: `遭遇精英【被打扰的熊 Lv.${eliteLv}】${cubCnt > 0 ? ` + ${cubCnt} 只伴生怪` : ''}`,
                        monsters: list
                    };
                } else {
                    return {
                        kind: 'chest',
                        level: eliteLv,
                        summary: `发现【山洞宝箱 Lv.${eliteLv}】（等同同级精英怪：铜币、经验与随机技能书）`
                    };
                }
            } else if (roadType === '树林') {
                const r = Math.random();
                if (r < (forceMonster ? 0.80 : 0.50)) {
                    let list = [];
                    for (let i = 0; i < count; i++) list.push(createMonsterInstance('lone_wolf', lvl));
                    if (!hasDailyMod('one_on_one') && Math.random() < 0.10) list.push(createMonsterInstance('bei_advisor', lvl));
                    list = adjustMonstersForDailyCap(list, 'lone_wolf', lvl);
                    const hasBei = list.some(m => m.id === 'bei_advisor');
                    return { kind: 'monster', summary: `遭遇 ${list.length} 只树林狼群【Lv.${lvl}】${hasBei ? '（含军师狈）' : ''}`, monsters: list };
                } else if (forceMonster || r < 0.60) {
                    const eliteId = Math.random() < 0.5 ? 'wolf_king' : 'werewolf_elite';
                    let list = [createMonsterInstance(eliteId, eliteLv)];
                    if (floor > 5 && Math.random() < 0.35) list.push(createMonsterInstance('lone_wolf', lvl));
                    if (Math.random() < 0.10) list.push(createMonsterInstance('bei_advisor', lvl));
                    list = adjustMonstersForDailyCap(list, 'lone_wolf', lvl);
                    return { kind: 'monster', summary: `遭遇树林精英【${list[0].name} Lv.${eliteLv}】`, monsters: list };
                } else if (r < 0.90) {
                    return { kind: 'fruit_tree', summary: '遇到【果树】（吃掉回30%血蓝，或留着下次拿5点自由属性点）' };
                } else {
                    return { kind: 'chest', level: eliteLv, summary: `发现【树林宝箱 Lv.${eliteLv}】（等同同级精英怪：铜币、经验与随机技能书）` };
                }
            } else {
                if (p && p.escapedRobber && !(run && run._isPregenerating)) {
                    const chasedLv = p.escapedRobber.baseLevel + Math.max(1, floor - p.escapedRobber.escapedFloor);
                    p.escapedRobber = null;
                    const chasedRobber = createMonsterInstance('robber_elite', chasedLv);
                    chasedRobber.noEscape = true;
                    return {
                        kind: 'monster',
                        summary: `遭遇追击的精英【强盗 Lv.${chasedLv}】（逃跑后升级复仇，本战不会逃跑）`,
                        monsters: adjustMonstersForDailyCap([chasedRobber], 'bandit_normal', lvl)
                    };
                }

                const r = Math.random();
                if (forceMonster) {
                    if (Math.random() < 0.65) {
                        const list = [];
                        for (let i = 0; i < count; i++) list.push(createMonsterInstance('bandit_normal', lvl));
                        return { kind: 'monster', summary: `遭遇 ${list.length} 名【山贼 Lv.${lvl}】`, monsters: list };
                    }
                    return {
                        kind: 'monster',
                        summary: `遭遇小路精英【强盗 Lv.${eliteLv}】`,
                        monsters: adjustMonstersForDailyCap([createMonsterInstance('robber_elite', eliteLv)], 'bandit_normal', lvl)
                    };
                }
                if (r < 0.40) {
                    const list = [];
                    for (let i = 0; i < count; i++) list.push(createMonsterInstance('bandit_normal', lvl));
                    return { kind: 'monster', summary: `遭遇 ${list.length} 名【山贼 Lv.${lvl}】`, monsters: list };
                } else if (r < 0.60) {
                    return {
                        kind: 'monster',
                        summary: `遭遇小路精英【强盗 Lv.${eliteLv}】`,
                        monsters: adjustMonstersForDailyCap([createMonsterInstance('robber_elite', eliteLv)], 'bandit_normal', lvl)
                    };
                } else if (r < 0.80) {
                    return { kind: 'shop', summary: '遇到【野外商店】（售卖/回收技能书、武器附魔、红蓝药）' };
                } else if (r < 0.90) {
                    return rollUniversalAdventure(floor);
                } else {
                    return rollUniversalDanger();
                }
            }
        }

        function buildPlagueEncounter(floor) {
            const pLv = (floor || 1) + 10;
            const totalCount = Math.floor(Math.random() * 7) + 6; // 6 ~ 12 只
            const list = [createMonsterInstance('plague_calamity', pLv, 1.0, true)];
            // 每 6 个怪物必定有一个是首领（含瘟疫自身计入，第7~12只时再补1只瘟疫眷属）
            const kinCount = totalCount >= 7 ? 2 : 1;
            for (let i = 0; i < kinCount; i++) {
                list.push(createMonsterInstance('plague_kin', pLv, 1.0, true));
            }
            const subPool = ['crowd_elite', 'virus_puppet', 'virus'];
            while (list.length < totalCount) {
                const pick = subPool[Math.floor(Math.random() * subPool.length)];
                list.push(createMonsterInstance(pick, pLv, 1.0, true));
            }
            return list;
        }

        function buildFamineEncounter(floor) {
            const fLv = (floor || 1) + 15;
            return [createMonsterInstance('famine_disaster', fLv, 1.0, true)];
        }

        function buildBlindFollowEncounter(floor) {
            const bLv = (floor || 1) + 10;
            return [createMonsterInstance('blind_follow_calamity', bLv, 1.0, true)];
        }

        function buildTempImbalanceEncounter(floor) {
            const tLv = (floor || 1) + 15;
            return [createMonsterInstance('temp_imbalance_disaster', tLv, 1.0, true)];
        }

        function buildWarEncounter(floor) {
            const wLv = (floor || 1) + 10;
            return [createMonsterInstance('war_calamity', wLv, 1.0, true)];
        }

        function buildPlateTectonicsEncounter(floor) {
            const pLv = (floor || 1) + 15;
            return [createMonsterInstance('plate_tectonics_disaster', pLv, 1.0, true)];
        }

        function buildInfoCocoonEncounter(floor) {
            const cLv = (floor || 1) + 10;
            return [createMonsterInstance('info_cocoon_calamity', cLv, 1.0, true)];
        }

        function buildGravityChaosEncounter(floor) {
            const gLv = (floor || 1) + 15;
            return [createMonsterInstance('gravity_chaos_disaster', gLv, 1.0, true)];
        }

        function buildStageBossMonsters(bossId, bossLv, eliteLv) {
            const run = state.run;
            const floor = run ? run.floor : 10;
            const effDiff = getEffectiveDifficultyId(run);
            // 史诗～4 第 110 关专属终极 Boss
            if (run && run.mode === 'epic_4' && floor >= 110) {
                if (effDiff === 'transcend') return buildGravityChaosEncounter(floor);
                if (effDiff === 'inhuman') return buildInfoCocoonEncounter(floor);
                return [createMonsterInstance('mist_beast', floor + 10, 1.0, true)];
            }
            // 史诗～3 第 110 关专属终极 Boss
            if (run && run.mode === 'epic_3' && floor >= 110) {
                if (effDiff === 'transcend') return buildPlateTectonicsEncounter(floor);
                if (effDiff === 'inhuman') return buildWarEncounter(floor);
                return [createMonsterInstance('five_elements_hero', floor + 10, 1.0, true)];
            }
            if ((effDiff === 'inhuman' || (run && run.mode === 'endless')) && Math.random() < 0.001) {
                const rC = Math.random();
                return rC < 0.25 ? buildPlagueEncounter(floor) : (rC < 0.50 ? buildBlindFollowEncounter(floor) : (rC < 0.75 ? buildWarEncounter(floor) : buildInfoCocoonEncounter(floor)));
            }
            if (effDiff === 'transcend' && Math.random() < 0.0002) {
                const rD = Math.random();
                return rD < 0.25 ? buildFamineEncounter(floor) : (rD < 0.50 ? buildTempImbalanceEncounter(floor) : (rD < 0.75 ? buildPlateTectonicsEncounter(floor) : buildGravityChaosEncounter(floor)));
            }
            const boss = createMonsterInstance(bossId, bossLv);
            let list = [];
            if (bossId === 'ten_thousand_poison_toad') {
                list = [createMonsterInstance('dart_frog_elite', eliteLv), boss, createMonsterInstance('dart_frog_elite', eliteLv)];
            } else if (bossId === 'skeleton_king') {
                list = [createMonsterInstance('robber_elite', eliteLv), boss, createMonsterInstance('kings_guard', eliteLv)];
            } else if (bossId === 'returning_demon_bear') {
                // 避免首领护卫再带精英熊导致连续套娃，改为带 2 只幼熊护卫
                const cubLv = Math.max(1, eliteLv - 1);
                list = [createMonsterInstance('bear_cub', cubLv), boss, createMonsterInstance('bear_cub', cubLv)];
            } else if (bossId === 'mutant_wolf_king') {
                list = [createMonsterInstance('werewolf_elite', eliteLv), boss, createMonsterInstance('wolf_king', eliteLv)];
            } else if (bossId === 'law_manipulator') {
                list = [createMonsterInstance('esper_elite', eliteLv), boss, createMonsterInstance('esper_elite', eliteLv)];
            } else if (bossId === 'end_soundwave') {
                list = [createMonsterInstance('end_wanderer', eliteLv), boss, createMonsterInstance('end_wanderer', eliteLv)];
            } else {
                // 默认首领护卫（如新手末路/寨主）使用强盗与狼人，避免误触发妖熊入场套娃
                list = [createMonsterInstance('robber_elite', eliteLv), boss, createMonsterInstance('werewolf_elite', eliteLv)];
            }
            return adjustMonstersForDailyCap(list, 'robber_elite', eliteLv);
        }

        function selectRoad(roadIndex) {
            const run = state.run;
            const p = run.player;
            const road = run.roads[roadIndex];
            const floor = run.floor;
            if (run.mode === 'damage') {
                const dummies = floor === 4
                    ? [
                        Object.assign(createMonsterInstance('damage_dummy', 4), { name: '测试傀儡·甲（无限血）' }),
                        Object.assign(createMonsterInstance('damage_dummy', 4), { name: '测试傀儡·乙（无限血）' }),
                        Object.assign(createMonsterInstance('damage_dummy', 4), { name: '测试傀儡·丙（无限血）' })
                    ]
                    : [createMonsterInstance('damage_dummy', floor)];
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: floor === 4 ? '伤害挑战 · 第 4 关（3只无限血傀儡）' : `伤害挑战 · 第 ${floor} / 4 关`,
                    monsters: dummies,
                    desc: floor === 4 ? '同场 3 只无限血测试傀儡！限时行动 10 回合，无伤害上限，尽情倾泻输出！' : '限时傀儡行动 10 回合！尽可能打出最高伤害！'
                };
                run.phase = 'battle';
                initCombatState(dummies, false, true);
                renderRunView();
                return;
            }
            if (run.mode === 'survival') {
                const dummy = createMonsterInstance('survival_dummy', floor);
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: floor === 4 ? '生存挑战 · 第 4 关（无限生存）' : `生存挑战 · 第 ${floor} / 4 关`,
                    monsters: [dummy],
                    desc: `以 10 速度为一回合，撑过傀儡 100 回合猛攻即可过关！`
                };
                run.phase = 'battle';
                initCombatState([dummy], false, true);
                renderRunView();
                return;
            }
            const isTutorial = run.mode === 'tutorial';
            const effMode = run.effectiveStageMode || run.mode;
            const isS2 = effMode === 'story_2';
            const isS3 = effMode === 'story_3';
            const isS4 = effMode === 'story_4';
            const isEpic1 = effMode === 'epic_1';
            const isEpic2 = effMode === 'epic_2';
            const isEpic3 = effMode === 'epic_3';
            const isEpic4 = effMode === 'epic_4';
            const isEpic = isEpic1 || isEpic2 || isEpic3 || isEpic4;
            const isS5 = effMode === 'story_5' || effMode === 'daily' || effMode === 'endless' || isEpic;
            
            if (isTutorial && (floor === 1 || floor === 2 || floor === 3) && !road.guide) {
                showToast('新手引导提示：请点击高亮闪烁的引导道路体验教学流程！');
                return;
            }

            if (run.forcedMonsterChoicesLeft && run.forcedMonsterChoicesLeft > 0) {
                run.forcedMonsterChoicesLeft -= 1;
            }
            if (run.forcedOtherworldChoicesLeft && run.forcedOtherworldChoicesLeft > 0) {
                run.forcedOtherworldChoicesLeft -= 1;
            }
            if (run.mistLostChoicesLeft && run.mistLostChoicesLeft > 0) {
                run.mistLostChoicesLeft -= 1;
            }

            run.previousStageSnapshot = { floor: run.floor };

            if (road.type === '盗神宿命追击' && p.escapedThiefGod) {
                const tgInfo = p.escapedThiefGod;
                p.escapedThiefGod = null;
                const tg = createMonsterInstance('thief_god', tgInfo.level, 1.0, true);
                tg.noEscape = true;
                tg.stolenCoins = tgInfo.stolenCoins || 0;
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: `第 ${floor} 关 · 宿命重逢【盗神 Lv.${tg.level}】`,
                    monsters: [tg],
                    desc: `10 关之期已到！携带着 ${tg.stolenCoins} 铜币的【盗神 Lv.${tg.level}（英雄）】再次出现，本战他绝不会逃跑！`
                };
                run.phase = 'battle';
                initCombatState([tg], false);
                renderRunView();
                return;
            }

            if (isTutorial && floor === 1) {
                run.phase = 'event_view';
                run.currentEvent = {
                    type: 'tutorial_stage_1',
                    title: '第 1 关 · 小路福利奇遇',
                    desc: '你在【小路】触发了新手福利奇遇！获得持续 10 关的【奇遇祝福 Buff】：每次战斗结束后回复 30% 血量，关卡奖励提升 +30%。'
                };
            } else if (isTutorial && floor === 2) {
                const wolf = createMonsterInstance('lone_wolf', 1);
                run.currentEvent = {
                    type: 'tutorial_stage_2',
                    title: '第 2 关 · 树林战斗与回溯教学',
                    monsters: [wolf],
                    desc: '前 3 回合固定教学：第 1 回合狼【迷茫】引导攻击 → 第 2 回合狼【攻击】引导基础防御 → 第 3 回合自由发挥。'
                };
                run.phase = 'battle';
                initCombatState([wolf], true);
            } else if (isTutorial && floor === 3) {
                const robber = createMonsterInstance('robber_elite', 1, 0.7);
                run.currentEvent = {
                    type: 'tutorial_stage_3',
                    title: '第 3 关 · 精英与谨慎选路教学',
                    monsters: [robber],
                    desc: '虽然和第 1 关一样选择了【小路】，但本次遭遇了属性调低 30% 的【强盗 Lv.1（精英）】！'
                };
                run.phase = 'battle';
                initCombatState([robber], false);
            } else if (floor % 10 === 5) {
                const range = isTutorial ? { min: 1, max: 2 } : getStoryFloorLevelRange(floor, run.mode);
                const eliteLv = isTutorial ? (state.selectedDifficultyId === 'easy' ? 1 : 3) : (range.max + 1);
                let elitePool = ['robber_elite', 'disturbed_bear', 'wolf_king', 'werewolf_elite'];
                if (floor >= 15) {
                    elitePool = ['robber_elite', 'disturbed_bear', 'wolf_king', 'werewolf_elite', 'skeleton_summoner', 'dart_frog_elite'];
                }
                if (floor >= 25 && (isS3 || isS4 || isS5)) {
                    elitePool.push('soul_manipulator');
                }
                if (floor >= 35 && (isS3 || isS4 || isS5)) {
                    elitePool.push('esper_elite');
                }
                if (floor >= 45 && (isS4 || isS5)) {
                    elitePool.push('end_wanderer');
                }
                if (!run.fixedEncounters) run.fixedEncounters = {};
                const _feKey = `f_${floor}_elite`;
                const pickId = isTutorial ? 'robber_elite' : (run.fixedEncounters[_feKey] || (run.fixedEncounters[_feKey] = elitePool[Math.floor(Math.random() * elitePool.length)]));
                let monsters = [createMonsterInstance(pickId, eliteLv)];
                if (pickId === 'disturbed_bear') {
                    if (Math.random() < 0.35) monsters.push(createMonsterInstance('bear_cub', range.max));
                    if (Math.random() < 0.35) monsters.push(createMonsterInstance('bear_cub', range.max));
                } else if (!isTutorial && Math.random() < 0.5) {
                    monsters.push(createMonsterInstance(floor >= 11 ? 'skeleton' : 'lone_wolf', range.max));
                }
                monsters = adjustMonstersForDailyCap(monsters, pickId, eliteLv);
                run.currentEvent = {
                    type: 'monster_encounter',
                    title: `第 ${floor} 关 · 固定精英关`,
                    monsters,
                    desc: `每 5 关必定遇到精英！当前迎战 Lv.${eliteLv} 精英队伍。`
                };
                run.phase = 'battle';
                initCombatState(monsters, false);
            } else if (floor === 10) {
                if (isTutorial) {
                    const tutBossLv = state.selectedDifficultyId === 'easy' ? 1 : 5;
                    const boss = createMonsterInstance('rookie_doom', tutBossLv);
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 10 关 · 首领决战关',
                        monsters: [boss],
                        desc: `每 10 关必定遇到首领！当前迎战【新手末路 Lv.${tutBossLv}（首领）】。`
                    };
                    run.phase = 'battle';
                    initCombatState([boss], false);
                } else {
                    const range = getStoryFloorLevelRange(10, run.mode);
                    const eliteLv = range.max + 1;
                    const bossLv = range.max + 2;
                    const stageBossPool = (isS3 || isS4 || isS5)
                        ? ['rookie_doom', 'skeleton_king', 'returning_demon_bear', 'mutant_wolf_king', 'bandit_chief']
                        : (isS2 ? ['rookie_doom', 'skeleton_king'] : ['rookie_doom']);
                    const _fbKey = `f_${floor}_boss`; if (!run.fixedEncounters) run.fixedEncounters = {}; const bossId = run.fixedEncounters[_fbKey] || (run.fixedEncounters[_fbKey] = stageBossPool[Math.floor(Math.random() * stageBossPool.length)]);
                    const monsters = buildStageBossMonsters(bossId, bossLv, eliteLv);
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 10 关 · 首领关（通关后进入【村庄】）',
                        monsters,
                        desc: `迎战首领与精英护卫！击败他们即可前往【村庄】休整。`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                }
            } else if (floor === 20) {
                if (isS2 || isS3 || isS4 || isS5) {
                    const range = getStoryFloorLevelRange(20, run.mode);
                    const eliteLv = range.max + 1;
                    const bossLv = range.max + 2;
                    const stageBossPool = (isS3 || isS4 || isS5)
                        ? ['rookie_doom', 'skeleton_king', 'returning_demon_bear', 'mutant_wolf_king', 'bandit_chief', 'ten_thousand_poison_toad']
                        : ['rookie_doom', 'skeleton_king'];
                    const _fbKey = `f_${floor}_boss`; if (!run.fixedEncounters) run.fixedEncounters = {}; const bossId = run.fixedEncounters[_fbKey] || (run.fixedEncounters[_fbKey] = stageBossPool[Math.floor(Math.random() * stageBossPool.length)]);
                    const monsters = buildStageBossMonsters(bossId, bossLv, eliteLv);
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 20 关 · 阶段首领战',
                        monsters,
                        desc: `迎战随机首领与精英护卫！`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                } else {
                    const guard = createMonsterInstance('kings_guard', 11);
                    const king = createMonsterInstance('skeleton_king', 12);
                    const monsters = [guard, king];
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 20 关 · 终极首领决战',
                        monsters,
                        desc: '终极决战！迎战【骷髅王 Lv.12（首领）】与【王之护卫 Lv.11（精英）】！'
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                }
            } else if (floor === 30 && (isS2 || isS3 || isS4 || isS5)) {
                const range = getStoryFloorLevelRange(30, run.mode);
                const eliteLv = range.max + 1;
                const bossLv = range.max + 2;
                if (isS2) {
                    const boss = createMonsterInstance('skeleton_archmage', bossLv);
                    const guard1 = createMonsterInstance('skeleton_summoner', eliteLv);
                    const guard2 = createMonsterInstance('dart_frog_elite', eliteLv);
                    const monsters = [guard1, boss, guard2];
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 30 关 · 剧情～2 终极首领决战',
                        monsters,
                        desc: `终极决战！迎战【骷髅魔导师 Lv.${bossLv}（首领）】与 2 名精英护卫！`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                } else {
                    const stageBossPool = ['skeleton_archmage', 'returning_demon_bear', 'mutant_wolf_king', 'bandit_chief', 'ten_thousand_poison_toad', 'skeleton_king'];
                    const _fbKey = `f_${floor}_boss`; if (!run.fixedEncounters) run.fixedEncounters = {}; const bossId = run.fixedEncounters[_fbKey] || (run.fixedEncounters[_fbKey] = stageBossPool[Math.floor(Math.random() * stageBossPool.length)]);
                    const monsters = buildStageBossMonsters(bossId, bossLv, eliteLv);
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: '第 30 关 · 阶段首领战',
                        monsters,
                        desc: `迎战第 30 关随机首领与精英护卫！`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                }
            } else if (floor === 40 && (isS3 || isS4 || isS5)) {
                const range = getStoryFloorLevelRange(40, run.mode);
                const eliteLv = range.max + 1;
                const bossLv = range.max + 2;
                const boss = createMonsterInstance('soul_fallen', bossLv);
                const guard1 = createMonsterInstance('soul_manipulator', eliteLv);
                const guard2 = createMonsterInstance('dart_frog_elite', eliteLv);
                const monsters = adjustMonstersForDailyCap([guard1, boss, guard2], 'soul_manipulator', eliteLv);
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: (isS4 || isS5) ? '第 40 关 · 阶段首领战' : '第 40 关 · 剧情～3 终极首领决战',
                    monsters,
                    desc: `迎战【灵魂沦陷者 Lv.${bossLv}（首领）】！`
                };
                run.phase = 'battle';
                initCombatState(monsters, false);
            } else if (floor === 50 && (isS4 || isS5)) {
                const range = getStoryFloorLevelRange(50, 'story_4');
                const eliteLv = range.max + 1;
                const bossLv = range.max + 2;
                const boss = createMonsterInstance('world_consciousness', bossLv, 1.0, true);
                const guard1 = createMonsterInstance('law_manipulator', eliteLv, 1.0, true);
                const guard2 = createMonsterInstance('law_manipulator', eliteLv, 1.0, true);
                const monsters = adjustMonstersForDailyCap([guard1, boss, guard2], 'esper_elite', eliteLv);
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: isS5 ? '第 50 关 · 阶段英雄战【世界意识】' : '第 50 关 · 剧情～4 终极英雄决战【世界意识】',
                    monsters,
                    desc: `迎战英雄首领【世界意识 Lv.${bossLv}】与护卫【规律操控家 Lv.${eliteLv}】（需在 20 回合内击败世界意识）！`
                };
                run.phase = 'battle';
                initCombatState(monsters, false);
            } else if (floor === 60 && isS5) {
                const range = getStoryFloorLevelRange(60, 'story_5');
                const eliteLv = range.max + 1;
                const bossLv = range.max + 2;
                const boss = createMonsterInstance('end_demise', bossLv, 1.0, true);
                const guard1 = createMonsterInstance('end_soundwave', eliteLv, 1.0, true);
                const guard2 = createMonsterInstance('end_soundwave', eliteLv, 1.0, true);
                const monsters = adjustMonstersForDailyCap([guard1, boss, guard2], 'end_wanderer', eliteLv);
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: '第 60 关 · 终焉决战【末地终焉】',
                    monsters,
                    desc: `终极决战！迎战第 60 关固定英雄【末地终焉 Lv.${bossLv}】与 2 名首领护卫【末地声波 Lv.${eliteLv}】！`
                };
                run.phase = 'battle';
                initCombatState(monsters, false);
            } else if (floor === 110 && isEpic) {
                const range = getStoryFloorLevelRange(110, effMode);
                const bossLv = range.max + 2;
                const epDiff = getEffectiveDifficultyId(run);
                let monsters;
                if (isEpic4) {
                    if (epDiff === 'transcend') {
                        monsters = buildGravityChaosEncounter(110);
                    } else if (epDiff === 'inhuman') {
                        monsters = buildInfoCocoonEncounter(110);
                    } else {
                        monsters = [createMonsterInstance('mist_beast', 120, 1.0, true)];
                    }
                } else if (isEpic3) {
                    if (epDiff === 'transcend') {
                        monsters = buildPlateTectonicsEncounter(110);
                    } else if (epDiff === 'inhuman') {
                        monsters = buildWarEncounter(110);
                    } else {
                        monsters = [createMonsterInstance('five_elements_hero', 120, 1.0, true)];
                    }
                } else if (isEpic2) {
                    if (epDiff === 'transcend') {
                        monsters = buildTempImbalanceEncounter(110);
                    } else if (epDiff === 'inhuman') {
                        monsters = buildBlindFollowEncounter(110);
                    } else {
                        monsters = [createMonsterInstance('blood_clan_hero', bossLv + 2, 1.0, true)];
                    }
                } else {
                    if (epDiff === 'transcend') {
                        monsters = buildFamineEncounter(110);
                    } else if (epDiff === 'inhuman') {
                        monsters = buildPlagueEncounter(110);
                    } else {
                        monsters = [createMonsterInstance('time_walker', bossLv + 2, 1.0, true)];
                    }
                }
                run.currentEvent = {
                    type: 'boss_encounter',
                    title: `第 110 关 · 史诗终极决战【${monsters[0].name}】`,
                    monsters,
                    desc: `史诗终章决战！迎战【${monsters[0].name} Lv.${monsters[0].level}】！`
                };
                run.phase = 'battle';
                initCombatState(monsters, false);
            } else if (floor > 60 && floor % 10 === 0 && (effMode === 'endless' || isEpic)) {
                const range = getStoryFloorLevelRange(floor, 'endless');
                const eliteLv = range.max + 1;
                const bossLv = range.max + 2;
                const isHeroFloor = floor % 50 === 0;
                if (isHeroFloor) {
                    const heroPool = floor % 100 === 0
                        ? ['future_challenge']
                        : ['world_consciousness', 'end_demise', 'visiting_demon_king', 'wolf_god', 'thief_god', 'bone_emperor', 'fallen_soul', 'ten_thousand_curses'];
                    const _fhKey = `f_${floor}_hero`; if (!run.fixedEncounters) run.fixedEncounters = {}; const pickHero = run.fixedEncounters[_fhKey] || (run.fixedEncounters[_fhKey] = heroPool[Math.floor(Math.random() * heroPool.length)]);
                    const boss = createMonsterInstance(pickHero, bossLv, 1.0, true);
                    const g1 = createMonsterInstance('end_soundwave', eliteLv, 1.0, true);
                    const g2 = createMonsterInstance('law_manipulator', eliteLv, 1.0, true);
                    const monsters = [g1, boss, g2];
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: `第 ${floor} 关 · 圣地守护英雄战【${boss.name}】`,
                        monsters,
                        desc: `迎战无尽英雄【${boss.name} Lv.${bossLv}】！击败后即可进入【圣地】休整与高级职业转职！`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                } else {
                    const stageBossPool = ['end_soundwave', 'law_manipulator', 'soul_fallen', 'skeleton_archmage', 'returning_demon_bear', 'mutant_wolf_king', 'bandit_chief', 'ten_thousand_poison_toad', 'skeleton_king'];
                    const _fbKey = `f_${floor}_boss`; if (!run.fixedEncounters) run.fixedEncounters = {}; const bossId = run.fixedEncounters[_fbKey] || (run.fixedEncounters[_fbKey] = stageBossPool[Math.floor(Math.random() * stageBossPool.length)]);
                    const monsters = buildStageBossMonsters(bossId, bossLv, eliteLv);
                    run.currentEvent = {
                        type: 'boss_encounter',
                        title: `第 ${floor} 关 · 无尽阶段首领战`,
                        monsters,
                        desc: `迎战第 ${floor} 关无尽首领与精英护卫！`
                    };
                    run.phase = 'battle';
                    initCombatState(monsters, false);
                }
            } else {
                const out = road.rolledOutcome || rollRoadOutcome(road.type, floor);
                if (out.kind === 'monster') {
                    run.currentEvent = {
                        type: 'monster_encounter',
                        title: `第 ${floor} 关 · 【${road.type}】遭遇怪物`,
                        monsters: out.monsters,
                        desc: out.summary
                    };
                    run.phase = 'battle';
                    initCombatState(out.monsters, false);
                } else {
                    run.phase = 'event_view';
                    run.currentEvent = {
                        type: out.kind,
                        level: out.level || 1,
                        targetFloor: out.targetFloor || null,
                        title: `第 ${floor} 关 · 【${road.type}】事件`,
                        desc: out.summary
                    };
                }
            }
            if (road && run.currentEvent) recordRoadBestiaryFromEvent(road.type, run.currentEvent);
            if (run.battle && run.battle.monsters.some(m => m.tier === '英雄')) {
                run.encounteredHero = true;
            }
            if (run.battle && run.battle.monsters.some(m => m.tier === '人祸')) {
                run.encounteredCalamity = true;
            }
            if (run.battle && run.battle.monsters.some(m => m.tier === '天灾')) {
                run.encounteredDisaster = true;
            }

            renderRunView();
        }

        function getBlessingBonusMultiplier(p) {
            let bonus = 0;
            p.blessings.forEach(b => { bonus += b.rewardPct; });
            return 1 + bonus / 100;
        }

        function applyPostBattleHeal(p) {
            const derived = computePlayerDerived(p);
            let healPct = 10;
            if (hasDailyMod('abundant_blood')) healPct += 10;
            p.blessings.forEach(b => { healPct += b.healPct; });
            const healVal = Math.round(derived.maxHp * (healPct / 100));
            p.hp = Math.min(derived.maxHp, p.hp + healVal);
            if (p.classId === 'freelancer') addClassProficiency('freelancer', 1);
        }

        const ELITE_SKILL_BOOK_MAP = {
            robber_elite: 'purify_soundwave',
            disturbed_bear: 'thorns',
            wolf_king: 'wolf_king_call_mutant',
            werewolf_elite: 'battle_sense',
            skeleton_summoner: 'chain_link',
            dart_frog_elite: 'poison_arrow',
            soul_manipulator: 'ghost_miasma',
            tomb_raider: 'swift_motion',
            kings_guard: 'great_sword_passive',
            esper_elite: 'absolute_first',
            end_wanderer: 'law_passive'
        };

        const BOSS_EXTRA_SKILL_MAP = {
            rookie_doom: 'heavy_strike',
            returning_demon_bear: 'guardian_passive',
            skeleton_king: 'strength_boost',
            skeleton_archmage: 'mana_erosion',
            ten_thousand_poison_toad: 'ten_thousand_poisons',
            soul_fallen: 'condense',
            law_manipulator: 'five_elements',
            end_soundwave: 'holy_heal',
            mutant_wolf_king: 'assassinate',
            bandit_chief: 'great_sword_passive',
            end_demise: 'mind_sync',
            thief_god: 'assassinate',
            bone_emperor: 'domain_passive',
            world_consciousness: 'domain_passive',
            visiting_demon_king: 'heavy_strike',
            wolf_god: 'wolf_king_call_mutant',
            future_challenge: 'domain_passive',
            fallen_soul: 'condense',
            ten_thousand_curses: 'ten_thousand_poisons'
        };

        function parseEliteBookKey(bookKey) {
            if (!bookKey) return { skId: '', tier: 2 };
            const parts = String(bookKey).split('__t');
            return { skId: parts[0], tier: parts[1] ? (parseInt(parts[1], 10) || 2) : 2 };
        }

        function grantRewardUnits(p, unit, times) {
            if (!unit || times <= 0) return;

            if (unit.blessings) {
                for (let i = 0; i < times; i++) p.blessings.push({ ...unit.blessings });
            }
            if (unit.coins) p.coins += unit.coins * times;
            if (unit.coinLossPct) {
                const loss = Math.round(p.coins * (unit.coinLossPct / 100));
                p.coins = Math.max(0, p.coins - loss);
                unit._lastCoinLost = loss;
            }
            if (unit.tutorialSkillBook) p.bag.tutorialSkillBook += unit.tutorialSkillBook * times;
            if (unit.randomSkillBook) p.bag.randomSkillBook += unit.randomSkillBook * times;
            if (unit.selectSkillBook1) p.bag.selectSkillBook1 = (p.bag.selectSkillBook1 || 0) + unit.selectSkillBook1 * times;
            if (unit.selectSkillBook2) p.bag.selectSkillBook2 = (p.bag.selectSkillBook2 || 0) + unit.selectSkillBook2 * times;
            if (unit.selectSkillBook3) p.bag.selectSkillBook3 = (p.bag.selectSkillBook3 || 0) + unit.selectSkillBook3 * times;
            if (unit.selectSkillBook) p.bag.selectSkillBook1 = (p.bag.selectSkillBook1 || 0) + unit.selectSkillBook * times;
            if (unit.eliteBooks) {
                if (!p.bag.eliteBooks) p.bag.eliteBooks = {};
                Object.entries(unit.eliteBooks).forEach(([bKey, cnt]) => {
                    p.bag.eliteBooks[bKey] = (p.bag.eliteBooks[bKey] || 0) + cnt * times;
                });
            }
            if (unit.bonusAtk) {
                const atkAdd = unit.bonusAtk * times;
                p.bonusAtk += atkAdd;
                if (unit.weaponName) p.weapons.push(`${unit.weaponName}(攻+${atkAdd})`);
            }
            if (unit.bonusDef) {
                const defAdd = unit.bonusDef * times;
                p.bonusDef = (p.bonusDef || 0) + defAdd;
                p.weapons.push(`前辈祝福(防+${defAdd})`);
            }
            if (unit.bonusSpd) {
                const spdAdd = unit.bonusSpd * times;
                p.bonusSpd = (p.bonusSpd || 0) + spdAdd;
                p.weapons.push(`前辈祝福(速+${spdAdd})`);
            }
            if (unit.ignoreSkillClassLimit) {
                p.ignoreSkillClassLimit = true;
            }
            if (unit.freePoints) {
                p.freePoints += unit.freePoints * times;
                p.extraFreePointsEarned = (p.extraFreePointsEarned || 0) + unit.freePoints * times;
            }
            if (unit.expMultBonus) p.expMultBonus = (p.expMultBonus || 0) + unit.expMultBonus * times;
            if (unit.spdPctBonus) p.spdPctBonus = (p.spdPctBonus || 0) + unit.spdPctBonus * times;
            if (unit.exp) gainExp(p, unit.exp * times);

            const derived = computePlayerDerived(p);
            if (unit.hpPct) p.hp = Math.min(derived.maxHp, p.hp + Math.round(derived.maxHp * (unit.hpPct / 100) * times));
            if (unit.hpLossPct) p.hp = Math.max(1, p.hp - Math.round(derived.maxHp * (unit.hpLossPct / 100)));
            if (unit.mpPct) p.mp = Math.min(derived.maxMp, p.mp + Math.round(derived.maxMp * (unit.mpPct / 100) * times));
        }

        function buildSettleSummaryText(ev, mult) {
            const u = ev.baseRewardUnit;
            if (!u) return ev.settleSummary || '本关已结算。';

            if (ev.type === 'tutorial_stage_1') {
                return `已获得【奇遇祝福 Buff】×${mult}（战后回血 +${30 * mult}%，关卡奖励 +${30 * mult}%）！`;
            } else if (ev.type === 'tutorial_stage_2') {
                return `战斗胜利！获得 经验 +${u.exp * mult}、铜币 +${u.coins * mult}、【新手二选一技能书（反伤/五行）】×${u.tutorialSkillBook * mult}。`;
            } else if (ev.type === 'tutorial_stage_3') {
                return `成功击败精英强盗！教程福利已回满 100% 生命值，获得 经验 +${u.exp * mult}、铜币 +${u.coins * mult}、【短刀 Lv.1】（永久攻击力 +${u.bonusAtk * mult}）、【一级自选技能书】×${1 * mult}！`;
            } else if (ev.type === 'monster_encounter' || ev.type === 'boss_encounter') {
                const parts = [];
                if (u.randomSkillBook > 0) parts.push(`【随机技能书(1级)】×${u.randomSkillBook * mult}`);
                if (u.selectSkillBook1 > 0) parts.push(`【一级自选书】×${u.selectSkillBook1 * mult}`);
                if (u.selectSkillBook2 > 0) parts.push(`【二级自选书】×${u.selectSkillBook2 * mult}`);
                if (u.selectSkillBook3 > 0) parts.push(`【三级自选书】×${u.selectSkillBook3 * mult}`);
                if (u.eliteBooks) {
                    Object.entries(u.eliteBooks).forEach(([bKey, cnt]) => {
                        const { skId, tier } = parseEliteBookKey(bKey);
                        const skName = ALL_SKILLS[skId]?.name || skId;
                        parts.push(`【${skName}(${tier}级书)】×${cnt * mult}`);
                    });
                }
                const bookText = parts.length > 0 ? `、掉落 ${parts.join('、')}` : '';
                return `战斗胜利！已解锁对应怪物图鉴，共获得 经验 +${u.exp * mult}、铜币 +${u.coins * mult}${bookText}（当前倍率 ×${mult}）。`;
            } else if (ev.type === 'chest') {
                return `开启宝箱！获得等同精英怪奖励：经验 +${u.exp * mult}、铜币 +${u.coins * mult}、【随机技能书(1级)】×${u.randomSkillBook * mult}（当前倍率 ×${mult}）。`;
            } else if (ev.type === 'robbery_danger') {
                return `遭遇通用危险【打劫】！被劫走了 30% 铜币（-${u._lastCoinLost || 0} 铜币）！`;
            } else if (ev.type === 'swamp_danger') {
                return `遭遇通用危险【毒瘴迷失】！接下来 3 次道路选择必定遇到怪物！`;
            } else if (ev.type === 'otherworld_lost') {
                return `遭遇异界专属事件【迷失】！空间坐标错乱，接下来 10 次道路选择全部变为【异界】！`;
            } else if (ev.type === 'time_turbulence_rewind') {
                return `🌀 触发专属奇遇【时空乱流】！即将退回第 ${ev.targetFloor || 1} 关，且接下来 20 关可无视等级限制获得全部经验！`;
            } else if (ev.type === 'end_portal') {
                return `🌌 触发末地专属危险【末地传送门】！空间发生剧烈折叠，点击下方按钮将直接传送至第 ${ev.targetFloor || (Math.ceil((state.run.floor + 1) / 10) * 10)} 关首领决战！`;
            } else if (ev.type === 'strange_esper_blessing') {
                return `获得异界奇遇【奇怪的异能】！得到异能者的祝福，本局可无视职业条件学习任何公共技能（不含职业自带专属技与坦克独占【守护】）！`;
            } else if (ev.type === 'fruit_tree') {
                if (u.freePoints) return `再次遇到果树！收获此前留存的果实，直接获得 ${u.freePoints * mult} 点自由属性点！`;
                if (u.hpPct) return `吃掉了果树上的果实，立即回复了 ${u.hpPct * mult}% 生命与精力！`;
                return `你选择将果树留着，下次再遇到果树时将直接获得 5 点自由属性点！`;
            } else if (ev.type === 'rest') {
                if (u.hpPct) return `休息完毕，回复了 ${u.hpPct * mult}% 生命值！`;
                return `休息完毕，回复了 ${u.mpPct * mult}% 精力！`;
            } else if (ev.type === 'senior_blessing') {
                if (u.bonusAtk) return `获得【前辈祝福】：永久攻击力 +${u.bonusAtk * mult}！`;
                if (u.bonusDef) return `获得【前辈祝福】：永久防御力 +${u.bonusDef * mult}！`;
                return `获得【前辈祝福】：永久速度 +${u.bonusSpd * mult}！`;
            } else if (ev.type === 'tomb_raider_event') {
                return `你选择不向盗墓贼发起攻击，平稳通过了本片墓地（无额外奖励）。`;
            } else if (ev.type === 'disguised_shop_escape') {
                return `你回头再去寻找刚刚的商店，却发现那里空无一物——原来刚刚的商店全是幻觉！那三个怪物早已不见踪影，消费的 ${ev.spentCoins || 0} 铜币与购买的物品全都消失了。`;
            } else if (ev.type === 'blessing') {
                return `获得【奇遇祝福】×${mult}！`;
            } else if (ev.type === 'ruins_ascendant') {
                return `获得通用奇遇【飞升者的馈赠】：经验获取 +${200 * mult}%！`;
            } else if (ev.type === 'mage_inheritance') {
                return ev._magicInheritText || '🔮 获得魔界专属奇遇【魔法传承】：解锁法师系技能权限，可通过自选技能书学习法师系魔法技能！';
            } else if (ev.type === 'mana_deprivation') {
                return ev._manaDepriveText || '🌑 遭遇魔界专属危险【魔力剥夺】！';
            } else if (ev.type === 'mist_lost') {
                return '🌫️ 遭遇迷雾森林专属危险【迷路】：接下来 3 次道路选择无法查看道路种类！';
            } else if (ev.type === 'ruins_sword_immortal') {
                return `获得通用奇遇【剑仙遗留】：领悟风之意境，速度 +${50 * mult}%！`;
            } else if (ev.type === 'ruins_danger') {
                return `遭遇通用危险【坍塌陷阱】，扣除了 20% 生命值！`;
            }
            return '已离开商店，准备前往下一关。';
        }

        function settleCurrentStageEvent(extraChoice) {
            const run = state.run;
            const p = run.player;
            const ev = run.currentEvent;
            const mult = run.currentStageMultiplier;
            const blessingMult = getBlessingBonusMultiplier(p);

            let unit = null;

            if (ev.type === 'tutorial_stage_1') {
                unit = { blessings: { name: '新手奇遇祝福', healPct: 30, rewardPct: 30, turnsLeft: 10 } };
            } else if (ev.type === 'tutorial_stage_2') {
                unit = { exp: 13, coins: 13, tutorialSkillBook: 1 };
                state.bestiaryStatus['lone_wolf'] = 'killed';
            } else if (ev.type === 'tutorial_stage_3') {
                unit = { exp: 37, coins: 26, bonusAtk: 5, weaponName: '短刀 Lv.1', selectSkillBook1: 1 };
                state.bestiaryStatus['robber_elite'] = 'killed';
            } else if (ev.type === 'monster_encounter' || ev.type === 'boss_encounter') {
                let totalExp = 0;
                let totalCoins = 0;
                let randBooks = 0;
                let selBook1 = 0;
                let selBook2 = 0;
                let selBook3 = 0;
                const eliteBooksDropped = {};

                const monstersList = run.battle ? run.battle.monsters : ev.monsters;
                monstersList.forEach(m => {
                    if (m.escaped || m.id === 'bronze_soldier') return;
                    if (m.tier === '英雄' || m.tier === '人祸' || m.tier === '天灾') {
                        const lvUps = m.tier === '天灾' ? 10 : (m.tier === '人祸' ? 5 : 2);
                        for (let i = 0; i < lvUps; i++) {
                            const needed = Math.ceil(p.maxExp / (1 + (p.expMultBonus || 0) / 100));
                            gainExp(p, needed);
                        }
                        if (m.tier === '天灾') {
                            totalCoins += Math.min(100000, 10000 * m.level);
                        } else if (m.tier === '人祸') {
                            totalCoins += Math.min(30000, 5000 * m.level);
                        } else {
                            totalCoins += Math.min(5000, 1000 * m.level);
                        }
                    } else {
                        const rw = calcMonsterReward(p.level, m.level, m.tier);
                        totalExp += rw.exp;
                        totalCoins += rw.coins;
                    }

                    if (m.id === 'tomb_raider' && m.moneyStacks > 0) {
                        totalCoins += m.moneyStacks;
                    }
                    if (ev.refundCoins && ev.refundCoins > 0 && !ev._refundedDisguised) {
                        ev._refundedDisguised = true;
                        totalCoins += ev.refundCoins;
                    }

                    // === 新版三级技能书与公共专属书掉落概率 ===
                    if (m.tier === '普通' && !['wolf_pack', 'summoned_skeleton', 'remnant_soul', 'bronze_soldier'].includes(m.id)) {
                        if (Math.random() < applyDestinyProb(0.10, true, p)) randBooks += 1;
                    } else if (m.tier === '精英' || m.tier === '精英护卫') {
                        if (Math.random() < applyDestinyProb(0.05, true, p)) selBook2 += 1;
                        else selBook1 += 1;
                        const dropSkId = ELITE_SKILL_BOOK_MAP[m.id];
                        if (dropSkId && Math.random() < applyDestinyProb(0.05, true, p)) {
                            const bKey = `${dropSkId}__t2`;
                            eliteBooksDropped[bKey] = (eliteBooksDropped[bKey] || 0) + 1;
                        }
                    } else if (m.tier === '首领' || m.tier === '终极首领') {
                        if (Math.random() < applyDestinyProb(0.30, true, p)) selBook2 += 1;
                        else selBook1 += 1;
                        const bossDropSk = BOSS_EXTRA_SKILL_MAP[m.id];
                        if (bossDropSk && Math.random() < applyDestinyProb(0.20, true, p)) {
                            const tier = Math.random() < applyDestinyProb(0.05, true, p) ? 3 : 2;
                            const bKey = `${bossDropSk}__t${tier}`;
                            eliteBooksDropped[bKey] = (eliteBooksDropped[bKey] || 0) + 1;
                        }
                    } else if (m.tier === '英雄') {
                        const hr = Math.random();
                        if (hr < applyDestinyProb(0.05, true, p)) selBook3 += 1;
                        else if (hr < applyDestinyProb(0.50, true, p)) selBook2 += 1;
                        else selBook1 += 1;
                        const heroDropSk = BOSS_EXTRA_SKILL_MAP[m.id];
                        if (heroDropSk && Math.random() < applyDestinyProb(0.50, true, p)) {
                            const tier = Math.random() < applyDestinyProb(0.10, true, p) ? 3 : 2;
                            const bKey = `${heroDropSk}__t${tier}`;
                            eliteBooksDropped[bKey] = (eliteBooksDropped[bKey] || 0) + 1;
                        }
                    } else if (m.tier === '人祸') {
                        if (Math.random() < applyDestinyProb(0.30, true, p)) selBook3 += 1;
                        else selBook2 += 1;
                    } else if (m.tier === '天灾') {
                        selBook3 += 1;
                    }

                    state.bestiaryStatus[m.id] = 'killed';
                });
                syncAllMilestoneMedals(false);
                unit = {
                    exp: Math.round(totalExp * blessingMult),
                    coins: Math.round(totalCoins * blessingMult),
                    randomSkillBook: randBooks,
                    selectSkillBook1: selBook1,
                    selectSkillBook2: selBook2,
                    selectSkillBook3: selBook3,
                    eliteBooks: eliteBooksDropped
                };
            } else if (ev.type === 'chest') {
                const effLevel = Math.max(ev.level, p.level);
                const rw = calcMonsterReward(p.level, effLevel, '精英');
                unit = {
                    exp: Math.round(rw.exp * blessingMult),
                    coins: Math.round(rw.coins * blessingMult),
                    randomSkillBook: 1
                };
            } else if (ev.type === 'robbery_danger') {
                unit = { coinLossPct: 30 };
            } else if (ev.type === 'swamp_danger') {
                run.forcedMonsterChoicesLeft = 3;
                unit = {};
            } else if (ev.type === 'otherworld_lost') {
                run.forcedOtherworldChoicesLeft = 10;
                unit = {};
            } else if (ev.type === 'time_turbulence_rewind') {
                run.pendingPortalFloor = ev.targetFloor || Math.max(1, run.floor - 20);
                run.pendingPortalType = 'time_turbulence';
                unit = {};
            } else if (ev.type === 'end_portal') {
                run.pendingPortalFloor = ev.targetFloor || Math.min(run.maxFloor, Math.ceil((run.floor + 1) / 10) * 10);
                run.pendingPortalType = 'end_portal';
                unit = {};
            } else if (ev.type === 'strange_esper_blessing') {
                unit = { ignoreSkillClassLimit: true };
            } else if (ev.type === 'fruit_tree') {
                if (p.fruitSaved) {
                    p.fruitSaved = false;
                    unit = { freePoints: 5 };
                } else if (extraChoice === 'eat') {
                    unit = { hpPct: 30, mpPct: 30 };
                } else {
                    p.fruitSaved = true;
                    unit = {};
                }
            } else if (ev.type === 'rest') {
                unit = extraChoice === 'hp' ? { hpPct: 15 } : { mpPct: 15 };
            } else if (ev.type === 'senior_blessing') {
                if (extraChoice === 'def') unit = { bonusDef: 30 };
                else if (extraChoice === 'spd') unit = { bonusSpd: 30 };
                else unit = { bonusAtk: 30, weaponName: '前辈祝福' };
            } else if (ev.type === 'tomb_raider_event' || ev.type === 'disguised_shop_escape') {
                unit = {};
            } else if (ev.type === 'blessing') {
                unit = { blessings: { name: '奇遇祝福', healPct: 30, rewardPct: 30, turnsLeft: 10 } };
            } else if (ev.type === 'ruins_ascendant') {
                unit = { expMultBonus: 200 };
            } else if (ev.type === 'mage_inheritance') {
                if (hasPlayerClassPassive(p, 'mage')) {
                    p.dims.int = (p.dims.int || 0) + 20;
                    ev._magicInheritText = '🔮 你本就是法师体系，共鸣【魔法传承】使智力永久 +20！';
                } else {
                    p.hasMageInheritance = true;
                    ev._magicInheritText = '🔮 触发魔界专属奇遇【魔法传承】：你已解锁法师系技能权限，之后可通过自选技能书学习法师系魔法技能！';
                }
                unit = {};
            } else if (ev.type === 'mana_deprivation') {
                if (hasPlayerClassPassive(p, 'mage')) {
                    p.hasManaDeprivation = true;
                    ev._manaDepriveText = '🌑 触发魔界专属危险【魔力剥夺】：本局法师被动魔力环境加成 -90%！';
                } else {
                    ev._manaDepriveText = '✨ 你并非法师体系，安然免疫了魔界专属危险【魔力剥夺】！';
                }
                unit = {};
            } else if (ev.type === 'mist_lost') {
                run.mistLostChoicesLeft = (run.mistLostChoicesLeft || 0) + 3;
                unit = {};
            } else if (ev.type === 'ruins_sword_immortal') {
                unit = { spdPctBonus: 50 };
            } else if (ev.type === 'ruins_danger') {
                unit = { hpLossPct: 20 };
            }

            ev.baseRewardUnit = unit;
            grantRewardUnits(p, unit, mult);
            savePersistedGameData();

            if (run.battle && Array.isArray(run.battle.logs) && run.battle.logs.length > 0) run.lastBattleLogs = [...run.battle.logs];
            run.battle = null;
            run.phase = 'stage_settled';
            ev.settleSummary = buildSettleSummaryText(ev, mult);
            renderRunView();

            if (run.mode === 'tutorial' && run.floor === 2 && typeof startAttributeTutorialIfNeeded === 'function') {
                startAttributeTutorialIfNeeded();
            }
        }

        function triggerDoubleReward() {
            const run = state.run;
            if (!run || !hasPlayerTalent(run.player, 'double_reward')) return;
            if (run.doubleLeft <= 0) {
                showToast('【奖励翻倍】剩余次数已用完（10次关卡内限用5次）');
                return;
            }
            if (run.phase === 'completed') return;

            playClickSfx();
            run.doubleLeft -= 1;
            run.currentStageMultiplier += 1;

            if (run.phase === 'stage_settled' && run.currentEvent && run.currentEvent.baseRewardUnit) {
                grantRewardUnits(run.player, run.currentEvent.baseRewardUnit, 1);
                run.currentEvent.settleSummary = buildSettleSummaryText(run.currentEvent, run.currentStageMultiplier);
                showToast(`✨ 奖励追加翻倍成功！已立即补发 1 倍收益，本关总倍率 ×${run.currentStageMultiplier}（剩余 ${run.doubleLeft} 次）`);
            } else {
                showToast(`✨ 已开启【奖励翻倍】！本关所有收益倍率提升至 ×${run.currentStageMultiplier} 倍（剩余 ${run.doubleLeft} 次）`);
            }
            renderRunView();
        }

        function triggerTimeRewind() {
            const run = state.run;
            if (!run || !hasPlayerTalent(run.player, 'rewind')) return;
            if (run.rewindLeft <= 0) {
                showToast('【时光回溯】剩余次数已用完（10次闯关内限用3次）');
                return;
            }
            if (run.floor <= 1 && run.phase === 'road_select') {
                showToast('当前处于第 1 关开头，无法继续往前翻回溯');
                return;
            }
            playClickSfx();
            run.rewindLeft -= 1;
            const targetFloor = Math.max(1, run.floor - 1);
            prepareFloor(targetFloor);
            showToast(`⏪ 发动【时光回溯】成功！已清除负面效果、保留全部收益并回溯至第 ${targetFloor} 关刚开始时（剩余 ${run.rewindLeft} 次）`);
            renderRunView();
        }

        function unlockAchievement(achId, newlyUnlockedList) {
            if (state.run && state.run.isAdTrialRun) return;
            if (!state.unlockedAchievements[achId]) {
                state.unlockedAchievements[achId] = true;
                const ach = ACHIEVEMENTS.find(a => a.id === achId);
                if (ach) {
                    newlyUnlockedList.push(`【${ach.name}】`);
                    if (!ach.isInsiderToggle && ['gold', 'gold_glow', 'red', 'rainbow'].includes(ach.tier)) {
                        grantMedalOnce(`ach_medal_${ach.id}`, `金色以上成就【${ach.name}】`);
                    }
                }
                if (achId === 'ach_tut_hell') {
                    state.highTierClassUnlocked = true;
                }
            }
        }
        
        function checkAndUnlockStageAchievements(run) {
            if (run && run.isCustomSandbox) return;
            const stageId = run.mode;
            const diffId = run.difficultyId || state.selectedDifficultyId;
            const p = run.player;
            const newly = [];

            // 先检查【超越极限】：在没通关后续关卡（story_2 ~ story_5）的情况下使用初阶职业通关剧情～1地狱模式
            const clearedLaterStory = ['story_2', 'story_3', 'story_4', 'story_5', 'epic_1', 'epic_2', 'epic_3', 'epic_4'].some(sid => {
                const rec = state.stageClearRecords[sid];
                return rec && Object.keys(rec).some(k => rec[k]);
            });
            const isBasicClass = BASIC_CLASS_IDS.includes(p.classId);

            const noAchUsed = !state.achievementStatsEnabled && !run.usedAchBonus;
            if (stageId === 'story_1' && diffId === 'hell' && isBasicClass && (!clearedLaterStory || noAchUsed)) {
                unlockAchievement('ach_beyond_limit', newly);
            }

            // 记录本章节对应难度的通关状态（每日自定义词条不计入首通勋章）
            if (!run.isCustomDaily) {
                if (!state.stageClearRecords[stageId]) state.stageClearRecords[stageId] = {};
                state.stageClearRecords[stageId][diffId] = true;
                const _stgObj = STAGES.find(s => s.id === stageId);
                const _diffObj = DIFFICULTIES.find(d => d.id === diffId);
                const _stgName = _stgObj ? _stgObj.name.split('（')[0] : stageId;
                const _diffName = _diffObj ? _diffObj.shortName : diffId;
                grantMedalOnce(`stage_${stageId}_${diffId}`, `首通${_stgName}（${_diffName}）`);
            }

            // 1. 新手关卡成就
            if (stageId === 'tutorial') {
                if (diffId === 'easy') unlockAchievement('ach_tut_easy', newly);
                if (diffId === 'normal') unlockAchievement('ach_tut_normal', newly);
                if (diffId === 'hard') unlockAchievement('ach_tut_hard', newly);
                if (diffId === 'challenge') unlockAchievement('ach_tut_challenge', newly);
                if (diffId === 'hell') unlockAchievement('ach_tut_hell', newly);
            }

            // 2. 剧情～1至剧情～5 单章成就（完整5难度）+ 史诗～1成就
            const storyPrefixMap = { story_1: 'ach_s1', story_2: 'ach_s2', story_3: 'ach_s3', story_4: 'ach_s4', story_5: 'ach_s5' };
            if (storyPrefixMap[stageId] && ['easy', 'normal', 'hard', 'challenge', 'hell'].includes(diffId)) {
                unlockAchievement(`${storyPrefixMap[stageId]}_${diffId}`, newly);
            }
            if (stageId === 'epic_1') {
                if (diffId === 'hard') unlockAchievement('ach_epic1_hard', newly);
                if (diffId === 'challenge') unlockAchievement('ach_epic1_challenge', newly);
                if (diffId === 'hell') unlockAchievement('ach_epic1_hell', newly);
                if (diffId === 'inhuman') unlockAchievement('ach_epic1_inhuman', newly);
                if (diffId === 'transcend') unlockAchievement('ach_epic1_transcend', newly);
            }
            if (stageId === 'epic_2') {
                if (diffId === 'hard') unlockAchievement('ach_epic2_hard', newly);
                if (diffId === 'challenge') unlockAchievement('ach_epic2_challenge', newly);
                if (diffId === 'hell') unlockAchievement('ach_epic2_hell', newly);
                if (diffId === 'inhuman') unlockAchievement('ach_epic2_inhuman', newly);
                if (diffId === 'transcend') unlockAchievement('ach_epic2_transcend', newly);
            }
                if (stageId === 'epic_3') {
                    if (diffId === 'hard') unlockAchievement('ach_epic3_hard', newly);
                    if (diffId === 'challenge') unlockAchievement('ach_epic3_challenge', newly);
                    if (diffId === 'hell') unlockAchievement('ach_epic3_hell', newly);
                    if (diffId === 'inhuman') unlockAchievement('ach_epic3_inhuman', newly);
                    if (diffId === 'transcend') unlockAchievement('ach_epic3_transcend', newly);
                }
                if (stageId === 'epic_4') {
                    if (diffId === 'hard') unlockAchievement('ach_epic4_hard', newly);
                    if (diffId === 'challenge') unlockAchievement('ach_epic4_challenge', newly);
                    if (diffId === 'hell') unlockAchievement('ach_epic4_hell', newly);
                    if (diffId === 'inhuman') unlockAchievement('ach_epic4_inhuman', newly);
                    if (diffId === 'transcend') unlockAchievement('ach_epic4_transcend', newly);
                }
            const allEpicIds = ['epic_1', 'epic_2', 'epic_3', 'epic_4', 'epic_5'];
            if (allEpicIds.every(sid => state.stageClearRecords[sid]?.inhuman)) {
                unlockAchievement('ach_epic_all_inhuman', newly);
            }
            if (allEpicIds.every(sid => state.stageClearRecords[sid]?.transcend)) {
                unlockAchievement('ach_epic_all_transcend', newly);
            }

            // 3. 全剧情关卡成就（严格要求 story_1 至 story_5 共 5 章全部通关对应难度才可解锁！）
            const allStoryAnyDiff = ALL_STORY_STAGE_IDS.every(sid => {
                const rec = state.stageClearRecords[sid];
                return rec && Object.keys(rec).some(k => rec[k]);
            });
            if (allStoryAnyDiff) unlockAchievement('ach_all_story', newly);

            if (ALL_STORY_STAGE_IDS.every(sid => state.stageClearRecords[sid]?.easy)) unlockAchievement('ach_all_easy', newly);
            if (ALL_STORY_STAGE_IDS.every(sid => state.stageClearRecords[sid]?.normal)) unlockAchievement('ach_all_normal', newly);
            if (ALL_STORY_STAGE_IDS.every(sid => state.stageClearRecords[sid]?.hard)) unlockAchievement('ach_all_hard', newly);
            if (ALL_STORY_STAGE_IDS.every(sid => state.stageClearRecords[sid]?.challenge)) unlockAchievement('ach_all_challenge', newly);
            if (ALL_STORY_STAGE_IDS.every(sid => state.stageClearRecords[sid]?.hell)) unlockAchievement('ach_true_player', newly);

            // 4. 特殊条件成就（英雄特攻 / 弑神[人祸] / 人定胜天[天灾] / 散人地狱 / 初阶地狱）
            if (run.encounteredHero || ['hell', 'inhuman', 'transcend'].includes(diffId)) {
                unlockAchievement('ach_god_slayer', newly);
            }
            if (run.encounteredCalamity) {
                unlockAchievement('ach_calamity_slayer', newly);
            }
            if (run.encounteredDisaster) {
                unlockAchievement('ach_man_conquers_heaven', newly);
            }
            if (diffId === 'hell' && p.classId === 'freelancer') {
                unlockAchievement('ach_cheater', newly);
            }
            if (diffId === 'hell' && isBasicClass) {
                unlockAchievement('ach_genius', newly);
            }

            savePersistedGameData();
            if (newly.length > 0) {
                showToast(`🏆 解锁新成就：${newly.join('、')}！`);
            }
        }

        function getMultiStoryProgressCount(modeKey) {
            return ALL_STORY_STAGE_IDS.filter(sid => {
                const rec = state.stageClearRecords[sid];
                if (!rec) return false;
                if (modeKey === 'any') return Object.keys(rec).some(k => rec[k]);
                return !!rec[modeKey];
            }).length;
        }

        function renderAchievementModal() {
            const listEl = document.getElementById('achievement-list');
            const summaryEl = document.getElementById('achievement-summary-bar');
            const progressEl = document.getElementById('achievement-progress-text');

            // 未解锁的隐藏成就完全不显示、也不计入总数
            const visibleAchievements = ACHIEVEMENTS.filter(a => !a.hidden || state.unlockedAchievements[a.id]);
            const unlockedCount = visibleAchievements.filter(a => state.unlockedAchievements[a.id]).length;
            progressEl.textContent = `已解锁 ${unlockedCount} / ${visibleAchievements.length} · 属性无需佩戴自动生效`;

            const b = getAchievementBonusStats();
            const equippedHtml = getEquippedAchievementHtml() || '<span class="text-slate-500">未佩戴</span>';
            const insiderOn = isInsiderBuffActive();

            summaryEl.innerHTML = `
                <div class="flex items-center justify-between">
                    <div>当前佩戴展示：${equippedHtml}</div>
                    <button id="btn-toggle-ach-stats" class="px-2.5 py-1 rounded-lg font-black text-[11px] transition ${
                        state.achievementStatsEnabled
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }">
                        成就属性：${state.achievementStatsEnabled ? '已开启 ✓' : '已关闭 ✕'}
                    </button>
                </div>
                <div class="p-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                    <span class="text-amber-400 font-bold">当前生效总加成：</span>
                    攻+${b.atk} | 速+${b.spd} | 防+${b.def} | 精+${b.spi} | 血+${b.hp} | 蓝+${b.mp} | 命+${b.hit} | 闪+${b.eva}${b.bonusActions > 0 ? ` | <b class="text-amber-300">行动+${b.bonusActions}</b>` : ''}
                    ${insiderOn ? '<div class="mt-1 text-pink-400 font-black">⚡【内部玩家】全属性 ×10 生效中（挑战/无限榜不记录成绩）</div>' : ''}
                </div>
            `;

            document.getElementById('btn-toggle-ach-stats').onclick = () => {
                playClickSfx();
                state.achievementStatsEnabled = !state.achievementStatsEnabled;
                if (state.achievementStatsEnabled && state.run) state.run.usedAchBonus = true;
                if (state.run && state.run.player) {
                    const nd = computePlayerDerived(state.run.player);
                    state.run.player.hp = Math.min(state.run.player.hp, nd.maxHp);
                    state.run.player.mp = Math.min(state.run.player.mp, nd.maxMp);
                }
                savePersistedGameData();
                renderAchievementModal();
                if (state.run) renderRunView();
            };

            // 分类筛选栏（横向左右滑动）+ 6档排序循环按钮
            const curCat = state.achievementCatFilter || 'all';
            const catBar = document.createElement('div');
            catBar.className = 'flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-2 mb-2 border-b border-slate-800 scroll-container';
            catBar.innerHTML = ACHIEVEMENT_CATEGORIES.map(c => {
                const cntAll = visibleAchievements.filter(a => c.id === 'all' || a.cat === c.id).length;
                const cntGot = visibleAchievements.filter(a => (c.id === 'all' || c.cat === c.id) && state.unlockedAchievements[a.id]).length;
                const active = curCat === c.id;
                return `<button data-ach-cat="${c.id}" class="btn-ach-cat flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                    active ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/40'
                }">${c.name} (${cntGot}/${cntAll})</button>`;
            }).join('');
            listEl.innerHTML = '';
            listEl.appendChild(catBar);
            catBar.querySelectorAll('.btn-ach-cat').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    state.achievementCatFilter = btn.getAttribute('data-ach-cat');
                    renderAchievementModal();
                };
            });

            const ACH_SORT_MODES = [
                { id: 'color_asc', label: '↑ 按颜色排' },
                { id: 'color_desc', label: '↓ 按颜色排' },
                { id: 'diff_asc', label: '↑ 按难度排' },
                { id: 'diff_desc', label: '↓ 按难度排' },
                { id: 'order_asc', label: '↑ 按顺序排' },
                { id: 'order_desc', label: '↓ 按顺序排' }
            ];
            if (typeof state.achievementSortIdx !== 'number') state.achievementSortIdx = 0;
            const curSortObj = ACH_SORT_MODES[state.achievementSortIdx % ACH_SORT_MODES.length];

            const sortBar = document.createElement('div');
            sortBar.className = 'flex items-center justify-between pb-2 mb-1';
            sortBar.innerHTML = `
                <button id="btn-cycle-ach-sort" type="button" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 text-[11px] font-black transition shadow">
                    ${curSortObj.label}
                </button>
                <span class="text-[10px] text-slate-500">点击切换：顺序 / 颜色 / 难度（升降序）</span>
            `;
            listEl.appendChild(sortBar);
            const sortBtn = sortBar.querySelector('#btn-cycle-ach-sort');
            if (sortBtn) {
                sortBtn.onclick = () => {
                    playClickSfx();
                    state.achievementSortIdx = ((state.achievementSortIdx || 0) + 1) % ACH_SORT_MODES.length;
                    renderAchievementModal();
                };
            }

            const tierRankMap = { white: 1, green: 2, blue: 3, purple: 4, gold: 5, gold_glow: 6, red: 7, rainbow: 8 };
            const getAchDiffRank = (a) => {
                const s = (a.id + ' ' + (a.cond || '')).toLowerCase();
                if (s.includes('transcend') || s.includes('超越') || s.includes('天灾')) return 7;
                if (s.includes('inhuman') || s.includes('非人') || s.includes('人祸')) return 6;
                if (s.includes('hell') || s.includes('地狱')) return 5;
                if (s.includes('challenge') || s.includes('挑战')) return 4;
                if (s.includes('hard') || s.includes('困难')) return 3;
                if (s.includes('normal') || s.includes('普通')) return 2;
                if (s.includes('easy') || s.includes('简单')) return 1;
                return tierRankMap[a.tier] || 1;
            };
            const filteredAchievements = visibleAchievements
                .map((a, origIdx) => ({ a, origIdx }))
                .filter(item => curCat === 'all' || item.a.cat === curCat)
                .sort((x, y) => {
                    const m = curSortObj.id;
                    if (m === 'order_asc') return x.origIdx - y.origIdx;
                    if (m === 'order_desc') return y.origIdx - x.origIdx;
                    if (m === 'color_asc') return ((tierRankMap[x.a.tier] || 0) - (tierRankMap[y.a.tier] || 0)) || (x.origIdx - y.origIdx);
                    if (m === 'color_desc') return ((tierRankMap[y.a.tier] || 0) - (tierRankMap[x.a.tier] || 0)) || (x.origIdx - y.origIdx);
                    if (m === 'diff_asc') return (getAchDiffRank(x.a) - getAchDiffRank(y.a)) || (x.origIdx - y.origIdx);
                    if (m === 'diff_desc') return (getAchDiffRank(y.a) - getAchDiffRank(x.a)) || (x.origIdx - y.origIdx);
                    return x.origIdx - y.origIdx;
                })
                .map(item => item.a);
            filteredAchievements.forEach(ach => {
                const isUnlocked = !!state.unlockedAchievements[ach.id];
                const isEquipped = state.equippedAchievementId === ach.id;
                const st = getAchievementTierStyle(ach.tier);

                let progressBadge = '';
                if (ach.multiStory) {
                    const cnt = getMultiStoryProgressCount(ach.multiStory);
                    progressBadge = `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-amber-500/30">剧情章节进度 ${cnt} / 5</span>`;
                } else if (ach.multiEpic) {
                    const epicIds = ['epic_1', 'epic_2', 'epic_3', 'epic_4', 'epic_5'];
                    const cnt = epicIds.filter(sid => state.stageClearRecords[sid]?.[ach.multiEpic]).length;
                    progressBadge = `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-purple-300 border border-purple-500/30">史诗章节进度 ${cnt} / ${epicIds.length}</span>`;
                }

                const card = document.createElement('div');
                card.className = `p-3.5 rounded-xl border transition flex items-center justify-between ${
                    isUnlocked
                        ? (ach.tier === 'rainbow' ? 'ach-rainbow-box' : (ach.tier === 'red' ? 'ach-red-box' : 'bg-slate-900/95 border-slate-700'))
                        : 'bg-slate-950/60 border-slate-800/60 opacity-60'
                }`;

                let rightBtnHtml = `<span class="text-xs text-slate-600 font-bold">🔒 未解锁</span>`;
                if (isUnlocked) {
                    if (ach.isInsiderToggle) {
                        const isOn = !!state.insiderBuffEnabled;
                        rightBtnHtml = `
                            <div class="flex flex-col space-y-1 flex-shrink-0">
                                <button id="btn-toggle-insider-buff" class="px-2.5 py-1 rounded-lg text-[11px] font-black ${
                                    isOn ? 'bg-pink-500 text-slate-950 shadow' : 'bg-slate-800 text-pink-300 border border-pink-500/40'
                                }">${isOn ? '×10生效中 ✓' : '开启 ×10'}</button>
                                <button data-equip="${ach.id}" class="btn-ach-equip px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    isEquipped ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                }">${isEquipped ? '已佩戴 ✓' : '佩戴'}</button>
                            </div>
                        `;
                    } else if (ach.isSpec) {
                        const isSpecOn = state.activeSpecConversion === ach.id;
                        rightBtnHtml = `
                            <div class="flex flex-col space-y-1 flex-shrink-0">
                                <button data-spec="${ach.id}" class="btn-ach-spec px-2.5 py-1 rounded-lg text-[11px] font-black ${
                                    isSpecOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-emerald-400 border border-emerald-500/40'
                                }">${isSpecOn ? '转换开启中' : '开启转换'}</button>
                                <button data-equip="${ach.id}" class="btn-ach-equip px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    isEquipped ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                }">${isEquipped ? '已佩戴 ✓' : '佩戴'}</button>
                            </div>
                        `;
                    } else {
                        rightBtnHtml = `
                            <button data-equip="${ach.id}" class="btn-ach-equip px-3 py-1.5 rounded-lg text-xs font-black flex-shrink-0 ${
                                isEquipped ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/40'
                            }">${isEquipped ? '已佩戴 ✓' : '佩戴展示'}</button>
                        `;
                    }
                }

                card.innerHTML = `
                    <div class="space-y-1 pr-3">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-sm font-bold ${st.textClass}">【${ach.name}】</span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded border ${st.badgeClass}">${st.tag}</span>
                            ${progressBadge}
                        </div>
                        <p class="text-xs text-slate-300">条件：${ach.cond}</p>
                        <p class="text-[11px] text-amber-400/90">效果：${ach.bonusText}</p>
                    </div>
                    ${rightBtnHtml}
                `;
                listEl.appendChild(card);
            });

            const insiderBtn = document.getElementById('btn-toggle-insider-buff');
            if (insiderBtn) {
                insiderBtn.onclick = () => {
                    playClickSfx();
                    state.insiderBuffEnabled = !state.insiderBuffEnabled;
                    if (state.run && state.run.player) {
                        const p = state.run.player;
                        const nd = computePlayerDerived(p);
                        if (state.insiderBuffEnabled) {
                            state.run.usedInsiderBuff = true;
                            p.hp = nd.maxHp;
                            p.mp = nd.maxMp;
                        } else {
                            p.hp = Math.min(p.hp, nd.maxHp);
                            p.mp = Math.min(p.mp, nd.maxMp);
                        }
                    }
                    savePersistedGameData();
                    renderAchievementModal();
                    if (state.run) renderRunView();
                    showToast(state.insiderBuffEnabled
                        ? '⚡ 已开启【内部玩家】全属性 ×10（开启期间挑战/无限榜不记录成绩）！'
                        : '✅ 已关闭【内部玩家】×10 加成，恢复正常排行榜计分！');
                };
            }

            listEl.querySelectorAll('.btn-ach-equip').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const id = btn.getAttribute('data-equip');
                    state.equippedAchievementId = (state.equippedAchievementId === id) ? null : id;
                    savePersistedGameData();
                    renderAccountUI();
                    renderAchievementModal();
                    if (state.run) renderRunView();
                };
            });

            listEl.querySelectorAll('.btn-ach-spec').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const id = btn.getAttribute('data-spec');
                    state.activeSpecConversion = (state.activeSpecConversion === id) ? null : id;
                    savePersistedGameData();
                    renderAchievementModal();
                    if (state.run) renderRunView();
                };
            });
        }

        function proceedToNextFloor() {
            const run = state.run;
            if (run.pendingPortalFloor) {
                const targetFl = run.pendingPortalFloor;
                const portalType = run.pendingPortalType || 'end_portal';
                run.pendingPortalFloor = null;
                run.pendingPortalType = null;
                if (portalType === 'time_turbulence') {
                    run.uncappedExpFloorsLeft = 20;
                    showToast(`🌀 【时空乱流】启动！已回溯至第 ${targetFl} 关，未来 20 关无视等级衰减获得全部经验！`);
                } else {
                    showToast(`🌌 【末地传送门】启动！已直接跨越空间传送至第 ${targetFl} 关首领决战！`);
                }
                prepareFloor(targetFl);
                renderRunView();
                return;
            }
            if (run.uncappedExpFloorsLeft && run.uncappedExpFloorsLeft > 0) {
                run.uncappedExpFloorsLeft -= 1;
            }
            if (run.mode !== 'tutorial' && run.floor === 10 && run.phase !== 'village') {
                run.phase = 'village';
                renderRunView();
                return;
            }
            if (run.mode !== 'tutorial' && run.floor === 40 && run.maxFloor > 40 && run.phase !== 'town') {
                run.phase = 'town';
                renderRunView();
                return;
            }
            if ((run.mode === 'endless' || (typeof run.mode === 'string' && run.mode.startsWith('epic_'))) && run.floor >= 100 && (run.floor - 100) % 50 === 0 && run.phase !== 'sanctuary') {
                run.phase = 'sanctuary';
                renderRunView();
                return;
            }
            if (run.mode !== 'endless' && run.floor >= run.maxFloor) {
                run.phase = 'completed';
                if (run.mode === 'daily') {
                    const todayStr = (run.dailyMods && run.dailyMods.dateStr) || (new Date().toISOString().slice(0, 10));
                    const totalRds = Math.max(1, run.dailyTotalRounds || 1);
                    if (!run.usedInsiderBuff && !isInsiderBuffActive()) {
                        if (!state.challengeRecords) state.challengeRecords = {};
                        const prevDaily = state.challengeRecords.daily;
                        if (!prevDaily || prevDaily.dateStr !== todayStr || totalRds < (prevDaily.minRounds || 999999)) {
                            state.challengeRecords.daily = { dateStr: todayStr, minRounds: totalRds };
                            showToast(`📅 今日每日挑战通关！总耗时 ${totalRds} 回合，已刷新今日最快纪录！`);
                        }
                    }
                    run.mode = 'story_5';
                    checkAndUnlockStageAchievements(run);
                    run.mode = 'daily';
                } else {
                    checkAndUnlockStageAchievements(run);
                }
                renderRunView();
                return;
            }
            prepareFloor(run.floor + 1);
            renderRunView();
        }

        function getTotalSkillBooksCount(p) {
            const eb = p.bag.eliteBooks || {};
            const eliteCnt = Object.values(eb).reduce((sum, v) => sum + (v || 0), 0);
            return (p.bag.tutorialSkillBook || 0)
                + (p.bag.randomSkillBook || 0)
                + (p.bag.selectSkillBook || 0)
                + (p.bag.selectSkillBook1 || 0)
                + (p.bag.selectSkillBook2 || 0)
                + (p.bag.selectSkillBook3 || 0)
                + eliteCnt;
        }

        function sellAllSkillBooks(p) {
            let totalSold = 0;
            const keys = ['randomSkillBook', 'selectSkillBook', 'selectSkillBook1', 'selectSkillBook2', 'selectSkillBook3', 'tutorialSkillBook'];
            keys.forEach(k => {
                const cnt = p.bag[k] || 0;
                if (cnt > 0) {
                    totalSold += cnt;
                    p.bag[k] = 0;
                }
            });
            if (p.bag.eliteBooks) {
                Object.keys(p.bag.eliteBooks).forEach(bk => {
                    const cnt = p.bag.eliteBooks[bk] || 0;
                    if (cnt > 0) {
                        totalSold += cnt;
                        p.bag.eliteBooks[bk] = 0;
                    }
                });
            }
            if (totalSold <= 0) return showToast('当前没有可出售的技能书');
            playClickSfx();
            p.coins += totalSold * 100;
            showToast(`💰 一键出售 ${totalSold} 本技能书，获得 ${totalSold * 100} 铜币！`);
            renderRunView();
        }

        function sellOneSkillBook(p, bookKey) {
            if (bookKey === 'randomSkillBook' && p.bag.randomSkillBook > 0) p.bag.randomSkillBook -= 1;
            else if (bookKey === 'selectSkillBook' && p.bag.selectSkillBook > 0) p.bag.selectSkillBook -= 1;
            else if (bookKey === 'selectSkillBook1' && (p.bag.selectSkillBook1 || 0) > 0) { if (!(state.run && state.run.isCustomSandbox)) p.bag.selectSkillBook1 -= 1; }
            else if (bookKey === 'selectSkillBook2' && (p.bag.selectSkillBook2 || 0) > 0) { if (!(state.run && state.run.isCustomSandbox)) p.bag.selectSkillBook2 -= 1; }
            else if (bookKey === 'selectSkillBook3' && (p.bag.selectSkillBook3 || 0) > 0) { if (!(state.run && state.run.isCustomSandbox)) p.bag.selectSkillBook3 -= 1; }
            else if (bookKey === 'tutorialSkillBook' && p.bag.tutorialSkillBook > 0) p.bag.tutorialSkillBook -= 1;
            else if (p.bag.eliteBooks && p.bag.eliteBooks[bookKey] > 0) p.bag.eliteBooks[bookKey] -= 1;
            else return showToast('没有可出售的对应技能书');
            playClickSfx();
            p.coins += 100;
            showToast('💰 成功出售 1 本技能书，获得 100 铜币！');
            renderRunView();
        }

        function buildSellSkillBooksHtml(p) {
            const items = [];
            if (p.bag.randomSkillBook > 0) items.push({ key: 'randomSkillBook', name: '随机技能书(1级)', count: p.bag.randomSkillBook });
            if ((p.bag.selectSkillBook1 || 0) > 0) items.push({ key: 'selectSkillBook1', name: '一级自选技能书', count: p.bag.selectSkillBook1 });
            if ((p.bag.selectSkillBook2 || 0) > 0) items.push({ key: 'selectSkillBook2', name: '二级自选技能书', count: p.bag.selectSkillBook2 });
            if ((p.bag.selectSkillBook3 || 0) > 0) items.push({ key: 'selectSkillBook3', name: '三级自选技能书', count: p.bag.selectSkillBook3 });
            if (p.bag.selectSkillBook > 0) items.push({ key: 'selectSkillBook', name: '旧版自选技能书', count: p.bag.selectSkillBook });
            if (p.bag.tutorialSkillBook > 0) items.push({ key: 'tutorialSkillBook', name: '新手技能书', count: p.bag.tutorialSkillBook });
            if (p.bag.eliteBooks) {
                Object.entries(p.bag.eliteBooks).forEach(([bKey, cnt]) => {
                    const { skId, tier } = parseEliteBookKey(bKey);
                    if (cnt > 0 && ALL_SKILLS[skId]) {
                        items.push({ key: bKey, name: `【${ALL_SKILLS[skId].name}】(${tier}级书)`, count: cnt });
                    }
                });
            }
            if (items.length === 0) {
                return `<div class="p-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-500">🎒 当前背包没有可出售的技能书（回收价：100铜币/本）</div>`;
            }
            return `
                <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/30 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-amber-300 text-[11px]">💰 出售闲置技能书（100铜币/本）</span>
                        <button id="btn-sell-all-books" class="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-[10px] shadow">一键出售全部(+${items.reduce((s, it) => s + it.count, 0) * 100}🪙)</button>
                    </div>
                    <div class="space-y-1">
                        ${items.map(it => `
                            <div class="flex items-center justify-between bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                                <span class="text-[11px] text-slate-200">${it.name} × ${it.count}</span>
                                <button data-sell-book="${it.key}" class="btn-sell-book px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px]">卖1本(+100🪙)</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        function renderRunView() {
            const run = state.run;
            if (!run) return;
            if (['completed', 'defeated', 'challenge_finished'].includes(run.phase)) {
                clearActiveRunSnapshot();
            } else {
                saveActiveRunSnapshot();
            }
            const p = run.player;
            const derived = computePlayerDerived(p);

            const modeTitle = run.isCustomSandbox
                ? '🧪 训练场沙盒'
                : (run.mode === 'damage'
                    ? '💥 伤害挑战'
                    : (run.mode === 'survival'
                        ? '🛡️ 生存挑战'
                        : (run.mode === 'endless'
                            ? '♾️ 挑战无限'
                            : (run.mode === 'daily'
                                ? '📅 每日挑战'
                                : (run.mode === 'epic_4'
                                    ? '史诗～4'
                                    : (run.mode === 'epic_3'
                                        ? '史诗～3'
                                        : (run.mode === 'epic_2'
                                            ? '史诗～2'
                                            : (run.mode === 'epic_1'
                                                ? '史诗～1'
                                                : (run.mode === 'story_5'
                                                    ? '剧情～5'
                                                    : (run.mode === 'story_4'
                                                        ? '剧情～4'
                                                        : (run.mode === 'story_3' ? '剧情～3' : (run.mode === 'story_2' ? '剧情～2' : (run.mode === 'story_1' ? '剧情～1' : '新手教程')))))))))))));
            const _tcBtn = document.getElementById('btn-open-training-camp');
            if (_tcBtn) {
                if (run.isCustomSandbox) {
                    _tcBtn.classList.remove('hidden');
                    _tcBtn.onclick = () => { playClickSfx(); openTrainingCampPanel(); };
                } else {
                    _tcBtn.classList.add('hidden');
                }
            }
            document.getElementById('run-stage-title').textContent = run.phase === 'village'
                ? `${modeTitle} · 【村庄休整】（不算关卡数）`
                : (run.phase === 'town'
                    ? `${modeTitle} · 【中心城镇】（进阶转职休整）`
                    : (run.phase === 'sanctuary'
                        ? `${modeTitle} · 【永恒圣地】（高级转职休整）`
                        : (run.mode === 'endless' ? `${modeTitle} · 第 ${run.floor} 层` : `${modeTitle} · 第 ${run.floor} / ${run.maxFloor} 关`)));
            const diffObj = DIFFICULTIES.find(d => d.id === state.selectedDifficultyId) || DIFFICULTIES[0];
            document.getElementById('run-diff-badge').textContent = run.mode === 'damage'
                ? `累计伤害: ${(run.challengeTotalDamage || 0).toLocaleString()}`
                : (run.mode === 'survival' ? `撑过: ${run.survivalTotalRounds || 0}回合` : `${diffObj.shortName}难度`);

            const talentBar = document.getElementById('run-talent-bar');
            const hasDoubleT = hasPlayerTalent(p, 'double_reward');
            const hasRewindT = hasPlayerTalent(p, 'rewind');
            const hasProphetT = hasPlayerTalent(p, 'prophet');

            if (!hasDoubleT && !hasRewindT && !hasProphetT) {
                const dailyTip = (run.mode === 'daily' && run.dailyMods)
                    ? `今日词条：<b class="text-rose-400">${run.dailyMods.negs[0].name}${run.dailyMods.negs[1].name}</b> <b class="text-emerald-400">${run.dailyMods.pos.name}</b>`
                    : '当前模式禁用天赋 · 凭硬实力闯关';
                talentBar.innerHTML = `<span class="text-slate-400">${dailyTip}</span>`;
            } else {
                const tParts = [];
                const tBtns = [];
                if (hasDoubleT) {
                    const highlightDouble = (run.mode === 'tutorial' && run.floor === 1 && (run.phase === 'event_view' || run.phase === 'stage_settled') && run.currentStageMultiplier === 1);
                    tParts.push(`<b class="text-amber-400">【奖励翻倍(×${run.currentStageMultiplier})】</b>`);
                    tBtns.push(`
                        <button id="btn-use-double" class="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black transition ${highlightDouble ? 'guide-pulse' : ''}">
                            ✨ 翻倍(${run.doubleLeft}/5)
                        </button>
                    `);
                }
                if (hasRewindT) {
                    const highlightRewind = (run.mode === 'tutorial' && run.floor === 2 && run.phase === 'stage_settled' && run.rewindLeft === 3);
                    tParts.push(`<b class="text-sky-400">【时光回溯】</b>`);
                    tBtns.push(`
                        <button id="btn-use-rewind" class="px-2 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black transition ${highlightRewind ? 'guide-pulse' : ''}">
                            ⏪ 回溯(${run.rewindLeft}/3)
                        </button>
                    `);
                }
                if (hasProphetT) {
                    const prophetHit = 50 * (1 + Math.floor(Math.max(0, run.floor - 1) / 10));
                    tParts.push(`<b class="text-emerald-400">【先知(命+${prophetHit})】</b>`);
                }
                talentBar.innerHTML = `
                    <span class="text-slate-300">天赋：${tParts.join(' + ')}</span>
                    <div class="flex items-center space-x-1">${tBtns.join('')}</div>
                `;
                const btnD = document.getElementById('btn-use-double');
                if (btnD) btnD.onclick = triggerDoubleReward;
                const btnR = document.getElementById('btn-use-rewind');
                if (btnR) btnR.onclick = triggerTimeRewind;
            }

            const upper = document.getElementById('run-upper-stage');
            const prevUpperScroll = (run.phase === 'battle') ? upper.scrollTop : 0;
            upper.innerHTML = '';
            if (run.phase === 'challenge_finished') {
                const isDmg = run.mode === 'damage';
                upper.innerHTML = `
                    <div class="p-5 rounded-2xl bg-slate-900 border border-amber-500/60 space-y-4 text-center">
                        <div class="text-3xl">${isDmg ? '💥' : '🛡️'}</div>
                        <h3 class="text-base font-black text-amber-400">【${isDmg ? '伤害挑战' : '生存挑战'}】最终结算报告</h3>
                        <p class="text-xs text-emerald-400 font-bold">${run.challengeEndReason || '挑战已完成并上传排行榜！'}</p>
                        <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-left">
                            <div>👤 出战职业：<b class="text-amber-300">${p.className} Lv.${p.level}</b></div>
                            <div>🏰 到达关卡：<b class="text-slate-100">第 ${run.floor} / 4 关（${diffObj.shortName}难度）</b></div>
                            ${isDmg
                                ? `<div>💥 累计造成总伤害：<b class="text-rose-400 text-sm">${(run.challengeTotalDamage || 0).toLocaleString()}</b></div>
                                   <div>⏱️ 累计消耗回合数：<b class="text-sky-400">${run.challengeTotalRounds || 1} 回合</b></div>`
                                : `<div>⏱️ 累计撑过总回合：<b class="text-emerald-400 text-sm">${run.survivalTotalRounds || 0} 回合</b></div>
                                   <div>🛡️ 累计承受总伤害：<b class="text-amber-400 text-sm">${(run.survivalTotalDamageTaken || 0).toLocaleString()}</b></div>`
                            }
                        </div>
                        <div class="grid grid-cols-2 gap-2.5">
                            <button id="btn-chal-rank" class="py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">
                                📊 查看全服排行
                            </button>
                            <button id="btn-chal-home" class="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">
                                🏠 返回游戏首页
                            </button>
                        </div>
                    </div>
                `;
                document.getElementById('btn-chal-rank').onclick = () => {
                    playClickSfx();
                    document.getElementById('leaderboard-modal').classList.remove('hidden');
                    if (typeof window.__openAndFetchLeaderboard === 'function') {
                        window.__openAndFetchLeaderboard(isDmg ? 'damage' : 'survival');
                    }
                };
                document.getElementById('btn-chal-home').onclick = () => {
                    playClickSfx();
                    state.run = null;
                    switchView('view-home');
                    renderStageList();
                };
            } else if (run.phase === 'completed' && run.isCustomSandbox) {
                upper.innerHTML = `
                    <div class="p-5 rounded-2xl bg-slate-900 border border-sky-500/60 space-y-4 text-center">
                        <div class="text-3xl">🧪</div>
                        <h3 class="text-base font-black text-sky-300">训练营 · 演练胜利！</h3>
                        <p class="text-xs text-slate-300 leading-relaxed">
                            使用【${p.className} Lv.${p.level}】成功击败全部测试目标（不计入排行榜、成就与局外奖励）。
                        </p>
                        <div class="grid grid-cols-2 gap-2">
                            <button id="btn-sb-rematch" class="py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">🔄 原配置再测一局</button>
                            <button id="btn-sb-reconfig" class="py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs">⚙️ 修改配置再测</button>
                        </div>
                        <button id="btn-finish-tutorial" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-black text-xs">
                            🏠 返回游戏首页
                        </button>
                    </div>
                `;
                document.getElementById('btn-sb-rematch').onclick = () => { playClickSfx(); if (typeof window.__relaunchCustomSandbox === 'function') window.__relaunchCustomSandbox(); };
                document.getElementById('btn-sb-reconfig').onclick = () => { playClickSfx(); if (typeof window.__relaunchCustomSandbox === 'function') window.__relaunchCustomSandbox(); openTrainingCampPanel(); };
                document.getElementById('btn-finish-tutorial').onclick = () => {
                    playClickSfx();
                    state.run = null;
                    switchView('view-home');
                    renderStageList();
                };
            } else if (run.phase === 'completed') {
                const isDaily = run.mode === 'daily';
                const isEpic4 = run.mode === 'epic_4';
                const isEpic3 = run.mode === 'epic_3';
                const isEpic2 = run.mode === 'epic_2';
                const isEpic1 = run.mode === 'epic_1';
                const isStory5 = run.mode === 'story_5';
                const isStory4 = run.mode === 'story_4';
                const isStory3 = run.mode === 'story_3';
                const isStory2 = run.mode === 'story_2';
                const isStory1 = run.mode === 'story_1';
                const clearTitle = isDaily
                    ? `每日挑战（1-60关）`
                    : (isEpic4
                        ? '史诗～4（1-110关）'
                        : (isEpic3
                            ? '史诗～3（1-110关）'
                            : (isEpic2
                                ? '史诗～2（1-110关）'
                                : (isEpic1
                                    ? '史诗～1（1-110关）'
                                    : (isStory5
                                        ? '剧情～5（1-60关）'
                                        : (isStory4
                                            ? '剧情～4（1-50关）'
                                            : (isStory3 ? '剧情～3（1-40关）' : (isStory2 ? '剧情～2（1-30关）' : (isStory1 ? '剧情～1（1-20关）' : '新手教程（1-10关）')))))))));
                const clearDesc = (isEpic1 || isEpic2 || isEpic3 || isEpic4)
                    ? `你成功征服了【${clearTitle}】第 110 关终极决战！本局解锁的所有图鉴、成就与荣誉均已永久保存！`
                    : ((isStory5 || isDaily)
                        ? '你成功击败了第 60 关终焉英雄【末地终焉】！你在本局解锁的所有职业、怪物图鉴与通关成就均已永久保存！'
                        : (isStory4
                            ? '你成功在 20 回合内击败了第 50 关终极英雄【世界意识】！已解锁【剧情～5（1-60关）】！'
                            : (isStory3
                                ? '你成功击败了第 40 关终极首领【灵魂沦陷者】！已解锁【剧情～4】！'
                                : (isStory2
                                    ? '你成功击败了第 30 关终极首领【骷髅魔导师】！已解锁【剧情～3】！'
                                    : (isStory1
                                        ? '你成功击败了第 20 关终极首领【骷髅王 Lv.12】！已解锁【剧情～2】！'
                                        : '按照新手教程规则：通关第 10 关后将重置本局等级、祝福等临时状态（你在教程中击败过的怪物图鉴已永久保留解锁）。')))));
                upper.innerHTML = `
                    <div class="p-5 rounded-2xl bg-slate-900 border border-amber-500/50 space-y-4 text-center">
                        <div class="text-3xl">🏆</div>
                        <h3 class="text-base font-black text-amber-400">恭喜通关【${clearTitle}】！</h3>
                        <p class="text-xs text-slate-300 leading-relaxed">${clearDesc}</p>
                        <button id="btn-finish-tutorial" class="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">
                            返回游戏首页
                        </button>
                    </div>
                `;
                document.getElementById('btn-finish-tutorial').onclick = () => {
                    playClickSfx();
                    state.run = null;
                    switchView('view-home');
                    renderStageList();
                };
            } else if (run.phase === 'defeated') {
                const ds = run.defeatSummary || { killerName: '未知敌人', finalLogs: [], monstersSnapshot: [] };
                upper.innerHTML = `
                    <div class="p-4 rounded-2xl bg-slate-900 border border-rose-500/60 space-y-3.5 text-xs">
                        <div class="flex items-center justify-between border-b border-slate-800 pb-2.5">
                            <div class="flex items-center space-x-2">
                                <span class="text-2xl">💀</span>
                                <div>
                                    <h3 class="text-sm font-black text-rose-400">闯关失败 · 战败死因复盘</h3>
                                    <p class="text-[11px] text-slate-400">止步于：${modeTitle} · 第 ${run.floor} 关（${diffObj.shortName}难度）</p>
                                </div>
                            </div>
                        </div>

                        <div class="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-1.5">
                            <div><span class="text-slate-400">🎯 致命来源：</span><b class="text-rose-300 text-sm">${ds.killerName}</b></div>
                            ${ds.monstersSnapshot.length > 0 ? `
                                <div class="text-[11px] text-slate-300 pt-1 border-t border-rose-900/40">
                                    <span class="text-slate-400 block mb-0.5">👾 阵亡时场上敌人状态：</span>
                                    ${ds.monstersSnapshot.map(s => `<div class="text-amber-300/90">• ${s}</div>`).join('')}
                                </div>
                            ` : ''}
                        </div>

                        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                            <div class="font-bold text-amber-400 mb-1">👤 阵亡时角色最终属性（${p.className} Lv.${p.level}）</div>
                            <div class="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                                <div>最大生命：<b>${derived.maxHp}</b></div>
                                <div>最大${p.energyName || '精力'}：<b>${derived.maxMp}</b></div>
                                <div>攻击力：<b>${derived.atk}</b></div>
                                <div>防御力：<b>${derived.def}</b></div>
                                <div>速度：<b>${derived.spd}</b></div>
                                <div>精神强度：<b>${derived.spi}</b></div>
                                <div>命中 / 闪避：<b>${derived.hit} / ${derived.eva}</b></div>
                                <div>持有铜币：<b class="text-amber-400">${p.coins}</b></div>
                            </div>
                        </div>

                        <div class="space-y-1">
                            <span class="font-bold text-slate-300 block">📜 阵亡前最后战报回放（最上方为最后一击）：</span>
                            <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 max-h-44 overflow-y-auto scroll-container space-y-1 text-[11px] text-slate-300">
                                ${ds.finalLogs.map((l, idx) => `<div class="leading-relaxed border-b border-slate-900 pb-0.5 ${idx === 0 ? 'text-rose-300 font-bold' : ''}">${l}</div>`).join('')}
                            </div>
                        </div>

                        ${(!run.adReviveUsed && !run.isCustomSandbox && run.mode !== 'pvp' && !(run.battle && run.battle.isInfoCocoonFirstMeet)) ? `
                            <button id="btn-defeat-ad-revive" class="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-95">
                                ${(typeof hasAdFreePrivilege === 'function' && hasAdFreePrivilege()) ? '👑 免广告特权 · 满血满蓝复活继续打' : '📺 看广告满血满蓝复活继续打'}（本局限 1 次）
                            </button>
                        ` : ''}
                        <div class="grid ${run.isCustomSandbox ? 'grid-cols-3' : 'grid-cols-2'} gap-2 pt-1">
                            <button id="btn-defeat-retry" class="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg">
                                🔄 再来一局
                            </button>
                            ${run.isCustomSandbox ? `<button id="btn-sb-defeat-reconfig" class="py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs">⚙️ 改配置</button>` : ''}
                            <button id="btn-defeat-home" class="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs">
                                🏠 返回首页
                            </button>
                        </div>
                    </div>
                `;
                const btnAdRevive = document.getElementById('btn-defeat-ad-revive');
                if (btnAdRevive) {
                    btnAdRevive.onclick = async () => {
                        btnAdRevive.disabled = true;
                        await revivePlayerByAd();
                        if (btnAdRevive) btnAdRevive.disabled = false;
                    };
                }
                document.getElementById('btn-defeat-retry').onclick = () => {
                    playClickSfx();
                    if (run.isCustomSandbox && typeof window.__relaunchCustomSandbox === 'function') {
                        window.__relaunchCustomSandbox();
                    } else if (run.isAdTrialRun) {
                        state.prepClassTier = 'basic';
                        state.prepStep = 'class';
                        state.prepBaseClassId = 'freelancer';
                        state.prepAdvClassId = null;
                        state.selectedClassId = (run.adTrialFromClassId && (getClassConfig(run.adTrialFromClassId).unlockedDefault || (state.unlockedClasses && state.unlockedClasses[run.adTrialFromClassId])))
                            ? run.adTrialFromClassId
                            : 'freelancer';
                        state.run = null;
                        showToast('📺 临时体验局已结束，已返回职业选择界面');
                        renderPrepScreen();
                        switchView('view-prep');
                    } else {
                        startGameRun();
                    }
                };
                const _sbRc = document.getElementById('btn-sb-defeat-reconfig');
                if (_sbRc) _sbRc.onclick = () => { playClickSfx(); if (typeof window.__relaunchCustomSandbox === 'function') window.__relaunchCustomSandbox(); openTrainingCampPanel(); };
                document.getElementById('btn-defeat-home').onclick = () => {
                    playClickSfx();
                    state.run = null;
                    switchView('view-home');
                    renderStageList();
                };
            } else if (run.phase === 'village') {
                renderVillageStage(upper, run, p, derived);
            } else if (run.phase === 'town') {
                renderTownStage(upper, run, p, derived);
            } else if (run.phase === 'sanctuary') {
                renderSanctuaryStage(upper, run, p, derived);
            } else if (run.phase === 'road_select') {
                const isTut = run.mode === 'tutorial';
                let guideText = `第 ${run.floor} 关：请从下方道路中选择一条前进（门外只显示道路大类）。`;
                if (run.forcedMonsterChoicesLeft > 0) {
                    guideText += ` ⚠️【危险生效中：剩余 ${run.forcedMonsterChoicesLeft} 次选择必定遇到怪物】`;
                }
                if (run.forcedOtherworldChoicesLeft > 0) {
                    guideText += ` 🌌【异界迷失生效中：剩余 ${run.forcedOtherworldChoicesLeft} 次道路全部为异界】`;
                }
                if (isTut) {
                    if (run.floor === 1) {
                        guideText = '【第 1 关引导】山洞、树林、小路已全部展示在你面前。每条路每次选择都会发生不同事件，请点击高亮的【小路】触发新手福利奇遇！';
                    } else if (run.floor === 2) {
                        guideText = '【第 2 关引导】请点击高亮的【树林】，迎战固定敌人【落单的狼 Lv.1】体验前 3 回合战斗与技能书教学！';
                    } else if (run.floor === 3) {
                        guideText = '【第 3 关引导】请再次选择高亮的【小路】——虽然是同一条道路，但并非每次结果都一样！';
                    } else if (run.floor === 4) {
                        guideText = '【第 4 关 · ⚡速度条机制介绍】战斗中右上角与怪物下方会显示【速:当前速度(累积值/基准值)】。基准速度 = 双方最低速度；速度更高者先手，每累积满 1 次基准速度即可行动 1 次（速度达到 2 倍即可单回合连动 2 次，余数会保留到下回合）！';
                    } else if (run.floor === 5) {
                        const lv5 = state.selectedDifficultyId === 'easy' ? 1 : 3;
                        guideText = `【第 5 关 · 固定精英关】每 5 关必定遇到精英，只有 1 条道路，迎战【强盗 Lv.${lv5}（精英）】！`;
                    } else if (run.floor === 10) {
                        const lv10 = state.selectedDifficultyId === 'easy' ? 1 : 5;
                        guideText = `【第 10 关 · 首领关】每 10 关必定遇到首领，迎战【新手末路 Lv.${lv10}（首领）】！`;
                    }
                } else {
                    if (run.floor % 10 === 5) {
                        guideText = `【第 ${run.floor} 关 · 固定精英关】每 5 关必定遇到精英怪，请做好战斗准备！`;
                    } else if (run.floor === 10) {
                        guideText = '【第 10 关 · 首领关】击败首领与精英护卫后，即可进入【村庄】休整与转职！';
                    } else if (run.floor === 40 && run.maxFloor > 40) {
                        guideText = '【第 40 关 · 首领关】击败【灵魂沦陷者】后，即可进入【中心城镇】转职十七大进阶职业！';
                    } else if (run.floor === 50) {
                        guideText = '【第 50 关 · 终极英雄决战】迎战剧情～4 终极英雄【世界意识】与 2 名【规律操控家】！';
                    }
                }

                const banner = document.createElement('div');
                banner.className = 'p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 leading-relaxed';
                banner.innerHTML = `<span class="text-amber-400 font-bold">路线指引：</span>${guideText}`;
                upper.appendChild(banner);

                const roadGrid = document.createElement('div');
                roadGrid.className = 'grid grid-cols-1 gap-2.5';
                run.roads.forEach((r, idx) => {
                    const card = document.createElement('div');
                    card.className = `p-4 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                        r.guide ? 'bg-slate-900 guide-pulse' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    }`;
                    card.onclick = () => {
                        playClickSfx();
                        selectRoad(idx);
                    };

                    const isBlindRoad = !r.guide && (run.mistLostChoicesLeft || 0) > 0;
                    const showPreview = !isBlindRoad && (hasPlayerTalent(p, 'prophet') || r.guide);
                    const badgeLabel = isTut ? '新手引导必选' : '固定首领/精英关';
                    card.innerHTML = `
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xl">
                                ${isBlindRoad ? '🌫️' : r.icon}
                            </div>
                            <div>
                                <div class="flex items-center space-x-2">
                                    <span class="text-sm font-black text-slate-100">【${isBlindRoad ? '迷雾遮蔽·???' : r.type}】</span>
                                    ${r.guide ? `<span class="text-[10px] px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black">${badgeLabel}</span>` : ''}
                                </div>
                                <p class="text-xs ${showPreview ? 'text-amber-400' : 'text-slate-500'} mt-0.5">
                                    ${isBlindRoad ? `🌫️ 【迷路】状态生效中（剩余 ${run.mistLostChoicesLeft} 次）：无法查看道路种类与事件` : (showPreview ? `👁️ 预知事件：${r.preview}` : '门外仅可见道路大类（携带【先知】可提前透视事件）')}
                                </p>
                            </div>
                        </div>
                        <span class="text-xs font-bold text-amber-400">进入 ▸</span>
                    `;
                    roadGrid.appendChild(card);
                });
                upper.appendChild(roadGrid);
            } else if (run.phase === 'info_cocoon_prep' && run.currentEvent) {
                const ev = run.currentEvent;
                upper.innerHTML = `
                    <div class="p-5 rounded-2xl bg-slate-900 border border-purple-500/60 space-y-4 text-center shadow-lg">
                        <div class="text-4xl">🌫️</div>
                        <h3 class="text-base font-black text-purple-300">${ev.title}</h3>
                        <p class="text-xs text-slate-300 leading-relaxed">${ev.desc}</p>
                        <div class="p-3 rounded-xl bg-slate-950/90 border border-amber-500/40 text-[11px] text-amber-200 leading-relaxed">
                            已临时提升至 <b>Lv.100</b> 并发放 <b>30 本【三级自选技能书】</b>与全额自由属性点。<br/>
                            可先点击下方按钮打开角色属性与背包完成加点、学技能，准备就绪后再踏入浓雾开战！
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <button id="btn-first-meet-prep-char" class="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-amber-300 font-black text-xs active:scale-95 transition">
                                🎒 加点 / 用技能书
                            </button>
                            <button id="btn-first-meet-start" class="py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white font-black text-xs active:scale-95 transition">
                                ⚔️ 踏入浓雾开战
                            </button>
                        </div>
                    </div>
                `;
                document.getElementById('btn-first-meet-prep-char').onclick = () => {
                    playClickSfx();
                    state.bagActiveTab = 'books';
                    renderCharModal();
                    document.getElementById('char-modal').classList.remove('hidden');
                };
                document.getElementById('btn-first-meet-start').onclick = () => {
                    playClickSfx();
                    const dReady = computePlayerDerived(p);
                    p.hp = dReady.maxHp;
                    p.mp = dReady.maxMp;
                    run.phase = 'battle';
                    initCombatState(ev.monsters, false);
                    if (run.battle) run.battle.isInfoCocoonFirstMeet = true;
                    renderRunView();
                };
            } else if (run.phase === 'battle' && run.battle) {
                renderBattleStage(upper, run, p, derived);
            } else if (run.phase === 'event_view' || run.phase === 'stage_settled') {
                renderEventOrSettledStage(upper, run, p);
            }

            // 精简角色面板（职业：散人 金币:100 / 等级10（100/100））
            const clsNameEl = document.getElementById('hud-class-name');
            if (clsNameEl) clsNameEl.textContent = p.className;
            const coinsEl = document.getElementById('hud-coins');
            if (coinsEl) coinsEl.textContent = p.coins;
            const expTextEl = document.getElementById('hud-exp-text');
            if (expTextEl) expTextEl.textContent = `等级${p.level}（${p.exp}/${p.maxExp}）`;

            document.getElementById('hud-mp-label').textContent = p.energyName || '精力';

            const curShield = (run.battle && run.battle.playerShield > 0) ? clampSafeCombatVal(run.battle.playerShield) : 0;
            const curShieldDef = (run.battle && run.battle.playerShieldDef > 0) ? run.battle.playerShieldDef : 0;
            const hudStats = (run.phase === 'battle' && run.battle) ? getCombatPlayerStats(run.battle) : derived;
            document.getElementById('hud-hp-text').textContent = `${p.hp} / ${hudStats.maxHp}`;
            document.getElementById('hud-mp-text').textContent = `${p.mp} / ${hudStats.maxMp}`;
            document.getElementById('hud-hp-bar').style.width = `${hudStats.maxHp > 0 ? Math.min(100, Math.round((p.hp / hudStats.maxHp) * 100)) : 0}%`;
            document.getElementById('hud-mp-bar').style.width = `${hudStats.maxMp > 0 ? Math.min(100, Math.round((p.mp / hudStats.maxMp) * 100)) : 0}%`;

            const hudShieldText = document.getElementById('hud-shield-text');
            const hudShieldBar = document.getElementById('hud-shield-bar');
            if (hudShieldText && hudShieldBar) {
                if (curShield > 0) {
                    hudShieldText.textContent = `🛡️+${curShield}${curShieldDef > 0 ? `(防${curShieldDef})` : ''}`;
                    hudShieldText.classList.remove('hidden');
                    hudShieldBar.style.width = `${Math.min(100, Math.max(8, Math.round((curShield / derived.maxHp) * 100)))}%`;
                } else {
                    hudShieldText.classList.add('hidden');
                    hudShieldBar.style.width = '0%';
                }
            }

            // 若当前不在战斗中：道路选择界面精简为右上角【药水】【技能书】快捷入口，移除底部冗余按钮
            if (run.phase !== 'battle' || !run.battle) {
                const potCnt = (p.bag.redPotion || 0) + (p.bag.bluePotion || 0) + (p.bag.highRedPotion || 0) + (p.bag.highBluePotion || 0);
                const bookCnt = getTotalSkillBooksCount(p);
                const statusBox = document.getElementById('hud-battle-status-box');
                if (statusBox) {
                    statusBox.classList.remove('guide-pulse');
                    if (run.phase === 'road_select') {
                        statusBox.innerHTML = `
                            <div class="grid grid-cols-2 gap-1.5 h-full items-center">
                                <button id="btn-hud-quick-potion" type="button" class="py-1.5 px-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/50 text-rose-200 font-black text-[11px] flex flex-col items-center justify-center leading-tight active:scale-95 transition">
                                    <span>🧪 药水</span>
                                    <span class="text-[9px] text-rose-300">${potCnt}</span>
                                </button>
                                <button id="btn-hud-quick-book" type="button" class="py-1.5 px-1 rounded-lg bg-amber-950/70 hover:bg-amber-900/80 border border-amber-500/50 text-amber-200 font-black text-[11px] flex flex-col items-center justify-center leading-tight active:scale-95 transition ${p.bag.tutorialSkillBook > 0 ? 'guide-pulse' : ''}">
                                    <span>📘 技能书</span>
                                    <span class="text-[9px] text-amber-300">${bookCnt}</span>
                                </button>
                            </div>
                        `;
                        const qPotBtn = document.getElementById('btn-hud-quick-potion');
                        if (qPotBtn) qPotBtn.onclick = () => {
                            playClickSfx();
                            state.bagActiveTab = 'potions';
                            renderCharModal();
                            document.getElementById('char-modal').classList.remove('hidden');
                        };
                        const qBookBtn = document.getElementById('btn-hud-quick-book');
                        if (qBookBtn) qBookBtn.onclick = () => {
                            playClickSfx();
                            state.bagActiveTab = 'books';
                            renderCharModal();
                            document.getElementById('char-modal').classList.remove('hidden');
                        };
                    } else {
                        statusBox.innerHTML = `
                            <div class="flex items-center justify-between text-[10px] text-slate-300">
                                <span>⚔️攻:<b class="text-rose-300">${derived.atk}</b></span>
                                <span>🛡️防:<b class="text-sky-300">${derived.def}</b></span>
                            </div>
                            <div class="flex items-center justify-between text-[10px] text-slate-300 mt-1">
                                <span>⚡速:<b class="text-emerald-300">${derived.spd}</b></span>
                                <span>🔮精:<b class="text-purple-300">${derived.spi}</b></span>
                            </div>
                        `;
                    }
                }
                const bottomPanel = document.getElementById('hud-bottom-action-panel');
                if (bottomPanel) {
                    if (run.phase === 'road_select') {
                        bottomPanel.innerHTML = '';
                    } else {
                        bottomPanel.innerHTML = `
                            <div class="grid grid-cols-2 gap-2">
                                <button id="btn-dock-open-stats" class="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-black text-xs transition">
                                    👤 角色属性与加点${p.freePoints > 0 ? ` (+${p.freePoints})` : ''}
                                </button>
                                <button id="btn-dock-open-bag" class="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-black text-xs transition">
                                    🎒 喝药与技能书 (${potCnt + bookCnt})
                                </button>
                            </div>
                        `;
                        document.getElementById('btn-dock-open-stats').onclick = () => {
                            playClickSfx();
                            if (typeof notifyInfoCocoonCharModalOpened === 'function') notifyInfoCocoonCharModalOpened();
                            renderCharModal();
                            document.getElementById('char-modal').classList.remove('hidden');
                        };
                        document.getElementById('btn-dock-open-bag').onclick = () => {
                            playClickSfx();
                            if (typeof notifyInfoCocoonCharModalOpened === 'function') notifyInfoCocoonCharModalOpened();
                            renderCharModal();
                            document.getElementById('char-modal').classList.remove('hidden');
                        };
                    }
                }
            }

            const buffContainer = document.getElementById('hud-buff-badges');
            buffContainer.innerHTML = '';
            const b = run.battle;
            const _inBattleNow = !!(b && run.phase === 'battle');
            const _viewRunEl = document.getElementById('view-run');
            if (_viewRunEl) _viewRunEl.classList.toggle('war-god-screen-aura', _inBattleNow && (b.warGodTurns || 0) > 0);
            const _hpCardEl = document.getElementById('hud-hp-card');
            if (_hpCardEl) _hpCardEl.classList.toggle('hp-card-blue-glow', _inBattleNow && ((b.playerThornsTurns || 0) > 0 || (b.playerThornsStanceTurns || 0) > 0));
            const _footerEl = document.getElementById('run-footer-panel');
            if (_footerEl) {
                const _bothRed = _inBattleNow && (b.bloodthirstTurns || 0) > 0 && (b.frenzyTurns || 0) > 0;
                const _oneRed = _inBattleNow && !_bothRed && ((b.bloodthirstTurns || 0) > 0 || (b.frenzyTurns || 0) > 0);
                _footerEl.classList.toggle('warrior-footer-red-2', _bothRed);
                _footerEl.classList.toggle('warrior-footer-red-1', _oneRed);
                _footerEl.classList.toggle('warrior-footer-mist', _inBattleNow && !!b.khorneRageActive);
                _footerEl.classList.toggle('warrior-footer-flame', _inBattleNow && (b.battleFervorTurns || 0) > 0);
            }
            const _buffItems = [];
            const _escAttr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const addBuffBadge = (cls, label, desc, kind = 'buff') => {
                const idx = _buffItems.length;
                _buffItems.push({ label, desc, kind });
                buffContainer.innerHTML += `<button type="button" data-buff-idx="${idx}" class="flex-shrink-0 whitespace-nowrap text-[10px] px-2 py-0.5 rounded border cursor-pointer active:scale-95 transition ${cls}">${label}</button>`;
            };
            if (b && b.infoCocoonActive) {
                addBuffBadge('bg-slate-900 text-slate-400 border-slate-700 font-bold', '🌫️ 状态栏已被【信息茧房】遮蔽', '敌方【信息茧房】正在干扰感官，当前无法查看具体 Buff / Debuff 明细。', 'debuff');
            } else if (b) {
                // 护盾与防御类
                if (curShield > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-400/60 font-black', `🛡️护盾:${curShield}`, `当前拥有 ${curShield} 点护盾，优先替生命值抵挡伤害。${hasPlayerClassPassive(p, 'warrior') ? '（战士【超限】：攻击附加当前护盾 5% 伤害，造成伤害时扣除 5% 护盾，每次行动仅扣一次）' : ''}`, 'shield');
                if ((b.bloodShield || 0) > 0 && (b.bloodShieldTurns || 0) > 0) addBuffBadge('bg-rose-950 text-rose-200 border-rose-400/60 font-bold', `🩸血盾:${b.bloodShield}(${b.bloodShieldTurns}回)`, `独立虚假生命护盾 ${b.bloodShield} 点（剩余 ${b.bloodShieldTurns} 回合），优先替生命承受伤害。`, 'shield');
                if ((b.manaShieldVal || 0) > 0) addBuffBadge('bg-indigo-950 text-indigo-200 border-indigo-400/60 font-bold', `🔮蓝盾:${b.manaShieldVal}`, `法力凝聚的护盾 ${b.manaShieldVal} 点，优先抵挡敌方伤害。`, 'shield');
                if (b.playerDefStance) addBuffBadge('bg-sky-900 text-sky-200 border-sky-400', '🛡️防御+100%(1回)', '防守姿态生效中：本回合防御力 +100%。', 'buff');
                if (b.holdShieldTurns > 0) addBuffBadge('bg-sky-950 text-sky-200 border-sky-400/60', `🛡️持盾(${b.holdShieldTurns}回)`, `【持盾】生效中（剩余 ${b.holdShieldTurns} 回合）：防御力大幅提升并每回合回复生命。`, 'buff');
                if (b.despairShieldTurns > 0) addBuffBadge('bg-sky-950 text-amber-200 border-amber-400/60', `🛡️绝望之盾(${b.despairShieldTurns}回)`, `【绝望之盾】（剩余 ${b.despairShieldTurns} 回合）：每次受击（含 0 伤或护盾吸收）回复 ${b.despairShieldHealPct || 0}% 最大生命。`, 'buff');
                if (b.courtingDeathTurns > 0) addBuffBadge('bg-rose-950 text-amber-200 border-rose-400/60', `😈作死(${b.courtingDeathTurns}回)`, `【作死】姿态（剩余 ${b.courtingDeathTurns} 回合）：以高风险换取爆发增益。`, 'buff');
                if (b.pursuitDmgRedPct > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/60', `🛡️乘胜减伤-${Math.round(b.pursuitDmgRedPct)}%`, `【乘胜追击】后手防护：本回合受到的伤害降低 ${Math.round(b.pursuitDmgRedPct)}%。`, 'buff');
                if (b.playerThornsTurns > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-500/50', `🌵反伤(${b.playerThornsTurns}回)`, `【反伤 Lv.${b.playerThornsLevel || 1}】（剩余 ${b.playerThornsTurns} 回合）：受到攻击时对攻击者造成无视防御反伤。`, 'buff');
                if (b.playerThornsStanceTurns > 0) addBuffBadge('bg-emerald-950 text-emerald-200 border-emerald-400/60', `🌵荆棘防(${b.playerThornsStanceTurns}回)`, `【反伤】附带防御姿态（剩余 ${b.playerThornsStanceTurns} 回合）：额外提升防御力。`, 'buff');
                if (b.superArmorTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-400 font-black', `🛡️霸体(${b.superArmorTurns}回)`, `【霸体】（剩余 ${b.superArmorTurns} 回合）：免疫控制与大多数负面状态。`, 'buff');

                // 追击、连携与高阶职业姿态类
                if (b.synergyStacks > 0 && b.synergyTurns > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/70 font-bold', `⚔️连携×${b.synergyStacks}(${b.synergyTurns}回)`, `【连携】${b.synergyStacks} 层（剩余 ${b.synergyTurns} 回合）：我方（含召唤物）每次攻击额外追加 ${b.synergyStacks} 次金色追击（每次 ${Math.round((b.synergyMult || 1.5) * 100)}% 攻击）。`, 'buff');
                if (b.stressStacks > 0 && b.stressTurns > 0) addBuffBadge('bg-amber-950 text-yellow-200 border-yellow-400/70 font-bold', `⚡应激×${b.stressStacks}(${b.stressTurns}回)`, `【应激】${b.stressStacks} 层（剩余 ${b.stressTurns} 回合）：受击时以蓝色拳影反击敌人（倍率 ${Math.round((b.stressMult || 1.5) * 100)}%×层数）；连携卫士普攻也可同步触发。`, 'buff');
                if (b.pursuitLinkTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-400/70 font-bold', `⚔️追击(${b.pursuitLinkTurns}回)`, `【追击 Lv.${b.pursuitLinkLv || 1}】（剩余 ${b.pursuitLinkTurns} 回合）：每次追击额外追加 ${1 + Math.floor(((b.pursuitLinkLv || 1) - 1) / 5)} 次红色追击。`, 'buff');
                if (b.rapidBurstStacks > 0 && b.rapidBurstTurns > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/70 font-bold', `🏹连发×${b.rapidBurstStacks}(${b.rapidBurstTurns}回)`, `【连发】${b.rapidBurstStacks} 层（剩余 ${b.rapidBurstTurns} 回合）：普攻与射术获得额外连发段数。`, 'buff');
                if (b.battleFervorTurns > 0) addBuffBadge('bg-rose-950 text-amber-300 border-amber-400/70 font-bold', `🔥战意沸腾(${b.battleFervorTurns}回)`, `【战意沸腾 Lv.${b.battleFervorLv || 1}】（剩余 ${b.battleFervorTurns} 回合）：每累计消耗 50% 最大生命，下回合行动次数 +1（当前已累计 ${Math.round(b.battleFervorHpSpentPct || 0)}%）。`, 'buff');
                if (b.warGodTurns > 0) addBuffBadge('bg-rose-950 text-amber-200 border-amber-400 font-black', `🔱战神(${b.warGodTurns}回)`, `【战神姿态 Lv.${b.warGodLv || 1}】（剩余 ${b.warGodTurns} 回合）：行动次数大幅提升、攻击力与吸血大幅加成。`, 'buff');
                if (b.arrowGodTurns > 0) addBuffBadge('bg-sky-950 text-amber-200 border-amber-400 font-black', `🏹箭神(${b.arrowGodTurns}回)`, `【箭神姿态】（剩余 ${b.arrowGodTurns} 回合）：极大强化射术攻击段数与伤害。`, 'buff');
                if (hasPlayerClassPassive(p, 'war_god_demon') && (b.turnPursuitCount || 0) > 0) addBuffBadge('bg-rose-950 text-amber-300 border-rose-400/60', `⚔️乘胜×${b.turnPursuitCount}(+${b.turnPursuitCount * 30}%)`, `【乘胜追击】：本回合已触发 ${b.turnPursuitCount} 次追击，本回合所有伤害 +${b.turnPursuitCount * 30}%。`, 'buff');

                // 常规增益 Buff 类
                if (b.playerHolyHealTurns > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-500/50', `💚圣愈(${b.playerHolyHealTurns}回)`, `【圣愈术】持续治疗（剩余 ${b.playerHolyHealTurns} 回合）：每回合自动回复生命。`, 'buff');
                if (b.slowHealAllyStacks > 0 && b.slowHealAllyTurns > 0) addBuffBadge('bg-emerald-950 text-emerald-200 border-emerald-400/60', `💚缓愈×${b.slowHealAllyStacks}(${b.slowHealAllyTurns}回)`, `【缓愈】${b.slowHealAllyStacks} 层（剩余 ${b.slowHealAllyTurns} 回合）：每回合按层数持续回复生命。`, 'buff');
                if (b.holyRainAllyStacks > 0 && b.holyRainAllyTurns > 0) addBuffBadge('bg-sky-950 text-emerald-200 border-emerald-400/60', `🌧️圣雨×${b.holyRainAllyStacks}(${b.holyRainAllyTurns}回)`, `【圣雨】${b.holyRainAllyStacks} 层（剩余 ${b.holyRainAllyTurns} 回合）：每回合持续为我方提供治疗。`, 'buff');
                if (b.piercingTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `🏹穿甲(${b.piercingTurns}回)`, `【穿甲箭】（剩余 ${b.piercingTurns} 回合）：攻击无视目标部分或全部防御。`, 'buff');
                if (b.arrowRainTurns > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-500/50', `🌧️箭雨(${b.arrowRainTurns}回)`, `【箭雨 Lv.${b.arrowRainLv || 1}】（剩余 ${b.arrowRainTurns} 回合）：普攻强化并溅射场上其他敌人。`, 'buff');
                if (b.bloodthirstTurns > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/50', `🩸嗜血+${b.bloodthirstPct}%(${b.bloodthirstTurns > 50 ? '永' : b.bloodthirstTurns + '回'})`, `【嗜血】（${b.bloodthirstTurns > 50 ? '持续至本战结束' : `剩余 ${b.bloodthirstTurns} 回合`}）：攻击吸血 +${b.bloodthirstPct}%。`, 'buff');
                if (b.frenzyTurns > 0) addBuffBadge('bg-rose-950 text-amber-300 border-rose-500/50', `🔥暴怒+${b.frenzyAtkPct}%(${b.frenzyTurns}回)`, `【暴怒】（剩余 ${b.frenzyTurns} 回合）：攻击力 +${b.frenzyAtkPct}%，吸血 +${b.frenzyLifestealPct || 0}%。`, 'buff');
                if (b.tauntDefTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `📣嘲讽防+${b.tauntDefPct}%(${b.tauntDefTurns}回)`, `【嘲讽】防御强化（剩余 ${b.tauntDefTurns} 回合）：防御力 +${b.tauntDefPct}%。`, 'buff');
                if (b.empowerTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `⬆️强化×${b.empowerStacks || 1}(+${b.empowerPct}%/${b.empowerTurns}回)`, `【强化】${b.empowerStacks || 1} 层（剩余 ${b.empowerTurns} 回合）：我方与召唤物属性/伤害 +${b.empowerPct}%。`, 'buff');
                if (b.stealthTurns > 0) addBuffBadge('bg-purple-950 text-purple-300 border-purple-500/50', `🌑隐身(${b.stealthTurns}回)`, `【隐身】（剩余 ${b.stealthTurns} 回合）：极难被敌方锁定，普攻或特定技能可触发隐身联动。`, 'buff');
                if (b.skillfulForceCharges > 0) addBuffBadge('bg-cyan-950 text-cyan-300 border-cyan-500/50', `🌀巧劲免伤×${b.skillfulForceCharges}次`, `【巧劲】：可完全免疫接下来的 ${b.skillfulForceCharges} 次伤害。`, 'buff');
                if (b.allHitBlockCharges > 0) addBuffBadge('bg-purple-950 text-purple-300 border-purple-400/60', `🌑全免伤×${b.allHitBlockCharges}次`, `【庇佑 / 人剑合一】：可完全无视接下来的 ${b.allHitBlockCharges} 次敌方攻击。`, 'buff');
                if (b.phantomMirageCharges > 0) addBuffBadge('bg-purple-950 text-purple-200 border-purple-400/60', `👻幻影×${b.phantomMirageCharges}次`, `【虚影】：剩余 ${b.phantomMirageCharges} 次闪避/替身免伤。`, 'buff');
                if (b.occasionalMissCharges > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/60', `🎯失误×${b.occasionalMissCharges}次`, `【偶尔失误】：接下来 ${b.occasionalMissCharges} 次攻击降低伤害但回复精准值。`, 'buff');
                if (b.swordMarkStacks > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-500/50', `🗡️剑印×${b.swordMarkStacks}`, `【剑印】${b.swordMarkStacks} 层：每层使伤害 +20%（当前总计 +${b.swordMarkStacks * 20}%）。`, 'buff');
                if (b.khorneRageActive) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/50', `😡恐虐Lv.${b.khorneRageLv}`, `【恐虐 Lv.${b.khorneRageLv}】：常驻高额吸血，且每损失 5% 生命额外提升攻击力与速度。`, 'buff');
                if (b.bloodAuraStacks > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/50', `🩸血环×${b.bloodAuraStacks}`, `【血环】${b.bloodAuraStacks} 层：持续汲取敌方生命并回复自身。`, 'buff');
                if (b.infiniteVitalityHpPct > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-500/50', `🔥血气+${b.infiniteVitalityHpPct}%`, `【气血冲天 / 无限血气】：本场战斗最大生命上限永久 +${b.infiniteVitalityHpPct}%。`, 'buff');
                if (b.slipperyFootTurns > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-500/50', `💨脚滑+${b.slipperyFootEvaPct}%(${b.slipperyFootTurns}回)`, `【脚底抹油】（剩余 ${b.slipperyFootTurns} 回合）：闪避大幅提升 +${b.slipperyFootEvaPct}%。`, 'buff');
                if (b.condenseTurns > 0) addBuffBadge('bg-cyan-950 text-cyan-300 border-cyan-400', `🌀凝聚(${b.condenseTurns}回)`, `【凝聚】（剩余 ${b.condenseTurns} 回合）：大幅提升下一次或期间内技能伤害。`, 'buff');
                if (b.swiftMotionTurns > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-400', `💨速动(${b.swiftMotionTurns}回)`, `【速动】（剩余 ${b.swiftMotionTurns} 回合）：提升速度并可触发额外速度追击。`, 'buff');
                if (b.immortalCultTurns > 0) addBuffBadge('bg-indigo-950 text-cyan-200 border-cyan-400/60', `☯️修仙(${b.immortalCultTurns}回)`, `【修仙】（剩余 ${b.immortalCultTurns} 回合）：每回合提升修为与真气属性。`, 'buff');
                if (b.palmQiTurns > 0) addBuffBadge('bg-cyan-950 text-cyan-200 border-cyan-400/60', `☯️掌气(${b.palmQiTurns}回)`, `【掌气】（剩余 ${b.palmQiTurns} 回合）：消耗真气时按比例自动回复真气。`, 'buff');
                if (b.finishingBlowTurns > 0) addBuffBadge('bg-rose-950 text-rose-200 border-rose-400/60', `💀补刀(${b.finishingBlowTurns}回)`, `【补刀 Lv.${b.finishingBlowLv || 1}】（剩余 ${b.finishingBlowTurns} 回合）：释放主动技能后，若目标血量低于 ${5 + ((b.finishingBlowLv || 1) - 1)}% 则直接斩杀。`, 'buff');
                if (b.hitInterceptTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-400', `🎯拦截(${b.hitInterceptTurns}回)`, `【命中拦截】（剩余 ${b.hitInterceptTurns} 回合）：受击时尝试拦截并反击敌人。`, 'buff');
                if (b.precisionHitActive) addBuffBadge('bg-rose-950 text-rose-300 border-rose-400', '🎯精准命中', '【精准命中】：攻击附加「当前精准值 × 命中」的额外伤害。', 'buff');
                if (b.battleSenseTurns > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-400', `⚡战意+${b.battleSenseEvaPct}%(${b.battleSenseTurns}回)`, `【战斗意识】（剩余 ${b.battleSenseTurns} 回合）：闪避提升 +${b.battleSenseEvaPct}%。`, 'buff');
                if (b.allyChainLinked) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-400', '⛓️友方锁链', '【锁链】：已与友方单位建立链接，分摊或共享部分增益。', 'buff');
                if (b.playerChainTurns > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/60', `⛓️锁链(${b.playerChainTurns}回)`, `【锁链】（剩余 ${b.playerChainTurns} 回合）：锁链状态生效中。`, 'buff');
                if (b.rapidReloadCharges > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `🏹快装×${b.rapidReloadCharges}次`, `【快速装填】：接下来 ${b.rapidReloadCharges} 次弩炮普攻仅消耗 1 次行动。`, 'buff');
                if ((b.quickReloadBuffTurns || 0) > 0 || (b.quickReloadTurns || 0) > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/60', `🔄快速装弹(${Math.max(b.quickReloadBuffTurns || 0, b.quickReloadTurns || 0)}回)`, `【快速装弹】（剩余 ${Math.max(b.quickReloadBuffTurns || 0, b.quickReloadTurns || 0)} 回合）：每回合自动补充精准值。`, 'buff');
                if (b.meditationTurns > 0 || b.meditationSpiPct > 0) addBuffBadge('bg-indigo-950 text-indigo-300 border-indigo-500/50', `🧘冥想${b.meditationSpiPct > 0 ? `+${b.meditationSpiPct}%` : ''}${b.meditationTurns > 0 ? `(${b.meditationTurns}回)` : ''}`, `【冥想】：精神强度 +${b.meditationSpiPct || 0}%${b.meditationTurns > 0 ? `（剩余 ${b.meditationTurns} 回合）` : ''}，并加速魔力回复。`, 'buff');
                if (b.magicEnvStacks > 0) addBuffBadge('bg-indigo-950 text-sky-200 border-indigo-400/60', `🔮魔境×${b.magicEnvStacks}`, `【魔力环境】${b.magicEnvStacks} 层：每层精神 +20%（当前 +${b.magicEnvStacks * 20}%）；若某回合未使用攻击技能则清零。`, 'buff');
                if (b.shadowStealthStacks > 0) addBuffBadge('bg-purple-950 text-purple-200 border-purple-400/60', `🌑潜行×${b.shadowStealthStacks}`, `【影子操控】${b.shadowStealthStacks} 层：每层速度 +100%（当前 +${b.shadowStealthStacks * 100}%），退出隐身清零。`, 'buff');
                if (b.rapidFireStacks > 0) addBuffBadge('bg-amber-950 text-amber-200 border-amber-400/60', `🔫速射×${b.rapidFireStacks}`, `【速射】${b.rapidFireStacks} 层：持续提升攻击频率与速度。`, 'buff');
                if (b.shadowFlurrySpiPct > 0) addBuffBadge('bg-purple-950 text-purple-300 border-purple-500/50', `🌑影狂精+${b.shadowFlurrySpiPct}%`, `【影狂】：精神强度 +${b.shadowFlurrySpiPct}%。`, 'buff');
                if (b.conscienceAllStatPct > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `✨无愧全+${b.conscienceAllStatPct}%`, `【问心无愧】：全属性 +${b.conscienceAllStatPct}%。`, 'buff');
                if (b.playerStrBuff > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/50', `💪力量+${b.playerStrBuff}`, `力量增益：攻击力额外 +${b.playerStrBuff}。`, 'buff');
                if (b.mindSyncBonus > 0) addBuffBadge('bg-indigo-950 text-indigo-300 border-indigo-500/50', `🧠同步+${b.mindSyncBonus}`, `精神同步增益：精神强度额外 +${b.mindSyncBonus}。`, 'buff');

                // 高阶专属增益与庇护类
                if (b.lifeDeathLineTurns > 0) addBuffBadge('bg-rose-950 text-amber-200 border-amber-400 font-black', `⚔️生死一线(${b.lifeDeathLineTurns}回)`, `【生死一线】（剩余 ${b.lifeDeathLineTurns} 回合）：濒死时触发高额反制或保命效果。`, 'buff');
                if (b.mindPurifyTurns > 0 && b.mindPurifyCharges > 0) addBuffBadge('bg-cyan-950 text-cyan-200 border-cyan-400', `✨心灵庇护×${b.mindPurifyCharges}(${b.mindPurifyTurns}回)`, `【心灵庇护】（剩余 ${b.mindPurifyCharges} 次 / ${b.mindPurifyTurns} 回合）：抵挡负面状态与精神打击。`, 'buff');
                if (b.holyBlessingStacks > 0 && b.holyBlessingTurns > 0) addBuffBadge('bg-amber-950 text-yellow-200 border-yellow-300 font-bold', `👼神圣庇佑×${b.holyBlessingStacks}(${b.holyBlessingTurns}回)`, `【神圣庇佑】${b.holyBlessingStacks} 层（剩余 ${b.holyBlessingTurns} 回合）：提供高额神圣防护与属性加成。`, 'buff');
                if ((b.eternalAnchorRevives || 0) > 0) addBuffBadge('bg-sky-950 text-sky-200 border-sky-400 font-bold', `⚓锚点×${b.eternalAnchorRevives}`, `【永恒锚点】：死亡时满血复活并无敌 1 回合（剩余 ${b.eternalAnchorRevives} 次）。`, 'buff');
                if ((b.brightFutureTurns || 0) > 0) addBuffBadge('bg-emerald-950 text-emerald-200 border-emerald-400', `🌟未来可期(${b.brightFutureTurns}回)`, `【未来可期】（剩余 ${b.brightFutureTurns} 回合）：持续强化后续回合收益。`, 'buff');
                if ((b.shadowDevourTurns || 0) > 0) addBuffBadge('bg-purple-950 text-purple-200 border-purple-400', `🌑噬影(${b.shadowDevourTurns}回)`, `【噬影】（剩余 ${b.shadowDevourTurns} 回合）：强化暗影系伤害与吸收效果。`, 'buff');
                if ((b.dharmaBodyTurns || 0) > 0) addBuffBadge('bg-indigo-950 text-amber-200 border-amber-400 font-bold', `✨法神姿态(${b.dharmaBodyTurns}回)`, `【法神姿态】（剩余 ${b.dharmaBodyTurns} 回合）：按精神强度大幅减免受到的伤害。`, 'buff');
                if (b.demonRealmActive) addBuffBadge('bg-fuchsia-950 text-fuchsia-200 border-fuchsia-400', `😈魔界领域-${b.demonRealmPeakStacks || 0}%`, `【魔界领域】：削弱敌方属性（当前最高削弱 ${b.demonRealmPeakStacks || 0}%）。`, 'buff');
                if ((b.qiShield || 0) > 0) addBuffBadge('bg-cyan-950 text-cyan-200 border-cyan-400 font-bold', `💨真气护盾:${b.qiShield}`, `【真气护盾】${b.qiShield} 点：优先抵挡伤害，并受气道被动防御加成。`, 'shield');
                if ((b.pureSwordStacks || 0) > 0 && (b.pureSwordTurns || 0) > 0) addBuffBadge('bg-rose-950 text-amber-200 border-amber-400 font-bold', `⚔️剑×${b.pureSwordStacks}(${b.pureSwordTurns}回)`, `【剑】${b.pureSwordStacks} 层（剩余 ${b.pureSwordTurns} 回合）：大幅提升剑道伤害。`, 'buff');
                if ((b.pureDaoTurns || 0) > 0) addBuffBadge('bg-teal-950 text-teal-200 border-teal-400 font-bold', `☯️道(${b.pureDaoTurns}回)`, `【道】（剩余 ${b.pureDaoTurns} 回合）：免疫绝大多数控制与负面压制。`, 'buff');

                // 负面 Debuff 类
                if (b.playerBleedStacks > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/60', `🩸流血×${b.playerBleedStacks}`, `【流血】${b.playerBleedStacks} 层：每回合结算持续流血伤害。`, 'debuff');
                if (b.playerPoisonStacks > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-500/60', `🐸剧毒×${b.playerPoisonStacks}${b.playerPoisonTurns > 0 ? `(${b.playerPoisonTurns}回)` : ''}`, `【剧毒】${b.playerPoisonStacks} 层${b.playerPoisonTurns > 0 ? `（剩余 ${b.playerPoisonTurns} 回合）` : ''}：每回合受到持续毒素伤害。`, 'debuff');
                if (b.playerBloodPoisonTurns > 0) addBuffBadge('bg-rose-950 text-rose-200 border-rose-500/60', `🩸血毒(${b.playerBloodPoisonTurns}回)`, `【血毒】（剩余 ${b.playerBloodPoisonTurns} 回合）：削弱生命回复并造成持续伤害。`, 'debuff');
                if (b.playerMiasmaStacks > 0) addBuffBadge('bg-purple-950 text-purple-300 border-purple-500/60', `👻蔓延×${b.playerMiasmaStacks}`, `【鬼瘴/蔓延】${b.playerMiasmaStacks} 层：每回合造成持续侵蚀伤害。`, 'debuff');
                if (b.playerPlagueStacks > 0) addBuffBadge('bg-emerald-950 text-lime-300 border-lime-500/60', `☣️瘟疫×${b.playerPlagueStacks}`, `【瘟疫】${b.playerPlagueStacks} 层：每回合造成瘟疫伤害并可能随层数加剧。`, 'debuff');
                if (b.playerFamineStacks > 0) addBuffBadge('bg-amber-950 text-orange-300 border-orange-500/60', `🍖饥荒×${b.playerFamineStacks}`, `【饥荒】${b.playerFamineStacks} 层：削减自身主属性直到战斗结束。`, 'debuff');
                if (b.playerGuidedStacks > 0) addBuffBadge('bg-purple-950 text-fuchsia-300 border-fuchsia-500/60', `👁️引导×${b.playerGuidedStacks}`, `【引导】${b.playerGuidedStacks} 层：每回合触发敌方额外引导打击。`, 'debuff');
                if (b.playerHighTempStacks > 0) addBuffBadge('bg-rose-950 text-orange-300 border-orange-500/60', `🔥高温×${b.playerHighTempStacks}`, `【高温】${b.playerHighTempStacks} 层：每回合造成高温灼烧伤害。`, 'debuff');
                if (b.playerHypoStacks > 0) addBuffBadge('bg-sky-950 text-cyan-300 border-cyan-500/60', `❄️失温×${b.playerHypoStacks}`, `【失温】${b.playerHypoStacks} 层：每回合造成失温伤害并压制行动效率。`, 'debuff');
                if (b.playerImbalanceStacks > 0) addBuffBadge('bg-purple-950 text-rose-300 border-rose-500/60', `⚖️失衡×${b.playerImbalanceStacks}`, `【失衡】${b.playerImbalanceStacks} 层：属性失衡，降低攻防稳定性。`, 'debuff');
                if (b.playerBurnDebuffTurns > 0) addBuffBadge('bg-rose-950 text-orange-200 border-orange-500', `🔥烧伤(${b.playerBurnDebuffTurns}回)`, `【烧伤】（剩余 ${b.playerBurnDebuffTurns} 回合）：每回合受到灼烧伤害。`, 'debuff');
                if ((b.playerMetalStacks || 0) > 0) addBuffBadge('bg-amber-950 text-yellow-300 border-yellow-500/60', `⚔️金×${b.playerMetalStacks}/5`, `敌方五行【金】${b.playerMetalStacks}/5 层：叠满 5 层将触发高额破甲易伤。`, 'debuff');
                if ((b.playerMetalVulnTurns || 0) > 0) addBuffBadge('bg-rose-950 text-yellow-200 border-yellow-400', `💥金易伤+30%(${b.playerMetalVulnTurns}回)`, `【金行易伤】（剩余 ${b.playerMetalVulnTurns} 回合）：受到的所有伤害 +30%。`, 'debuff');
                if ((b.playerWoodStacks || 0) > 0) addBuffBadge('bg-emerald-950 text-emerald-300 border-emerald-500/60', `🌿木×${b.playerWoodStacks}/5`, `敌方五行【木】${b.playerWoodStacks}/5 层：叠满 5 层将触发敌方强力回春或寄生效果。`, 'debuff');
                if ((b.playerWaterStacks || 0) > 0) addBuffBadge('bg-sky-950 text-sky-300 border-sky-500/60', `💧水×${b.playerWaterStacks}/5`, `敌方五行【水】${b.playerWaterStacks}/5 层：叠满 5 层将触发水行连击或暗流。`, 'debuff');
                if ((b.playerEnemyFireStacks || 0) > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/60', `🔥火×${b.playerEnemyFireStacks}/5`, `敌方五行【火】${b.playerEnemyFireStacks}/5 层：叠满 5 层将爆发高额火焰伤害。`, 'debuff');
                if ((b.playerEarthStacks || 0) > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/60', `🪨土×${b.playerEarthStacks}/5`, `敌方五行【土】${b.playerEarthStacks}/5 层：叠满 5 层将触发土行重压震击。`, 'debuff');
                if (b.playerUndercurrentTurns > 0) addBuffBadge('bg-sky-950 text-cyan-200 border-cyan-500', `🌊暗流(${b.playerUndercurrentTurns}回)`, `【暗流】（剩余 ${b.playerUndercurrentTurns} 回合）：每回合造成持续暗流伤害。`, 'debuff');
                if (b.enemyManaMarkStacks > 0) addBuffBadge('bg-indigo-950 text-indigo-300 border-indigo-500/60', `💥印记×${b.enemyManaMarkStacks}/4`, `【魔力印记】${b.enemyManaMarkStacks}/4 层：叠满 4 层将引爆造成高额伤害。`, 'debuff');
                if (b.enemyManaFlushStacks > 0) addBuffBadge('bg-indigo-950 text-sky-300 border-sky-500/60', `🌊冲刷×${b.enemyManaFlushStacks}`, `【魔力冲刷】${b.enemyManaFlushStacks} 层：持续压制并消耗魔力/属性。`, 'debuff');
                if (b.kingWeakenPct > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/60', `👑威压-${b.kingWeakenPct}%`, `【王之威压】：全属性固定下降 -${b.kingWeakenPct}%。`, 'debuff');
                if (b.playerSpdDebuffPct > 0) addBuffBadge('bg-rose-950 text-rose-300 border-rose-500/60', `🐺减速-${b.playerSpdDebuffPct}%`, `【减速】：速度下降 -${b.playerSpdDebuffPct}%。`, 'debuff');
                if (b.playerGayDebuff) addBuffBadge('bg-pink-950 text-pink-300 border-pink-500/60', `🌈gay(${b.gayTriggeredThisRound || 0}/${b.playerGayDebuff.maxTriggers})`, `特殊负面状态（本回合已触发 ${b.gayTriggeredThisRound || 0}/${b.playerGayDebuff.maxTriggers} 次）。`, 'debuff');
                if (b.forcedTurnBasedTurns > 0) addBuffBadge('bg-amber-950 text-amber-300 border-amber-500/60', `⚖️强制回合(${b.forcedTurnBasedTurns}回)`, `【强制回合制】（剩余 ${b.forcedTurnBasedTurns} 回合）：双方行动次数被强行拉平为回合制。`, 'debuff');
                if (b.playerDimPenalty && Object.keys(b.playerDimPenalty).length > 0) {
                    addBuffBadge('bg-purple-950 text-purple-300 border-purple-500/60', '🌑终末削弱', '【终末削弱】：受到维度/终末法则压制，部分属性降低。', 'debuff');
                }
                if (b.precMaxPenalty > 0 && isPrecisionPlayer(p)) {
                    addBuffBadge('bg-rose-950 text-amber-300 border-amber-500/60', `🎯精准上限-${b.precMaxPenalty}`, `【巧劲透支】：本场战斗精准上限降低 ${b.precMaxPenalty} 点（当前上限 ${hudStats.maxMp}，最低保底 5 点，脱战后自动恢复）。`, 'debuff');
                }
            }
            if (run.forcedMonsterChoicesLeft > 0) {
                addBuffBadge('bg-purple-900/60 text-purple-300 border-purple-500/40', `⚠️必遇怪×${run.forcedMonsterChoicesLeft}`, `接下来 ${run.forcedMonsterChoicesLeft} 层选择道路时必定遭遇战斗。`, 'debuff');
            }
            if (run.forcedOtherworldChoicesLeft > 0) {
                addBuffBadge('bg-indigo-950 text-indigo-300 border-indigo-500/40', `🌌迷失×${run.forcedOtherworldChoicesLeft}`, `接下来 ${run.forcedOtherworldChoicesLeft} 层将被拉入异界路线。`, 'debuff');
            }
            buffContainer.onclick = (ev) => {
                const btn = ev.target && ev.target.closest ? ev.target.closest('[data-buff-idx]') : null;
                if (!btn) return;
                const item = _buffItems[Number(btn.getAttribute('data-buff-idx'))];
                if (!item) return;
                if (typeof playClickSfx === 'function') playClickSfx();
                const modal = document.getElementById('buff-detail-modal');
                const titleEl = document.getElementById('buff-detail-title');
                const descEl = document.getElementById('buff-detail-desc');
                const kindEl = document.getElementById('buff-detail-kind');
                if (titleEl) titleEl.textContent = item.label;
                if (descEl) descEl.textContent = item.desc;
                if (kindEl) {
                    if (item.kind === 'debuff') {
                        kindEl.textContent = '负面 Debuff';
                        kindEl.className = 'text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 bg-rose-950 text-rose-300 border border-rose-500/50';
                    } else if (item.kind === 'shield') {
                        kindEl.textContent = '护盾';
                        kindEl.className = 'text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 bg-sky-950 text-sky-300 border border-sky-500/50';
                    } else {
                        kindEl.textContent = '增益 Buff';
                        kindEl.className = 'text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 bg-emerald-950 text-emerald-300 border border-emerald-500/50';
                    }
                }
                if (modal) modal.classList.remove('hidden');
            };

            const summonsBox = document.getElementById('hud-summons-box');
            if (summonsBox) {
                const visibleSummons = (run.battle && run.battle.summons) ? run.battle.summons.filter(s => s.hp > 0 || s.type === 'paladin') : [];
                if (visibleSummons.length > 0) {
                    summonsBox.className = 'flex flex-nowrap overflow-x-auto gap-1.5 pb-1 scroll-container';
                    const sEmpMult = 1 + (run.battle.empowerTurns > 0 ? (run.battle.empowerPct || 0) / 100 : 0);
                    const combatSpd = getCombatPlayerStats(run.battle).spd;
                    summonsBox.innerHTML = visibleSummons.map(s => {
                        const isAlive = s.hp > 0;
                        const isControlling = run.battle.activeActorUid === s.uid && isAlive;
                        const dispAtk = Math.round(s.atk * sEmpMult);
                        const dispSpd = s.type === 'paladin' ? combatSpd : Math.round(s.spd * sEmpMult);
                        const empTag = sEmpMult > 1 ? ' text-emerald-300 font-bold' : '';
                        const tauntBadge = s.tauntTurns > 0 ? ` <span class="text-amber-300">📣(${s.tauntTurns})</span>` : '';
                        return `
                            <div data-sum-uid="${s.uid}" class="hud-summon-card flex-shrink-0 w-[148px] p-1.5 rounded-lg border text-[10px] cursor-pointer transition ${
                                !isAlive
                                    ? 'bg-slate-950/60 border-slate-800 text-slate-600'
                                    : (isControlling ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow' : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-500/50')
                            }">
                                <div class="flex items-center justify-between font-bold gap-1">
                                    <span class="truncate">${isControlling ? '🎮' : '🐾'}${s.name} Lv.${s.level}${tauntBadge}</span>
                                    <span class="flex-shrink-0 ${s.actionsLeft > 0 ? 'text-amber-400 font-black' : 'text-slate-400'}">${isAlive ? `行:${s.actionsLeft}` : `复活:${2 - (s.reviveTimer || 0)}`}</span>
                                </div>
                                <div class="flex items-center justify-between text-[9px] text-slate-400 mt-0.5 gap-1">
                                    <span class="truncate">HP:${s.hp}/${s.maxHp}</span>
                                    <span class="flex-shrink-0 ${empTag}">攻:${dispAtk} 速:${dispSpd}</span>
                                </div>
                            </div>
                        `;
                    }).join('');

                    summonsBox.querySelectorAll('.hud-summon-card').forEach(el => {
                        el.onclick = () => {
                            const uid = el.getAttribute('data-sum-uid');
                            const unit = run.battle.summons.find(x => x.uid === uid);
                            if (!unit || unit.hp <= 0) return showToast('该召唤物已阵亡');
                            playClickSfx();
                            run.battle.activeActorUid = (run.battle.activeActorUid === uid) ? 'player' : uid;
                            renderRunView();
                        };
                    });
                } else {
                    summonsBox.innerHTML = '';
                }
            }

            const freePtsBadge = document.getElementById('badge-free-pts');
            if (freePtsBadge) {
                if (p.freePoints > 0) {
                    freePtsBadge.textContent = p.freePoints;
                    freePtsBadge.classList.remove('hidden');
                } else {
                    freePtsBadge.classList.add('hidden');
                }
            }

            const totalItems = p.bag.redPotion + p.bag.bluePotion + (p.bag.highRedPotion || 0) + (p.bag.highBluePotion || 0) + getTotalSkillBooksCount(p);
            const bagBtn = document.getElementById('btn-open-char-modal');
            const bagCntEl = document.getElementById('badge-bag-count');
            if (bagCntEl) bagCntEl.textContent = totalItems;
            if (bagBtn) {
                if (p.bag.tutorialSkillBook > 0) bagBtn.classList.add('guide-pulse');
                else bagBtn.classList.remove('guide-pulse');
            }

            if (run.phase === 'battle') {
                upper.scrollTop = prevUpperScroll;
            }
        }
        function renderVillageStage(upper, run, p, derived) {
            const box = document.createElement('div');
            box.className = 'space-y-3';

            const transferCardsHtml = CLASSES.filter(c => c.id !== 'freelancer' && !c.isAdvanced && !c.isHighTier).map(cls => {
                const isCurrent = p.classId === cls.id;
                const isUnlocked = !!state.unlockedClasses[cls.id];
                return `
                    <div class="p-3 rounded-xl bg-slate-950 border ${isCurrent ? 'border-emerald-500' : 'border-slate-800'} flex items-center justify-between">
                        <div class="pr-2 space-y-0.5">
                            <div class="flex items-center space-x-2">
                                <span class="text-xs font-black text-amber-400">【${cls.name}】</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">能量：${cls.energyName}</span>
                                ${isUnlocked ? '<span class="text-[10px] text-emerald-400">已永久解锁</span>' : ''}
                            </div>
                            <p class="text-[11px] text-slate-400">${cls.passiveText}</p>
                        </div>
                        <button data-trans="${cls.id}" class="btn-village-transfer px-3 py-1.5 rounded-lg text-xs font-black flex-shrink-0 ${
                            isCurrent ? 'bg-slate-800 text-emerald-400 cursor-default' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }">
                            ${isCurrent ? '当前职业' : '200铜币转职'}
                        </button>
                    </div>
                `;
            }).join('');

            box.innerHTML = `
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/50 space-y-1">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-black text-amber-400">🏡 欢迎来到【村庄】（第10关后休整点）</h3>
                        <span class="text-[11px] text-emerald-400">不计入关卡数</span>
                    </div>
                    <p class="text-xs text-slate-300">完成所有休整、采购、卖技能书与初阶转职后，点击底部按钮离开村庄继续前进。</p>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                        <p class="text-xs font-black text-emerald-400">🛏️ 村庄酒店（免费休息）</p>
                        <p class="text-[11px] text-slate-400">立即回满所有生命值与${p.energyName || '蓝量'}</p>
                    </div>
                    <button id="btn-village-hotel" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                        免费休息
                    </button>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
                    <p class="font-black text-amber-400">🛒 村庄商店（买物品 / 回收技能书）</p>
                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-sky-400">📙 一级自选技能书（200铜币）</p>
                            <p class="text-[10px] text-slate-400">可自选学习能学的技能或升级已有技能（最高lv3）</p>
                        </div>
                        <button id="v-buy-select-book" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">购买</button>
                    </div>
                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <span>🧪 红药 / 蓝药（各50铜币）</span>
                        <div class="space-x-1.5">
                            <button id="v-buy-red" class="px-2.5 py-1 rounded-lg bg-rose-500 text-slate-950 font-black">买红药</button>
                            <button id="v-buy-blue" class="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-black">买蓝药</button>
                        </div>
                    </div>
                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-slate-200">🔄 洗点服务（500铜币）</p>
                            <p class="text-[10px] text-slate-400">重置五维加点并返还全部自由属性点</p>
                        </div>
                        <button id="v-buy-respec" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">洗点</button>
                    </div>
                    <div class="p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="font-bold text-slate-200">🎲 天赋重选（1000铜币）</span>
                            <span class="text-[10px] text-amber-400">当前：${TALENTS.find(t => t.id === p.talentId)?.name || ''}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-1.5">
                            ${TALENTS.map(t => `
                                <button data-tal="${t.id}" class="btn-v-talent py-1.5 px-2 rounded-lg text-[11px] font-bold ${
                                    p.talentId === t.id ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40' : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700'
                                }">${t.name}</button>
                            `).join('')}
                        </div>
                    </div>
                    ${buildSellSkillBooksHtml(p)}
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <div>
                        <p class="text-xs font-black text-amber-400">🎓 职业导师（花费200铜币转职）</p>
                        <p class="text-[11px] text-slate-400">转职后永久解锁开局对应职业选择权；等级不变并自动洗点；替换为新职业专属技能，散人阶段公共技能保留。</p>
                    </div>
                    <div class="space-y-2 max-h-56 overflow-y-auto scroll-container pr-1">
                        ${transferCardsHtml}
                    </div>
                </div>

                <button id="btn-leave-village" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-black text-xs shadow-lg">
                    🚪 离开村庄 · 前往第 11 关 ▸
                </button>
            `;

            upper.appendChild(box);

            document.getElementById('btn-village-hotel').onclick = () => {
                playClickSfx();
                const d = computePlayerDerived(p);
                p.hp = d.maxHp;
                p.mp = isPrecisionPlayer(p) ? (p.classId === 'destiny_master' ? 10 : 0) : d.maxMp;
                showToast('🛏️ 已在酒店免费休息，状态已回满！');
                renderRunView();
            };

            document.getElementById('v-buy-select-book').onclick = () => {
                if (p.coins < 200) return showToast('铜币不足 200');
                playClickSfx();
                p.coins -= 200;
                p.bag.selectSkillBook1 = (p.bag.selectSkillBook1 || 0) + 1;
                showToast('购买成功！获得【指定技能书】×1，请打开下方物品栏使用');
                renderRunView();
            };

            document.getElementById('v-buy-red').onclick = () => {
                if (p.coins < 50) return showToast('铜币不足 50');
                playClickSfx();
                p.coins -= 50;
                p.bag.redPotion += 1;
                showToast('购买成功！【红药】+1');
                renderRunView();
            };

            document.getElementById('v-buy-blue').onclick = () => {
                if (p.coins < 50) return showToast('铜币不足 50');
                playClickSfx();
                p.coins -= 50;
                p.bag.bluePotion += 1;
                showToast('购买成功！【蓝药】+1');
                renderRunView();
            };

            document.getElementById('v-buy-respec').onclick = () => {
                if (p.coins < 500) return showToast('铜币不足 500');
                playClickSfx();
                p.coins -= 500;
                respecPlayerStats(p);
                showToast('🔄 洗点成功！所有自由属性点已退还，请打开下方【角色属性】重新分配');
                renderRunView();
            };

            const sellAllBtn = box.querySelector('#btn-sell-all-books');
            if (sellAllBtn) sellAllBtn.onclick = () => sellAllSkillBooks(p);
            box.querySelectorAll('.btn-sell-book').forEach(btn => {
                btn.onclick = () => sellOneSkillBook(p, btn.getAttribute('data-sell-book'));
            });

            box.querySelectorAll('.btn-v-talent').forEach(btn => {
                btn.onclick = () => {
                    const tid = btn.getAttribute('data-tal');
                    if (p.talentId === tid) return showToast('当前已携带该天赋');
                    if (p.coins < 1000) return showToast('铜币不足 1000');
                    playClickSfx();
                    p.coins -= 1000;
                    p.talentId = tid;
                    p.talentIds = [tid];
                    run.rewindLeft = 3;
                    run.doubleLeft = 5;
                    showToast(`🎲 天赋重选成功！已切换为${TALENTS.find(t => t.id === tid)?.name}`);
                    renderRunView();
                };
            });

            box.querySelectorAll('.btn-village-transfer').forEach(btn => {
                btn.onclick = () => {
                    const cid = btn.getAttribute('data-trans');
                    if (p.classId === cid) return;
                    if (p.coins < 200) return showToast('铜币不足 200');
                    playClickSfx();
                    p.coins -= 200;
                    transferPlayerClass(p, cid);
                    const clsName = getClassConfig(cid).name;
                    showToast(`🎓 成功转职为【${clsName}】！已永久解锁该职业开局选择权，并自动完成洗点！`);
                    renderRunView();
                };
            });

            document.getElementById('btn-leave-village').onclick = () => {
                playClickSfx();
                run.rewindLeft = 3;
                run.doubleLeft = 5;
                prepareFloor(11);
                renderRunView();
            };
        }

        function renderTownStage(upper, run, p, derived) {
            const box = document.createElement('div');
            box.className = 'space-y-3';

            // 仅显示当前初阶职业对应的进阶职业（或已转职的当前进阶职业），散人不再显示进阶职业
            const advClasses = CLASSES.filter(c => c.isAdvanced && (c.baseClassId === p.classId || p.classId === c.id));
            const freelancerCls = getClassConfig('freelancer');

            const advCardsHtml = [...advClasses, freelancerCls].map(cls => {
                const isCurrent = p.classId === cls.id;
                const isUnlocked = !!state.unlockedClasses[cls.id];
                const baseClsName = cls.baseClassId ? getClassConfig(cls.baseClassId).name : '通用';
                const canTransferAdv = !cls.isAdvanced || (p.classId === cls.baseClassId && p.level >= 20);

                let btnText = cls.isAdvanced ? '免费进阶转职' : '免费转为散人';
                let btnClass = 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow';
                if (isCurrent) {
                    btnText = '当前职业';
                    btnClass = 'bg-slate-800 text-emerald-400 cursor-default';
                } else if (cls.isAdvanced && !canTransferAdv) {
                    btnText = `🔒需${baseClsName}Lv.20`;
                    btnClass = 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed';
                }

                return `
                    <div class="p-3 rounded-xl bg-slate-950 border ${isCurrent ? 'border-emerald-500' : 'border-purple-500/40'} flex items-center justify-between">
                        <div class="pr-2 space-y-0.5">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-xs font-black text-amber-400">【${cls.name}】</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40">${cls.isAdvanced ? `${baseClsName}满20级进阶·上限80级` : '无上限职业(不可再转进阶)'}</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">能量：${cls.energyName}</span>
                                ${isUnlocked ? '<span class="text-[10px] text-emerald-400">已永久解锁</span>' : ''}
                            </div>
                            <p class="text-[11px] text-slate-300">${cls.passiveText}</p>
                        </div>
                        <button data-adv-trans="${cls.id}" class="btn-town-transfer px-3 py-1.5 rounded-lg text-xs font-black flex-shrink-0 ${btnClass}">
                            ${btnText}
                        </button>
                    </div>
                `;
            }).join('');

            box.innerHTML = `
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-purple-500/60 space-y-1">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-black text-purple-300">🏰 欢迎来到【第 40 关 · 中心城镇】（进阶转职休整点）</h3>
                        <span class="text-[11px] text-emerald-400">不计入关卡数</span>
                    </div>
                    <p class="text-xs text-slate-300">在这里你可以免费休息、购买高级红蓝药与技能破限书、用铜币兑换经验，并转职为强大的【十七大进阶职业】（保留当前等级、解锁 80 级上限、结算全部储存经验并自动免费洗点）！</p>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                        <p class="text-xs font-black text-emerald-400">🛏️ 城镇大酒店（免费休息）</p>
                        <p class="text-[11px] text-slate-400">立即 100% 回满所有生命值与${p.energyName || '蓝量'}</p>
                    </div>
                    <button id="btn-town-hotel" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                        免费休息
                    </button>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
                    <div class="flex items-center justify-between">
                        <p class="font-black text-amber-400">🛒 城镇特化商店</p>
                        <span class="text-[11px] text-amber-300">持有铜币：<b>${p.coins}</b></span>
                    </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-rose-400">🍷 高级红药 / 高级蓝药（各 200 铜币）</p>
                            <p class="text-[10px] text-slate-400">立即回满 100% 生命值 或 100% ${p.energyName || '蓝量'}</p>
                        </div>
                        <div class="space-x-1.5 flex-shrink-0">
                            <button id="t-buy-hred" class="px-2.5 py-1 rounded-lg bg-rose-500 text-slate-950 font-black">买高红(200)</button>
                            <button id="t-buy-hblue" class="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-black">买高蓝(200)</button>
                        </div>
                    </div>
               <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-sky-500/40">
                   <div>
                       <p class="font-bold text-sky-400">📘 二级自选技能书（2000 铜币）</p>
                       <p class="text-[10px] text-slate-400">可学习或升级技能（最高可升至 Lv.6）</p>
                   </div>
                   <button id="t-buy-select2" class="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black">购买(2000)</button>
               </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-emerald-400">📈 经验传授（1000 铜币 = 100 经验）</p>
                            <p class="text-[10px] text-slate-400">当前等级 Lv.${p.level}（经验 ${p.exp} / ${p.maxExp}）</p>
                        </div>
                        <button id="t-buy-exp" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black">买100经验</button>
                    </div>

                    <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                        <div>
                            <p class="font-bold text-amber-400">📕 技能破限书（2000 铜币）</p>
                            <p class="text-[10px] text-slate-400">点击下方任意已学技能，使其等级上限+1并直接升 1 级！</p>
                        </div>
                        <div class="grid grid-cols-2 gap-1.5">
                            ${p.learnedSkills.length > 0 ? p.learnedSkills.map(sk => `
                                <button data-town-lb="${sk.id}" class="btn-town-limit-break p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-left text-[11px]">
                                    <span class="font-black text-amber-300">【${getFormattedSkillName(p, sk.id, sk.name)}】</span>
                                    <span class="text-emerald-400 block text-[10px]">Lv.${sk.level} → Lv.${sk.level + 1} (2000🪙)</span>
                                </button>
                            `).join('') : '<span class="text-[11px] text-slate-500 col-span-2">暂未学习任何技能</span>'}
                        </div>
                    </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-slate-200">🔄 洗点服务（500 铜币）</p>
                            <p class="text-[10px] text-slate-400">重置五维加点并返还全部自由属性点</p>
                        </div>
                        <button id="t-buy-respec" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">洗点</button>
                    </div>

                    <div class="p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="font-bold text-slate-200">🎲 天赋重选（1000 铜币）</span>
                            <span class="text-[10px] text-amber-400">当前：${TALENTS.find(t => t.id === p.talentId)?.name || ''}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-1.5">
                            ${TALENTS.map(t => `
                                <button data-ttal="${t.id}" class="btn-t-talent py-1.5 px-2 rounded-lg text-[11px] font-bold ${
                                    p.talentId === t.id ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40' : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700'
                                }">${t.name}</button>
                            `).join('')}
                        </div>
                    </div>

                    ${buildSellSkillBooksHtml(p)}
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-purple-500/50 space-y-2">
                    <div>
                        <p class="text-xs font-black text-purple-300">🎓 进阶职业大导师（转职对应进阶职业或散人）</p>
                        <p class="text-[11px] text-slate-400">转职进阶职业后：保留当前等级（上限提升至 80 级，每级+2五维/+7自由点）、立即结算卡20级期间储存的经验、自动免费洗点，并习得 3 个上限 6 级的进阶专属技能！</p>
                    </div>
                    <div class="space-y-2 max-h-64 overflow-y-auto scroll-container pr-1">
                        ${advCardsHtml}
                    </div>
                </div>

                <button id="btn-leave-town" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-amber-500 to-yellow-500 text-slate-950 font-black text-xs shadow-lg">
                    🚪 离开城镇 · 前往第 41 关 ▸
                </button>
            `;

            upper.appendChild(box);

            document.getElementById('btn-town-hotel').onclick = () => {
                playClickSfx();
                const d = computePlayerDerived(p);
                p.hp = d.maxHp;
                p.mp = isPrecisionPlayer(p) ? (p.classId === 'destiny_master' ? 10 : 0) : d.maxMp;
                showToast('🛏️ 已在城镇大酒店免费休息，状态已 100% 回满！');
                renderRunView();
            };

            document.getElementById('t-buy-hred').onclick = () => {
                if (p.coins < 200) return showToast('铜币不足 200');
                playClickSfx(); p.coins -= 200;
                p.bag.highRedPotion = (p.bag.highRedPotion || 0) + 1;
                showToast('🍷 购买成功！【高级红药】+1（已存入背包，可在战斗内外随时饮用）！');
                renderRunView();
            };

            document.getElementById('t-buy-hblue').onclick = () => {
                if (p.coins < 200) return showToast('铜币不足 200');
                playClickSfx(); p.coins -= 200;
                p.bag.highBluePotion = (p.bag.highBluePotion || 0) + 1;
                showToast('🍷 购买成功！【高级蓝药】+1（已存入背包，可在战斗内外随时饮用）！');
                renderRunView();
            };

       document.getElementById('t-buy-select2').onclick = () => {
           if (p.coins < 2000) return showToast('铜币不足 2000');
           playClickSfx(); p.coins -= 2000;
           p.bag.selectSkillBook2 = (p.bag.selectSkillBook2 || 0) + 1;
           showToast('📘 购买成功！获得【二级自选技能书】×1（上限Lv.6）！');
           renderRunView();
       };

            document.getElementById('t-buy-exp').onclick = () => {
                if (p.coins < 1000) return showToast('铜币不足 1000');
                playClickSfx(); p.coins -= 1000;
                gainExp(p, 100);
                showToast('📈 购买成功！获得 100 点经验值！');
                renderRunView();
            };

            box.querySelectorAll('.btn-town-limit-break').forEach(btn => {
                btn.onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    const skId = btn.getAttribute('data-town-lb');
                    const sk = p.learnedSkills.find(s => s.id === skId);
                    if (!sk) return;
                    const _lbUnupg = new Set(['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity']);
                    const _lbCfg = ALL_SKILLS[sk.id];
                    if (_lbUnupg.has(sk.id) || (_lbCfg && _lbCfg.maxLevelBase === 1) || (sk.id === 'pure_dao' && !p.isAwakened)) return showToast('【' + sk.name + '】为不可升级技能！');
                    playClickSfx();
                    p.coins -= 2000;
                    const baseCap = getClassConfig(p.classId).isHighTier ? 15 : ((ALL_SKILLS[sk.id] && ALL_SKILLS[sk.id].isAdvSkill) ? 6 : 3);
                    sk.maxCap = Math.max(baseCap, sk.maxCap || baseCap) + 1;
                    sk.level += 1;
                    showToast(`📕 技能破限成功！【${getFormattedSkillName(p, sk.id, sk.name)}】等级上限+1并直接升至 Lv.${sk.level}！`);
                    renderRunView();
                };
            });

            document.getElementById('t-buy-respec').onclick = () => {
                if (p.coins < 500) return showToast('铜币不足 500');
                playClickSfx(); p.coins -= 500;
                respecPlayerStats(p);
                showToast('🔄 洗点成功！所有自由属性点已退还，请打开下方【角色属性】重新分配');
                renderRunView();
            };

            box.querySelectorAll('.btn-t-talent').forEach(btn => {
                btn.onclick = () => {
                    const tid = btn.getAttribute('data-ttal');
                    if (p.talentId === tid) return showToast('当前已携带该天赋');
                    if (p.coins < 1000) return showToast('铜币不足 1000');
                    playClickSfx(); p.coins -= 1000;
                    p.talentId = tid;
                    p.talentIds = [tid];
                    run.rewindLeft = 3;
                    run.doubleLeft = 5;
                    showToast(`🎲 天赋重选成功！已切换为${TALENTS.find(t => t.id === tid)?.name}`);
                    renderRunView();
                };
            });

            const sellAllBtn = box.querySelector('#btn-sell-all-books');
            if (sellAllBtn) sellAllBtn.onclick = () => sellAllSkillBooks(p);
            box.querySelectorAll('.btn-sell-book').forEach(btn => {
                btn.onclick = () => sellOneSkillBook(p, btn.getAttribute('data-sell-book'));
            });

            box.querySelectorAll('.btn-town-transfer').forEach(btn => {
                btn.onclick = () => {
                    const cid = btn.getAttribute('data-adv-trans');
                    if (p.classId === cid) return;
                    const targetCls = getClassConfig(cid);

                    // 严格校验：进阶职业必须由对应的下位初阶职业满 20 级才可转职
                    if (targetCls && targetCls.isAdvanced) {
                        const baseName = getClassConfig(targetCls.baseClassId).name;
                        if (p.classId !== targetCls.baseClassId) {
                            playClickSfx();
                            return showToast(`🔒 只有【${baseName}】可以进阶转职为【${targetCls.name}】！`);
                        }
                        if (p.level < 20) {
                            playClickSfx();
                            return showToast(`🔒 进阶条件不足：需要【${baseName}】达到满级 Lv.20（当前 Lv.${p.level}）才可转职！`);
                        }
                    }

                    playClickSfx();
                    transferPlayerClass(p, cid);
                    showToast(targetCls.isAdvanced
                        ? `🎓 成功进阶转职为【${targetCls.name}】！已开启80级上限、结算储存经验并自动免费洗点！`
                        : `🎓 已转职为【${targetCls.name}】并自动免费洗点（注意：散人无法再转职进阶职业）！`);
                    renderRunView();
                };
            });

            document.getElementById('btn-leave-town').onclick = () => {
                playClickSfx();
                run.rewindLeft = 3;
                run.doubleLeft = 5;
                prepareFloor(41);
                renderRunView();
            };
        }

        // 新增【圣地】休整与高级职业【万法天尊】转职函数（放在 renderTownStage 函数正下方）：
        function renderSanctuaryStage(upper, run, p, derived) {
            const box = document.createElement('div');
            box.className = 'space-y-3';

            const highClasses = CLASSES.filter(c => c.isHighTier);
            const curCls = getClassConfig(p.classId);
            const hasAchUnlock = !!(state.highTierClassUnlocked || (state.unlockedAchievements && state.unlockedAchievements['ach_tut_hell']));
            const canTransferFromAdv = !!(curCls && curCls.isAdvanced);

            // 150 层之后圣地 10% 概率刷出醒目【高级职业觉醒祭坛】（按当前层缓存防重绘刷新）
            if (run.floor >= 150 && run.sanctuaryAwakenRolledFloor !== run.floor) {
                run.sanctuaryAwakenRolledFloor = run.floor;
                run.sanctuaryAwakenAvailable = Math.random() < 0.10;
            }
            const showAwakenPortal = !!(run.floor >= 150 && run.sanctuaryAwakenAvailable && curCls && curCls.isHighTier && !p.isAwakened);
            const awakenPortalHtml = showAwakenPortal ? `
                <div class="p-4 rounded-2xl bg-gradient-to-r from-amber-900/90 via-fuchsia-900/80 to-amber-900/90 border-2 border-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.55)] animate-pulse space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="text-sm font-black text-yellow-200">🌟 【稀有奇遇 · 至高职业觉醒祭坛】 🌟</span>
                        <span class="text-[10px] px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 font-black">150层+ 10%触发</span>
                    </div>
                    <p class="text-xs text-amber-100 leading-relaxed">
                        神光降临！你的高级职业【${curCls.name}】可立即觉醒：等级上限提升至 <b class="text-yellow-300">${curCls.id === 'wanfa_tianzun' ? '300级（觉醒200+天尊100）' : '200级'}</b>，
                        ${({
                            wanfa_tianzun: '【万法】额外解锁全技能等级上限 +10！',
                            war_god_demon: '【乘胜追击】后手减伤跃升至 95%+100%血盾，开局自动触发【战神】！',
                            arrow_sun_moon: '【日月同陨】连发+3、装弹100%无视防闪、速度就是力量3段×1.5，开局自动【箭神】！',
                            holy_angel: '【神圣】反转所有伤害与减属性类Debuff，【神圣庇佑】期间被挂Debuff持续无限且不爆发！',
                            eternal_anchor: '【锚点】复活次数再 +3（共 5 次），开局自动获得一层【未来可期】！',
                            dual_slayer: '【双面】继承两个下位进阶职业天赋与全部被动，且三个下位职业被动效果 ×2！',
                            fantasy_archgod: '【法身】开局自动获得且每 15 级持续+1回合，【魔界领域】永不消失且随峰值增强！',
                            qi_sovereign: '【气压】真气上限再+100%、每回合回复再+5%，且所有回气同步回血、溢出同样计入【真气护盾】！',
                            pure_sword_dao: '【剑】等级上限+30、初始等级+10、每10级多叠1层；【道】解锁升级，每3级持续+1回合！',
                            destiny_master: '【命运】跃升至 99% 天衍四九（固定留1%不利），【命中注定】解锁无限连击！'
                        }[curCls.id] || '至高觉醒神通全面解放！')}
                    </p>
                    <button id="btn-sanctuary-awaken" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-300 text-slate-950 font-black text-sm shadow-xl active:scale-95 transition">
                        ⚡ 立即觉醒【${curCls.name}·觉醒】
                    </button>
                </div>
            ` : '';

            const highCardsHtml = highClasses.map(cls => {
                const isCurrent = p.classId === cls.id;
                const isUnlocked = !!state.unlockedClasses[cls.id];
                let isLineageReqOk = true;
                let lineageReqMsg = '';
                if (cls.id === 'destiny_master') { isLineageReqOk = ['gunslinger', 'rifleman'].includes(p.classId); lineageReqMsg = '🔒仅限神枪手/步枪手'; }
                else if (cls.id === 'war_god_demon') { isLineageReqOk = ['berserker', 'combo_guard'].includes(p.classId); lineageReqMsg = '🔒仅限狂战士/连携卫士'; }
                else if (cls.id === 'arrow_sun_moon') { isLineageReqOk = ['ballista', 'myriad_arrows'].includes(p.classId); lineageReqMsg = '🔒仅限弩炮手/万箭'; }
                else if (cls.id === 'holy_angel') { isLineageReqOk = ['summoner', 'inquisitor'].includes(p.classId); lineageReqMsg = '🔒仅限召唤师/审判者'; }
                else if (cls.id === 'eternal_anchor') { isLineageReqOk = ['knight', 'fortress'].includes(p.classId); lineageReqMsg = '🔒仅限圣盾骑士/钢铁堡垒'; }
                else if (cls.id === 'dual_slayer') { isLineageReqOk = ['shadow_assassin', 'phantom_shadow'].includes(p.classId); lineageReqMsg = '🔒仅限暗影刺客/幻影'; }
                else if (cls.id === 'fantasy_archgod') { isLineageReqOk = ['archmage', 'mind_controller'].includes(p.classId); lineageReqMsg = '🔒仅限大魔导师/精神控制者'; }
                else if (cls.id === 'qi_sovereign') { isLineageReqOk = ['qi_refining', 'qi_master'].includes(p.classId); lineageReqMsg = '🔒仅限炼气期/掌气者'; }
                else if (cls.id === 'pure_sword_dao') { isLineageReqOk = ['sword_grandmaster', 'sword_saint'].includes(p.classId); lineageReqMsg = '🔒仅限剑道宗师/剑圣'; }
                const canDoTransfer = hasAchUnlock && canTransferFromAdv && isLineageReqOk && !isCurrent;
                let btnLabel = '免费转职高级职业';
                if (isCurrent) btnLabel = '当前职业';
                else if (!hasAchUnlock) btnLabel = '🔒需通关新手地狱成就';
                else if (!canTransferFromAdv) btnLabel = '🔒需先转职进阶职业';
                else if (!isLineageReqOk) btnLabel = lineageReqMsg;

                return `
                    <div class="p-3.5 rounded-xl bg-slate-950 border ${isCurrent ? 'border-emerald-500' : 'border-amber-400/60'} flex items-center justify-between">
                        <div class="pr-2 space-y-1">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-sm font-black ach-rainbow">【${cls.name}】</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/50">高级职业·上限150级·全技能15级(+5)</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">能量：${cls.energyName}</span>
                                ${isUnlocked ? '<span class="text-[10px] text-emerald-400">已永久解锁</span>' : ''}
                            </div>
                            <p class="text-[11px] text-slate-200 leading-relaxed">${cls.passiveText}</p>
                            <p class="text-[10px] text-amber-300/90">✨ 专属神通：${(cls.exclusiveSkills || []).map(sid => ALL_SKILLS[sid] ? `【${ALL_SKILLS[sid].name}】` : '').filter(Boolean).join('、')}</p>
                        </div>
                        <button data-high-trans="${cls.id}" class="btn-sanctuary-transfer px-3 py-2 rounded-lg text-xs font-black flex-shrink-0 ${
                            isCurrent
                                ? 'bg-slate-800 text-emerald-400 cursor-default'
                                : (canDoTransfer ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 text-slate-950 shadow-lg' : 'bg-slate-800 text-slate-500 cursor-not-allowed')
                        }">
                            ${btnLabel}
                        </button>
                    </div>
                `;
            }).join('');

            box.innerHTML = `
                <div class="p-3.5 rounded-2xl bg-slate-900 border border-amber-400/70 space-y-1">
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-black text-amber-300">🏛️ 欢迎来到【第 ${run.floor} 层 · 永恒圣地】（高级职业转职休整点）</h3>
                        <span class="text-[11px] text-emerald-400">100层起每50层出现</span>
                    </div>
                    <p class="text-xs text-slate-300">圣地拥有与中心城镇相同的全部特化商店服务（购买的高级药水将存入背包随时可喝），并可在此由对应体系进阶职业转职为十大至高【高级职业】（万法天尊 / 命运我定 / 好战神魔 / 箭陨日月 / 神圣天使 / 永恒锚点 / 双面杀神 / 幻想法神 / 气压诸天 / 纯粹剑道）！</p>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                        <p class="text-xs font-black text-emerald-400">🛏️ 圣地神殿（免费休息）</p>
                        <p class="text-[11px] text-slate-400">立即 100% 回满所有生命值与${p.energyName || '蓝量'}</p>
                    </div>
                    <button id="btn-sanc-hotel" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                        免费休息
                    </button>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
                    <div class="flex items-center justify-between">
                        <p class="font-black text-amber-400">🛒 圣地特化商店（高级药水存入背包随时可喝）</p>
                        <span class="text-[11px] text-amber-300">持有铜币：<b>${p.coins}</b></span>
                    </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-rose-400">🍷 高级红药 / 高级蓝药（各 200 铜币）</p>
                            <p class="text-[10px] text-slate-400">存入背包（当前：高级红药×${p.bag.highRedPotion || 0} / 高级蓝药×${p.bag.highBluePotion || 0}），战斗内外喝下回满100%</p>
                        </div>
                        <div class="space-x-1.5 flex-shrink-0">
                            <button id="s-buy-hred" class="px-2.5 py-1 rounded-lg bg-rose-500 text-slate-950 font-black">买高红(200)</button>
                            <button id="s-buy-hblue" class="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-black">买高蓝(200)</button>
                        </div>
                    </div>
               <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-purple-500/50">
                   <div>
                       <p class="font-bold text-purple-300">📕 三级自选技能书（6000 铜币）</p>
                       <p class="text-[10px] text-slate-400">可学稀有【霸体】或升级技能（最高可升至 Lv.9）</p>
                   </div>
                   <button id="s-buy-select3" class="px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-slate-950 font-black">购买(6000)</button>
               </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-emerald-400">📈 经验传授（1000 铜币 = 100 经验）</p>
                            <p class="text-[10px] text-slate-400">当前等级 Lv.${p.level}（经验 ${p.exp} / ${p.maxExp}）</p>
                        </div>
                        <button id="s-buy-exp" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black">买100经验</button>
                    </div>

                    <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                        <div>
                            <p class="font-bold text-amber-400">📕 技能破限书（2000 铜币）</p>
                            <p class="text-[10px] text-slate-400">点击下方任意已学技能，使其等级上限+1并直接升 1 级！</p>
                        </div>
                        <div class="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto scroll-container">
                            ${p.learnedSkills.length > 0 ? p.learnedSkills.map(sk => `
                                <button data-sanc-lb="${sk.id}" class="btn-sanc-limit-break p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-left text-[11px]">
                                    <span class="font-black text-amber-300">【${getFormattedSkillName(p, sk.id, sk.name)}】</span>
                                    <span class="text-emerald-400 block text-[10px]">Lv.${sk.level} → Lv.${sk.level + 1} (2000🪙)</span>
                                </button>
                            `).join('') : '<span class="text-[11px] text-slate-500 col-span-2">暂未学习任何技能</span>'}
                        </div>
                    </div>

                    <div class="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                        <div>
                            <p class="font-bold text-slate-200">🔄 洗点服务（500 铜币）</p>
                            <p class="text-[10px] text-slate-400">重置五维加点并返还全部自由属性点</p>
                        </div>
                        <button id="s-buy-respec" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">洗点</button>
                    </div>

                    ${buildSellSkillBooksHtml(p)}
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-900 border border-amber-400/60 space-y-2">
                    <div>
                        <p class="text-xs font-black text-amber-300">👑 圣地至高导师（仅限解锁高级职业）</p>
                        <p class="text-[11px] text-slate-400">需先完成新手关卡地狱模式解锁成就【重生之我是新手】，且当前为对应体系进阶职业方可转职（万法天尊不限进阶体系）。转职后单线继承当前进阶职业被动、开放 150 级上限，并永久解锁开局直接选用！</p>
                    </div>
                    ${awakenPortalHtml}
                    <div class="space-y-2">
                        ${highCardsHtml}
                    </div>
                </div>

                <button id="btn-leave-sanctuary" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 text-slate-950 font-black text-xs shadow-lg">
                    🚪 离开圣地 · 前往第 ${run.floor + 1} 层继续无尽征途 ▸
                </button>
            `;

            upper.appendChild(box);

            document.getElementById('btn-sanc-hotel').onclick = () => {
                playClickSfx();
                const d = computePlayerDerived(p);
                p.hp = d.maxHp;
                p.mp = isPrecisionPlayer(p) ? (p.classId === 'destiny_master' ? 10 : 0) : d.maxMp;
                showToast('🛏️ 已在圣地神殿免费休息，状态已 100% 回满！');
                renderRunView();
            };

            document.getElementById('s-buy-hred').onclick = () => {
                if (p.coins < 200) return showToast('铜币不足 200');
                playClickSfx(); p.coins -= 200;
                p.bag.highRedPotion = (p.bag.highRedPotion || 0) + 1;
                showToast('🍷 购买成功！【高级红药】+1（已存入背包，可在战斗内外随时饮用）！');
                renderRunView();
            };

            document.getElementById('s-buy-hblue').onclick = () => {
                if (p.coins < 200) return showToast('铜币不足 200');
                playClickSfx(); p.coins -= 200;
                p.bag.highBluePotion = (p.bag.highBluePotion || 0) + 1;
                showToast('🍷 购买成功！【高级蓝药】+1（已存入背包，可在战斗内外随时饮用）！');
                renderRunView();
            };

       document.getElementById('s-buy-select3').onclick = () => {
           if (p.coins < 6000) return showToast('铜币不足 6000');
           playClickSfx(); p.coins -= 6000;
           p.bag.selectSkillBook3 = (p.bag.selectSkillBook3 || 0) + 1;
           showToast('📕 购买成功！获得【三级自选技能书】×1（上限Lv.9，可选【霸体】）！');
           renderRunView();
       };

            document.getElementById('s-buy-exp').onclick = () => {
                if (p.coins < 1000) return showToast('铜币不足 1000');
                playClickSfx(); p.coins -= 1000;
                gainExp(p, 100);
                showToast('📈 购买成功！获得 100 点经验值！');
                renderRunView();
            };

            box.querySelectorAll('.btn-sanc-limit-break').forEach(btn => {
                btn.onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    const skId = btn.getAttribute('data-sanc-lb');
                    const sk = p.learnedSkills.find(s => s.id === skId);
                    if (!sk) return;
                    const _lbUnupg = new Set(['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity']);
                    const _lbCfg = ALL_SKILLS[sk.id];
                    if (_lbUnupg.has(sk.id) || (_lbCfg && _lbCfg.maxLevelBase === 1) || (sk.id === 'pure_dao' && !p.isAwakened)) return showToast('【' + sk.name + '】为不可升级技能！');
                    playClickSfx();
                    p.coins -= 2000;
                    const curCap = getSkillMaxLevelCap(p, sk);
                    const baseCap = getClassConfig(p.classId).isHighTier ? 15 : ((ALL_SKILLS[sk.id] && ALL_SKILLS[sk.id].isAdvSkill) ? 6 : 3);
                    sk.maxCap = Math.max(baseCap, sk.maxCap || baseCap) + 1;
                    sk.level += 1;
                    showToast(`📕 技能破限成功！【${getFormattedSkillName(p, sk.id, sk.name)}】等级上限+1并直接升至 Lv.${sk.level}！`);
                    renderRunView();
                };
            });

            document.getElementById('s-buy-respec').onclick = () => {
                if (p.coins < 500) return showToast('铜币不足 500');
                playClickSfx(); p.coins -= 500;
                respecPlayerStats(p);
                showToast('🔄 洗点成功！所有自由属性点已退还');
                renderRunView();
            };

            const sellAllBtn = box.querySelector('#btn-sell-all-books');
            if (sellAllBtn) sellAllBtn.onclick = () => sellAllSkillBooks(p);
            box.querySelectorAll('.btn-sell-book').forEach(btn => {
                btn.onclick = () => sellOneSkillBook(p, btn.getAttribute('data-sell-book'));
            });

            box.querySelectorAll('.btn-sanctuary-transfer').forEach(btn => {
                btn.onclick = () => {
                    const cid = btn.getAttribute('data-high-trans');
                    if (p.classId === cid) return;
                    if (!hasAchUnlock) {
                        return showToast('🔒 需先完成新手关卡地狱模式解锁红阶成就【重生之我是新手】才可转职高级职业！');
                    }
                    if (!canTransferFromAdv) {
                        return showToast('🔒 只有【进阶职业】可以在圣地晋升为高级职业（已为高阶职业不可互转）！');
                    }
                    if (cid === 'destiny_master' && !['gunslinger', 'rifleman'].includes(p.classId)) {
                        return showToast('🔒 【命运我定】仅限命中体系进阶职业（神枪手 / 步枪手）转职！');
                    }
                    if (cid === 'war_god_demon' && !['berserker', 'combo_guard'].includes(p.classId)) {
                        return showToast('🔒 【好战神魔】仅限战士进阶职业（狂战士 / 连携卫士）转职！');
                    }
                    if (cid === 'arrow_sun_moon' && !['ballista', 'myriad_arrows'].includes(p.classId)) {
                        return showToast('🔒 【箭陨日月】仅限射手进阶职业（弩炮手 / 万箭）转职！');
                    }
                    if (cid === 'holy_angel' && !['summoner', 'inquisitor'].includes(p.classId)) {
                        return showToast('🔒 【神圣天使】仅限牧师进阶职业（召唤师 / 审判者）转职！');
                    }
                    if (cid === 'eternal_anchor' && !['knight', 'fortress'].includes(p.classId)) {
                        return showToast('🔒 【永恒锚点】仅限坦克进阶职业（圣盾骑士 / 钢铁堡垒）转职！');
                    }
                    if (cid === 'dual_slayer' && !['shadow_assassin', 'phantom_shadow'].includes(p.classId)) {
                        return showToast('🔒 【双面杀神】仅限刺客进阶职业（暗影刺客 / 幻影）转职！');
                    }
                    if (cid === 'fantasy_archgod' && !['archmage', 'mind_controller'].includes(p.classId)) {
                        return showToast('🔒 【幻想法神】仅限法师进阶职业（大魔导师 / 精神控制者）转职！');
                    }
                    if (cid === 'qi_sovereign' && !['qi_refining', 'qi_master'].includes(p.classId)) {
                        return showToast('🔒 【气压诸天】仅限气功师进阶职业（炼气期 / 掌气者）转职！');
                    }
                    if (cid === 'pure_sword_dao' && !['sword_grandmaster', 'sword_saint'].includes(p.classId)) {
                        return showToast('🔒 【纯粹剑道】仅限剑客进阶职业（剑道宗师 / 剑圣）转职！');
                    }
                    playClickSfx();
                    transferPlayerClass(p, cid);
                    const newHighName = getClassConfig(cid).name;
                    showToast(`👑 恭喜晋升至高高级职业【${newHighName}】！已永久解锁该职业并保留全部技能！`);
                    renderRunView();
                };
            });

            const btnAwaken = document.getElementById('btn-sanctuary-awaken');
            if (btnAwaken) {
                btnAwaken.onclick = () => {
                    playBattleSfx('levelup');
                    p.isAwakened = true;
                    p.className = `${curCls.name}·觉醒`;
                    if (curCls.id === 'pure_sword_dao' && !p._pureSwordAwakenBonusDone) {
                        p._pureSwordAwakenBonusDone = true;
                        const ps = p.learnedSkills.find(s => s.id === 'pure_sword');
                        if (ps) { ps.level += 10; ps.maxCap = Math.max(ps.maxCap || 15, 45); }
                    }
                    if (curCls.id === 'dual_slayer') {
                        p.inheritedClasses = Array.from(new Set([...(p.inheritedClasses || []), 'assassin', 'shadow_assassin', 'phantom_shadow']));
                    }
                    state.unlockedAwakenedClasses = state.unlockedAwakenedClasses || {};
                    if (!(state.run && state.run.isAdTrialRun)) state.unlockedAwakenedClasses[curCls.id] = true;
                    savePersistedGameData(true);
                    showToast(`🌟 恭喜觉醒【${p.className}】！等级上限与觉醒神通已全面解放！`);
                    renderRunView();
                };
            }
            document.getElementById('btn-leave-sanctuary').onclick = () => {
                playClickSfx();
                if (hasPlayerTalent(p, 'rewind')) run.rewindLeft = 3;
                if (hasPlayerTalent(p, 'double_reward')) run.doubleLeft = 5;
                prepareFloor(run.floor + 1);
                renderRunView();
            };
        }
        
        // 渲染战斗界面（含当前操控角色/召唤物切换提示）
        function getMonsterBuffDebuffBadgesHtml(m, battle) {
            const tags = [];
            // 怪物增益 Buff
            if (m.shield > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-400/60 font-black">🛡️护盾:${m.shield}</span>`);
            if (m.invincibleTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-400 font-black">✨无敌(${m.invincibleTurns}回)</span>`);
            if (m.bearAngryTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">🐻生闷气(${m.bearAngryTurns}回)</span>`);
            if (m.id === 'disturbed_bear' && battle.round <= 3) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">💢起床气(${4 - battle.round}回)</span>`);
            if (m.demonKingBiequTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">👑憋屈(${m.demonKingBiequTurns}回)</span>`);
            if (m.demonKingAtkPct > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-amber-300 border border-rose-500/50">🔥忆往昔+${m.demonKingAtkPct}%</span>`);
            if (m.unityShared) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/50">🐺团结分摊</span>`);
            if (m.boneDomainStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/50">👑皇域×${m.boneDomainStacks}</span>`);
            if (m.boneBrickBuff) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">🧱力大飞砖</span>`);
            if (m.strBuffStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">💪力量+${m.strBuffStacks}</span>`);
            if (m.brutalStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">💢残暴×${m.brutalStacks}</span>`);
            if (m.moneyStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">💰金钱×${m.moneyStacks}</span>`);
            if (m.id === 'robber_elite' && m.stolenCoins > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">🏴‍☠️见钱+${Math.round(m.stolenCoins * 0.5)}攻</span>`);
            if (m.id === 'thief_god' && m.stolenCoins > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">💰夺金:${m.stolenCoins}币</span>`);
            if (m.werewolfTransformed) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/50">🌕化狼+50%</span>`);
            if (m.critRateBonus > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">⚡暴击+${m.critRateBonus}%</span>`);
            if (m.enemyMindSyncBonus > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-500/50">🧠同步+${m.enemyMindSyncBonus}</span>`);
            if ((m.devouredAtk || 0) + (m.devouredDef || 0) + (m.devouredSpd || 0) > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/50">🌑吞噬强化</span>`);

            // 怪物负面 Debuff
            if (m.erosionStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/50">🟣侵蚀×${m.erosionStacks}(${m.erosionTurns}回)</span>`);
            if (m.poisonStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/50">🐸剧毒×${m.poisonStacks}</span>`);
            if (m.bleedStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">🩸流血×${m.bleedStacks}</span>`);
            if (m.traumaStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-500/50">🧠创伤×${m.traumaStacks}</span>`);
            if (m.miasmaStacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/50">🌊蔓延×${m.miasmaStacks}</span>`);
            if (m.heavyWoundTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">🔨重伤(${m.heavyWoundTurns}回)</span>`);
            if (m.silencedActions > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-rose-300 border border-rose-500/50">🤐沉默(${m.silencedActions}次)</span>`);
            if (m.chainLinked && (m.chainLinkTurns || 0) > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-400 font-black">⛓️锁链(${m.chainLinkTurns}回)</span>`);
            if (m.shadowEraseTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-200 border border-purple-400 font-black">🌑闪避-100%(${m.shadowEraseTurns}回)</span>`);
            if ((m.actionDebt || 0) > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-400 font-black">⛓️行动-${m.actionDebt}</span>`);
            if (battle && battle.demonRealmActive && (battle.demonRealmPeakStacks || 0) > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-fuchsia-950 text-fuchsia-200 border border-fuchsia-400 font-bold">🌌领域-${battle.demonRealmPeakStacks}%</span>`);
            if (m.wx) {
                if (m.wx.cycleActive) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-amber-300 border border-amber-400 font-black">☯️五行轮回</span>`);
                if (m.wx.fire && m.wx.fire.stacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">🔥火×${m.wx.fire.stacks}</span>`);
                if (m.wx.water && m.wx.water.stacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-500/50">💧水×${m.wx.water.stacks}</span>`);
                if (m.wx.earth && m.wx.earth.stacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/50">🪨土×${m.wx.earth.stacks}</span>`);
                if (m.wx.metal && m.wx.metal.stacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-amber-200 border border-amber-400/50">⚔️金×${m.wx.metal.stacks}</span>`);
                if (m.wx.wood && m.wx.wood.stacks > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/50">🌿木×${m.wx.wood.stacks}</span>`);
            }
            if (m.contBasicTurns > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-400">⚡连普(${m.contBasicTurns}回)</span>`);
            if (m.id === 'bandit_normal' && m.stolenCoins > 0) tags.push(`<span class="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/50">💰赃款-${m.stolenCoins}攻</span>`);
            return tags.join('');
        }

        function renderBattleStage(upper, run, p, derived) {
            const battle = run.battle;
            const refSpd = getBattleRefSpeed(battle);
            const combatD = getCombatPlayerStats(battle);

            getValidTargetMonster(battle);

            const activeSummon = battle.activeActorUid !== 'player'
                ? (battle.summons || []).find(s => s.uid === battle.activeActorUid && s.hp > 0)
                : null;
            if (battle.activeActorUid !== 'player' && !activeSummon) {
                battle.activeActorUid = 'player';
            }

            // 1. 渲染顶部右侧固定框：速度回合 + 行动次数 + 4档加速按钮 (1x/2x/4x/极速)
            const statusBox = document.getElementById('hud-battle-status-box');
            const curSpd = state.battleSpeed || 1;
            const spdLabel = curSpd === 99 ? '⚡极速' : (curSpd === 4 ? '⚡4x' : (curSpd === 2 ? '⚡2x' : '⏩1x'));
            const spdCls = curSpd === 99
                ? 'bg-rose-500 text-white border-rose-300 shadow'
                : (curSpd >= 4
                    ? 'bg-orange-500 text-slate-950 border-orange-300 shadow'
                    : (curSpd === 2
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'));
            if (statusBox) {
                statusBox.innerHTML = `
                    <div class="flex items-center justify-between gap-1 leading-tight">
                        <span class="font-black text-amber-400 truncate text-[11px]">第${battle.round}回·${activeSummon ? '召' : '行'}:${activeSummon ? activeSummon.actionsLeft : battle.playerActionsLeft}</span>
                        <button id="btn-toggle-battle-speed" class="px-1.5 py-0.5 rounded text-[10px] font-black border flex-shrink-0 active:scale-95 transition ${spdCls}">
                            ${spdLabel}
                        </button>
                    </div>
                    <div class="flex items-center justify-between gap-1 text-[10px] text-slate-400 mt-1 leading-tight">
                        <span class="text-sky-400 truncate">速:${combatD.spd} (${battle.playerSpeedAcc}/${refSpd})</span>
                        ${activeSummon ? `<button id="btn-switch-back-player" class="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/50 text-[9px] font-bold flex-shrink-0">切本体</button>` : ''}
                    </div>
                `;
                const spdToggleBtn = document.getElementById('btn-toggle-battle-speed');
                if (spdToggleBtn) {
                    spdToggleBtn.onclick = () => {
                        playClickSfx();
                        const nextSpdMap = { 1: 2, 2: 4, 4: 99, 99: 1 };
                        state.battleSpeed = nextSpdMap[state.battleSpeed || 1] || 2;
                        const spdToastMap = { 1: '⏩ 已切换至 1x 标准战斗速度', 2: '⚡ 已切换至 2x 战斗倍速', 4: '🔥 已切换至 4x 高速战斗', 99: '⚡ 已开启极速模式（跳过冗余等待）' };
                        showToast(spdToastMap[state.battleSpeed]);
                        renderRunView();
                    };
                }
                const switchBackBtn = document.getElementById('btn-switch-back-player');
                if (switchBackBtn) {
                    switchBackBtn.onclick = () => {
                        battle.activeActorUid = 'player';
                        renderRunView();
                    };
                }
            }
            if (statusBox) {
                if (run.mode === 'tutorial' && run.floor === 4) statusBox.classList.add('guide-pulse');
                else statusBox.classList.remove('guide-pulse');
            }

            if (run.mode === 'tutorial' && run.floor === 4) {
                const spdHint = document.createElement('div');
                spdHint.className = 'p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/60 text-sky-200 text-xs space-y-1 leading-relaxed';
                spdHint.innerHTML = `
                    <div class="font-black text-sky-300">⚡ 第 4 关 · 速度条教学（请看右上角高亮框）</div>
                    <div>• <b>先手规则</b>：每回合开始时，速度更高的一方优先出手。</div>
                    <div>• <b>速度槽累积</b>：每回合按自身速度累加，每满 <b>基准速度（${refSpd}）</b> 获得 <b>1 次行动</b>，多余速度保留至下回合。</div>
                    <div>• <b>当前实况</b>：我方速度 <b>${combatD.spd}</b> vs 基准 <b>${refSpd}</b>（怪物卡片下方也可查看敌方速度槽）。</div>
                `;
                upper.appendChild(spdHint);
            }

            // 2. 中间滚动舞台区：仅放教学提示（如有）与纯净怪物卡片列表！
            if (p.hp <= 0 && activeSummon) {
                const palGuardBanner = document.createElement('div');
                palGuardBanner.className = 'p-2.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-bold';
                palGuardBanner.textContent = `🛡️ 【同生共死守护中】角色本体已倒下，当前由【${activeSummon.name}】代为作战（再撑 ${Math.max(1, 2 - (battle.playerReviveTimer || 0))} 回合本体满血复活）！`;
                upper.appendChild(palGuardBanner);
            }
            if (battle.isTutorialFloor2) {
                const tutHint = document.createElement('div');
                tutHint.className = 'p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/50 text-amber-300 text-xs font-bold';
                if (battle.round === 1) {
                    tutHint.textContent = '📌 第 1 回合教学：狼处于【💫 迷茫】（未发现玩家），请点击下方高亮的【🗡️ 攻击】！';
                } else if (battle.round === 2) {
                    tutHint.textContent = '📌 第 2 回合教学：狼准备发起【⚔️ 普通攻击】，请点击下方高亮的【🛡️ 防御】（防御+100%）！';
                } else {
                    tutHint.className = 'p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/50 text-emerald-300 text-xs';
                    tutHint.textContent = `📌 第 3 回合自由发挥：${hasPlayerTalent(p, 'prophet') ? '【先知】已生效，怪物卡片显示行动意图！' : '可自由攻击或防御击败野狼。'}`;
                }
                upper.appendChild(tutHint);
            }

            const monsterListEl = document.createElement('div');
            monsterListEl.id = 'monster-list';
            monsterListEl.className = 'space-y-2 pb-1';
            const aliveOrActiveMonsters = battle.monsters.filter(m => !m.isCorpse);
            const corpseList = battle.monsters.filter(m => m.isCorpse);
            aliveOrActiveMonsters.forEach((m) => {
                const idx = battle.monsters.indexOf(m);
                const isDead = m.hp <= 0 || m.escaped;
                if (isDead) return;

                const isTarget = idx === battle.selectedTargetIdx;
                const isActing = battle.actingMonsterUid === m.uid;
                const intentObj = INTENT_ICONS[m.intentType] || INTENT_ICONS.attack;
                const showIntent = hasPlayerTalent(p, 'prophet') || battle.isTutorialFloor2;

                const card = document.createElement('div');
                card.id = `monster-card-${m.uid}`;
                const tierAura = m.tier === '英雄'
                    ? 'tier-card-hero'
                    : ((m.tier === '首领' || m.tier === '终极首领') ? 'tier-card-boss' : ((m.tier === '精英' || m.tier === '精英护卫') ? 'tier-card-elite' : ''));
                card.className = `relative p-3 rounded-2xl border transition ${tierAura} ${
                    isActing
                        ? 'monster-acting-spotlight'
                        : (isTarget ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/20' : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 cursor-pointer')
                }`;

                card.onclick = () => {
                    battle.selectedTargetIdx = idx;
                    renderRunView();
                };

                const hpPct = Math.max(0, Math.min(100, Math.round((m.hp / m.maxHp) * 100)));
                const prevHpPct = (typeof m._lastRenderedHpPct === 'number') ? m._lastRenderedHpPct : hpPct;
                const showGhostTrail = prevHpPct > hpPct;
                m._lastRenderedHpPct = hpPct;
                const mShield = m.shield || 0;
                const mShieldPct = mShield > 0 ? Math.min(100, Math.max(8, Math.round((mShield / m.maxHp) * 100))) : 0;
                const mBadgesHtml = getMonsterBuffDebuffBadgesHtml(m, battle);

                card.innerHTML = `
                    <div class="flex items-center justify-between mb-1.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-xs font-black text-amber-400">
                                ${isTarget ? '🎯 ' : ''}${m.name} Lv.${m.level}
                            </span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">${m.tier}</span>
                            ${mBadgesHtml}
                        </div>
                        <button data-inspect="${idx}" class="btn-inspect-m px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 flex-shrink-0">
                            🔍 属性
                        </button>
                    </div>
                    <div class="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden mb-1.5 relative border border-slate-800/80">
                        ${showGhostTrail ? `<div data-ghost-target="${hpPct}" class="monster-hp-ghost absolute top-0 left-0 h-full bg-amber-200/90 ${state.battleSpeed >= 4 ? 'hp-ghost-trail-fast' : 'hp-ghost-trail'}" style="width: ${prevHpPct}%"></div>` : ''}
                        <div class="relative z-10 h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-150" style="width: ${hpPct}%"></div>
                        ${mShield > 0 ? `<div class="absolute z-20 top-0 left-0 h-full bg-gradient-to-r from-sky-400/85 to-cyan-300/90 transition-all duration-200" style="width: ${mShieldPct}%"></div>` : ''}
                    </div>
                    <div class="flex items-center justify-between text-[11px] gap-1">
                        <span class="text-slate-300">
                            ${(battle.infoCocoonActive && m.id === 'info_cocoon_calamity' && !isInfoCocoonFullyUnlocked()) ? `HP: <b>???/???</b> · 攻:??? · 防:??? · 速:???` : `HP: <b>${m.hp}/${m.maxHp}</b>${mShield > 0 ? ` <b class="text-sky-300">(🛡️+${mShield})</b>` : ''} · 攻:${m.atk} · 防:${m.def} · 速:${m.spd}<span class="text-sky-400">(${m.speedAcc || 0}/${refSpd})</span>`}
                        </span>
                        <span class="text-right ${(battle.infoCocoonActive && m.id === 'info_cocoon_calamity' && !isInfoCocoonFullyUnlocked()) ? 'text-slate-500' : (showIntent ? 'text-amber-300 font-bold' : 'text-slate-500')} flex-shrink-0 max-w-[42%] truncate">
                            ${(battle.infoCocoonActive && m.id === 'info_cocoon_calamity' && !isInfoCocoonFullyUnlocked()) ? '❓ ???' : (showIntent ? `${intentObj.icon} ${m.intent}` : '❓ 未知意图')}
                        </span>
                    </div>
                `;
                monsterListEl.appendChild(card);
            });
            if (corpseList.length > 0) {
                const corpseBar = document.createElement('div');
                corpseBar.className = 'mt-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-rose-900/60 text-[10px] text-rose-300 flex items-center justify-between';
                corpseBar.innerHTML = `<span>🪦 场上沉底尸体：<b class="text-rose-400">${corpseList.length}</b> / 100（超100直接战败）</span><span>瘟疫伤害 ×${1 + corpseList.length}</span>`;
                monsterListEl.appendChild(corpseBar);
            }
            upper.appendChild(monsterListEl);
            requestAnimationFrame(() => {
                monsterListEl.querySelectorAll('.monster-hp-ghost').forEach(g => {
                    g.style.width = `${g.getAttribute('data-ghost-target')}%`;
                });
            });

            upper.querySelectorAll('.btn-inspect-m').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    playClickSfx();
                    const idx = parseInt(btn.getAttribute('data-inspect'), 10);
                    if (battle.infoCocoonActive) {
                        const icM = getAliveMonsters(battle).find(x => x.id === 'info_cocoon_calamity');
                        if (icM && typeof isInfoCocoonFullyUnlocked === 'function' && isInfoCocoonFullyUnlocked()) {
                            icM.nextRoundBonusActs = (icM.nextRoundBonusActs || 0) + 1;
                            showToast('👁️ 【已知信息】触发：查看面板使【信息茧房】下回合行动次数 +1！');
                        } else if (icM) {
                            showToast('❓ 【未知信息】：尚未击败解锁，无法查看详细属性与技能！');
                            return;
                        }
                    }
                    openMonsterInspectModal(battle.monsters[idx]);
                };
            });

            // 3. 底部固定战斗面板（永远固定在屏幕最下方，不用滑动即可点攻击/技能并实时看特效！）
            const bottomPanel = document.getElementById('hud-bottom-action-panel');
            if (!bottomPanel) return;

            const guideAtk = battle.isTutorialFloor2 && battle.round === 1;
            const guideDef = battle.isTutorialFloor2 && battle.round === 2;

            const activeLearnedSkills = p.learnedSkills.filter(s => !(ALL_SKILLS[s.id] && ALL_SKILLS[s.id].isPassive));
            // 记忆技能/战报抽屉的滚动位置，避免操作后回弹
            const prevSkScrollEl = document.getElementById('battle-skill-drawer-scroll');
            const savedSkScrollTop = prevSkScrollEl ? prevSkScrollEl.scrollTop : 0;
            const prevLogScrollEl = document.getElementById('battle-log-drawer-scroll');
            const savedLogScrollTop = prevLogScrollEl ? prevLogScrollEl.scrollTop : 0;

            if (!Array.isArray(p.pinnedSkills)) p.pinnedSkills = [];
            p.pinnedSkills = p.pinnedSkills.filter(id => activeLearnedSkills.some(s => s.id === id));
            activeLearnedSkills.forEach(s => {
                if (p.pinnedSkills.length < 4 && !p.pinnedSkills.includes(s.id)) {
                    p.pinnedSkills.push(s.id);
                }
            });

            let pinnedObjs = p.pinnedSkills.slice(0, 4).map(id => activeLearnedSkills.find(s => s.id === id)).filter(Boolean);
            if (battle.infoCocoonActive && Array.isArray(battle.infoCocoonShuffledOrder) && battle.infoCocoonShuffledOrder.length > 0) {
                pinnedObjs = battle.infoCocoonShuffledOrder.map(id => activeLearnedSkills.find(s => s.id === id)).filter(Boolean).slice(0, 4);
            }

            const getSkillCastStatus = (sk) => {
                const cost = getSkillMpCost(p, sk);
                if (battle.isEnemyTurnAnimating) return { ok: false, reason: '等待中', cost };
                if ((battle.playerActionsLeft || 0) <= 0) return { ok: false, reason: '无行动', cost };
                if ((sk.id === 'all_methods' || sk.id === 'qi_pressure') && p.mp < combatD.maxMp) return { ok: false, reason: '需满蓝', cost };
                if (sk.id === 'charged_shot') {
                    const needA = Math.max(2, 5 - Math.floor((sk.level - 1) / 3));
                    if (battle.playerActionsLeft < needA) return { ok: false, reason: `需${needA}行`, cost };
                } else if ((sk.id === 'boundless_sword_qi' || sk.id === 'contemplate_all') && battle.playerActionsLeft < 3) {
                    return { ok: false, reason: '需3行', cost };
                } else if (sk.id === 'arrow_god' && battle.playerActionsLeft < 5) {
                    return { ok: false, reason: '需5行', cost };
                }
                if (cost > 0 && p.mp < cost) {
                    if (sk.id === 'skillful_force' && isPrecisionPlayer(p) && combatD.maxMp >= 10) {
                        return { ok: true, reason: '可减5上限', cost };
                    }
                    return { ok: false, reason: isPrecisionPlayer(p) ? '精准不足' : '蓝不足', cost };
                }
                return { ok: true, reason: '', cost };
            };
            const isSkillPageOpen = !!state.battleSkillPageOpen;
            const isLogOpen = !!state.battleLogDrawerOpen;
            const latestLog = battle.logs.length > 0 ? battle.logs[battle.logs.length - 1] : '⚔️ 战斗开始！';

            let outerShortcutsHtml = '';
            const activeSummonSkills = activeSummon ? getSummonSkillsList(activeSummon) : [];
            const activeSummonSkLv = activeSummon ? getSummonSkillLevel(activeSummon) : 1;

            if (!activeSummon && pinnedObjs.length > 0) {
                outerShortcutsHtml = `
                    <div class="grid grid-cols-2 gap-1.5">
                        ${pinnedObjs.map((sk, sIdx) => {
                            const dispName = getFormattedSkillName(p, sk.id, sk.name);
                            const st = getSkillCastStatus(sk);
                            return `
                                <button data-sk="${sk.id}" class="btn-cast-skill py-1.5 px-2 rounded-xl border text-left transition shadow active:scale-95 ${
                                    st.ok
                                        ? 'bg-indigo-950/90 hover:bg-indigo-900 border-indigo-500/55'
                                        : 'bg-slate-900/80 border-slate-700/80 opacity-55'
                                }">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="text-[11px] font-black ${st.ok ? 'text-indigo-200' : 'text-slate-400'} truncate">✨ ${battle.infoCocoonActive ? '???' : `${dispName} Lv.${sk.level}`}</span>
                                        <span class="text-[10px] font-bold flex-shrink-0 ${st.ok ? (st.reason ? 'text-amber-300' : 'text-sky-400') : 'text-rose-400'}">${battle.infoCocoonActive ? '???' : (st.ok ? (st.reason || `-${st.cost}`) : st.reason)}</span>
                                    </div>
                                    <div class="text-[9px] text-slate-400 truncate">${battle.infoCocoonActive ? '???' : `快捷${sIdx + 1} · ${sk.desc}`}</div>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
            } else if (activeSummon && activeSummonSkills.length > 0) {
                outerShortcutsHtml = `
                    <div class="grid grid-cols-2 gap-1.5">
                        ${activeSummonSkills.map(sk => {
                            const cdLeft = (activeSummon.skillCooldowns && activeSummon.skillCooldowns[sk.id]) || 0;
                            const isCd = cdLeft > 0;
                            return `
                                <button data-sum-sk="${sk.id}" class="btn-cast-summon-skill py-1.5 px-2.5 rounded-xl border text-left transition shadow ${
                                    isCd
                                        ? 'bg-slate-900 border-slate-700 opacity-55 cursor-not-allowed'
                                        : 'bg-amber-950/70 hover:bg-amber-900/70 border-amber-500/60'
                                }">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="text-xs font-black ${isCd ? 'text-slate-400' : 'text-amber-300'} truncate">${sk.icon} ${sk.name} Lv.${activeSummonSkLv}</span>
                                        <span class="text-[10px] ${isCd ? 'text-rose-400 font-bold' : 'text-emerald-400'} flex-shrink-0">${isCd ? `冷却:${cdLeft}回` : '可用'}</span>
                                    </div>
                                    <div class="text-[10px] text-slate-300/90 truncate">${sk.desc}</div>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
            }

            let skillPageDrawerHtml = '';
            if (activeSummon && isSkillPageOpen) {
                skillPageDrawerHtml = `
                    <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/60 space-y-1.5">
                        <div class="flex items-center justify-between text-[11px]">
                            <span class="font-black text-amber-300">🐾 【${activeSummon.name} Lv.${activeSummon.level}】专属技能详情（技能等级 Lv.${activeSummonSkLv}）</span>
                            <button id="btn-close-skill-page" class="text-slate-400 hover:text-white px-1.5">收起 ▾</button>
                        </div>
                        <div class="grid grid-cols-1 gap-1.5">
                            ${activeSummonSkills.map(sk => {
                                const cdLeft = (activeSummon.skillCooldowns && activeSummon.skillCooldowns[sk.id]) || 0;
                                const isCd = cdLeft > 0;
                                return `
                                    <button data-sum-sk="${sk.id}" class="btn-cast-summon-skill p-2 rounded-xl border text-left transition ${
                                        isCd ? 'bg-slate-900 border-slate-800 opacity-60' : 'bg-slate-900 hover:bg-slate-800 border-amber-500/50'
                                    }">
                                        <div class="flex items-center justify-between">
                                            <span class="text-xs font-black text-amber-300">${sk.icon} 【${sk.name} Lv.${activeSummonSkLv}】</span>
                                            <span class="text-[10px] ${isCd ? 'text-rose-400' : 'text-emerald-400'} font-bold">${isCd ? `冷却中(${cdLeft}回)` : '点击释放'}</span>
                                        </div>
                                        <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">${sk.desc}</div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            } else if (!activeSummon && isSkillPageOpen) {
                skillPageDrawerHtml = `
                    <div class="p-2 rounded-xl bg-slate-950 border border-indigo-500/60 space-y-1.5">
                        <div class="flex items-center justify-between text-[11px]">
                            <span class="font-black text-indigo-300">📖 全部技能（点技能释放 / 下方设快捷1~4）</span>
                            <button id="btn-close-skill-page" class="text-slate-400 hover:text-white px-1.5">收起 ▾</button>
                        </div>
                        ${p.learnedSkills.length === 0 ? '<p class="text-[11px] text-slate-500">暂未学习任何技能</p>' : `
                            <div id="battle-skill-drawer-scroll" class="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto scroll-container pr-0.5">
                                ${p.learnedSkills.map(sk => {
                                    const cfg = ALL_SKILLS[sk.id];
                                    const isPassive = !!(cfg && cfg.isPassive);
                                    const dispName = getFormattedSkillName(p, sk.id, sk.name);
                                    const st = isPassive ? { ok: true, reason: '', cost: 0 } : getSkillCastStatus(sk);
                                    const cost = st.cost;
                                    const isPin1 = p.pinnedSkills[0] === sk.id;
                                    const isPin2 = p.pinnedSkills[1] === sk.id;
                                    const isPin3 = p.pinnedSkills[2] === sk.id;
                                    const isPin4 = p.pinnedSkills[3] === sk.id;
                                    if (isPassive) {
                                        if (sk.id !== 'great_sword_passive') return '';
                                        const gsOn = p.greatSwordEnabled !== false;
                                        return `
                                            <div class="p-2 rounded-xl bg-slate-900/90 border ${gsOn ? 'border-emerald-500/60' : 'border-slate-700'} flex flex-col justify-between space-y-1">
                                                <div>
                                                    <div class="flex items-center justify-between">
                                                        <span class="text-xs font-black ${gsOn ? 'text-emerald-400' : 'text-slate-400'} truncate">⚔️ ${dispName} Lv.${sk.level}</span>
                                                        <span class="text-[9px] px-1 py-0.2 rounded ${gsOn ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${gsOn ? '开启' : '关闭'}</span>
                                                    </div>
                                                    <div class="text-[10px] text-slate-400 line-clamp-2 mt-0.5">${sk.desc}</div>
                                                </div>
                                                <button type="button" id="btn-drawer-toggle-gs" class="w-full py-0.5 rounded text-[10px] font-black ${gsOn ? 'bg-emerald-600/80 text-white' : 'bg-slate-800 text-slate-300'}">${gsOn ? '点击关闭大剑顺劈' : '点击开启大剑顺劈'}</button>
                                            </div>
                                        `;
                                    }
                                    return `
                                        <div class="p-2 rounded-xl border flex flex-col justify-between space-y-1 ${st.ok ? 'bg-slate-900 border-indigo-500/45' : 'bg-slate-900/70 border-slate-800 opacity-60'}">
                                            <button data-sk="${sk.id}" class="btn-cast-skill text-left w-full active:scale-95 transition">
                                                <div class="flex items-center justify-between gap-1">
                                                    <span class="text-xs font-black ${st.ok ? 'text-indigo-300' : 'text-slate-400'} truncate">✨ ${battle.infoCocoonActive ? '???' : `${dispName} Lv.${sk.level}`}</span>
                                                    <span class="text-[10px] font-bold flex-shrink-0 ${st.ok ? (st.reason ? 'text-amber-300' : 'text-sky-400') : 'text-rose-400'}">${battle.infoCocoonActive ? '???' : (st.ok ? (st.reason || `-${cost}`) : st.reason)}</span>
                                                </div>
                                                <div class="text-[10px] text-slate-400 line-clamp-2 mt-0.5">${battle.infoCocoonActive ? '技能信息已被【信息茧房】遮蔽' : sk.desc}</div>
                                            </button>
                                            <div class="grid grid-cols-4 gap-0.5 pt-1 border-t border-slate-800">
                                                <button data-pin-slot="0" data-pin-sk="${sk.id}" class="btn-pin-skill py-0.5 rounded text-[9px] font-bold ${isPin1 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${isPin1 ? '★1' : '快1'}</button>
                                                <button data-pin-slot="1" data-pin-sk="${sk.id}" class="btn-pin-skill py-0.5 rounded text-[9px] font-bold ${isPin2 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${isPin2 ? '★2' : '快2'}</button>
                                                <button data-pin-slot="2" data-pin-sk="${sk.id}" class="btn-pin-skill py-0.5 rounded text-[9px] font-bold ${isPin3 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${isPin3 ? '★3' : '快3'}</button>
                                                <button data-pin-slot="3" data-pin-sk="${sk.id}" class="btn-pin-skill py-0.5 rounded text-[9px] font-bold ${isPin4 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${isPin4 ? '★4' : '快4'}</button>
                                            </div>
                                            ${['wolf_king_call_mutant', 'summon_fire_spirit', 'summon_stone_spirit', 'summon_pursuer', 'summon_mass_sword', 'summon_detonate_puppet'].includes(sk.id) ? `<button data-battle-sum-prev="${sk.id}" data-battle-sum-lv="${sk.level}" class="btn-battle-preview-summon w-full py-0.5 rounded text-[9px] font-bold bg-sky-950 text-sky-300 border border-sky-500/40">🔍 召唤物属性/技能</button>` : ''}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                `;
            }


            const logDrawerHtml = isLogOpen
                ? `<div class="p-2 rounded-xl bg-slate-950 border border-slate-700 space-y-1.5">
                       <div class="flex items-center justify-between text-[10px]">
                           <span class="font-bold text-slate-400">📜 最近战报（共 ${battle.logs.length} 条）</span>
                           <button id="btn-expand-battle-log" type="button" class="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/40 font-black transition">🔍 放大全屏战报</button>
                       </div>
                       <div id="battle-log-drawer-scroll" class="max-h-32 overflow-y-auto scroll-container space-y-1 text-[10px] text-slate-300">
                           ${battle.logs.slice().reverse().map(l => `<div class="leading-relaxed border-b border-slate-900 pb-0.5">${l}</div>`).join('')}
                       </div>
                   </div>`
                : '';

            bottomPanel.innerHTML = `
                <!-- 单行实时战报条 -->
                <button id="btn-toggle-battle-log" type="button" class="w-full px-2.5 py-1 rounded-lg bg-slate-950/90 hover:bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-[10px] text-slate-300 transition">
                    <span class="truncate text-left">📜 ${latestLog}</span>
                    <span class="text-amber-400 font-bold flex-shrink-0">${isLogOpen ? '收起战报 ▾' : '战报 ▴'}</span>
                </button>
                ${logDrawerHtml}
                ${skillPageDrawerHtml}
                <!-- 4 大核心战斗按钮 -->
                <div class="grid grid-cols-4 gap-1.5">
                    <button id="btn-cmd-atk" class="py-2.5 px-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs active:scale-95 transition ${guideAtk ? 'guide-pulse' : ''}">
                        🗡️ ${activeSummon ? '召攻' : '攻击'}
                    </button>
                    <button id="btn-cmd-def" class="py-2.5 px-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs active:scale-95 transition ${guideDef ? 'guide-pulse' : ''}">
                        🛡️ ${activeSummon ? '召防' : '防御'}
                    </button>
                    <button id="btn-cmd-escape" class="py-2.5 px-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs active:scale-95 transition">
                        ${activeSummon ? '👤 切本体' : '💤 休息'}
                    </button>
                    <button id="btn-cmd-skill-page" class="py-2.5 px-1.5 rounded-xl ${isSkillPageOpen ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border-slate-700'} border font-black text-xs transition">
                        ${activeSummon ? `🐾 召技(${activeSummonSkills.length})` : `📖 技能(${p.learnedSkills.length})`}
                    </button>
                </div>
                <!-- 2 个外部快捷技能槽（操控召唤物时自动切换为该召唤物的 2 个专属技能！） -->
                ${outerShortcutsHtml}
            `;

            const expLogBtn = document.getElementById('btn-expand-battle-log');
            if (expLogBtn) {
                expLogBtn.onclick = (e) => {
                    e.stopPropagation();
                    playClickSfx();
                    openBattleLogModal(battle.logs, `📜 第 ${run.floor} 关 · 实时完整战报`);
                };
            }
            document.getElementById('btn-toggle-battle-log').onclick = () => {
                playClickSfx();
                state.battleLogDrawerOpen = !state.battleLogDrawerOpen;
                if (state.battleLogDrawerOpen) state.battleSkillPageOpen = false;
                renderRunView();
            };

            document.getElementById('btn-cmd-atk').onclick = () => {
                const t = getValidTargetMonster(battle);
                if (t) scrollMonsterIntoView(t.uid);
                playerDoBasicAttack();
            };
            document.getElementById('btn-cmd-def').onclick = playerDoBasicDefense;
            document.getElementById('btn-cmd-escape').onclick = () => {
                if (activeSummon) {
                    playClickSfx();
                    battle.activeActorUid = 'player';
                    renderRunView();
                } else {
                    playerAttemptEscape();
                }
            };
            document.getElementById('btn-cmd-skill-page').onclick = () => {
                playClickSfx();
                state.battleSkillPageOpen = !state.battleSkillPageOpen;
                if (state.battleSkillPageOpen) state.battleLogDrawerOpen = false;
                renderRunView();
            };
            const btnDrawerGs = document.getElementById('btn-drawer-toggle-gs');
            if (btnDrawerGs) {
                btnDrawerGs.onclick = () => {
                    playClickSfx();
                    p.greatSwordEnabled = p.greatSwordEnabled === false ? true : false;
                    showToast(p.greatSwordEnabled ? '⚔️ 已开启被动【大剑】顺劈！' : '🛡️ 已关闭被动【大剑】顺劈！');
                    renderRunView();
                };
            }
            const closeSkPageBtn = document.getElementById('btn-close-skill-page');
            if (closeSkPageBtn) {
                closeSkPageBtn.onclick = () => {
                    playClickSfx();
                    state.battleSkillPageOpen = false;
                    renderRunView();
                };
            }

            bottomPanel.querySelectorAll('.btn-cast-skill').forEach(btn => {
                btn.onclick = () => {
                    const t = getValidTargetMonster(battle);
                    if (t) scrollMonsterIntoView(t.uid);
                    const skId = btn.getAttribute('data-sk');
                    playerDoSkill(skId);
                };
            });

            bottomPanel.querySelectorAll('.btn-cast-summon-skill').forEach(btn => {
                btn.onclick = () => {
                    if (!activeSummon) return;
                    const skId = btn.getAttribute('data-sum-sk');
                    summonDoSkill(activeSummon.uid, skId);
                };
            });

            bottomPanel.querySelectorAll('.btn-battle-preview-summon').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    playClickSfx();
                    openSummonPreviewModal(btn.getAttribute('data-battle-sum-prev'), parseInt(btn.getAttribute('data-battle-sum-lv'), 10) || 1);
                };
            });
            bottomPanel.querySelectorAll('.btn-pin-skill').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    playClickSfx();
                    const slotIdx = parseInt(btn.getAttribute('data-pin-slot'), 10) || 0;
                    const skId = btn.getAttribute('data-pin-sk');
                    if (!Array.isArray(p.pinnedSkills)) p.pinnedSkills = [];
                    const existingIdx = p.pinnedSkills.indexOf(skId);
                    if (existingIdx !== -1 && existingIdx !== slotIdx) {
                        p.pinnedSkills[existingIdx] = p.pinnedSkills[slotIdx];
                    }
                    p.pinnedSkills[slotIdx] = skId;
                    showToast(`📌 已将【${ALL_SKILLS[skId]?.name || skId}】固定到外部快捷技能 ${slotIdx + 1}！`);
                    renderRunView();
                };
            });
            const newSkScrollEl = document.getElementById('battle-skill-drawer-scroll');
            if (newSkScrollEl && savedSkScrollTop > 0) newSkScrollEl.scrollTop = savedSkScrollTop;
            const newLogScrollEl = document.getElementById('battle-log-drawer-scroll');
            if (newLogScrollEl && savedLogScrollTop > 0) newLogScrollEl.scrollTop = savedLogScrollTop;
        }
        
        function renderEventOrSettledStage(upper, run, p) {
            const ev = run.currentEvent;
            if (!ev) return;

            const card = document.createElement('div');
            card.className = 'p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs';

            if (run.phase === 'stage_settled') {
                if (run.mode === 'damage' || run.mode === 'survival') {
                    card.innerHTML = `
                        <div class="flex items-center justify-between">
                            <h3 class="text-sm font-black text-emerald-400">✅ ${ev.title} · 挑战阶段通关</h3>
                            <span class="text-[11px] text-amber-400 font-bold">第 ${run.floor} / 4 关</span>
                        </div>
                        <p class="text-slate-200 leading-relaxed">${ev.settleSummary}</p>
                        <div class="grid grid-cols-2 gap-2.5 pt-2">
                            <button id="btn-chal-settle-now" class="py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow">
                                🏆 直接结算并排行
                            </button>
                            <button id="btn-chal-next-floor" class="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow">
                                ⚔️ 进入第 ${run.floor + 1} 关 ▸
                            </button>
                        </div>
                    `;
                    upper.appendChild(card);
                    document.getElementById('btn-chal-settle-now').onclick = () => {
                        playClickSfx();
                        finishChallengeRun(`已完成前 ${run.floor} 关并主动结算上传！`);
                    };
                    document.getElementById('btn-chal-next-floor').onclick = () => {
                        playClickSfx();
                        proceedToNextFloor();
                    };
                    return;
                }

                let extraGuide = '';
                if (run.mode === 'tutorial' && run.floor === 1 && p.talentId === 'double_reward' && run.currentStageMultiplier === 1) {
                    extraGuide = `<div class="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500 text-amber-300 font-bold">💡 教学引导：你拥有【奖励翻倍】天赋，在还没去下一关前，点击顶部高亮的【✨ 发动翻倍】可将本关奇遇祝福一并翻倍！</div>`;
                } else if (run.mode === 'tutorial' && run.floor === 2 && p.talentId === 'rewind' && run.rewindLeft === 3) {
                    extraGuide = `<div class="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500 text-sky-300 font-bold">💡 教学引导：你拥有【时光回溯】天赋，现在已领完第 2 关奖励且还没去第 3 关，点击顶部高亮的【⏪ 时光回溯】可保留收益回到第 1 关开头再拿一次祝福！</div>`;
                }

                card.innerHTML = `
                    <div class="flex items-center justify-between">
                        <h3 class="text-sm font-black text-emerald-400">✅ ${ev.title} · 已结算</h3>
                        <span class="text-[11px] text-amber-400 font-bold">本关倍率 ×${run.currentStageMultiplier}</span>
                    </div>
                    <p class="text-slate-200 leading-relaxed">${ev.settleSummary || '本关奖励已发放。'}</p>
                    ${extraGuide}
                    ${(run.lastBattleLogs && run.lastBattleLogs.length > 0) ? `<button id="btn-review-last-battle-log" type="button" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-black text-xs transition">📜 回看本场完整战报（共 ${run.lastBattleLogs.length} 条伤害记录）</button>` : ''}
                    ${(run.pendingPortalFloor && run.pendingPortalType === 'time_turbulence') ? `
                        <div class="space-y-2">
                            <button id="btn-next-floor" class="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 text-slate-950 font-black text-xs shadow-lg active:scale-95 transition">
                                🌀 进入【时空乱流】回溯至第 ${run.pendingPortalFloor} 关（未来20关全额经验）▸
                            </button>
                            <button id="btn-skip-rewind-portal" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-black text-xs active:scale-95 transition">
                                🚫 放弃回溯，直接前往第 ${run.floor + 1} 关 ▸
                            </button>
                        </div>
                    ` : `
                        <button id="btn-next-floor" class="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-black text-xs shadow-lg active:scale-95 transition">
                            ${run.pendingPortalFloor ? `进入【末地传送门】直达第 ${run.pendingPortalFloor} 关 ▸` : (run.mode !== 'tutorial' && run.floor === 10 ? '前往【村庄】休整与转职 ▸' : (run.mode !== 'tutorial' && run.floor === 40 && run.maxFloor > 40 ? '前往【中心城镇】进阶转职 ▸' : (run.mode === 'endless' && run.floor >= 100 && (run.floor - 100) % 50 === 0 ? '前往【永恒圣地】高级转职 ▸' : (run.mode !== 'endless' && run.floor >= run.maxFloor ? '完成最终章结算 ▸' : `前往第 ${run.floor + 1} 关 ▸`))))}
                        </button>
                    `}
                `;
                upper.appendChild(card);
                const revLogBtn = document.getElementById('btn-review-last-battle-log');
                if (revLogBtn) {
                    revLogBtn.onclick = () => {
                        playClickSfx();
                        openBattleLogModal(run.lastBattleLogs || [], `📜 第 ${run.floor} 关 · 战后完整战报回看`);
                    };
                }
                const skipRewindBtn = document.getElementById('btn-skip-rewind-portal');
                if (skipRewindBtn) {
                    skipRewindBtn.onclick = () => {
                        playClickSfx();
                        run.pendingPortalFloor = null;
                        run.pendingPortalType = null;
                        showToast('🚫 已放弃时空回溯，继续推进下一关！');
                        proceedToNextFloor();
                    };
                }
                document.getElementById('btn-next-floor').onclick = () => {
                    playClickSfx();
                    proceedToNextFloor();
                };
                return;
            }

            if (ev.type === 'senior_blessing') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">🌟 ${ev.title} · 【前辈祝福】</h3>
                    <p class="text-slate-300 leading-relaxed">你遇到了远古前辈留下的残影，请选择你要接受的永久属性馈赠（三选一）：</p>
                    <div class="grid grid-cols-3 gap-2 pt-1">
                        <button id="btn-senior-atk" class="py-2.5 px-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black">⚔️ 攻击力 +30</button>
                        <button id="btn-senior-def" class="py-2.5 px-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black">🛡️ 防御力 +30</button>
                        <button id="btn-senior-spd" class="py-2.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black">⚡ 速度 +30</button>
                    </div>
                `;
                upper.appendChild(card);
                document.getElementById('btn-senior-atk').onclick = () => { playClickSfx(); settleCurrentStageEvent('atk'); };
                document.getElementById('btn-senior-def').onclick = () => { playClickSfx(); settleCurrentStageEvent('def'); };
                document.getElementById('btn-senior-spd').onclick = () => { playClickSfx(); settleCurrentStageEvent('spd'); };
            } else if (ev.type === 'tomb_raider_event') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">🪦 ${ev.title} · 遭遇【盗墓贼】</h3>
                    <p class="text-slate-300 leading-relaxed">
                        你在墓地深处撞见了正在挖掘财宝的【盗墓贼 Lv.${ev.level}】！<br>
                        • 若选择<b>发起攻击</b>：我方必定获得第 1 回合先手，击败他可获得 500～1200 铜币（注意：他 3 回合后会逃跑并记仇）！<br>
                        • 若选择<b>不发起攻击</b>：直接安全通过本关，但没有任何奖励。
                    </p>
                    <div class="grid grid-cols-2 gap-2.5 pt-1">
                        <button id="btn-raider-attack" class="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black">⚔️ 发起攻击（必定先手）</button>
                        <button id="btn-raider-ignore" class="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold">🚶 不发起攻击（直接过关）</button>
                    </div>
                `;
                upper.appendChild(card);
                document.getElementById('btn-raider-attack').onclick = () => {
                    playClickSfx();
                    const raider = createMonsterInstance('tomb_raider', ev.level);
                    run.currentEvent = {
                        type: 'monster_encounter',
                        title: `第 ${run.floor} 关 · 突袭【盗墓贼】`,
                        monsters: [raider],
                        desc: `你主动向【盗墓贼 Lv.${ev.level}】发起了突袭（我方必定先手）！`
                    };
                    run.phase = 'battle';
                    initCombatState([raider], false, true); // 第3个参数 true 代表我方强制先手
                    renderRunView();
                };
                document.getElementById('btn-raider-ignore').onclick = () => {
                    playClickSfx();
                    settleCurrentStageEvent('ignore');
                };
            } else if (ev.type === 'fruit_tree') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">🍎 ${ev.title}</h3>
                    <p class="text-slate-300 leading-relaxed">
                        ${p.fruitSaved
                            ? '你再次遇到了果树！上次留存的果实已经成熟，点击下方按钮直接获得 5 点自由属性点！'
                            : '你在树林中遇到了一棵果树：你可以选择立即吃掉（回复 30% 生命与 30% 精力），或者留着等下次再遇到果树时直接获得 5 点自由属性点。'}
                    </p>
                    <div class="grid ${p.fruitSaved ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5 pt-1">
                        ${p.fruitSaved
                            ? `<button id="btn-fruit-claim" class="py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">收获果实（自由属性点 +5）</button>`
                            : `<button id="btn-fruit-eat" class="py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">立即吃掉（回30%血蓝）</button>
                               <button id="btn-fruit-save" class="py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">留着下次拿（+5自由点）</button>`
                        }
                    </div>
                `;
                upper.appendChild(card);
                const btnClaim = document.getElementById('btn-fruit-claim');
                if (btnClaim) btnClaim.onclick = () => { playClickSfx(); settleCurrentStageEvent('claim'); };
                const btnEat = document.getElementById('btn-fruit-eat');
                if (btnEat) btnEat.onclick = () => { playClickSfx(); settleCurrentStageEvent('eat'); };
                const btnSave = document.getElementById('btn-fruit-save');
                if (btnSave) btnSave.onclick = () => { playClickSfx(); settleCurrentStageEvent('save'); };
            } else if (ev.type === 'rest') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">⛺ ${ev.title}</h3>
                    <p class="text-slate-300 leading-relaxed">你在小路旁发现了安全的休息处，请选择一项恢复：</p>
                    <div class="grid grid-cols-2 gap-2.5 pt-1">
                        <button id="btn-rest-hp" class="py-2.5 rounded-xl bg-rose-500 text-slate-950 font-black">回复 15% 生命值</button>
                        <button id="btn-rest-mp" class="py-2.5 rounded-xl bg-sky-500 text-slate-950 font-black">回复 15% ${p.energyName || '精力'}</button>
                    </div>
                `;
                upper.appendChild(card);
                document.getElementById('btn-rest-hp').onclick = () => { playClickSfx(); settleCurrentStageEvent('hp'); };
                document.getElementById('btn-rest-mp').onclick = () => { playClickSfx(); settleCurrentStageEvent('mp'); };
            } else if (ev.type === 'disguised_shop') {
                ev.spentCoins = ev.spentCoins || 0;
                card.innerHTML = `
                    <h3 class="text-sm font-black text-purple-400">🌌 ${ev.title} · 【高级商店】</h3>
                    <p class="text-slate-400">教堂秘阁行商出售特殊秘宝与属性强化（当前铜币：<b class="text-amber-400">${p.coins}</b>）：</p>
                    <div class="space-y-2">
                        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-purple-500/40">
                            <div>
                                <p class="font-bold text-rose-400">🍷 高级红药 / 高级蓝药（各 200 铜币）</p>
                                <p class="text-[10px] text-slate-400">购买后存入背包，随时回满 100% 生命值 或 100% ${p.energyName || '蓝量'}</p>
                            </div>
                            <div class="space-x-1.5 flex-shrink-0">
                                <button id="dq-buy-hred" class="px-2.5 py-1.5 rounded-lg bg-rose-500 text-slate-950 font-black">买高红(200)</button>
                                <button id="dq-buy-hblue" class="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-black">买高蓝(200)</button>
                            </div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                            <p class="font-bold text-amber-400">📕 技能破限书（2000 铜币）</p>
                            <div class="grid grid-cols-2 gap-1.5">
                                ${p.learnedSkills.length > 0 ? p.learnedSkills.map(sk => `
                                    <button data-lb-sk="${sk.id}" class="btn-dq-limit-break p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-left text-[11px]">
                                        <span class="font-black text-amber-300">【${getFormattedSkillName(p, sk.id, sk.name)}】</span>
                                        <span class="text-emerald-400 block text-[10px]">Lv.${sk.level} → Lv.${sk.level + 1} (2000🪙)</span>
                                    </button>
                                `).join('') : '<span class="text-[11px] text-slate-500 col-span-2">暂未学习任何技能</span>'}
                            </div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <p class="font-bold text-emerald-400 text-[11px]">⚡ 永久属性强化（每项 2000 铜币）</p>
                            <div class="grid grid-cols-3 gap-1.5">
                                <button id="dq-buy-atk" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/40 text-rose-300 font-bold text-[11px]">攻击+30</button>
                                <button id="dq-buy-def" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 font-bold text-[11px]">防御+30</button>
                                <button id="dq-buy-spd" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">速度+30</button>
                            </div>
                        </div>
                    </div>
                    <button id="btn-leave-dq-shop" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">离开商店</button>
                `;
                upper.appendChild(card);
                const fakeBuy = (price) => {
                    if (p.coins < price) return showToast(`铜币不足 ${price}`);
                    playClickSfx(); p.coins -= price; ev.spentCoins += price;
                    showToast('🛍️ 交易完成！');
                    renderRunView();
                };
                document.getElementById('dq-buy-hred').onclick = () => fakeBuy(200);
                document.getElementById('dq-buy-hblue').onclick = () => fakeBuy(200);
                card.querySelectorAll('.btn-dq-limit-break').forEach(btn => { btn.onclick = () => fakeBuy(2000); });
                document.getElementById('dq-buy-atk').onclick = () => fakeBuy(2000);
                document.getElementById('dq-buy-def').onclick = () => fakeBuy(2000);
                document.getElementById('dq-buy-spd').onclick = () => fakeBuy(2000);
                document.getElementById('btn-leave-dq-shop').onclick = () => {
                    playClickSfx();
                    if ((ev.spentCoins || 0) <= 0) {
                        settleCurrentStageEvent();
                    } else {
                        run.currentEvent = {
                            type: 'disguised_shop_confront',
                            spentCoins: ev.spentCoins,
                            title: `第 ${run.floor} 关 · 诡异的背影`,
                            desc: `你走出商店后发现什么都没有得到，转头看见三个对应等级的怪物正慢慢离开，脸上露出了不怀好意的笑容……（已消费 ${ev.spentCoins} 铜币）`
                        };
                        renderRunView();
                    }
                };
            } else if (ev.type === 'disguised_shop_confront') {
                const spent = ev.spentCoins || 0;
                const tierDesc = spent < 5000 ? '3 只精英怪' : (spent < 10000 ? '1 名英雄 + 2 只精英怪' : '3 名英雄');
                card.innerHTML = `
                    <h3 class="text-sm font-black text-rose-400">😈 ${ev.title}</h3>
                    <p class="text-slate-300 leading-relaxed">${ev.desc}</p>
                    <p class="text-[11px] text-amber-300">⚔️ 追击目标：${tierDesc}（击败后可追回全部 ${spent} 铜币；若放弃追击则消费物品与铜币全部消失）</p>
                    <div class="grid grid-cols-2 gap-2">
                        <button id="btn-dq-attack" class="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black">⚔️ 立即追击！</button>
                        <button id="btn-dq-ignore" class="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">🚶 不理会，直接离开</button>
                    </div>
                `;
                upper.appendChild(card);
                document.getElementById('btn-dq-attack').onclick = () => {
                    playClickSfx();
                    const range = getStoryFloorLevelRange(run.floor, run.mode);
                    const eLv = range.max + 1;
                    const bLv = range.max + 2;
                    const elitePool = ['robber_elite', 'disturbed_bear', 'wolf_king', 'werewolf_elite', 'skeleton_summoner', 'dart_frog_elite', 'soul_manipulator', 'tomb_raider', 'kings_guard', 'esper_elite', 'end_wanderer'];
                    const heroPool = ['visiting_demon_king', 'wolf_god', 'thief_god', 'bone_emperor', 'future_challenge', 'fallen_soul', 'ten_thousand_curses', 'end_demise', 'time_walker', 'blood_clan_hero'];
                    const pickRand = (arr) => arr[Math.floor(Math.random() * arr.length)];
                    let mList = [];
                    if (spent < 5000) {
                        mList = [createMonsterInstance(pickRand(elitePool), eLv), createMonsterInstance(pickRand(elitePool), eLv), createMonsterInstance(pickRand(elitePool), eLv)];
                    } else if (spent < 10000) {
                        mList = [createMonsterInstance(pickRand(heroPool), bLv, 1.0, true), createMonsterInstance(pickRand(elitePool), eLv), createMonsterInstance(pickRand(elitePool), eLv)];
                    } else {
                        mList = [createMonsterInstance(pickRand(heroPool), bLv, 1.0, true), createMonsterInstance(pickRand(heroPool), bLv, 1.0, true), createMonsterInstance(pickRand(heroPool), bLv, 1.0, true)];
                    }
                    run.currentEvent = {
                        type: 'monster_encounter',
                        refundCoins: spent,
                        title: `第 ${run.floor} 关 · 追击伪装商店骗子`,
                        monsters: mList,
                        desc: `你追上了那三个骗子！击败他们即可夺回 ${spent} 铜币！`
                    };
                    run.phase = 'battle';
                    initCombatState(mList, false, true);
                    renderRunView();
                };
                document.getElementById('btn-dq-ignore').onclick = () => {
                    playClickSfx();
                    run.currentEvent = { type: 'disguised_shop_escape', spentCoins: spent, title: '幻觉商店' };
                    settleCurrentStageEvent();
                };
            } else if (ev.type === 'otherworld_shop') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-purple-400">🌌 ${ev.title} · 【异界特化商店】</h3>
                    <p class="text-slate-400">异界行商出售特殊秘宝与属性强化（当前铜币：<b class="text-amber-400">${p.coins}</b>）：</p>
                    <div class="space-y-2">
                        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-purple-500/40">
                            <div>
                                <p class="font-bold text-rose-400">🍷 高级红药 / 高级蓝药（各 200 铜币）</p>
                                <p class="text-[10px] text-slate-400">购买后存入背包，随时回满 100% 生命值 或 100% ${p.energyName || '蓝量'}</p>
                            </div>
                            <div class="space-x-1.5 flex-shrink-0">
                                <button id="ow-buy-hred" class="px-2.5 py-1.5 rounded-lg bg-rose-500 text-slate-950 font-black">买高红(200)</button>
                                <button id="ow-buy-hblue" class="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-black">买高蓝(200)</button>
                            </div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                            <div class="flex items-center justify-between">
                                <div>
                                    <p class="font-bold text-amber-400">📕 技能破限书（2000 铜币）</p>
                                    <p class="text-[10px] text-slate-400">点击下方任意已学技能，使其等级上限+1并直接升 1 级！</p>
                                </div>
                            </div>
                            <div class="grid grid-cols-2 gap-1.5">
                                ${p.learnedSkills.length > 0 ? p.learnedSkills.map(sk => `
                                    <button data-lb-sk="${sk.id}" class="btn-ow-limit-break p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-left text-[11px]">
                                        <span class="font-black text-amber-300">【${getFormattedSkillName(p, sk.id, sk.name)}】</span>
                                        <span class="text-emerald-400 block text-[10px]">Lv.${sk.level} → Lv.${sk.level + 1} (2000🪙)</span>
                                    </button>
                                `).join('') : '<span class="text-[11px] text-slate-500 col-span-2">暂未学习任何技能</span>'}
                            </div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <p class="font-bold text-emerald-400 text-[11px]">⚡ 异界永久属性强化（每项 2000 铜币）</p>
                            <div class="grid grid-cols-3 gap-1.5">
                                <button id="ow-buy-atk" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/40 text-rose-300 font-bold text-[11px]">攻击+30</button>
                                <button id="ow-buy-def" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 font-bold text-[11px]">防御+30</button>
                                <button id="ow-buy-spd" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">速度+30</button>
                            </div>
                            <div class="grid grid-cols-3 gap-1.5">
                                <button id="ow-buy-spi" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-purple-500/40 text-purple-300 font-bold text-[11px]">精神+30</button>
                                <button id="ow-buy-hp" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/40 text-rose-300 font-bold text-[11px]">生命+300</button>
                                <button id="ow-buy-mp" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 font-bold text-[11px]">${p.energyName || '蓝量'}+300</button>
                            </div>
                        </div>
                        ${buildSellSkillBooksHtml(p)}
                    </div>
                    <button id="btn-leave-ow-shop" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">离开异界特化商店</button>
                `;
                upper.appendChild(card);

                document.getElementById('ow-buy-hred').onclick = () => {
                    if (p.coins < 200) return showToast('铜币不足 200');
                    playClickSfx(); p.coins -= 200;
                    p.bag.highRedPotion = (p.bag.highRedPotion || 0) + 1;
                    showToast('🍷 购买成功！【高级红药】+1（已存入背包，可在战斗内外随时饮用）！');
                    renderRunView();
                };
                document.getElementById('ow-buy-hblue').onclick = () => {
                    if (p.coins < 200) return showToast('铜币不足 200');
                    playClickSfx(); p.coins -= 200;
                    p.bag.highBluePotion = (p.bag.highBluePotion || 0) + 1;
                    showToast('🍷 购买成功！【高级蓝药】+1（已存入背包，可在战斗内外随时饮用）！');
                    renderRunView();
                };
                card.querySelectorAll('.btn-ow-limit-break').forEach(btn => {
                    btn.onclick = () => {
                        if (p.coins < 2000) return showToast('铜币不足 2000');
                        const skId = btn.getAttribute('data-lb-sk');
                        const sk = p.learnedSkills.find(s => s.id === skId);
                        if (!sk) return;
                        const _lbUnupg = new Set(['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity']);
                    const _lbCfg = ALL_SKILLS[sk.id];
                    if (_lbUnupg.has(sk.id) || (_lbCfg && _lbCfg.maxLevelBase === 1) || (sk.id === 'pure_dao' && !p.isAwakened)) return showToast('【' + sk.name + '】为不可升级技能！');
                        playClickSfx();
                        p.coins -= 2000;
                        const baseCap = getClassConfig(p.classId).isHighTier ? 15 : ((ALL_SKILLS[sk.id] && ALL_SKILLS[sk.id].isAdvSkill) ? 6 : 3);
                        sk.maxCap = Math.max(baseCap, sk.maxCap || baseCap) + 1;
                        sk.level += 1;
                        showToast(`📕 技能破限成功！【${getFormattedSkillName(p, sk.id, sk.name)}】等级上限+1并直接升至 Lv.${sk.level}！`);
                        renderRunView();
                    };
                });
                document.getElementById('ow-buy-atk').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusAtk += 30;
                    showToast('⚡ 异界强化成功：永久攻击力 +30！'); renderRunView();
                };
                document.getElementById('ow-buy-def').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusDef = (p.bonusDef || 0) + 30;
                    showToast('🛡️ 异界强化成功：永久防御力 +30！'); renderRunView();
                };
                document.getElementById('ow-buy-spd').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusSpd = (p.bonusSpd || 0) + 30;
                    showToast('💨 异界强化成功：永久速度 +30！'); renderRunView();
                };
                document.getElementById('ow-buy-spi').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusSpi = (p.bonusSpi || 0) + 30;
                    showToast('🔮 异界强化成功：永久精神强度 +30！'); renderRunView();
                };
                document.getElementById('ow-buy-hp').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusHp += 300; p.hp += 300;
                    showToast('❤️ 异界强化成功：永久生命上限 +300！'); renderRunView();
                };
                document.getElementById('ow-buy-mp').onclick = () => {
                    if (p.coins < 2000) return showToast('铜币不足 2000');
                    playClickSfx(); p.coins -= 2000; p.bonusMp = (p.bonusMp || 0) + 300; p.mp += 300;
                    showToast(`💧 异界强化成功：永久${p.energyName || '蓝量'}上限 +300！`); renderRunView();
                };
                const sellAllBtn = card.querySelector('#btn-sell-all-books');
                if (sellAllBtn) sellAllBtn.onclick = () => sellAllSkillBooks(p);
                card.querySelectorAll('.btn-sell-book').forEach(btn => {
                    btn.onclick = () => sellOneSkillBook(p, btn.getAttribute('data-sell-book'));
                });
                document.getElementById('btn-leave-ow-shop').onclick = () => {
                    playClickSfx();
                    settleCurrentStageEvent();
                };
            } else if (ev.type === 'shop') {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">🏪 ${ev.title}</h3>
                    <p class="text-slate-400">在小路遇到行商，可购买物品或以 100 铜币出售闲置技能书：</p>
                    <div class="space-y-2">
                        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                            <div>
                                <p class="font-bold text-amber-400">📘 随机技能书（200 铜币）</p>
                                <p class="text-[10px] text-slate-400">获得【随机技能书】×1，重复使用可升级技能</p>
                            </div>
                            <button id="shop-buy-book" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">购买</button>
                        </div>
                        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                            <div>
                                <p class="font-bold text-rose-400">⚔️ 武器附魔（300 铜币）</p>
                                <p class="text-[10px] text-slate-400">永久攻击力 +5</p>
                            </div>
                            <button id="shop-buy-enchant" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">附魔</button>
                        </div>
                        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                            <div>
                                <p class="font-bold text-emerald-400">🧪 红药 / 蓝药（各 50 铜币）</p>
                                <p class="text-[10px] text-slate-400">回复 20% 生命或 20% 精力</p>
                            </div>
                            <div class="space-x-1.5">
                                <button id="shop-buy-red" class="px-2.5 py-1.5 rounded-lg bg-rose-500 text-slate-950 font-black">买红药</button>
                                <button id="shop-buy-blue" class="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-black">买蓝药</button>
                            </div>
                        </div>
                        ${buildSellSkillBooksHtml(p)}
                    </div>
                    <button id="btn-leave-shop" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">离开商店</button>
                `;
                upper.appendChild(card);
                document.getElementById('shop-buy-book').onclick = () => {
                    if (p.coins < 200) return showToast('铜币不足 200');
                    playClickSfx();
                    p.coins -= 200;
                    p.bag.randomSkillBook += 1;
                    showToast('购买成功！获得【随机技能书】×1');
                    renderRunView();
                };
                document.getElementById('shop-buy-enchant').onclick = () => {
                    if (p.coins < 300) return showToast('铜币不足 300');
                    playClickSfx();
                    p.coins -= 300;
                    p.bonusAtk += 5;
                    showToast('附魔成功！永久攻击力 +5');
                    renderRunView();
                };
                document.getElementById('shop-buy-red').onclick = () => {
                    if (p.coins < 50) return showToast('铜币不足 50');
                    playClickSfx();
                    p.coins -= 50;
                    p.bag.redPotion += 1;
                    showToast('购买成功！【红药】+1');
                    renderRunView();
                };
                document.getElementById('shop-buy-blue').onclick = () => {
                    if (p.coins < 50) return showToast('铜币不足 50');
                    playClickSfx();
                    p.coins -= 50;
                    p.bag.bluePotion += 1;
                    showToast('购买成功！【蓝药】+1');
                    renderRunView();
                };
                const sellAllBtn = card.querySelector('#btn-sell-all-books');
                if (sellAllBtn) sellAllBtn.onclick = () => sellAllSkillBooks(p);
                card.querySelectorAll('.btn-sell-book').forEach(btn => {
                    btn.onclick = () => sellOneSkillBook(p, btn.getAttribute('data-sell-book'));
                });
                document.getElementById('btn-leave-shop').onclick = () => {
                    playClickSfx();
                    settleCurrentStageEvent();
                };
            } else {
                card.innerHTML = `
                    <h3 class="text-sm font-black text-amber-400">✨ ${ev.title}</h3>
                    <p class="text-slate-300 leading-relaxed">${ev.desc}</p>
                    <button id="btn-claim-event" class="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black">
                        确认并领取本关结算
                    </button>
                `;
                upper.appendChild(card);
                document.getElementById('btn-claim-event').onclick = () => {
                    playClickSfx();
                    settleCurrentStageEvent();
                };
            }
        }

        function renderStageList() {
            const container = document.getElementById('stage-scroll-list');
            container.innerHTML = '';

            // 检测当前账号是否有未完成的闯关存档
            const savedSnap = loadActiveRunSnapshot();
            if (savedSnap && savedSnap.run) {
                const sRun = savedSnap.run;
                const sPlayer = sRun.player;
                const stgObj = STAGES.find(s => s.id === sRun.mode);
                const diffObj = DIFFICULTIES.find(d => d.id === (sRun.difficultyId || savedSnap.selectedDifficultyId)) || DIFFICULTIES[0];
                const phaseLabel = sRun.phase === 'village'
                    ? '村庄休整中'
                    : (sRun.phase === 'town'
                        ? '中心城镇休整中'
                        : (sRun.phase === 'sanctuary'
                            ? '永恒圣地休整中'
                            : (sRun.phase === 'battle'
                                ? `第 ${sRun.floor} 关战斗中`
                                : (sRun.mode === 'endless' ? `无尽第 ${sRun.floor} 层` : `第 ${sRun.floor} / ${sRun.maxFloor} 关`))));

                const resumeCard = document.createElement('div');
                resumeCard.className = 'p-3.5 rounded-2xl border-2 border-emerald-500/80 bg-gradient-to-r from-emerald-950/70 via-slate-900 to-slate-900 shadow-lg space-y-2.5';
                resumeCard.innerHTML = `
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2">
                            <span class="text-xs px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black animate-pulse">💾 自动存档</span>
                            <span class="text-xs font-black text-emerald-300">检测到未完成的闯关进度</span>
                        </div>
                        <span class="text-[10px] text-amber-400 font-bold">${diffObj.shortName}难度</span>
                    </div>
                    <div class="text-xs text-slate-200 space-y-0.5">
                        <div>🏰 模式：<b class="text-amber-300">${stgObj ? stgObj.name : sRun.mode}</b> · <b class="text-emerald-300">${phaseLabel}</b></div>
                        <div>👤 角色：<b>${sPlayer.className} Lv.${sPlayer.level}</b>（HP: ${sPlayer.hp} · 🪙 ${sPlayer.coins} 铜币）</div>
                    </div>
                    <div class="grid grid-cols-3 gap-2 pt-0.5">
                        <button id="btn-resume-saved-run" class="col-span-2 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow">
                            ▶️ 继续上次闯关
                        </button>
                        <button id="btn-discard-saved-run" class="py-2 rounded-xl bg-slate-800 hover:bg-rose-950/80 text-slate-300 hover:text-rose-300 border border-slate-700 font-bold text-xs">
                            🗑️ 放弃存档
                        </button>
                    </div>
                `;
                container.appendChild(resumeCard);

                setTimeout(() => {
                    const resumeBtn = document.getElementById('btn-resume-saved-run');
                    if (resumeBtn) {
                        resumeBtn.onclick = () => {
                            playClickSfx();
                            state.selectedStageId = savedSnap.selectedStageId || sRun.mode;
                            state.selectedDifficultyId = sRun.difficultyId || savedSnap.selectedDifficultyId || 'normal';
                            state.run = sRun;
                            if (state.run.battle) {
                                state.run.battle.isEnemyTurnAnimating = false;
                                state.run.battle._slowMoAlreadyPlayed = false;
                            }
                            switchView('view-run');
                            renderRunView();
                            showToast(`▶️ 已恢复【${sPlayer.className} Lv.${sPlayer.level}】在第 ${sRun.floor} 关的闯关进度！`);
                            if (state.run && state.run.phase === 'battle' && state.run.battle && typeof getTotalFriendlyActionsLeft === 'function' && getTotalFriendlyActionsLeft(state.run.battle) <= 0) {
                                const bRes = state.run.battle;
                                setTimeout(() => {
                                    if (!state.run || state.run.battle !== bRes || state.run.phase !== 'battle') return;
                                    if (!bRes.enemyActedThisRound) {
                                        executeMonstersTurn(false);
                                    } else {
                                        advanceBattleRound();
                                    }
                                }, 120);
                            }
                        };
                    }
                    const discardBtn = document.getElementById('btn-discard-saved-run');
                    if (discardBtn) {
                        discardBtn.onclick = () => {
                            playClickSfx();
                            clearActiveRunSnapshot();
                            renderStageList();
                            showToast('🗑️ 已清除未完成的闯关存档');
                        };
                    }
                }, 0);
            }
            const renderStageMedalsHtml = (stageId) => {
                const stObj = STAGES.find(s => s.id === stageId);
                if (stObj && stObj.id === 'custom') {
                    return `<div class="flex items-center mt-1.5"><span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black border bg-sky-950/60 border-sky-500/40 text-sky-300">🛠️ 自由调试 · 不计入排行与成就</span></div>`;
                }
                if (stObj && stObj.noDiffSelect) {
                    const chal = state.challengeRecords || {};
                    let badgeTxt = '📊 暂无纪录（按职业排行）';
                    let hasRec = false;
                    if (stageId === 'damage' && chal.damage && (chal.damage.maxDamage || 0) > 0) {
                        hasRec = true;
                        badgeTxt = `🏅 最高第 ${chal.damage.maxStage || 1}/4 关 · 伤害 ${formatBigNum(chal.damage.maxDamage)}`;
                    } else if (stageId === 'survival' && chal.survival && (chal.survival.maxRounds || 0) > 0) {
                        hasRec = true;
                        badgeTxt = `🏅 最高第 ${chal.survival.maxStage || 1}/4 关 · 撑过 ${chal.survival.maxRounds} 回合`;
                    } else if (stageId === 'endless' && chal.endless && (chal.endless.maxFloor || 0) > 0) {
                        hasRec = true;
                        badgeTxt = `🏅 最高到达第 ${chal.endless.maxFloor} 层`;
                    }
                    return `<div class="flex items-center mt-1.5"><span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black border ${hasRec ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-500'}">${badgeTxt}</span></div>`;
                }
                const rec = (state.stageClearRecords && state.stageClearRecords[stageId]) || {};
                const order = (stObj && stObj.isEpic)
                    ? ['hard', 'challenge', 'hell', 'inhuman', 'transcend']
                    : ['easy', 'normal', 'hard', 'challenge', 'hell'];
                const names = { easy: '简', normal: '普', hard: '困', challenge: '挑', hell: '狱', inhuman: '非', transcend: '超' };
                return `<div class="flex items-center space-x-1 mt-1.5">${order.map(dKey => {
                    const got = !!rec[dKey];
                    return `<span title="${names[dKey]}" class="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[10px] font-black border ${got ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-sm' : 'bg-slate-950 border-slate-800 text-slate-600'}">${got ? '🏅' : '○'}${names[dKey]}</span>`;
                }).join('')}</div>`;
            };

            const buildSingleStageCard = (stage, isNested = false) => {
                const unlocked = isStageUnlocked(stage);
                const isSelected = state.selectedStageId === stage.id;
                const card = document.createElement('div');
                if (unlocked) {
                    card.className = `${isNested ? 'p-3 rounded-xl' : 'p-4 rounded-2xl'} border transition cursor-pointer flex items-center justify-between ${
                        isSelected ? 'stage-card-active' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    }`;
                    card.onclick = (e) => {
                        e.stopPropagation();
                        playClickSfx();
                        if (state.selectedStageId === stage.id) {
                            state.selectedStageId = null;
                        } else {
                            state.selectedStageId = stage.id;
                            state.selectedDifficultyId = stage.isEpic ? 'hard' : (stage.id === 'tutorial' ? 'easy' : 'normal');
                        }
                        renderStageList();
                        renderDifficultySection();
                    };
                } else {
                    card.className = `${isNested ? 'p-3 rounded-xl' : 'p-4 rounded-2xl'} border border-slate-800/60 bg-slate-950/60 opacity-60 cursor-not-allowed flex items-center justify-between`;
                    card.onclick = (e) => {
                        e.stopPropagation();
                        playClickSfx();
                        showToast(`🔒 请先通关前置剧情章节解锁【${stage.name}】！`);
                    };
                }
                const badgeText = unlocked ? '已开放' : (stage.reqStage ? stage.tag : '未开放');
                card.innerHTML = `
                    <div class="space-y-1 pr-3 min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-sm font-bold ${unlocked ? (isSelected ? 'text-amber-400' : 'text-slate-100') : 'text-slate-400'}">${stage.name}</span>
                            <span class="text-[10px] px-2 py-0.5 rounded-md font-semibold ${unlocked ? 'bg-emerald-950/90 text-emerald-400 border border-emerald-700/50' : 'bg-slate-800 text-slate-500 border border-slate-700/50'}">${badgeText}</span>
                        </div>
                        <p class="text-[11px] text-slate-400">${stage.subText}</p>
                        ${renderStageMedalsHtml(stage.id)}
                    </div>
                    <div class="flex-shrink-0 text-xs font-bold ${isSelected ? 'text-amber-400' : 'text-slate-500'}">
                        ${unlocked ? (isSelected ? '已选 ✓' : '点击选') : '🔒'}
                    </div>
                `;
                return card;
            };

            const activeTab = state.homeNavTab || 'stages';
            // 同步更新底部 4 导航高亮
            const _navMap = {
                stages: document.getElementById('btn-home-nav-stages'),
                challenge: document.getElementById('btn-home-nav-challenge'),
                online: document.getElementById('btn-home-nav-online'),
                shop: document.getElementById('btn-home-nav-shop')
            };
            Object.entries(_navMap).forEach(([k, btn]) => {
                if (!btn) return;
                if (k === activeTab) {
                    btn.className = 'py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow transition flex items-center justify-center gap-1';
                } else {
                    btn.className = 'py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-black text-xs transition flex items-center justify-center gap-1';
                }
            });

            if (activeTab === 'stages') {
                const tutStage = STAGES.find(s => s.id === 'tutorial');
                if (tutStage) container.appendChild(buildSingleStageCard(tutStage));

                const storyStages = STAGES.filter(s => s.id.startsWith('story_'));
                let storyMedalTotal = 0;
                storyStages.forEach(s => {
                    const rec = (state.stageClearRecords && state.stageClearRecords[s.id]) || {};
                    storyMedalTotal += Object.values(rec).filter(Boolean).length;
                });
                const storyWrapper = document.createElement('div');
                storyWrapper.className = 'rounded-2xl border border-amber-500/40 bg-slate-900/90 overflow-hidden';
                const storyHeader = document.createElement('div');
                storyHeader.className = 'p-4 cursor-pointer flex items-center justify-between hover:bg-slate-800/60 transition';
                storyHeader.onclick = () => {
                    playClickSfx();
                    state.storyExpanded = !state.storyExpanded;
                    renderStageList();
                };
                storyHeader.innerHTML = `
                    <div class="space-y-1 pr-3">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm font-black text-amber-400">📖 剧情模式（第 1～5 章）</span>
                            <span class="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black">🏅 ${storyMedalTotal} / 25</span>
                        </div>
                        <p class="text-xs text-slate-400">已合并收纳剧情～1至剧情～5 · 点击${state.storyExpanded ? '收起' : '展开选择章节'}</p>
                    </div>
                    <span class="text-xs font-black text-amber-400 flex-shrink-0">${state.storyExpanded ? '收起 ▴' : '展开 ▾'}</span>
                `;
                storyWrapper.appendChild(storyHeader);
                if (state.storyExpanded) {
                    const subList = document.createElement('div');
                    subList.className = 'px-3 pb-3 space-y-2 border-t border-slate-800/80 pt-2.5 bg-slate-950/50';
                    storyStages.forEach(st => subList.appendChild(buildSingleStageCard(st, true)));
                    storyWrapper.appendChild(subList);
                }
                container.appendChild(storyWrapper);

                // 可折叠史诗关卡（史诗～1 至 史诗～3）
                const epicStages = STAGES.filter(s => s.isEpic);
                let epicMedalTotal = 0;
                epicStages.forEach(s => {
                    const rec = (state.stageClearRecords && state.stageClearRecords[s.id]) || {};
                    epicMedalTotal += Object.values(rec).filter(Boolean).length;
                });
                const epicWrapper = document.createElement('div');
                epicWrapper.className = 'rounded-2xl border border-purple-500/50 bg-slate-900/90 overflow-hidden';
                const epicHeader = document.createElement('div');
                epicHeader.className = 'p-4 cursor-pointer flex items-center justify-between hover:bg-slate-800/60 transition';
                epicHeader.onclick = () => {
                    playClickSfx();
                    state.epicStagesExpanded = !state.epicStagesExpanded;
                    renderStageList();
                };
                epicHeader.innerHTML = `
                    <div class="space-y-1 pr-3">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm font-black text-purple-300">👑 史诗模式（第 1～${epicStages.length} 章）</span>
                            <span class="text-[10px] px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-200 border border-purple-400/40 font-black">🏅 ${epicMedalTotal} / ${epicStages.length * 5}</span>
                        </div>
                        <p class="text-xs text-slate-400">已合并收纳史诗～1至史诗～${epicStages.length} · 点击${state.epicStagesExpanded ? '收起' : '展开选择章节'}</p>
                    </div>
                    <span class="text-xs font-black text-purple-300 flex-shrink-0">${state.epicStagesExpanded ? '收起 ▴' : '展开 ▾'}</span>
                `;
                epicWrapper.appendChild(epicHeader);
                if (state.epicStagesExpanded) {
                    const subEpic = document.createElement('div');
                    subEpic.className = 'px-3 pb-3 space-y-2 border-t border-slate-800/80 pt-2.5 bg-slate-950/50';
                    epicStages.forEach(st => subEpic.appendChild(buildSingleStageCard(st, true)));
                    epicWrapper.appendChild(subEpic);
                }
                container.appendChild(epicWrapper);

                // 自定义测试关放在史诗关卡下方
                const customStage = STAGES.find(s => s.id === 'custom');
                if (customStage) container.appendChild(buildSingleStageCard(customStage));
            } else if (activeTab === 'challenge') {
                ['daily', 'damage', 'survival', 'endless'].forEach(cid => {
                    const st = STAGES.find(s => s.id === cid);
                    if (st) container.appendChild(buildSingleStageCard(st));
                });
            } else if (activeTab === 'online') {
                // 联机分页：实时 PvP 切磋大厅、史诗剧情联机、全服排行榜
                const pvpCard = document.createElement('div');
                pvpCard.className = 'p-4 rounded-2xl border-2 border-rose-500/60 bg-gradient-to-r from-rose-950/60 via-slate-900 to-amber-950/40 hover:border-amber-400 transition cursor-pointer flex items-center justify-between shadow-lg';
                pvpCard.onclick = () => {
                    playClickSfx();
                    if (typeof window.__openPvpModal === 'function') {
                        window.__openPvpModal('online');
                    } else {
                        showToast('联机模块初始化中，请稍候...');
                    }
                };
                pvpCard.innerHTML = `
                    <div class="space-y-1 pr-3">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm font-black text-amber-400">⚔️ 实时联机 PvP / 切磋邀请（1v1 / 2v2）</span>
                            <span class="text-[10px] px-2 py-0.5 rounded-md font-bold bg-rose-950 text-rose-300 border border-rose-500/50">实时联机</span>
                        </div>
                        <p class="text-xs text-slate-300">查看在线好友并发起 1v1 / 2v2 切磋 · 三档开局切磋 · 熟练度加成 · 每日/每月切磋榜</p>
                    </div>
                    <div class="flex-shrink-0 text-xs font-black text-amber-400">进入 ▸</div>
                `;
                container.appendChild(pvpCard);

                const epicUnlocked = isEpicUnlocked();
                const epicCoopCard = document.createElement('div');
                epicCoopCard.className = `p-4 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between shadow-lg ${
                    epicUnlocked
                        ? 'border-purple-500/70 bg-gradient-to-r from-purple-950/70 via-slate-900 to-indigo-950/60 hover:border-amber-400'
                        : 'border-slate-800 bg-slate-950/60 opacity-65 cursor-not-allowed'
                }`;
                epicCoopCard.onclick = () => {
                    playClickSfx();
                    if (!isEpicUnlocked()) {
                        return showToast('🔒 仅限已解锁【史诗～1（通关剧情～5困难及以上）】的玩家参与史诗联机！');
                    }
                    if (typeof window.__openEpicCoopModal === 'function') {
                        window.__openEpicCoopModal();
                    } else {
                        showToast('史诗联机模块初始化中，请稍候...');
                    }
                };
                epicCoopCard.innerHTML = `
                    <div class="space-y-1 pr-3">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm font-black text-purple-300">🌌 史诗剧情（1~3章）联机（2~4人）</span>
                            <span class="text-[10px] px-2 py-0.5 rounded-md font-bold ${epicUnlocked ? 'bg-purple-950 text-purple-200 border border-purple-500/50' : 'bg-slate-800 text-slate-500 border border-slate-700'}">${epicUnlocked ? '已解锁 · 实时共斗' : '🔒需剧情5困难'}</span>
                        </div>
                        <p class="text-xs text-slate-300">2~4人共闯 110 关史诗剧情 · 选路全员投票（平票房主拍板）· 速度槽实时轮动</p>
                    </div>
                    <div class="flex-shrink-0 text-xs font-black ${epicUnlocked ? 'text-purple-300' : 'text-slate-500'}">${epicUnlocked ? '进入 ▸' : '🔒'}</div>
                `;
                container.appendChild(epicCoopCard);

                const lbQuick = document.createElement('div');
                lbQuick.className = 'p-4 rounded-2xl border border-amber-500/50 bg-slate-900/90 hover:border-amber-400 transition cursor-pointer flex items-center justify-between';
                lbQuick.onclick = () => { playClickSfx(); const b = document.getElementById('btn-open-leaderboard'); if (b) b.click(); };
                lbQuick.innerHTML = `<div><div class="text-sm font-black text-amber-300">🏆 全服联机排行榜</div><p class="text-xs text-slate-400 mt-0.5">查看无限、伤害、生存、每日与职业/技能熟练度排名</p></div><span class="text-xs font-black text-amber-400">查看 ▸</span>`;
                container.appendChild(lbQuick);
            }
        }

        function openSummonPreviewModal(skillId, skillLv = 1) {
            const p = state.run && state.run.player;
            const d = p ? computePlayerDerived(p) : { spd: 20 };
            let sumType = 'werewolf';
            let sumLv = skillLv * 2;
            if (skillId === 'summon_fire_spirit') sumType = 'fire_spirit';
            else if (skillId === 'summon_stone_spirit') sumType = 'stone_spirit';
            else if (skillId === 'summon_pursuer') { sumType = 'pursuer'; sumLv = skillLv; }
            else if (skillId === 'summon_mass_sword') { sumType = 'mass_sword'; sumLv = skillLv; }
            else if (skillId === 'summon_detonate_puppet') { sumType = 'detonate_puppet'; sumLv = skillLv; }
            else if (skillId === 'paladin_preview') { sumType = 'paladin'; sumLv = p ? p.level : 10; }
            const sample = createFriendlySummon(sumType, sumLv, d.spd);
            const sumSkills = getSummonSkillsList(sample);
            const extraPassives = [];
            if (sumType === 'fire_spirit') {
                extraPassives.push({ name: '火焰的宠儿', type: '专属被动', desc: '火精灵造成的所有伤害均会为目标叠加 1 层独立的火精灵【火】灼烧。' });
            } else if (sumType === 'stone_spirit') {
                extraPassives.push({ name: '石化', type: '专属被动', desc: '石灵受到的所有伤害降低 50%。' });
            } else if (sumType === 'mass_sword') {
                extraPassives.push({ name: '自动 / 剑', type: '专属被动', desc: '每回合自动普攻，每次攻击施加 1 层【金】；再次召唤时全场量产剑立即自动攻击 1 次。' });
            } else if (sumType === 'detonate_puppet') {
                extraPassives.push({ name: '自动 / 引爆', type: '专属被动', desc: '每回合自动普攻，每次攻击随机引爆目标身上 1 个可爆发 Debuff 且本次爆发效果 +100%。' });
            } else if (sumType === 'pursuer') {
                extraPassives.push({ name: '追击', type: '专属被动', desc: '我方每次攻击时对同一目标自动追击 1 次。' });
            }
            const fakeM = {
                name: `【友方召唤物】${sample.name}`,
                level: sample.level,
                tier: '友方召唤',
                hp: sample.maxHp,
                maxHp: sample.maxHp,
                shield: 0,
                mp: 0,
                maxMp: 0,
                atk: sample.atk,
                def: sample.def,
                spd: sample.spd,
                spi: sample.spi || 0,
                hit: sample.hit || 10,
                eva: sample.eva || 10,
                skills: [...extraPassives, ...sumSkills.map(s => ({ name: s.name, type: s.cd > 0 ? `冷却${s.cd}回` : '无冷却', desc: s.desc }))]
            };
            openMonsterInspectModal(fakeM);
        }

        function openSkillLearnPreviewModal(skId, tierNum, onConfirmLearn) {
            const p = state.run && state.run.player;
            if (!p) return;
            const sk = ALL_SKILLS[skId];
            if (!sk) return;
            const bagKey = `selectSkillBook${tierNum}`;
            const bookCnt = p.bag[bagKey] || 0;
            const capNum = tierNum === 3 ? 9 : (tierNum === 2 ? 6 : 3);
            const isWanfa = p.classId === 'wanfa_tianzun';
            const initLv = isWanfa ? 6 : 1;
            const isSumSk = ['wolf_king_call_mutant', 'summon_fire_spirit', 'summon_stone_spirit', 'summon_pursuer', 'summon_mass_sword', 'summon_detonate_puppet'].includes(sk.id);
            const detailBoxHtml = typeof getSkillDetailBoxHtml === 'function'
                ? getSkillDetailBoxHtml(sk)
                : `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed">${sk.desc || ''}</div>`;

            let modal = document.getElementById('skill-learn-preview-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'skill-learn-preview-modal';
                modal.className = 'fixed inset-0 z-[54] bg-black/85 flex items-center justify-center p-4';
                document.body.appendChild(modal);
            }
            modal.innerHTML = `
                <div class="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-amber-500/70 p-4 space-y-3 text-xs shadow-2xl max-h-[85vh] overflow-y-auto scroll-container">
                    <div class="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                        <div>
                            <div class="text-sm font-black text-amber-400">📖 【${sk.name}】</div>
                            <div class="text-[10px] text-slate-400 mt-0.5">学习初始 Lv.${initLv} · 本书上限 Lv.${capNum} · 剩余${tierNum}级自选书 × ${bookCnt}</div>
                        </div>
                        <button id="btn-close-sk-learn-prev" type="button" class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex-shrink-0">✕</button>
                    </div>
                    ${detailBoxHtml}
                    ${sk.exclusiveDesc ? (() => { const _pf = typeof getPublicSkillProfInfo === 'function' ? getPublicSkillProfInfo(sk.id) : { exclusiveUnlocked: false }; return `<div class="p-2.5 rounded-xl border text-[11px] leading-relaxed ${_pf.exclusiveUnlocked ? 'bg-amber-950/35 border-amber-500/40 text-amber-200' : 'bg-slate-950/80 border-slate-700 text-slate-400'}">${_pf.exclusiveUnlocked ? '✨ <b>职业专属效果（已激活）：</b>' : '🔒 <b>职业专属效果（熟练度达【出神入化】解锁）：</b>'}${sk.exclusiveDesc}</div>`; })() : ''}
                    ${isSumSk ? `<button id="btn-learn-prev-summon" type="button" class="w-full py-2 rounded-xl bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-500/50 font-black text-xs transition">🔍 查看召唤物属性与技能（Lv.${initLv}）</button>` : ''}
                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <button id="btn-cancel-sk-learn-prev" type="button" class="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-black text-xs">
                            ↩️ 返回看其他
                        </button>
                        <button id="btn-confirm-sk-learn-prev" type="button" class="py-2.5 rounded-xl ${bookCnt > 0 ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} font-black text-xs">
                            ✅ 确认学习
                        </button>
                    </div>
                </div>
            `;
            const closeFn = () => { playClickSfx(); modal.classList.add('hidden'); };
            modal.querySelector('#btn-close-sk-learn-prev').onclick = closeFn;
            modal.querySelector('#btn-cancel-sk-learn-prev').onclick = closeFn;
            const sumBtn = modal.querySelector('#btn-learn-prev-summon');
            if (sumBtn) {
                sumBtn.onclick = () => {
                    playClickSfx();
                    openSummonPreviewModal(sk.id, initLv);
                };
            }
            modal.querySelector('#btn-confirm-sk-learn-prev').onclick = () => {
                if ((p.bag[bagKey] || 0) <= 0) return showToast('自选技能书数量不足！');
                playClickSfx();
                if (typeof onConfirmLearn === 'function') {
                    onConfirmLearn(sk.id, tierNum, bagKey);
                }
                modal.classList.add('hidden');
                renderCharModal();
                renderRunView();
            };
            modal.classList.remove('hidden');
        }

        function openMonsterInspectModal(m) {
            const modal = document.getElementById('monster-inspect-modal');
            document.getElementById('inspect-monster-title').textContent = `${m.name} Lv.${m.level}（${m.tier}）`;
            const body = document.getElementById('inspect-monster-body');

            const hpPct = m.maxHp > 0 ? Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100)) : 0;
            const mpPct = m.maxMp > 0 ? Math.max(0, Math.min(100, (m.mp / m.maxMp) * 100)) : 0;
            const shVal = m.shield || 0;
            const shPct = shVal > 0 ? Math.min(100, Math.max(8, (shVal / Math.max(1, m.maxHp)) * 100)) : 0;

            const statusTags = [];
            if (shVal > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/40">🛡️护盾 ${shVal}</span>`);
            if ((m.invincibleTurns || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40">✨无敌 ${m.invincibleTurns}回</span>`);
            if ((m.stunTurns || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-yellow-950 text-yellow-300 border border-yellow-500/40">💫眩晕 ${m.stunTurns}回</span>`);
            if ((m.freezeTurns || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40">❄️冰冻 ${m.freezeTurns}回</span>`);
            if ((m.silencedActions || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40">🔇沉默 ${m.silencedActions}动</span>`);
            if ((m.heavyWoundTurns || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40">🩸重伤 ${m.heavyWoundTurns}回</span>`);
            if ((m.burnTurns || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-orange-950 text-orange-300 border border-orange-500/40">🔥灼烧 ${m.burnTurns}回</span>`);
            if ((m.poisonStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40">☠️中毒×${m.poisonStacks}</span>`);
            if ((m.bleedStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40">🩸流血×${m.bleedStacks}</span>`);
            if ((m.miasmaStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40">🌫️鬼瘴×${m.miasmaStacks}</span>`);
            if ((m.erosionStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-violet-950 text-violet-300 border border-violet-500/40">🔮侵蚀×${m.erosionStacks}</span>`);
            if ((m.famineStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40">🥀饥荒×${m.famineStacks}</span>`);
            if ((m.plagueStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-lime-950 text-lime-300 border border-lime-500/40">🦠瘟疫×${m.plagueStacks}</span>`);
            if ((m.massStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-500/40">🪨质量×${m.massStacks}</span>`);
            if ((m.techStacks || 0) > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-200 border border-cyan-500/40">⚛️科技×${m.techStacks}</span>`);
            if (m.trisolarisEra) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-500/40">☀️${m.trisolarisEra === 'chaotic' ? '乱纪元' : '恒纪元'}</span>`);
            if (m.gravityForm) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-500/40">🌌引力形态:${m.gravityForm}</span>`);
            if (m.wx && typeof m.wx === 'object') {
                const wxMap = { fire: '🔥火', water: '💧水', earth: '🪨土', metal: '⚔️金', wood: '🌿木' };
                Object.keys(m.wx).forEach(k => {
                    if (m.wx[k] > 0) statusTags.push(`<span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-slate-600">${wxMap[k] || k}×${m.wx[k]}</span>`);
                });
            }

            const statusSectionHtml = statusTags.length > 0
                ? `<div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div class="text-[10px] font-bold text-slate-400">当前状态与层数</div>
                    <div class="flex flex-wrap gap-1 text-[10px]">${statusTags.join('')}</div>
                   </div>`
                : '';

            const skillsHtml = m.skills && m.skills.length > 0
                ? m.skills.map(s => `
                    <div class="p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-0.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-bold text-amber-400 text-xs">【${s.name}】</span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">${s.type}</span>
                        </div>
                        <p class="text-[11px] text-slate-300 leading-snug">${s.desc}</p>
                    </div>
                `).join('')
                : '<p class="text-slate-500 text-xs">无特殊技能</p>';

            body.innerHTML = `
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-400">❤️ 生命</span>
                            <b class="text-rose-400 font-mono">${m.hp} / ${m.maxHp}</b>
                        </div>
                        <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-rose-600 to-rose-400" style="width:${hpPct}%"></div>
                        </div>
                    </div>
                    ${shVal > 0 ? `
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-400">🛡️ 护盾</span>
                            <b class="text-sky-300 font-mono">${shVal}</b>
                        </div>
                        <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-sky-500 to-cyan-300" style="width:${shPct}%"></div>
                        </div>
                    </div>` : ''}
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-400">💧 精力/魔力</span>
                            <b class="text-sky-400 font-mono">${m.mp} / ${m.maxMp}</b>
                        </div>
                        <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-blue-600 to-sky-400" style="width:${mpPct}%"></div>
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800/80 text-[11px]">
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">攻：</span><b class="text-slate-100">${m.atk}</b></div>
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">防：</span><b class="text-slate-100">${m.def}</b></div>
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">速：</span><b class="text-slate-100">${m.spd}</b></div>
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">精：</span><b class="text-slate-100">${m.spi}</b></div>
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">命：</span><b class="text-slate-100">${m.hit}</b></div>
                        <div class="px-2 py-1 rounded bg-slate-900/90"><span class="text-slate-400">闪：</span><b class="text-slate-100">${m.eva}</b></div>
                    </div>
                </div>
                ${statusSectionHtml}
                <div class="space-y-1.5">
                    <span class="font-bold text-slate-300 block text-xs">怪物技能与被动：</span>
                    ${skillsHtml}
                </div>
            `;
            modal.classList.remove('hidden');
        }

        const ATTR_TUTORIAL_STEPS = [
            {
                key: 'hp',
                name: '生命值',
                icon: '❤️',
                desc: '角色的血量，归零即闯关失败。战斗中获得的【护盾】会优先替生命值抵挡伤害。'
            },
            {
                key: 'mp',
                name: '精力 / 能量',
                icon: '💧',
                desc: '释放主动技能的消耗资源（转职后对应魔力/斗气/真气/剑气等）。蓝量不足时无法释放耗蓝技能。'
            },
            {
                key: 'atk',
                name: '攻击力',
                icon: '⚔️',
                desc: '决定普攻与物理技能的基础威力。【核心交互】：伤害 = 攻击力 - 敌方防御；若 攻击力 ≤ 敌方防御，则判定【不破防】，直接造成 0 点伤害！'
            },
            {
                key: 'def',
                name: '防御力',
                icon: '🛡️',
                desc: '直接抵消敌方的攻击伤害（防御 ≥ 敌方攻击力即可免伤 0 点）。战斗中点击【🛡️ 防御】可使本回合防御力 +100%！'
            },
            {
                key: 'spd',
                name: '速度',
                icon: '⚡',
                desc: '决定出手顺序与行动次数！【核心交互】：速度高的一方先手；每回合按速度累积【速度槽】，速度达到对方 2 倍即可单回合连续行动 2 次！'
            },
            {
                key: 'spi',
                name: '精神强度',
                icon: '🔮',
                desc: '决定法术伤害、治疗量与法术护盾厚度。【核心交互】：部分精神技能（如鬼刺/规律/精神冲击）按（我方精神 - 敌方精神）差值结算，精神越高抗性越强！'
            },
            {
                key: 'hit',
                name: '命中',
                icon: '🎯',
                desc: '用来克制敌方闪避！【核心交互】：命中高于敌方闪避 10/20/30/40/50+ 点时，分别获得 +10%/20%/50%/70%/100% 增伤（超50每点+1%）与 10%~50% 无视闪避；每满100点命中额外+10%无视闪避！'
            },
            {
                key: 'eva',
                name: '闪避',
                icon: '💨',
                desc: '用来躲避敌方普攻与技能！【核心交互】：闪避高于敌方命中 10/20/30/40/50+ 点时，获得 10%/20%/30%/50%/70% 闪避率（超50每点+1%）；每满100点闪避额外+10%，超出100%的部分自动转为同比例速度加成！'
            }
        ];

        function isAttrTutorialDone() {
            try {
                return localStorage.getItem('RG_ATTR_TUTORIAL_DONE') === '1';
            } catch (e) {
                return false;
            }
        }

        function startAttributeTutorialIfNeeded() {
            if (isAttrTutorialDone()) return;
            state.attrTutorialStep = 0;
            renderCharModal();
            const modal = document.getElementById('char-modal');
            if (modal) modal.classList.remove('hidden');
            setTimeout(() => {
                const statsEl = document.getElementById('char-stats-section');
                if (statsEl) statsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
        }

        function renderCharModal() {
            const run = state.run;
            if (!run) return;
            renderBagModal();
            const p = run.player;
            const cls = getClassConfig(p.classId);
            const d = computePlayerDerived(p);
            const body = document.getElementById('char-modal-body');

            const inTut = typeof state.attrTutorialStep === 'number' && state.attrTutorialStep >= 0 && state.attrTutorialStep < ATTR_TUTORIAL_STEPS.length;
            const tutStep = inTut ? state.attrTutorialStep : 99;
            const curTutItem = inTut ? ATTR_TUTORIAL_STEPS[tutStep] : null;
            const nextTutItem = (inTut && tutStep + 1 < ATTR_TUTORIAL_STEPS.length) ? ATTR_TUTORIAL_STEPS[tutStep + 1] : null;

            const closeBtn = document.getElementById('btn-close-char-modal');
            if (closeBtn) {
                closeBtn.className = inTut
                    ? 'w-8 h-8 rounded-lg bg-slate-800/50 text-slate-600 cursor-not-allowed'
                    : 'w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-white';
            }

            const renderAttrCell = (idx, label, valueHtml) => {
                if (!inTut) {
                    return `<div class="px-1.5 py-0.5 rounded">${label}：${valueHtml}</div>`;
                }
                if (idx === tutStep) {
                    return `<div class="px-1.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400 ring-1 ring-amber-400/60 shadow-md transition-all">${label}：${valueHtml}</div>`;
                }
                if (idx < tutStep) {
                    return `<div class="px-1.5 py-0.5 rounded text-slate-200">✅ ${label}：${valueHtml}</div>`;
                }
                return `<div class="px-1.5 py-0.5 rounded bg-slate-900/60 text-slate-600 select-none">🔒 ${label}：<span class="blur-[2px]">???</span></div>`;
            };

            const tutorialBannerHtml = inTut ? `
                <div class="p-3.5 rounded-xl bg-gradient-to-br from-amber-950/70 via-slate-900 to-slate-950 border-2 border-amber-400 shadow-lg space-y-2.5 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-amber-300">🎓 新手属性教学（${tutStep + 1} / ${ATTR_TUTORIAL_STEPS.length}）</span>
                        <span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">仅演示一次</span>
                    </div>
                    <div class="p-2.5 rounded-lg bg-slate-950/90 border border-amber-500/40 space-y-1">
                        <div class="text-sm font-black text-amber-400">${curTutItem.icon} 已解锁属性：【${curTutItem.name}】</div>
                        <p class="text-xs text-slate-200 leading-relaxed">${curTutItem.desc}</p>
                    </div>
                    <button id="btn-attr-tut-next" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs shadow-lg transition">
                        ${nextTutItem ? `下一步：解锁【${nextTutItem.name}】 ▸` : '✅ 全部明白了，完成属性教学！'}
                    </button>
                </div>
            ` : '';

            const attrGuidePanelHtml = (!inTut && state.showAttrGuide) ? `
                <div class="p-3 rounded-xl bg-slate-900/95 border border-sky-500/50 space-y-2 text-[11px] text-slate-200">
                    <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
                        <span class="font-black text-sky-400">📖 全属性作用与战斗交互说明</span>
                        <button id="btn-close-attr-guide" type="button" class="text-[10px] text-slate-400 hover:text-white px-1.5">收起 ▴</button>
                    </div>
                    <div class="space-y-1.5 leading-relaxed">
                        ${ATTR_TUTORIAL_STEPS.map(item => `
                            <div class="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                                <span class="font-black text-amber-300">${item.icon} ${item.name}：</span>
                                <span class="text-slate-300">${item.desc}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : '';

            const skillsHtml = p.learnedSkills.length > 0
                ? p.learnedSkills.map(s => {
                    const cost = getSkillMpCost(p, s);
                    const dispName = getFormattedSkillName(p, s.id, s.name);
                    const cap = getSkillMaxLevelCap(p, s);
                    const isSummonSk = ['wolf_king_call_mutant', 'summon_fire_spirit', 'summon_stone_spirit', 'summon_pursuer', 'summon_mass_sword', 'summon_detonate_puppet'].includes(s.id);
                    const canQuickUpg = cap > 1 && s.level < cap;
                    const quickUpgBtn = canQuickUpg
                        ? `<button type="button" onclick="openQuickUpgradeSkillModal('${s.id}')" class="px-2 py-0.5 rounded-lg text-[10px] font-black bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/50">⚡ 一键升级</button>`
                        : '';
                    const sumInspectBtn = isSummonSk
                        ? `<button data-preview-sum="${s.id}" data-preview-lv="${s.level}" type="button" class="btn-preview-summon px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-500/50">🔍 查看召唤物属性/技能</button>`
                        : '';
                    const toggleBtnHtml = s.id === 'great_sword_passive'
                        ? `<button id="btn-toggle-greatsword" type="button" class="px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                            p.greatSwordEnabled !== false ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-800 text-slate-400 border-slate-600'
                          }">${p.greatSwordEnabled !== false ? '已开启 ✓' : '已关闭 ✕'}</button>`
                        : '';
                    const actionStripHtml = (sumInspectBtn || quickUpgBtn || toggleBtnHtml)
                        ? `<div class="flex flex-wrap items-center gap-1.5 pt-0.5">${sumInspectBtn}${quickUpgBtn}${toggleBtnHtml}</div>`
                        : '';
                    return `
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                            <div class="flex flex-wrap items-center justify-between gap-1.5">
                                <span class="text-xs font-bold text-amber-400">【${dispName} Lv.${s.level}${cap < 999 ? `/${cap}` : ''}】</span>
                                <span class="text-[10px] text-sky-400">耗 ${cost} · 熟练 ${s.uses || 0}/${s.maxUses || 10}</span>
                            </div>
                            ${actionStripHtml}
                            <p class="text-[11px] text-slate-300 leading-relaxed">${s.desc}</p>
                        </div>
                    `;
                }).join('')
                : '<p class="text-xs text-slate-500">暂未学习主动技能（可通过技能书学习）</p>';

            const statusTags = [];
            if (Array.isArray(p.blessings) && p.blessings.length > 0) {
                p.blessings.forEach((b, i) => {
                    statusTags.push(`<span class="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-300">✨ ${b.name}#${i + 1}（战后回血+${b.healPct}% / 奖励+${b.rewardPct}%）</span>`);
                });
            }
            if (Array.isArray(p.weapons) && p.weapons.length > 0) {
                p.weapons.forEach((w) => {
                    statusTags.push(`<span class="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-[11px] text-sky-300">🗡️ ${w}</span>`);
                });
            }
            if (p.expMultBonus > 0) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[11px] text-emerald-300">🌟 飞升者的馈赠（经验获取 +${p.expMultBonus}%）</span>`);
            }
            if (p.spdPctBonus > 0) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-[11px] text-cyan-300">🍃 剑仙遗留（速度永久 +${p.spdPctBonus}%）</span>`);
            }
            if (p.ignoreSkillClassLimit) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-purple-500/20 border border-purple-400/50 text-[11px] text-purple-200">🌀 奇怪的异能（无视职业限制学习公共技能）</span>`);
            }
            if (p.hasMageInheritance) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-[11px] text-indigo-200">🔮 法师传承（解锁法师系公共技能）</span>`);
            }
            if (p.fruitSaved) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-lime-500/15 border border-lime-400/50 text-[11px] text-lime-200">🍎 果树祝福（下次树林果树 +5 自由属性点）</span>`);
            }
            if (p.unboundedLevel) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-400/50 text-[11px] text-rose-200">♾️ 无界潜能（技能等级上限解除）</span>`);
            }
            const permParts = [];
            if ((p.bonusAtk || 0) > 0) permParts.push(`攻+${p.bonusAtk}`);
            if ((p.bonusDef || 0) > 0) permParts.push(`防+${p.bonusDef}`);
            if ((p.bonusSpd || 0) > 0) permParts.push(`速+${p.bonusSpd}`);
            if ((p.bonusSpi || 0) > 0) permParts.push(`精+${p.bonusSpi}`);
            if ((p.bonusHp || 0) > 0) permParts.push(`血+${p.bonusHp}`);
            if ((p.bonusMp || 0) > 0) permParts.push(`蓝+${p.bonusMp}`);
            if (permParts.length > 0) {
                statusTags.push(`<span class="px-2 py-1 rounded-lg bg-slate-800 border border-amber-500/35 text-[11px] text-amber-200">📈 局内永久属性总计：${permParts.join(' / ')}</span>`);
            }
            const blessingsHtml = statusTags.length > 0
                ? statusTags.join('')
                : '<span class="text-xs text-slate-500">暂无额外祝福与武器状态</span>';

            body.innerHTML = `
                <div id="char-stats-section" class="space-y-3">
                    ${tutorialBannerHtml}
                    <div class="p-3.5 rounded-xl bg-slate-950 border ${inTut ? 'border-amber-500/60' : 'border-slate-800'} space-y-2 text-xs">
                        <div class="flex items-center justify-between border-b border-slate-800 pb-1.5 gap-2">
                            <span class="font-black text-amber-400 truncate">${p.className} Lv.${p.level}（经验 ${p.exp}/${p.maxExp}）</span>
                            ${!inTut ? `
                                <button id="btn-toggle-attr-guide" type="button" class="px-2 py-0.5 rounded-lg text-[10px] font-black border flex-shrink-0 transition ${
                                    state.showAttrGuide
                                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                                        : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-sky-500/40'
                                }">
                                    📖 ${state.showAttrGuide ? '收起介绍' : '属性介绍'}
                                </button>
                            ` : `<span class="text-[10px] text-amber-300 font-bold flex-shrink-0">逐项解锁中...</span>`}
                        </div>
                        ${attrGuidePanelHtml}
                        <div class="grid grid-cols-2 gap-1.5 pt-1">
                            ${renderAttrCell(0, '生命值', `<b class="text-rose-400">${p.hp} / ${d.maxHp}</b>`)}
                            ${renderAttrCell(1, `${p.energyName || '精力'}值`, `<b class="text-sky-400">${p.mp} / ${d.maxMp}</b>`)}
                            ${renderAttrCell(2, '攻击力', `<b class="text-slate-100">${d.atk}</b>${p.bonusAtk > 0 ? ` <span class="text-emerald-400">(+${p.bonusAtk})</span>` : ''}`)}
                            ${renderAttrCell(3, '防御力', `<b class="text-slate-100">${d.def}</b>`)}
                            ${renderAttrCell(4, '速度', `<b class="text-slate-100">${d.spd}</b>`)}
                            ${renderAttrCell(5, '精神强度', `<b class="text-slate-100">${d.spi}</b>`)}
                            ${renderAttrCell(6, '命中', `<b class="text-slate-100">${d.hit}</b>`)}
                            ${renderAttrCell(7, '闪避', `<b class="text-slate-100">${d.eva}</b>`)}
                        </div>
                    </div>
                </div>

                <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-slate-200">五维属性加点（${p.className}成长）</span>
                        <span class="text-amber-400 font-black">可用自由属性点：${p.freePoints}</span>
                    </div>
                    <div class="space-y-2">
                        ${[
                            { key: 'str', name: '力量', val: p.str, desc: cls.dimDesc.str },
                            { key: 'vit', name: '体质', val: p.vit, desc: cls.dimDesc.vit },
                            { key: 'agi', name: '敏捷', val: p.agi, desc: cls.dimDesc.agi },
                            { key: 'int', name: '智力', val: p.int, desc: cls.dimDesc.int },
                            { key: 'wis', name: '智慧', val: p.wis, desc: cls.dimDesc.wis }
                        ].map(item => `
                            <div class="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 gap-2">
                                <div class="min-w-0 flex-1">
                                    <span class="font-bold text-slate-100">${item.name}：${item.val}</span>
                                    <p class="text-[10px] text-slate-400 leading-snug">${item.desc}</p>
                                </div>
                                <div class="flex items-center space-x-1 flex-shrink-0">
                                    <button data-stat="${item.key}" data-amt="1" class="btn-add-stat px-2.5 py-1 rounded-lg text-[11px] ${
                                        p.freePoints >= 1 ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                    }">+1</button>
                                    <button data-stat="${item.key}" data-amt="10" class="btn-add-stat px-2 py-1 rounded-lg text-[11px] ${
                                        p.freePoints >= 1 ? 'bg-amber-500/25 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 font-black' : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                    }">+10</button>
                                    <button data-stat="${item.key}" data-amt="all" class="btn-add-stat px-2 py-1 rounded-lg text-[11px] ${
                                        p.freePoints >= 1 ? 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-300 border border-emerald-500/40 font-black' : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                    }">全加</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="space-y-2">
                    <span class="text-xs font-bold text-slate-300 block">已学技能与职业被动</span>
                    <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                        <div><b class="text-emerald-400">职业被动：</b>${cls.passiveText}</div>
                        ${cls.isAdvanced && cls.baseClassId ? `<div class="text-sky-300"><b class="text-sky-400">继承初阶被动（${getClassConfig(cls.baseClassId).name}）：</b>${getClassConfig(cls.baseClassId).passiveText}</div>` : ''}
                    </div>
                    ${skillsHtml}

                </div>

                <div class="space-y-1.5">
                    <span class="text-xs font-bold text-slate-300 block">当前祝福与武器状态</span>
                    <div class="flex flex-wrap gap-1.5">${blessingsHtml}</div>
                </div>
            `;

            const nextTutBtn = document.getElementById('btn-attr-tut-next');
            if (nextTutBtn) {
                nextTutBtn.onclick = () => {
                    playClickSfx();
                    if (state.attrTutorialStep + 1 < ATTR_TUTORIAL_STEPS.length) {
                        state.attrTutorialStep += 1;
                        renderCharModal();
                    } else {
                        state.attrTutorialStep = -1;
                        try { localStorage.setItem('RG_ATTR_TUTORIAL_DONE', '1'); } catch (e) {}
                        renderCharModal();
                        showToast('🎉 属性教学完成！今后随时可点面板右上角【📖 属性介绍】再次查看！');
                    }
                };
            }

            const toggleGuideBtn = document.getElementById('btn-toggle-attr-guide');
            if (toggleGuideBtn) {
                toggleGuideBtn.onclick = () => {
                    playClickSfx();
                    state.showAttrGuide = !state.showAttrGuide;
                    renderCharModal();
                };
            }
            const closeGuideBtn = document.getElementById('btn-close-attr-guide');
            if (closeGuideBtn) {
                closeGuideBtn.onclick = () => {
                    playClickSfx();
                    state.showAttrGuide = false;
                    renderCharModal();
                };
            }
            body.querySelectorAll('.btn-preview-summon').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    playClickSfx();
                    openSummonPreviewModal(btn.getAttribute('data-preview-sum'), parseInt(btn.getAttribute('data-preview-lv'), 10) || 1);
                };
            });
            const gsBtn = document.getElementById('btn-toggle-greatsword');
            if (gsBtn) {
                gsBtn.onclick = () => {
                    playClickSfx();
                    p.greatSwordEnabled = p.greatSwordEnabled === false ? true : false;
                    showToast(p.greatSwordEnabled ? '⚔️ 已开启被动【大剑】！' : '🛡️ 已关闭被动【大剑】！');
                    renderCharModal();
                    renderRunView();
                };
            }

            body.querySelectorAll('.btn-add-stat').forEach(btn => {
                btn.onclick = () => {
                    if (p.freePoints <= 0) return;
                    playClickSfx();
                    const statKey = btn.getAttribute('data-stat');
                    const amtType = btn.getAttribute('data-amt');
                    const addCount = amtType === 'all'
                        ? p.freePoints
                        : Math.min(p.freePoints, parseInt(amtType, 10) || 1);
                    if (addCount <= 0) return;

                    const oldDerived = computePlayerDerived(p);
                    p[statKey] += addCount;
                    p.freePoints -= addCount;
                    const newDerived = computePlayerDerived(p);
                    p.hp += (newDerived.maxHp - oldDerived.maxHp);
                    p.mp += (newDerived.maxMp - oldDerived.maxMp);
                    renderCharModal();
                    renderRunView();
                };
            });
        }

        function renderBagModal() {
            const run = state.run;
            if (!run) return;
            const p = run.player;
            const d = computePlayerDerived(p);
            const inBattle = run.phase === 'battle' && run.battle;
            const body = document.getElementById('bag-modal-body');

            // 兼容旧存档：把旧的 selectSkillBook 合并进 selectSkillBook1
            if (p.bag.selectSkillBook > 0) {
                p.bag.selectSkillBook1 = (p.bag.selectSkillBook1 || 0) + p.bag.selectSkillBook;
                p.bag.selectSkillBook = 0;
            }

            const isWanfa = p.classId === 'wanfa_tianzun';
            const isTank = hasPlayerClassPassive(p, 'tank');
            // 奇遇【奇怪的异能】与【万法天尊】仅解锁所有公共技能（排除职业自带专属技能）；【守护】永远仅限坦克可用
            const canLearnPublicSkill = (sk, bookTier = 1) => {
                if (!sk || !sk.isPublic) return false;
                if (sk.tankExclusiveOnly && !isTank) return false;
                if (sk.highSelectOnly && bookTier < 3) return false;
                if (sk.classExclusiveTier2 && bookTier < 2) return false;
                if (isWanfa || p.ignoreSkillClassLimit || p.classId === 'freelancer') return true;
                if (p.hasMageInheritance && sk.allowedClasses && sk.allowedClasses.includes('mage')) return true;
                if (!sk.allowedClasses) return true;
                return sk.allowedClasses.some(cid => hasPlayerClassPassive(p, cid));
            };

            const getUnlearnedForTier = (bookTier) =>
                Object.values(PUBLIC_SKILLS).filter(sk => canLearnPublicSkill(sk, bookTier) && !p.learnedSkills.some(s => s.id === sk.id));

            const UNUPGRADABLE_SKILL_IDS = new Set(['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity']);
            const getUpgradableForTier = (bookTier) => {
                const tierCap = bookTier === 3 ? 9 : (bookTier === 2 ? 6 : 3);
                return p.learnedSkills.filter(s => {
                    const cfg = ALL_SKILLS[s.id];
                    if (UNUPGRADABLE_SKILL_IDS.has(s.id) || (cfg && cfg.maxLevelBase === 1) || (s.id === 'pure_dao' && !p.isAwakened)) return false;
                    if ((s.id === 'chain_link' || s.id === 'mind_sync') && !isSkillExclusiveActive(p, s.id, 'mage')) return false;
                    const maxCap = getSkillMaxLevelCap(p, s);
                    if (maxCap <= 1) return false;
                    const effectiveCap = Math.max(maxCap, tierCap);
                    return s.level < effectiveCap;
                });
            };

            const totalPotions = (p.bag.redPotion || 0) + (p.bag.bluePotion || 0) + (p.bag.highRedPotion || 0) + (p.bag.highBluePotion || 0);
            const totalBooks = getTotalSkillBooksCount(p);
            if (!state.bagActiveTab) {
                state.bagActiveTab = (p.bag.tutorialSkillBook > 0 || totalBooks > 0) ? 'books' : 'potions';
            }

            const renderSelectTierBlock = (tierNum, count, title, borderCls, titleCls) => {
                if (!count || count <= 0) return '';
                const capNum = tierNum === 3 ? 9 : (tierNum === 2 ? 6 : 3);
                const unlearned = getUnlearnedForTier(tierNum);
                const upgradable = getUpgradableForTier(tierNum);
                const learnModeKey = `sel_${tierNum}_learn`;
                const upgModeKey = `sel_${tierNum}_upg`;
                const initLv = isWanfa ? 6 : 1;

                let subListHtml = '';
                if (state.bagSelectBookMode === learnModeKey) {
                    subListHtml = unlearned.length === 0
                        ? `<p class="text-[11px] text-rose-400 pt-1">当前可学公共技能已全部学会，请选择“指定升级”。</p>`
                        : `<div class="pt-2 space-y-1.5 border-t border-slate-800">
                            <p class="text-[11px] text-amber-300 font-bold">选择要学习的公共技能（上限 Lv.${capNum}${tierNum === 3 ? ' · 含稀有【霸体】' : ''}）：</p>
                            <div class="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto scroll-container">
                                ${unlearned.map(sk => `
                                    <button data-sel-tier="${tierNum}" data-sel-learn="${sk.id}" class="btn-select-learn p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-left">
                                        <div class="text-xs font-black text-amber-400">【${sk.name} Lv.${initLv}】${sk.isPassive ? '<span class="text-[9px] text-emerald-400">(被动)</span>' : ''}</div>
                                        <div class="text-[10px] text-slate-400 line-clamp-2">${sk.desc}</div>
                                    </button>
                                `).join('')}
                            </div>
                           </div>`;
                } else if (state.bagSelectBookMode === upgModeKey) {
                    subListHtml = upgradable.length === 0
                        ? `<p class="text-[11px] text-rose-400 pt-1">没有可升级的已学技能（均已达 Lv.${capNum} 或当前上限）。</p>`
                        : `<div class="pt-2 space-y-1.5 border-t border-slate-800">
                            <p class="text-[11px] text-emerald-300 font-bold">选择要升级的已学技能（本书可升至上限 Lv.${capNum}）：</p>
                            <div class="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto scroll-container">
                                ${upgradable.map(sk => `
                                    <button data-sel-tier="${tierNum}" data-sel-upg="${sk.id}" class="btn-select-upg p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/50 text-left">
                                        <div class="text-xs font-black text-emerald-400">【${getFormattedSkillName(p, sk.id, sk.name)}】Lv.${sk.level} → Lv.${sk.level + 1}</div>
                                        <div class="text-[10px] text-slate-400 line-clamp-2">${sk.desc}</div>
                                    </button>
                                `).join('')}
                            </div>
                           </div>`;
                }

                return `
                    <div class="p-3 rounded-xl bg-slate-900 border ${borderCls} space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-black ${titleCls}">${title} × ${count}</span>
                            <span class="text-[10px] text-slate-400">上限Lv.${capNum} | 未学:${unlearned.length}</span>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <button data-toggle-mode="${learnModeKey}" class="btn-toggle-sel-mode py-1.5 px-2 rounded-xl ${state.bagSelectBookMode === learnModeKey ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-amber-400 border border-amber-500/40'} font-black text-xs">
                                📖 指定学新技能
                            </button>
                            <button data-toggle-mode="${upgModeKey}" class="btn-toggle-sel-mode py-1.5 px-2 rounded-xl ${state.bagSelectBookMode === upgModeKey ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-emerald-400 border border-emerald-500/40'} font-black text-xs">
                                ⬆️ 指定升已学技能
                            </button>
                        </div>
                        ${subListHtml}
                    </div>
                `;
            };

            const eliteBooksObj = p.bag.eliteBooks || {};
            const eliteEntries = Object.entries(eliteBooksObj).filter(([, cnt]) => cnt > 0);
            const eliteBooksHtml = eliteEntries.map(([bKey, cnt]) => {
                const { skId, tier } = parseEliteBookKey(bKey);
                const sk = ALL_SKILLS[skId];
                if (!sk) return '';
                const capNum = tier * 3;
                const canClassLearn = canLearnPublicSkill(sk, tier);
                const existing = p.learnedSkills.find(s => s.id === skId);
                const baseCap = existing ? getSkillMaxLevelCap(p, existing) : capNum;
                const effCap = (existing && baseCap <= 1) ? 1 : Math.max(baseCap, capNum);
                const canDirectUse = canClassLearn && (!existing || (existing.level < effCap && !(sk.id === 'guardian_passive' || sk.id === 'ten_thousand_poisons') && !((sk.id === 'chain_link' || sk.id === 'mind_sync') && !isSkillExclusiveActive(p, sk.id, 'mage'))));
                const isPickingUpg = state.bagSelectBookMode === `elite_upg_${bKey}`;
                const isExpanded = state.expandedEliteBookId === bKey || isPickingUpg;
                const upgradableForBook = getUpgradableForTier(tier);

                return `
                    <div class="p-2.5 rounded-xl bg-slate-950 border ${tier >= 3 ? 'border-amber-400/70' : 'border-purple-500/50'} space-y-2">
                        <div data-toggle-elite="${bKey}" class="btn-toggle-elite-card flex items-center justify-between cursor-pointer">
                            <span class="text-xs font-black ${tier >= 3 ? 'text-amber-300' : 'text-purple-300'}">📕 【${sk.name}】${tier}级技能书(上限Lv.${capNum}) × ${cnt}</span>
                            <span class="text-[10px] text-amber-400 font-bold">${isExpanded ? '收起 ▴' : '展开使用 ▾'}</span>
                        </div>
                        ${isExpanded ? `
                            <p class="text-[10px] text-slate-400">${sk.desc}</p>
                            <div class="grid grid-cols-2 gap-2">
                                <button data-elite-direct="${bKey}" class="btn-elite-direct py-1.5 px-2 rounded-xl text-xs font-black ${
                                    canDirectUse ? 'bg-purple-500 hover:bg-purple-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }">
                                    ${existing ? `升【${sk.name}】Lv.${existing.level + 1}` : (canClassLearn ? `学习【${sk.name}】` : '职业不符')}
                                </button>
                                <button data-elite-upgmode="${bKey}" class="btn-elite-upgmode py-1.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                                    ⬆️ 转指定升级(上限${capNum})
                                </button>
                            </div>
                            ${isPickingUpg ? (
                                upgradableForBook.length === 0
                                    ? `<p class="text-[11px] text-rose-400 pt-1">当前没有可升级的已学技能。</p>`
                                    : `<div class="pt-2 space-y-1.5 border-t border-slate-800">
                                        <p class="text-[11px] text-emerald-300 font-bold">点击要升级的技能：</p>
                                        <div class="grid grid-cols-2 gap-1.5">
                                            ${upgradableForBook.map(uSk => `
                                                <button data-elite-book="${bKey}" data-target-upg="${uSk.id}" class="btn-elite-confirm-upg p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/50 text-left">
                                                    <div class="text-xs font-black text-emerald-400">【${getFormattedSkillName(p, uSk.id, uSk.name)}】Lv.${uSk.level}→${uSk.level + 1}</div>
                                                </button>
                                            `).join('')}
                                        </div>
                                       </div>`
                            ) : ''}
                        ` : ''}
                    </div>
                `;
            }).join('');

            const showPotions = state.bagActiveTab === 'potions';
            const showBooks = state.bagActiveTab === 'books';
            const unlearnedT1 = getUnlearnedForTier(1);
            const upgradableT1 = getUpgradableForTier(1);

            body.innerHTML = `
                <div class="grid grid-cols-2 gap-2.5">
                    <button id="btn-tab-bag-potions" class="p-3 rounded-xl border text-left transition flex items-center justify-between ${
                        showPotions ? 'bg-rose-950/50 border-rose-400 text-rose-200 shadow-md' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }">
                        <div>
                            <div class="text-xs font-black text-rose-400">🧪 药水 (${totalPotions})</div>
                            <div class="text-[10px] text-slate-400">${showPotions ? '点击收起 ▴' : '点击选药水喝 ▾'}</div>
                        </div>
                        <span class="text-sm font-black">${showPotions ? '▴' : '▾'}</span>
                    </button>

                    <button id="btn-tab-bag-books" class="p-3 rounded-xl border text-left transition flex items-center justify-between ${
                        showBooks ? 'bg-amber-950/50 border-amber-400 text-amber-200 shadow-md' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    } ${p.bag.tutorialSkillBook > 0 ? 'guide-pulse' : ''}">
                        <div>
                            <div class="text-xs font-black text-amber-400">📘 技能书 (${totalBooks})</div>
                            <div class="text-[10px] text-slate-400">${showBooks ? '点击收起 ▴' : '点击学习/升级 ▾'}</div>
                        </div>
                        <span class="text-sm font-black">${showBooks ? '▴' : '▾'}</span>
                    </button>
                </div>

                ${showPotions ? `
                    <div class="p-3 rounded-xl bg-slate-950/90 border border-rose-500/30 space-y-2">
                        <div class="text-[11px] text-slate-400">${inBattle ? '⚔️ 战斗中喝药消耗 1 次行动' : '🏕️ 战斗外可随时免费喝药恢复'}</div>
                        <div class="grid grid-cols-2 gap-2">
                            <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-2">
                                <div><p class="text-xs font-bold text-rose-400">🧪 红药 × ${p.bag.redPotion}</p><p class="text-[10px] text-slate-400">回复 20% 最大生命值</p></div>
                                <button id="btn-use-red" class="w-full py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs">喝红药</button>
                            </div>
                            <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-2">
                                <div><p class="text-xs font-bold text-sky-400">🧪 蓝药 × ${p.bag.bluePotion}</p><p class="text-[10px] text-slate-400">回复 20% 最大${p.energyName || '精力'}</p></div>
                                <button id="btn-use-blue" class="w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">喝蓝药</button>
                            </div>
                            <div class="p-2.5 rounded-xl bg-slate-900 border border-rose-500/40 flex flex-col justify-between space-y-2">
                                <div><p class="text-xs font-black text-rose-300">🍷 高级红药 × ${p.bag.highRedPotion || 0}</p><p class="text-[10px] text-slate-400">立即 100% 回满生命值</p></div>
                                <button id="btn-use-hred" class="w-full py-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-black text-xs">喝高级红药</button>
                            </div>
                            <div class="p-2.5 rounded-xl bg-slate-900 border border-sky-500/40 flex flex-col justify-between space-y-2">
                                <div><p class="text-xs font-black text-sky-300">🍷 高级蓝药 × ${p.bag.highBluePotion || 0}</p><p class="text-[10px] text-slate-400">立即 100% 回满${p.energyName || '精力'}</p></div>
                                <button id="btn-use-hblue" class="w-full py-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-400 text-slate-950 font-black text-xs">喝高级蓝药</button>
                            </div>
                        </div>
                    </div>
                ` : ''}

                ${showBooks ? `
                    <div class="p-3 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-2.5">
                        ${totalBooks === 0 ? '<p class="text-xs text-slate-500 text-center py-2">当前背包暂无技能书</p>' : ''}
                        ${
                            p.bag.tutorialSkillBook > 0
                                ? `<div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500 space-y-2">
                                      <div class="flex items-center justify-between">
                                          <span class="text-xs font-black text-amber-400">📘 新手教学技能书 × ${p.bag.tutorialSkillBook}</span>
                                          <span class="text-[10px] px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">固定二选一</span>
                                      </div>
                                      <div class="grid grid-cols-2 gap-2">
                                          <button id="btn-learn-thorns" class="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-left">
                                              <div class="text-xs font-black text-amber-400">【反伤 Lv.1】</div>
                                              <div class="text-[10px] text-slate-400">防守并5回受击反伤真伤</div>
                                          </button>
                                          <button id="btn-learn-five" class="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-left">
                                              <div class="text-xs font-black text-amber-400">【五行 Lv.1】</div>
                                              <div class="text-[10px] text-slate-400">随机5道金木水火土与相生</div>
                                          </button>
                                      </div>
                                   </div>`
                                : ''
                        }
                        ${
                            p.bag.randomSkillBook > 0
                                ? `<div class="p-3 rounded-xl bg-slate-900 border border-amber-500/40 space-y-2">
                                      <div class="flex items-center justify-between">
                                          <span class="text-xs font-bold text-amber-400">📘 随机技能书（1级·上限Lv.3）× ${p.bag.randomSkillBook}</span>
                                          <span class="text-[10px] text-slate-400">未学:${unlearnedT1.length} | 可升:${upgradableT1.length}</span>
                                      </div>
                                      <div class="grid grid-cols-2 gap-2">
                                          <button id="btn-rand-learn-new" class="py-1.5 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">
                                              🎲 随机学新技能
                                          </button>
                                          <button id="btn-rand-upg-old" class="py-1.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                                              ⬆️ 随机升已学技能
                                          </button>
                                      </div>
                                   </div>`
                                : ''
                        }
                        ${renderSelectTierBlock(1, p.bag.selectSkillBook1 || 0, '📙 一级自选技能书', 'border-sky-500/40', 'text-sky-400')}
                        ${renderSelectTierBlock(2, p.bag.selectSkillBook2 || 0, '📘 二级自选技能书', 'border-indigo-400/60', 'text-indigo-300')}
                        ${renderSelectTierBlock(3, p.bag.selectSkillBook3 || 0, '📕 三级自选技能书', 'border-amber-400/70', 'text-amber-300')}
                        ${eliteBooksHtml}
                    </div>
                ` : ''}
            `;

            document.getElementById('btn-tab-bag-potions').onclick = () => {
                playClickSfx();
                state.bagActiveTab = state.bagActiveTab === 'potions' ? 'none' : 'potions';
                renderBagModal();
            };
            document.getElementById('btn-tab-bag-books').onclick = () => {
                playClickSfx();
                state.bagActiveTab = state.bagActiveTab === 'books' ? 'none' : 'books';
                renderBagModal();
            };

            const btnRed = document.getElementById('btn-use-red');
            if (btnRed) btnRed.onclick = () => {
                if (inBattle) { playerBattleDrinkPotion('red'); document.getElementById('char-modal').classList.add('hidden'); return; }
                if (p.bag.redPotion <= 0) return showToast('没有红药了');
                playClickSfx(); p.bag.redPotion -= 1;
                p.hp = Math.min(d.maxHp, p.hp + Math.round(d.maxHp * 0.2));
                showToast('喝下红药，回复了 20% 生命值'); renderCharModal(); renderRunView();
            };
            const btnBlue = document.getElementById('btn-use-blue');
            if (btnBlue) btnBlue.onclick = () => {
                if (inBattle) { playerBattleDrinkPotion('blue'); document.getElementById('char-modal').classList.add('hidden'); return; }
                if (isPrecisionPlayer(p)) return showToast('精准系职业无法通过蓝药回复精准（进战造成伤害获取）！');
                if (p.bag.bluePotion <= 0) return showToast('没有蓝药了');
                playClickSfx(); p.bag.bluePotion -= 1;
                p.mp = Math.min(d.maxMp, p.mp + Math.round(d.maxMp * 0.2));
                showToast(`喝下蓝药，回复了 20% ${p.energyName || '精力'}值`); renderCharModal(); renderRunView();
            };
            const btnHRed = document.getElementById('btn-use-hred');
            if (btnHRed) btnHRed.onclick = () => {
                if (inBattle) { playerBattleDrinkPotion('highRed'); document.getElementById('char-modal').classList.add('hidden'); return; }
                if ((p.bag.highRedPotion || 0) <= 0) return showToast('没有高级红药了');
                playClickSfx(); p.bag.highRedPotion -= 1; p.hp = d.maxHp;
                showToast('🍷 喝下高级红药，生命值已 100% 回满！'); renderCharModal(); renderRunView();
            };
            const btnHBlue = document.getElementById('btn-use-hblue');
            if (btnHBlue) btnHBlue.onclick = () => {
                if (inBattle) { playerBattleDrinkPotion('highBlue'); document.getElementById('char-modal').classList.add('hidden'); return; }
                if (isPrecisionPlayer(p)) return showToast('精准系职业无法通过高级蓝药回复精准！');
                if ((p.bag.highBluePotion || 0) <= 0) return showToast('没有高级蓝药了');
                playClickSfx(); p.bag.highBluePotion -= 1; p.mp = d.maxMp;
                showToast(`🍷 喝下高级蓝药，${p.energyName || '精力'}已 100% 回满！`); renderCharModal(); renderRunView();
            };

            const learnOrUpgradeSkill = (skillKey, bookTier = 1) => {
                playClickSfx();
                const sk = ALL_SKILLS[skillKey];
                if (!sk) return false;
                recordSkillBestiary(sk.id);
                const tierCap = bookTier === 3 ? 9 : (bookTier === 2 ? 6 : 3);
                const existing = p.learnedSkills.find(s => s.id === sk.id);
                if (existing) {
                    if (existing.id === 'guardian_passive' || existing.id === 'ten_thousand_poisons' || ((existing.id === 'chain_link' || existing.id === 'mind_sync') && !isSkillExclusiveActive(p, existing.id, 'mage'))) {
                        showToast(`【${sk.name}】在当前职业下不可升级！`);
                        return false;
                    }
                    existing.maxCap = Math.max(existing.maxCap || 3, tierCap);
                    const maxCap = getSkillMaxLevelCap(p, existing);
                    if (existing.level >= maxCap) {
                        showToast(`该技能已达当前等级上限（Lv.${maxCap}），可使用更高等级技能书或破限书！`);
                        return false;
                    }
                    existing.level += 1;
                    showToast(`⬆️ 【${getFormattedSkillName(p, sk.id, sk.name)}】已升级至 Lv.${existing.level}（上限 Lv.${maxCap}）！`);
                    return true;
                } else {
                    const cls = getClassConfig(p.classId);
                    const isSumSk = hasPlayerClassPassive(p, 'summoner') && SUMMON_SKILL_IDS.includes(sk.id);
                    const initCap = (cls.isHighTier ? 15 : tierCap) + (isSumSk ? 10 : 0);
                    const initLv = (p.classId === 'wanfa_tianzun' ? 6 : 1) + (isSumSk ? 5 : 0);
                    const initMaxUses = p.classId === 'wanfa_tianzun' ? 5 : 10;
                    p.learnedSkills.push({
                        id: sk.id,
                        name: sk.name,
                        level: initLv,
                        maxCap: initCap,
                        bookMaxCap: tierCap,
                        uses: 0,
                        maxUses: initMaxUses,
                        desc: sk.desc,
                        isExclusive: !sk.isPublic,
                        isAdvSkill: !!sk.isAdvSkill,
                        isHighSkill: !!sk.isHighSkill
                    });
                    if (!sk.isPassive && Array.isArray(p.pinnedSkills) && p.pinnedSkills.length < 4 && !p.pinnedSkills.includes(sk.id)) {
                        p.pinnedSkills.push(sk.id);
                    }
                    showToast(`📘 成功学会技能【${getFormattedSkillName(p, sk.id, sk.name)} Lv.${initLv}】（上限 Lv.${initCap}）！`);
                    return true;
                }
            };

            const btnThorns = document.getElementById('btn-learn-thorns');
            if (btnThorns) btnThorns.onclick = () => {
                if (learnOrUpgradeSkill('thorns', 1)) p.bag.tutorialSkillBook -= 1;
                renderCharModal(); renderRunView();
            };
            const btnFive = document.getElementById('btn-learn-five');
            if (btnFive) btnFive.onclick = () => {
                if (learnOrUpgradeSkill('five_elements', 1)) p.bag.tutorialSkillBook -= 1;
                renderCharModal(); renderRunView();
            };

            const btnRandLearnNew = document.getElementById('btn-rand-learn-new');
            if (btnRandLearnNew) btnRandLearnNew.onclick = () => {
                if (unlearnedT1.length === 0) return showToast('可学公共技能已全部学会，请选择【随机升已学技能】！');
                const pick = unlearnedT1[Math.floor(Math.random() * unlearnedT1.length)];
                if (learnOrUpgradeSkill(pick.id, 1)) p.bag.randomSkillBook -= 1;
                renderCharModal(); renderRunView();
            };
            const btnRandUpgOld = document.getElementById('btn-rand-upg-old');
            if (btnRandUpgOld) btnRandUpgOld.onclick = () => {
                if (upgradableT1.length === 0) return showToast('当前没有可升至 Lv.3 以内的已学技能！');
                const pick = upgradableT1[Math.floor(Math.random() * upgradableT1.length)];
                if (learnOrUpgradeSkill(pick.id, 1)) p.bag.randomSkillBook -= 1;
                renderCharModal(); renderRunView();
            };

            body.querySelectorAll('.btn-toggle-sel-mode').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const mKey = btn.getAttribute('data-toggle-mode');
                    state.bagSelectBookMode = state.bagSelectBookMode === mKey ? null : mKey;
                    renderBagModal();
                };
            });

            body.querySelectorAll('.btn-select-learn').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const tierNum = parseInt(btn.getAttribute('data-sel-tier'), 10) || 1;
                    const skId = btn.getAttribute('data-sel-learn');
                    openSkillLearnPreviewModal(skId, tierNum, (confirmSkId, confirmTier, bagKey) => {
                        if ((p.bag[bagKey] || 0) <= 0) return;
                        if (learnOrUpgradeSkill(confirmSkId, confirmTier)) {
                            p.bag[bagKey] -= 1;
                            if (p.bag[bagKey] <= 0) state.bagSelectBookMode = null;
                        }
                    });
                };
            });

            body.querySelectorAll('.btn-select-upg').forEach(btn => {
                btn.onclick = () => {
                    const tierNum = parseInt(btn.getAttribute('data-sel-tier'), 10) || 1;
                    const skId = btn.getAttribute('data-sel-upg');
                    const bagKey = `selectSkillBook${tierNum}`;
                    if ((p.bag[bagKey] || 0) <= 0) return;
                    if (learnOrUpgradeSkill(skId, tierNum)) {
                        p.bag[bagKey] -= 1;
                        if (p.bag[bagKey] <= 0) state.bagSelectBookMode = null;
                    }
                    renderCharModal(); renderRunView();
                };
            });

            body.querySelectorAll('.btn-toggle-elite-card').forEach(el => {
                el.onclick = () => {
                    playClickSfx();
                    const bKey = el.getAttribute('data-toggle-elite');
                    state.expandedEliteBookId = state.expandedEliteBookId === bKey ? null : bKey;
                    renderBagModal();
                };
            });

            body.querySelectorAll('.btn-elite-direct').forEach(btn => {
                btn.onclick = () => {
                    const bKey = btn.getAttribute('data-elite-direct');
                    const { skId, tier } = parseEliteBookKey(bKey);
                    const sk = ALL_SKILLS[skId];
                    if (!canLearnPublicSkill(sk, tier)) {
                        return showToast(`你的职业无法直接学习【${sk.name}】，请点击右侧【转指定升级】或去商店出售！`);
                    }
                    if (learnOrUpgradeSkill(skId, tier)) {
                        p.bag.eliteBooks[bKey] -= 1;
                        renderCharModal(); renderRunView();
                    }
                };
            });

            body.querySelectorAll('.btn-elite-upgmode').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    const bKey = btn.getAttribute('data-elite-upgmode');
                    const targetMode = `elite_upg_${bKey}`;
                    state.bagSelectBookMode = state.bagSelectBookMode === targetMode ? null : targetMode;
                    renderBagModal();
                };
            });

            body.querySelectorAll('.btn-elite-confirm-upg').forEach(btn => {
                btn.onclick = () => {
                    const bKey = btn.getAttribute('data-elite-book');
                    const { tier } = parseEliteBookKey(bKey);
                    const targetSkId = btn.getAttribute('data-target-upg');
                    if (learnOrUpgradeSkill(targetSkId, tier)) {
                        p.bag.eliteBooks[bKey] -= 1;
                        state.bagSelectBookMode = null;
                        renderCharModal(); renderRunView();
                    }
                };
            });
        }

        function renderDifficultySection() {
            const diffPanel = document.getElementById('home-difficulty-panel');
            if (!state.selectedStageId || state.homeTab === 'shop' || state.homeNavTab === 'online') {
                if (diffPanel) diffPanel.classList.add('hidden');
                return;
            }
            if (diffPanel) diffPanel.classList.remove('hidden');

            const btnContainer = document.getElementById('difficulty-buttons');
            const diffTitle = document.getElementById('diff-title');
            const diffDesc = document.getElementById('diff-desc');
            const stageBadge = document.getElementById('selected-stage-badge');
            const tutorialHint = document.getElementById('tutorial-diff-hint');

            const currentStage = STAGES.find(s => s.id === state.selectedStageId);
            const currentDiff = DIFFICULTIES.find(d => d.id === state.selectedDifficultyId) || DIFFICULTIES[0];
            if (!currentStage) {
                if (diffPanel) diffPanel.classList.add('hidden');
                return;
            }

            if (state.selectedStageId === 'tutorial') tutorialHint.classList.remove('hidden');
            else tutorialHint.classList.add('hidden');

            btnContainer.innerHTML = '';
            if (currentStage.noDiffSelect) {
                btnContainer.classList.add('hidden');
                if (currentStage.id === 'custom') {
                    diffTitle.textContent = '🛠️ 训练营（自由调试）';
                    diffDesc.textContent = '点击直接进入训练实战（默认散人 Lv.1 vs 落单的狼 Lv.1，无限技能书），随时点击右上角【⚙️ 调整战术】切换职业、等级、技能、怪物与难度（不计入排行榜与成就）。';
                } else {
                    diffTitle.textContent = currentStage.id === 'endless' ? '♾️ 自动升阶难度（无需手动选择）' : '📊 按职业分类排行（无需选择难度）';
                    diffDesc.textContent = currentStage.id === 'endless'
                        ? '1～50关：普通 ｜ 51～100关：困难 ｜ 101～500关：地狱 ｜ 501关+：非人（1001关+：超越）'
                        : '排行榜按【全职业 / 各职业体系 / 万法天尊】独立统计！';
                }
            } else {
                btnContainer.classList.remove('hidden');
                const isEpicDiffScope = currentStage.isEpic || (currentStage.id === 'daily' && state.dailyCustomConfig && state.dailyCustomConfig.enabled && state.dailyCustomConfig.stageId === 'epic_1');
                const availDiffs = isEpicDiffScope
                    ? DIFFICULTIES.filter(d => ['hard', 'challenge', 'hell', 'inhuman', 'transcend'].includes(d.id))
                    : DIFFICULTIES.filter(d => ['easy', 'normal', 'hard', 'challenge', 'hell'].includes(d.id));
                if (!availDiffs.some(d => d.id === state.selectedDifficultyId)) {
                    state.selectedDifficultyId = availDiffs[0].id;
                }
                const activeDiff = availDiffs.find(d => d.id === state.selectedDifficultyId) || availDiffs[0];
                btnContainer.className = `grid ${availDiffs.length > 5 ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-5'} gap-1.5`;
                availDiffs.forEach(diff => {
                    const isSelected = state.selectedDifficultyId === diff.id;
                    const btn = document.createElement('button');
                    btn.className = `py-2 px-1 rounded-xl border text-xs font-bold transition ${
                        isSelected ? 'diff-btn-active' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`;
                    btn.textContent = diff.shortName;
                    btn.onclick = () => {
                        playClickSfx();
                        state.selectedDifficultyId = diff.id;
                        renderDifficultySection();
                    };
                    btnContainer.appendChild(btn);
                });
                diffTitle.textContent = activeDiff.fullName;
                diffDesc.textContent = activeDiff.desc;
            }
            stageBadge.textContent = `当前关卡：${currentStage.name}`;

            const oldCustomBox = document.getElementById('daily-custom-panel');
            if (oldCustomBox) oldCustomBox.remove();
        }

        function getNicknameStorageKey(acc) {
            return acc ? ('RG_NICKNAME_' + encodeURIComponent(acc)) : '';
        }

        function getPlayerDisplayName() {
            if (!state.userAccount) return '';
            if (state.playerNickname) return state.playerNickname;
            try {
                const saved = localStorage.getItem(getNicknameStorageKey(state.userAccount));
                if (saved && saved.trim()) {
                    state.playerNickname = saved.trim();
                    return state.playerNickname;
                }
            } catch (e) {}
            if (state.isGoogleUser) {
                return '冒险者_' + (state.googleUid ? state.googleUid.slice(-4) : '0000');
            }
            return state.userAccount;
        }

        function openNicknameModal(isFirstLogin = false) {
            const modal = document.getElementById('nickname-modal');
            const inp = document.getElementById('input-nickname');
            if (!modal || !inp) return;
            inp.value = state.playerNickname || '';
            modal.classList.remove('hidden');
            setTimeout(() => inp.focus(), 80);
            if (isFirstLogin) {
                showToast('👋 欢迎加入！请先取一个排行榜显示用的游戏昵称');
            }
        }

        function bindNicknameModalEvents() {
            if (window.__nicknameEventsBound) return;
            window.__nicknameEventsBound = true;

            const modal = document.getElementById('nickname-modal');
            const inp = document.getElementById('input-nickname');
            const closeModal = () => modal && modal.classList.add('hidden');

            const openBtn = document.getElementById('btn-open-nickname');
            if (openBtn) openBtn.onclick = () => {
                playClickSfx();
                openNicknameModal(false);
            };
            const closeBtn = document.getElementById('btn-close-nickname');
            if (closeBtn) closeBtn.onclick = closeModal;
            const cancelBtn = document.getElementById('btn-cancel-nickname');
            if (cancelBtn) cancelBtn.onclick = closeModal;

            const saveBtn = document.getElementById('btn-save-nickname');
            if (saveBtn) {
                saveBtn.onclick = () => {
                    const name = (inp ? inp.value : '').trim();
                    if (name.length < 2 || name.length > 16) {
                        return showToast('昵称长度需为 2～16 个字符！');
                    }
                    playClickSfx();
                    state.playerNickname = name;
                    try {
                        if (state.userAccount) {
                            localStorage.setItem(getNicknameStorageKey(state.userAccount), name);
                        }
                    } catch (e) {}
                    closeModal();
                    renderAccountUI();
                    savePersistedGameData(false);
                    showToast(`✅ 游戏昵称已设置为【${name}】，排行榜已同步！`); }; } }  function renderAccountUI() { bindNicknameModalEvents(); const statusDot = document.getElementById('status-dot'); const statusText = document.getElementById('account-status-text'); const titleRow = document.getElementById('account-title-row'); const modalBadge = document.getElementById('modal-login-badge'); const loginForm = document.getElementById('login-form-area'); const loggedInArea = document.getElementById('logged-in-area'); const loggedInName = document.getElementById('logged-in-name');  const badgeHtml = getEquippedAchievementHtml(); if (titleRow) { titleRow.innerHTML = badgeHtml || '<span class="text-[10px] text-slate-600">未佩戴称号</span>'; }  if (state.userAccount) { const shownName = getPlayerDisplayName(); statusDot.className = 'w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0'; statusText.textContent = `已登录：${shownName}`;
                modalBadge.textContent = '已登录';
                modalBadge.className = 'text-[11px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-700/50';
                loginForm.classList.add('hidden');
                loggedInArea.classList.remove('hidden');
                loggedInName.textContent = shownName;
            } else {
                statusDot.className = 'w-2 h-2 rounded-full bg-slate-500 flex-shrink-0';
                statusText.textContent = '未登录（游客模式）';
                modalBadge.textContent = '未登录';
                modalBadge.className = 'text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400';
                loginForm.classList.remove('hidden');
                loggedInArea.classList.add('hidden');
            }
        }

        function updateToggleUI(btnId, isActive) {
            const btn = document.getElementById(btnId);
            const knob = btn.querySelector('span');
            if (isActive) {
                btn.className = 'w-12 h-6 rounded-full bg-amber-500 relative transition-colors p-0.5';
                knob.className = 'block w-5 h-5 rounded-full bg-slate-950 transform translate-x-6 transition-transform';
            } else {
                btn.className = 'w-12 h-6 rounded-full bg-slate-700 relative transition-colors p-0.5';
                knob.className = 'block w-5 h-5 rounded-full bg-slate-300 transform translate-x-0 transition-transform';
            }
        }
        const ROAD_BESTIARY_CONFIG = [
            {
                id: '山洞', name: '⛰️ 山洞', unlockHint: '第 1 关起开放',
                events: [
                    { key: 'elite', pct: 75, label: '精英战【被打扰的熊】（伴生幼熊）' },
                    { key: 'chest', pct: 25, label: '神秘宝箱（铜币 + 随机技能书）' }
                ]
            },
            {
                id: '树林', name: '🌲 树林', unlockHint: '第 1 关起开放',
                events: [
                    { key: 'wolf', pct: 50, label: '普通战【落单的狼】（10% 伴生狈）' },
                    { key: 'fruit', pct: 30, label: '树林奇遇【果树】（回30%血蓝 / 留着下次+5自由点）' },
                    { key: 'elite', pct: 10, label: '精英战【狼王 / 狼人】' },
                    { key: 'chest', pct: 10, label: '神秘宝箱（铜币 + 随机技能书）' }
                ]
            },
            {
                id: '小路', name: '🛤️ 小路', unlockHint: '第 1 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal'],
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'bandit', pct: 40, label: '普通战【山贼】（1~3只，有几率偷钱）' },
                    { key: 'elite', pct: 20, label: '精英战【强盗】（逃跑后每层+1级并必遇追击）' },
                    { key: 'shop', pct: 20, label: '野外【普通商店】（买书 / 附魔 / 药水）' },
                    { key: 'adventure', pct: 10, label: '通用【奇遇事件】（祝福 / 属性增益）' },
                    { key: 'danger', pct: 10, label: '通用【危险事件】（含【打劫】铜币-30%）' }
                ]
            },
            {
                id: '废墟', name: '🏚️ 废墟', unlockHint: '第 11 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal'],
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'monster', pct: 80, label: '废墟怪物（30% 精英骷髅召唤师 / 70% 满队3骷髅）' },
                    { key: 'adventure', pct: 10, label: '通用【奇遇事件】' },
                    { key: 'danger', pct: 10, label: '通用【危险事件】' }
                ]
            },
            {
                id: '沼泽', name: '🐸 沼泽', unlockHint: '第 11 关起开放',
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'frog', pct: 50, label: '普通战【毒蛙】' },
                    { key: 'dart_frog', pct: 20, label: '精英战【喷箭毒蛙】' },
                    { key: 'danger', pct: 20, label: '通用【危险事件】' },
                    { key: 'chest', pct: 10, label: '神秘宝箱' }
                ]
            },
            {
                id: '墓地', name: '🪦 墓地', unlockHint: '第 21 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal'],
                events: [
                    { key: 'ghost', pct: 50, label: '普通战【游魂】（鬼身）' },
                    { key: 'soul_ctrl', pct: 20, label: '精英战【灵魂操控者】' },
                    { key: 'tomb_raider', pct: 15, label: '特殊事件【盗墓贼】（主动攻击必先手）' },
                    { key: 'chest', pct: 10, label: '神秘宝箱' },
                    { key: 'adventure', pct: 5, label: '通用【奇遇事件】' }
                ]
            },
            {
                id: '异界', name: '🌌 异界', unlockHint: '第 31 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing'],
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'esper', pct: 30, label: '精英战【异能者】' },
                    { key: 'shop', pct: 20, label: '野外【普通商店】' },
                    { key: 'otherworld_shop', pct: 10, label: '特殊【异界特化商店】（破限书 / 高级强化）' },
                    { key: 'adventure', pct: 10, label: '异界【奇遇事件】（含奇怪的异能）' },
                    { key: 'danger', pct: 10, label: '通用【危险事件】' },
                    { key: 'chest', pct: 10, label: '神秘宝箱' },
                    { key: 'boss', pct: 5, label: '首领战【规律操控家】' },
                    { key: 'lost', pct: 5, label: '异界【迷失】（接下来 10 次全为异界）' }
                ]
            },
            {
                id: '时空乱流', name: '⏳ 时空乱流', unlockHint: '第 51 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing'],
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'time_abandoned', pct: 59, label: '首领战【时空遗弃者】' },
                    { key: 'danger', pct: 25, label: '通用【危险事件】' },
                    { key: 'adventure', pct: 10, label: '通用【奇遇事件】' },
                    { key: 'time_walker', pct: 5, label: '英雄战【时空行者】' },
                    { key: 'rewind', pct: 1, label: '专属奇遇【时空乱流回溯】（可选回溯20关且全额经验）' }
                ]
            },
            {
                id: '废弃教堂', name: '⛪ 废弃教堂', unlockHint: '第 81 关起开放',
                subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing'],
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger', 'disguised_shop'],
                events: [
                    { key: 'vampire_boss', pct: 50, label: '首领战【吸血鬼】' },
                    { key: 'blood_clan_hero', pct: 20, label: '英雄战【血族】' },
                    { key: 'otherworld_shop', pct: 10, label: '教堂密室【高级商店】' },
                    { key: 'disguised_shop', pct: 10, label: '专属危险【伪装商店】（消费后触发埋伏）' },
                    { key: 'danger', pct: 5, label: '通用【危险事件】' },
                    { key: 'adventure', pct: 5, label: '通用【奇遇事件】' }
                ]
            },
                    {
                        id: '迷雾森林', name: '🌫️ 迷雾森林', unlockHint: '第 90 关起开放',
                        subAdventures: ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing'],
                        subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                        events: [
                            { key: 'mist_man', pct: 60, label: '首领战【迷雾人】' },
                            { key: 'mist_beast', pct: 10, label: '英雄战【雾兽】' },
                            { key: 'danger', pct: 10, label: '通用【危险事件】' },
                            { key: 'mist_lost', pct: 5, label: '专属危险【迷路】（接下来3次无法看道路种类）' },
                            { key: 'shop', pct: 10, label: '迷雾森林高级商店' },
                            { key: 'adventure', pct: 5, label: '通用【奇遇事件】' }
                        ]
                    },
                    {
                        id: '魔界', name: '😈 魔界', unlockHint: '第 100 关起开放（法师被动叠加×2）',
                        events: [
                            { key: 'boss', pct: 60, label: '首领战【火元素】' },
                            { key: 'hero', pct: 10, label: '英雄战【元素生命（五行）】' },
                            { key: 'mage_inheritance', pct: 5, label: '专属奇遇【魔法传承】（非法师解锁法师系自选书）' },
                            { key: 'shop', pct: 10, label: '魔界高级商店' },
                            { key: 'danger', pct: 5, label: '魔界危险事件' },
                            { key: 'adventure', pct: 5, label: '魔界奇遇事件' },
                            { key: 'mana_deprivation', pct: 5, label: '专属危险【魔力剥夺】（仅法师，被动加成-90%）' }
                        ]
                    },
            {
                id: '末地', name: '🌑 末地', unlockHint: '第 41 关起开放',
                subDangers: ['ruins_danger', 'swamp_danger', 'robbery_danger'],
                events: [
                    { key: 'wanderer', pct: 60, label: '精英战【终末徘徊者】' },
                    { key: 'soundwave', pct: 15, label: '首领战【末地声波】' },
                    { key: 'danger', pct: 10, label: '通用【危险事件】' },
                    { key: 'portal', pct: 10, label: '特殊【末地传送门】（直达下一整十关首领战）' },
                    { key: 'hero', pct: 5, label: '英雄战【末地终焉】' }
                ]
            }
        ];

        function detectRoadEventBookKey(roadType, ev) {
            if (!roadType || !ev) return null;
            const t = ev.type || '';
            const mIds = Array.isArray(ev.monsters) ? ev.monsters.map(m => m.id) : [];
            const isAdv = ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing', 'tutorial_stage_1'].includes(t);
            const isDanger = ['ruins_danger', 'swamp_danger', 'robbery_danger'].includes(t);

            if (roadType === '山洞') return t === 'chest' ? 'chest' : 'elite';
            if (roadType === '树林') {
                if (t === 'chest') return 'chest';
                if (t === 'fruit_tree') return 'fruit';
                if (mIds.includes('wolf_king') || mIds.includes('werewolf_elite')) return 'elite';
                return 'wolf';
            }
            if (roadType === '小路') {
                if (t === 'shop') return 'shop';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (mIds.includes('robber_elite')) return 'elite';
                return 'bandit';
            }
            if (roadType === '废墟') {
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                return 'monster';
            }
            if (roadType === '沼泽') {
                if (t === 'chest') return 'chest';
                if (isDanger) return 'danger';
                if (mIds.includes('dart_frog_elite')) return 'dart_frog';
                return 'frog';
            }
            if (roadType === '墓地') {
                if (t === 'chest') return 'chest';
                if (isAdv) return 'adventure';
                if (t === 'tomb_raider_event' || mIds.includes('tomb_raider')) return 'tomb_raider';
                if (mIds.includes('soul_manipulator')) return 'soul_ctrl';
                return 'ghost';
            }
            if (roadType === '异界') {
                if (t === 'otherworld_shop') return 'otherworld_shop';
                if (t === 'shop') return 'shop';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (t === 'chest') return 'chest';
                if (t === 'otherworld_lost') return 'lost';
                if (mIds.includes('law_manipulator')) return 'boss';
                return 'esper';
            }
            if (roadType === '时空乱流') {
                if (t === 'time_turbulence_rewind') return 'rewind';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (mIds.includes('time_walker')) return 'time_walker';
                return 'time_abandoned';
            }
            if (roadType === '废弃教堂') {
                if (t === 'disguised_shop') return 'disguised_shop';
                if (t === 'otherworld_shop' || t === 'shop') return 'otherworld_shop';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (mIds.includes('blood_clan_hero')) return 'blood_clan_hero';
                return 'vampire_boss';
            }
            if (roadType === '迷雾森林') {
                if (t === 'mist_lost') return 'mist_lost';
                if (t === 'otherworld_shop' || t === 'shop') return 'shop';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (mIds.includes('mist_beast')) return 'mist_beast';
                return 'mist_man';
            }
            if (roadType === '魔界') {
                if (t === 'mage_inheritance') return 'mage_inheritance';
                if (t === 'mana_deprivation') return 'mana_deprivation';
                if (t === 'otherworld_shop' || t === 'shop') return 'shop';
                if (isAdv) return 'adventure';
                if (isDanger) return 'danger';
                if (mIds.includes('five_elements_hero')) return 'hero';
                return 'boss';
            }
            if (roadType === '末地') {
                if (isDanger) return 'danger';
                if (t === 'end_portal') return 'portal';
                if (mIds.includes('end_demise')) return 'hero';
                if (mIds.includes('end_soundwave')) return 'soundwave';
                return 'wanderer';
            }
            return null;
        }

        function recordRoadBestiaryFromEvent(roadType, ev) {
            const cfg = ROAD_BESTIARY_CONFIG.find(r => r.id === roadType);
            if (!cfg) return;
            const evKey = detectRoadEventBookKey(roadType, ev);
            if (!evKey) return;
            if (!state.roadBestiaryStatus) state.roadBestiaryStatus = {};
            if (!state.roadBestiaryStatus[roadType]) state.roadBestiaryStatus[roadType] = {};
            const subAdvTypes = ['senior_blessing', 'blessing', 'ruins_ascendant', 'ruins_sword_immortal', 'strange_esper_blessing'];
            const subDangTypes = ['ruins_danger', 'swamp_danger', 'robbery_danger', 'disguised_shop'];
            let subNewlyUnlocked = false;
            if (ev && subAdvTypes.includes(ev.type) && !state.roadBestiaryStatus[roadType]['sub_adv_' + ev.type]) {
                state.roadBestiaryStatus[roadType]['sub_adv_' + ev.type] = true;
                subNewlyUnlocked = true;
            }
            if (ev && subDangTypes.includes(ev.type) && !state.roadBestiaryStatus[roadType]['sub_dang_' + ev.type]) {
                state.roadBestiaryStatus[roadType]['sub_dang_' + ev.type] = true;
                subNewlyUnlocked = true;
            }
            if (!state.roadBestiaryStatus[roadType][evKey]) {
                state.roadBestiaryStatus[roadType][evKey] = true;
                savePersistedGameData(true);
                const evMeta = cfg.events.find(e => e.key === evKey);
                if (evMeta) {
                    showToast(`🗺️ 解锁道路图鉴：${cfg.name}（${evMeta.pct}% ${evMeta.label.split('（')[0]}）！`);
                }
            } else if (subNewlyUnlocked) {
                savePersistedGameData(true);
            }
            if (getRoadCompletionInfo(cfg).isFull) {
                grantMedalOnce(`road_full_${cfg.id}`, `道路【${cfg.name || cfg.id}】100%解锁`);
                savePersistedGameData(true);
            }
        }

        function renderBestiaryModal() {
            const listEl = document.getElementById('bestiary-list');
            const progressEl = document.getElementById('bestiary-progress-text');
            const detailEl = document.getElementById('bestiary-detail-panel');
            const tabMon = document.getElementById('tab-bestiary-monster');
            const tabClass = document.getElementById('tab-bestiary-class');
            const tabRoad = document.getElementById('tab-bestiary-road');
            const tabSkill = document.getElementById('tab-bestiary-skill');
            if (tabMon && tabRoad && tabSkill) {
                const activeCls = 'flex-shrink-0 px-3.5 py-1.5 rounded-xl text-[11px] font-black bg-amber-500 text-slate-950 shadow transition';
                const idleCls = 'flex-shrink-0 px-3.5 py-1.5 rounded-xl text-[11px] font-black bg-slate-800 text-slate-300 border border-slate-700 transition';
                tabMon.className = (state.bestiaryTab !== 'road' && state.bestiaryTab !== 'skill' && state.bestiaryTab !== 'class') ? activeCls : idleCls;
                if (tabClass) tabClass.className = state.bestiaryTab === 'class' ? activeCls : idleCls;
                tabRoad.className = state.bestiaryTab === 'road' ? activeCls : idleCls;
                tabSkill.className = state.bestiaryTab === 'skill' ? activeCls : idleCls;

                tabMon.onclick = () => { playClickSfx(); state.bestiaryTab = 'monster'; renderBestiaryModal(); };
                if (tabClass) tabClass.onclick = () => { playClickSfx(); state.bestiaryTab = 'class'; renderBestiaryModal(); };
                tabRoad.onclick = () => { playClickSfx(); state.bestiaryTab = 'road'; renderBestiaryModal(); };
                tabSkill.onclick = () => { playClickSfx(); state.bestiaryTab = 'skill'; renderBestiaryModal(); };
            }

            const SKILL_FULL_DETAIL_MAP = {
                    // === 公共技能 ===
                    thorns: { cost: '标准公共蓝耗(30+(Lv-1)×10)', cap: '可升级', detail: '进入防守姿态并获得5回合反伤Buff：每次受击对攻击者造成 防御×(1+Lv) 无视防御反伤。' },
                    mana_erosion: { cost: '标准公共蓝耗', cap: '可升级', detail: '施加持续3回合(+1回合/级)的魔力侵蚀，初始叠2层(+1层/3级)，上限6层，每层每回合造成 精神×1 真伤；叠满6层立即引爆造成 6×剩余回合×2×精神 真伤。' },
                    heavy_strike: { cost: '标准公共蓝耗', cap: '可升级', detail: '造成1次重击攻击伤害，并附加3回合【重伤】（血上限-20%，每级+5%）；目标低于斩杀线直接斩杀。' },
                    holy_heal: { cost: '精神×max(1, 2-(Lv-1)×0.5)', cap: '可升级', detail: '立即回复 精神×5 生命，随后2回合持续回复30%；审判者【毒奶】可弹窗选对敌方使用（造成无视防御伤害并回伤害×20%圣力）。' },
                    wolf_king_call_mutant: { cost: '标准公共蓝耗×2', cap: '可升级', detail: '召唤1只友方【狼人】（Lv=技能等级×2，存活5回合后触发【化狼】全属性+50%）。' },
                    chain_link: { cost: '标准公共蓝耗', cap: '基础1级（出神入化后解锁对应进阶）', detail: '敌方全体施加5回合锁链（受击等额传导，单体2倍伤）。' },
                    poison_arrow: { cost: '标准公共蓝耗', cap: '可升级', detail: '算1次攻击（挂Debuff并立即触发伤害）：无视上限施加3层剧毒(+1层/3级)并立即触发1次毒伤（每级倍率+0.2）。' },
                    ghost_miasma: { cost: '标准公共蓝耗', cap: '可升级', detail: '对敌方全体施加蔓延Debuff，每回合造成 蓝上限×(2%+(Lv-1)×1%) 无视防御伤害。' },
                    guardian_passive: { cost: '被动 0 耗', cap: '不可升级(1级)', detail: '坦克唯一专属被动：本体阵亡前保护己方所有召唤物不受攻击，且受击额外反震 防御×1 伤害。' },
                    great_sword_passive: { cost: '被动 0 耗(可开关)', cap: '可升级', detail: '普通攻击变为全体顺劈（算1次攻击、对全体造成伤害），每级额外 +0.3 倍伤害。' },
                    ten_thousand_poisons: { cost: '被动 0 耗', cap: '不可升级(1级)', detail: '我方施加的所有 Debuff（剧毒、流血、侵蚀、蔓延、五行等）全部解除叠层上限；熟练度达【大成】或【出神入化】时可反制压制【智子】（同等【熟练】）的 5 层锁死。' },
                    strength_boost: { cost: '标准公共蓝耗', cap: '可升级', detail: '本场战斗永久叠加 技能等级×4 点【力量】主属性，每满3级每次施放叠加层数+1。' },
                    absolute_first: { cost: '被动 0 耗', cap: '可升级（出神入化后锁定1级）', detail: '第1回合按全局先手阶位（出神入化>天灾/大成>人祸/熟练>生疏>未入门>普通）判定优先行动；达到【出神入化】后将自动锁定为 1 级且不可再升级。' },
                    law_passive: { cost: '被动 0 耗', cap: '不可升级(1级)', detail: '敌方每次行动后，对其造成 (我方精神-敌方精神) 无视防御伤害。' },
                    purify_soundwave: { cost: '标准公共蓝耗', cap: '可升级', detail: '随机净化自身2个Debuff（含血毒/瘟疫/饥荒/高低温等；若层数>10则减少10层），并随机驱散敌方1个Buff（每级驱散+1）。' },
                    mind_sync: { cost: '被动 0 耗', cap: '基础1级（出神入化后解锁对应进阶）', detail: '为场上所有友方（不含自己）提升 精神×1 全属性（血/蓝×10）。' },
                    swift_motion: { cost: '标准公共蓝耗', cap: '可升级', detail: '施加1回合(+1回合/3级)Buff：每次行动对敌方造成 速度×Lv + 力量×0.5×Lv 伤害。' },
                    assassinate: { cost: '标准公共蓝耗', cap: '可升级', detail: '消耗剩余行动次数发动连斩，造成 (剩余行动次数 + 2×(Lv-1))×速度 伤害。' },
                    battle_sense: { cost: '标准公共蓝耗', cap: '可升级', detail: '5回合内+30%独立闪避（每级+5%最高50%，满后每级+1回合）；每次成功闪避下回合行动次数+1。' },
                    five_elements: { cost: '标准公共蓝耗', cap: '可升级', detail: '随机发动5道金/木/水/火/土攻击并挂对应层数（满5层引爆：火真伤/水行动-3/土破防超100%转增伤/金易伤/木回血转盾）；按木→火→土→金→水→木触发相生双倍，集齐5行触发【五行轮回】。' },
                    domain_passive: { cost: '被动 0 耗', cap: '不可升级(1级)', detail: '受击时优先用剩余蓝量抵消伤害，且每回合对敌方造成 剩余蓝量×10% 伤害。' },
                    condense: { cost: '标准公共蓝耗', cap: '可升级', detail: '3回合内蓝耗-50%（每级-5%最多-90%），耗蓝技能效果+50%（每级+50%）；按原耗蓝算伤害的技能照旧按未减耗前的原蓝耗计算。' },
                    super_armor: { cost: '标准公共蓝耗(仅三级自选)', cap: '不可升级(1级)', detail: '开局自动触发1回合；主动开启后3回合内免疫一切Debuff、免疫斩杀且受到全类型伤害-30%。' },
                    pursuit_combo: { cost: '被动 0 耗(自选可得)', cap: '不可升级(1级)', detail: '所有连击型攻击（万箭齐发、影子狂击、万剑、无边剑气、连狙、机关枪、命中注定及各类连发/连携追加）若当前目标死亡且仍有剩余次数，自动转火下一个存活敌人继续打出。' },
                    // === 新增8进阶职业 & 核心重做技能 ===
                    assault: { cost: '标准公共蓝耗', cap: '初阶3级', detail: '不跳过下回合、不退出隐身，对单体造成 速度×(2 + (Lv-1)) 伤害。' },
                    shadow_blessing: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '对自己施加无视接下来 5+(Lv-1) 次任意攻击的庇佑（面对敌方多段技能每段扣1层）。' },
                    blood_shield: { cost: '消耗5%最大生命', cap: '进阶6级', detail: '消耗5%最大生命，生成持续2回合的 最大生命×(2+Lv-1) 独立虚假生命【血盾】，可加成【气血冲天】【气血光环】【群体护盾】等所有生命系技能。' },
                    mana_shield: { cost: '精神×2', cap: '初阶3级', detail: '生成 精神×10 独立【魔力护盾】及 精神×(1+0.5×(Lv-1)) 独立护盾防御（护盾防御仅对魔力护盾层生效，不与普通护盾混池）。' },
                    chaos_field: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '对敌方全体施加持续5回合的【乱心立场】Debuff：每回合有概率错乱攻击队友（场上仅剩1只怪时会打自己），伤害倍率 1+0.5×(Lv-1)。' },
                    stress_response: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '连携卫士专属：2回合Buff，上限3层(+1上限/级；每3级开局自动获1层且每次施放+1层；每5级倍率+1)。敌方任何行动均触发，叠N层反击N次 攻击×1.5 的独立攻击。' },
                    synergy_strike: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '连携卫士专属：2回合Buff（升级成长同【应激】）。我方（含召唤物）每次攻击均触发，叠N层追加N次 攻击×1.5 的金色连携攻击（同线不套娃）。' },
                    arrow_barrage: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '万箭专属：随机对敌方发动多段独立攻击（每箭独立触发线），基础2段(+1段/级)+本回合已攻击次数，每3级倍率+1，每段造成 速度×倍率 伤害。' },
                    rapid_burst: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '万箭专属：2回合Buff（上限3层，升级成长同【应激】）。叠N层后每次攻击追加N次独立 速度×1 金色箭矢攻击（同线不套娃）。' },
                    phantom_threat: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '鬼影专属：会破影，造成 速度×(2+(Lv-1)) 伤害；隐身期间每次行动额外叠+1倍速度伤害（每5级+0.5倍），退出隐身时结算并清零。' },
                    phantom_mirage: { cost: '标准公共蓝耗', cap: '不可升级(1级)', detail: '鬼影专属：下一次受击获得 +100% 闪避率（进入正常闪避池，可被高命中/无视闪避反制）；每场战斗开局自动赠送1层。' },
                    despair_shield: { cost: '标准公共蓝耗+跳过下回合', cap: '进阶6级', detail: '堡垒专属：跳过下回合，防御 +200%（每级+100%，加法叠加）；期间每次被攻击（含0伤未破防/护盾吸收）回复 10% 最大生命（每5级+5%）。' },
                    courting_death: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '堡垒专属：本回合防御 +50%（每级+50%，加法叠加），且本回合敌方每次攻击都会追加1次 80% 伤害的额外攻击（每3级-5%），配合反击/绝望之盾极速刷反击。' },
                    sword_awe: { cost: '30%剑气上限(限1次/回合)', cap: '不可升级(1级)', detail: '剑圣专属：消耗30%剑气上限，使敌方全体下回合行动次数 -3！' },
                    enlightened: { cost: '0耗+下回合行动-3', cap: '不可升级(1级)', detail: '剑圣专属：下回合自身行动次数 -3，瞬间回复 100% 剑气！' },
                    qi_mirror: { cost: '被动(触发耗对应蓝量)', cap: '不可升级(1级)', detail: '掌气者专属被动：敌方释放主动技能时，消耗对应蓝量同步镜像反制，造成与敌方该技能同等的伤害。' },
                    qi_pressure: { cost: '须100%满真气(每级-5%最低50%)', cap: '进阶6级', detail: '掌气者专属：仅可在100%满真气时释放，算1次全体攻击造成 真气上限×5 伤害；消耗降至50%后每级额外+1倍真气伤害。' },
                    slow_heal: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '审判者专属：3回合Buff，上限3层(+1上限/级，+1层/3级，+0.1倍/5级)，每回合回/伤 精神×0.2；叠满立即爆发 层数×剩余回合×精神×倍率 并清层；经【毒奶】对敌方为无视防御伤害并回伤害×20%圣力。' },
                    holy_rain: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '审判者专属：3回合Buff（升级同【缓慢治疗】）；对我方持续回蓝且不爆发；经【毒奶】对敌方扣蓝（无蓝转等额真伤），叠满立即爆发并清层。' },
                    machine_gun: { cost: '1点精准', cap: '进阶6级', detail: '步枪手专属：对随机敌方发动 max(1+floor(Lv/3), floor(命中/100)) 次独立攻击，每发造成 命中×Lv 伤害。' },
                    quick_reload: { cost: '0精准', cap: '进阶6级', detail: '步枪手专属：瞬间回满精准，本战命中扣除 max(20, 100-(Lv-1)*5)；降至最低扣除20（Lv.17+）后使用额外获得2回合每回+3精准Buff（之后每级+1回合，每3级每回精准+1）。' },
                    all_methods: { cost: '须100%满万能(消耗全部)', cap: '不可升级(1级)', detail: '万法天尊专属：仅可在100%满万能时释放，依次释放全部已学其他主动技（自动过滤削减我方行动及跳过回合类技能）；觉醒后额外提供【全技能等级上限 +10】常驻被动效果。' },
                    contemplate_all: { cost: '0耗+消耗3次行动', cap: '不可升级(1级)', detail: '万法天尊专属：消耗 3 次行动，刷新全技能冷却并回复 100% 万能！' },
                    mind_blast: { cost: '标准公共蓝耗', cap: '初阶3级', detail: '法师专属：无视防御，对敌方全体造成 (我方精神×(2+Lv-1) - 敌方精神) 伤害。' },
                    mind_trauma: { cost: '标准公共蓝耗', cap: '进阶6级', detail: '精神控制者专属：无视防御，施加可叠加精神创伤，每回合造成 (我方精神-敌方精神)×层数 伤害。' },
                    destined_hit: { cost: '须满精准(消耗全部精准)', cap: '不可升级(1级)', detail: '命运我定专属：未觉醒时发动5段独立攻击，每段90%(命运95%)概率额外+1段；觉醒后改为无限连续攻击直到敌方闪避！每段造成 命中×当前段数 伤害，且所有怪物（含0闪避/世界意识）均固定保留1%闪避率。' },
                    block_shield: { cost: '标准公共蓝耗', cap: '跟随技能书上限', detail: '全职业通用：施加 最高五维主属性×5 的护盾，每级+1倍，15级开局自动施加1次。' },
                    life_death_line: { cost: '被动 0 耗(二级书+)', cap: '不可升级(1级)', detail: '战士系专属被动：生命跌破0点时强制锁1血持续2回合，2回合未胜直接死亡。' },
                    ignite_fire: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '法师系专属：直接引爆敌方【火】，爆发效果+200%，每5级+1倍。' },
                    spark_fire: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '法师系专属：3回合不可叠加，【火】爆发强留1层且上限/爆发门槛提至10层，每级+1回、每3级+1上限。' },
                    borrow_fire: { cost: '标准公共蓝耗(二级书+)', cap: '不可升级(1级)', detail: '法师系专属：消除敌方全部【火】并转化为等量【土】。' },
                    wildfire_spread: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '法师系专属：施加3层延迟【木】下回合引爆【火】（+200%伤），提前引爆触发双重爆发；每级+1木、每5级+100%伤。' },
                    interrupt_skill: { cost: '标准公共蓝耗(二级书+)', cap: '不可升级(1级)', detail: '坦克系专属：选定1敌，下回合若其使用技能则使其行动次数 -5（不足部分延续至后续回合继续扣除）。' },
                    predict_dodge: { cost: '标准公共蓝耗(二级书+)', cap: '不可升级(1级)', detail: '射手系专属：选定1敌，下回合若其使用技能则必定闪避。' },
                    mass_purify: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '牧师系专属：净化我方全体1个Debuff（超10层减10层），每级+1上限、每10级+1净化数。' },
                    summon_mass_sword: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '牧师系专属：召唤自动普攻并挂【金】的【量产剑】，每次召唤全场量产剑齐射1次。' },
                    summon_detonate_puppet: { cost: '标准公共蓝耗(二级书+)', cap: '跟随技能书上限', detail: '牧师系专属：召唤自动攻击并随机引爆目标可爆发Debuff（+100%效果）的【引爆傀儡】。' },
                    holy_judgment: { cost: '标准高阶蓝耗', cap: '高阶15级', detail: '神圣天使专属：清全场Buff/Debuff并造成 总层数×精神 伤害，每3级保留10%，每10级伤+100%。' },
                    holy_blessing: { cost: '标准高阶蓝耗', cap: '高阶15级', detail: '神圣天使专属：1层(上限10层/10回)免疫攻击，带状态攻击额外+1层；觉醒持有期间被挂Debuff变无限回合且不爆发。' },
                    roll_dice: { cost: '10点精准', cap: '不可升级(1级)', detail: '命运我定专属：20%清零敌方闪避、20%清零敌方命中、59%造成 命中×精准/10 伤害、1%全部同时触发（受【命运】50%/觉醒99%偏向加成）。' },
                    shield_bash: { cost: '标准高阶蓝耗', cap: '高阶15级', detail: '永恒锚点专属：消耗自身所有护盾，对单体造成 全部护盾 + 已损失生命×(100%+(Lv-1)×50%) 伤害。' },
                    bright_future: { cost: '消耗max(10%,50%-(Lv-1)×5%)生命', cap: '高阶15级', detail: '永恒锚点专属：3+floor((Lv-1)/3)回合内每回合回复 30%+floor((Lv-1)/5)×5% 最大生命；觉醒开局自动获得1层。' },
                    shadow_devour_buff: { cost: '标准高阶蓝耗(不破隐)', cap: '高阶15级', detail: '双面杀神专属：不破隐，持续3+(Lv-1)回合，每次击杀额外+1层【影子操控】；Lv.10+开局自动获得1层。' },
                    shadow_reap: { cost: '标准高阶蓝耗', cap: '高阶15级', detail: '双面杀神专属：锁定初始场上总人数×速度伤害，击杀自动顺延下一人不衰减，触发【鬼影】额外+100%+(Lv-1)×50%伤害，每5级+1段。' },
                    dharma_body: { cost: '标准高阶蓝耗', cap: '高阶15级', detail: '幻想法神专属：2回合【法神姿态】（觉醒每15级+1回且开局自带），精神判定×(2+floor((Lv-1)/5))，受击减免精神×(20+(Lv-1)×10)%，精神不可削弱。' },
                    demon_realm_domain: { cost: '标准高阶蓝耗', cap: '不可升级(1级)', detail: '幻想法神专属：敌方全体全属性降低【魔力环境】×1%，直到环境归0（觉醒永不消散且环境创新高时继续增强）。' },
                    qi_level_mountains: { cost: '消耗50%当前真气', cap: '高阶15级', detail: '气压诸天专属：消耗50%真气对敌方全体造成同等伤害（每3级+1段），击杀回复20%真气上限（觉醒同步回血、溢出转真气护盾）。' },
                    qi_magnanimity: { cost: '消耗全部真气与真气护盾', cap: '不可升级(1级)', detail: '气压诸天专属：倾尽全部蓝量与真气护盾，等额扣除敌方蓝量（不足扣血量）；若击杀敌方则全额返还。' },
                    pure_sword: { cost: '标准高阶蓝耗', cap: '高阶15级(觉醒+30上限)', detail: '纯粹剑道专属：3+(Lv-1)回合，最高5+floor((Lv-1)/10)层，每次攻击追加层数次 剑气×(5%+floor((Lv-1)/3)×5%) 伤害；觉醒初始+10级、每10级多叠1层。' },
                    pure_dao: { cost: '标准高阶蓝耗', cap: '未觉醒不可升级(觉醒每3级+1回)', detail: '纯粹剑道专属：3回合免疫一切Debuff；若施放时身上已有Debuff则清除全部Debuff并使持续回合-1。' }
                };
                const getSkillDetailBoxHtml = (sk) => {
                    const info = SKILL_FULL_DETAIL_MAP[sk.id];
                    const isUnupg = ['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity'].includes(sk.id);
                    const autoCost = sk.isPassive ? '被动（0 消耗）' : (info ? info.cost : (sk.isHighSkill ? '高阶专属消耗' : '标准能量消耗'));
                    const autoCap = info ? info.cap : (isUnupg ? '不可升级（固定 1 级）' : (sk.isHighSkill ? '高阶基础上限 15 级' : (sk.isAdvSkill ? '进阶基础上限 6 级' : '初阶基础上限 3 级')));
                    const detailTxt = info ? info.detail : sk.desc;
                    return `
                        <div class="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1 text-[11px]">
                            <div class="flex flex-wrap gap-1.5 text-[10px]">
                                <span class="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700/40">类型：${sk.isPassive ? '被动' : '主动'}</span>
                                <span class="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/40">消耗：${autoCost}</span>
                                <span class="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/40">上限：${autoCap}</span>
                            </div>
                            <p class="text-slate-200 leading-relaxed"><span class="text-amber-300 font-bold">详细机制：</span>${detailTxt}</p>
                        </div>
                    `;
                };

                const clsNameMap = { tank: '坦克', warrior: '战士', mage: '法师', priest: '牧师', archer: '射手', assassin: '刺客', swordsman: '剑客', qigong: '气功师', sniper: '狙击手' };

            if (state.bestiaryTab === 'class') {
                const isClassUnlocked = (c) => !!(c.unlockedDefault || (state.unlockedClasses && state.unlockedClasses[c.id]));
                const unlockedClsCount = CLASSES.filter(isClassUnlocked).length;
                progressEl.textContent = `已解锁职业 ${unlockedClsCount} / ${CLASSES.length} · 含全部职业专属技能与被动`;

                const curClsFilter = state.classBestiaryFilter || 'all';
                const getClsTier = (c) => c.isHighTier ? 'high' : ((c.isAdvanced || c.baseClassId) ? 'adv' : 'basic');
                const filteredClasses = CLASSES.filter(c => curClsFilter === 'all' || getClsTier(c) === curClsFilter);

                const clsFilterTabsHtml = `
                    <div class="grid grid-cols-4 gap-1.5 mb-2.5">
                        ${[
                            { id: 'all', label: `全部(${CLASSES.length})` },
                            { id: 'basic', label: `初阶(${CLASSES.filter(c => getClsTier(c) === 'basic').length})` },
                            { id: 'adv', label: `进阶(${CLASSES.filter(c => getClsTier(c) === 'adv').length})` },
                            { id: 'high', label: `高阶(${CLASSES.filter(c => getClsTier(c) === 'high').length})` }
                        ].map(tab => `
                            <button type="button" data-cls-filter="${tab.id}" class="btn-class-bestiary-filter py-1.5 rounded-lg text-[10px] font-black border transition ${
                                curClsFilter === tab.id ? 'bg-amber-500 text-slate-950 border-amber-400 shadow' : 'bg-slate-950 text-slate-300 border-slate-800'
                            }">${tab.label}</button>
                        `).join('')}
                    </div>
                `;

                const classCardsHtml = filteredClasses.map((cls, idx) => {
                    const unlocked = isClassUnlocked(cls);
                    const tier = getClsTier(cls);
                    const tierBadge = tier === 'high'
                        ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/50">高阶</span>'
                        : (tier === 'adv'
                            ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/40">进阶</span>'
                            : '<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">初阶</span>');

                    if (!unlocked) {
                        const unlockHint = tier === 'high' ? '在圣地完成对应高阶转职后解锁' : (tier === 'adv' ? '在村庄职业导师处进阶转职后解锁' : '在村庄职业导师处转职后解锁');
                        return `
                            <div class="p-3.5 rounded-xl border border-slate-800/60 bg-slate-950/60 flex items-center justify-between opacity-60">
                                <div class="flex items-center space-x-3">
                                    <span class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-slate-600">${idx + 1}</span>
                                    <div>
                                        <div class="flex items-center gap-1.5"><span class="text-sm font-bold text-slate-500">???</span>${tierBadge}</div>
                                        <p class="text-[11px] text-slate-600">${unlockHint}</p>
                                    </div>
                                </div>
                                <span class="text-xs text-slate-600 font-bold">🔒 未解锁</span>
                            </div>
                        `;
                    }

                    const isSelected = state.selectedBestiaryClassId === cls.id;
                    const clsSkills = Object.values(CLASS_SKILLS).filter(sk => sk.classId === cls.id);
                    const baseCls = cls.baseClassId ? getClassConfig(cls.baseClassId) : null;
                    const prof = (!cls.isHighTier && typeof getClassProfInfo === 'function') ? getClassProfInfo(cls.id) : null;
                    return `
                        <div data-bestiary-cls="${cls.id}" class="btn-bestiary-class-item p-3.5 rounded-xl border transition cursor-pointer space-y-1.5 ${
                            isSelected ? 'stage-card-active' : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                        }">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="text-sm font-black text-amber-400">${cls.name}</span>
                                    ${tierBadge}
                                    ${cls.energyName ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/40">${cls.energyName}</span>` : ''}
                                    ${prof && prof.stars > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40">${'★'.repeat(prof.stars)}</span>` : ''}
                                </div>
                                <span class="text-xs text-amber-400 font-bold flex-shrink-0">${isSelected ? '已展开 ▾' : '详情/技能 ▸'}</span>
                            </div>
                            ${baseCls ? `<p class="text-[11px] text-sky-300">转职脉络：由【${baseCls.name}】${tier === 'high' ? '系圣地高阶转职' : '进阶'}</p>` : ''}
                            <p class="text-[11px] text-slate-300 leading-relaxed line-clamp-2">${cls.passiveText || cls.desc || ''}</p>
                            <div class="flex flex-wrap gap-1 pt-0.5">
                                ${clsSkills.length > 0 ? clsSkills.map(sk => `<span class="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/70 text-purple-200 border border-purple-500/40">【${sk.name}】</span>`).join('') : '<span class="text-[10px] text-slate-500">无专属技能（自由学习公共技能）</span>'}
                            </div>
                        </div>
                    `;
                }).join('');

                listEl.innerHTML = clsFilterTabsHtml + `<div class="space-y-2.5">${classCardsHtml}</div>`;
                listEl.querySelectorAll('.btn-class-bestiary-filter').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        state.classBestiaryFilter = btn.getAttribute('data-cls-filter') || 'all';
                        renderBestiaryModal();
                    };
                });
                listEl.querySelectorAll('.btn-bestiary-class-item').forEach(card => {
                    card.onclick = () => {
                        playClickSfx();
                        const cid = card.getAttribute('data-bestiary-cls');
                        state.selectedBestiaryClassId = (state.selectedBestiaryClassId === cid) ? null : cid;
                        renderBestiaryModal();
                    };
                });

                const selCls = state.selectedBestiaryClassId ? getClassConfig(state.selectedBestiaryClassId) : null;
                if (!selCls || !isClassUnlocked(selCls)) {
                    detailEl.classList.add('hidden');
                    detailEl.innerHTML = '';
                    return;
                }
                const clsSkills = Object.values(CLASS_SKILLS).filter(sk => sk.classId === selCls.id);
                const b = selCls.base || {};
                const dimMap = [
                    ['str', '力量'], ['vit', '体质'], ['agi', '敏捷'], ['int', '智力'], ['wis', '悟性']
                ];
                detailEl.classList.remove('hidden');
                detailEl.innerHTML = `
                    <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h3 class="text-sm font-black text-amber-400">🧙 ${selCls.name} · 职业与专属技能</h3>
                        <button id="btn-close-cls-detail" class="text-xs text-slate-400 hover:text-white">收起</button>
                    </div>
                    <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
                        <p class="text-slate-200 leading-relaxed"><span class="text-amber-300 font-bold">职业被动：</span>${selCls.passiveText || '无'}</p>
                        <div class="grid grid-cols-4 gap-1.5 pt-1 text-[11px] text-slate-300">
                            <div>❤️ ${b.hp || 0}</div><div>💧 ${b.mp || 0}</div><div>⚔️ ${b.atk || 0}</div><div>🛡️ ${b.def || 0}</div>
                            <div>⚡ ${b.spd || 0}</div><div>🔮 ${b.spi || 0}</div><div>🎯 ${b.hit || 0}</div><div>💨 ${b.eva || 0}</div>
                        </div>
                        <div class="pt-1 border-t border-slate-800/80 space-y-0.5 text-[11px] text-slate-400">
                            ${dimMap.map(([k, lbl]) => `<div><span class="text-slate-300 font-bold">${lbl}(${(selCls.initDims && selCls.initDims[k]) || 0})：</span>${(selCls.dimDesc && selCls.dimDesc[k]) || ''}</div>`).join('')}
                        </div>
                    </div>
                    <div class="space-y-2">
                        <div class="text-xs font-black text-purple-300">✨ 职业专属技能（${clsSkills.length} 个）</div>
                        ${clsSkills.length > 0 ? clsSkills.map(sk => {
                            const isSumSk = ['summon_fire_spirit', 'summon_stone_spirit'].includes(sk.id);
                            const sumBtnHtml = isSumSk
                                ? `<button type="button" data-bestiary-sum="${sk.id}" class="btn-bestiary-preview-summon mt-1 px-2.5 py-1 rounded-lg bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-500/50 text-[11px] font-black transition">🔍 查看召唤物属性与技能（Lv.1 基准）</button>`
                                : '';
                            return `
                                <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-xs font-black text-amber-400">【${sk.name}】</span>
                                        <span class="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40">${selCls.name}专属</span>
                                    </div>
                                    ${getSkillDetailBoxHtml(sk)}
                                    ${sumBtnHtml}
                                </div>
                            `;
                        }).join('') : '<p class="text-xs text-slate-500">该职业无专属技能，可自由学习任意公共技能。</p>'}
                    </div>
                `;
                const closeClsBtn = document.getElementById('btn-close-cls-detail');
                if (closeClsBtn) closeClsBtn.onclick = () => { state.selectedBestiaryClassId = null; renderBestiaryModal(); };
                detailEl.querySelectorAll('.btn-bestiary-preview-summon').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        playClickSfx();
                        openSummonPreviewModal(btn.getAttribute('data-bestiary-sum'), 1);
                    };
                });
                return;
            }

            if (state.bestiaryTab === 'skill') {
                detailEl.classList.add('hidden');
                detailEl.innerHTML = '';

                const allPubSkillsList = Object.values(PUBLIC_SKILLS);
                const unlockedMap = state.skillBestiaryStatus || {};
                const isSkillUnlocked = (sk) => !!unlockedMap[sk.id];
                const totalUnlocked = allPubSkillsList.filter(isSkillUnlocked).length;
                progressEl.textContent = `已解锁公共技能 ${totalUnlocked} / ${allPubSkillsList.length} · 职业专属技能请至【🧙 职业】分页查看`;

                const curFilter = state.skillBestiaryFilter || 'all';
                const filteredList = allPubSkillsList.filter(sk => {
                    if (curFilter === 'universal') return !sk.allowedClasses;
                    if (curFilter === 'lineage') return !!sk.allowedClasses;
                    return true;
                });

                const filterTabsHtml = `
                    <div class="grid grid-cols-3 gap-1.5 mb-2.5">
                        ${[
                            { id: 'all', label: `全部公共(${allPubSkillsList.length})` },
                            { id: 'universal', label: `全职业通用(${allPubSkillsList.filter(s => !s.allowedClasses).length})` },
                            { id: 'lineage', label: `职业系限定(${allPubSkillsList.filter(s => !!s.allowedClasses).length})` }
                        ].map(tab => `
                            <button type="button" data-sk-filter="${tab.id}" class="btn-skill-bestiary-filter py-1.5 rounded-lg text-[10px] font-black border transition ${
                                curFilter === tab.id ? 'bg-sky-500 text-slate-950 border-sky-400 shadow' : 'bg-slate-950 text-slate-300 border-slate-800'
                            }">${tab.label}</button>
                        `).join('')}
                    </div>
                `;

                const cardsHtml = filteredList.map((sk, idx) => {
                    if (!isSkillUnlocked(sk)) {
                        return `
                            <div class="p-3.5 rounded-xl border border-slate-800/60 bg-slate-950/60 flex items-center justify-between opacity-60">
                                <div class="flex items-center space-x-3">
                                    <span class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-slate-600">${idx + 1}</span>
                                    <div>
                                        <p class="text-sm font-bold text-slate-500">???</p>
                                        <p class="text-[11px] text-slate-600">局内通过技能书习得后解锁</p>
                                    </div>
                                </div>
                                <span class="text-xs text-slate-600 font-bold">🔒 未获得</span>
                            </div>
                        `;
                    }

                    const isSumSk = ['wolf_king_call_mutant', 'summon_fire_spirit', 'summon_stone_spirit'].includes(sk.id);
                    const sumBtnHtml = isSumSk
                        ? `<button type="button" data-bestiary-sum="${sk.id}" class="btn-bestiary-preview-summon mt-1 px-2.5 py-1 rounded-lg bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-500/50 text-[11px] font-black transition">🔍 查看召唤物属性与技能（Lv.1 基准）</button>`
                        : '';

                    const prof = getPublicSkillProfInfo(sk.id);
                    const clsTags = sk.allowedClasses ? sk.allowedClasses.map(c => clsNameMap[c] || c).join(' / ') : '全职业通用';
                    const pct = Math.min(100, Math.round((prof.count / prof.nextMin) * 100));
                    return `
                        <div class="p-3.5 rounded-2xl border border-slate-700 bg-slate-900/95 space-y-1.5 text-xs">
                            <div class="flex flex-wrap items-center justify-between gap-1.5">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="text-sm font-black text-amber-400">【${sk.name}】</span>
                                    <span class="text-[10px] px-1.5 py-0.5 rounded border ${prof.badge}">${prof.label} (+${Math.round((prof.mult - 1) * 100)}%)</span>
                                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">${clsTags}</span>
                                </div>
                                <span class="text-[10px] text-slate-400">熟练：${prof.count}/${prof.nextMin}</span>
                            </div>
                            <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${pct}%"></div></div>
                            ${getSkillDetailBoxHtml(sk)}
                            ${sumBtnHtml}
                            ${sk.exclusiveDesc ? (prof.exclusiveUnlocked ? `<div class="p-2 rounded-xl border text-[11px] leading-relaxed bg-amber-950/35 border-amber-500/40 text-amber-200">✨ <b>职业专属效果（已解锁）：</b>${sk.exclusiveDesc}</div>` : `<div class="p-2 rounded-xl border text-[11px] leading-relaxed bg-slate-950/70 border-slate-800 text-slate-500">🔒 职业专属效果：熟练度达到【出神入化】后解锁</div>`) : ''}
                            ${sk.dropSource ? `<p class="text-[10px] text-slate-400">📦 来源：<span class="text-emerald-300">${sk.dropSource}</span></p>` : ''}
                        </div>
                    `;
                }).join('');

                listEl.innerHTML = filterTabsHtml + `<div class="space-y-2.5">${cardsHtml}</div>`;
                listEl.querySelectorAll('.btn-skill-bestiary-filter').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        state.skillBestiaryFilter = btn.getAttribute('data-sk-filter') || 'all';
                        renderBestiaryModal();
                    };
                });
                listEl.querySelectorAll('.btn-bestiary-preview-summon').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        playClickSfx();
                        openSummonPreviewModal(btn.getAttribute('data-bestiary-sum'), 1);
                    };
                });
                return;
            }

            if (state.bestiaryTab === 'road') {
                detailEl.classList.add('hidden');
                detailEl.innerHTML = '';
                if (!state._roadTreeExpanded) state._roadTreeExpanded = {};
                if (!state._roadSubExpanded) state._roadSubExpanded = {};
                const openedRoads = ROAD_BESTIARY_CONFIG.filter(r => state.roadBestiaryStatus && state.roadBestiaryStatus[r.id] && Object.keys(state.roadBestiaryStatus[r.id]).length > 0).length;
                progressEl.textContent = `已探索道路 ${openedRoads} / ${ROAD_BESTIARY_CONFIG.length} · 点击道路展开大类与子事件概率`;

                const SUB_ADV_LABELS = {
                    senior_blessing: '前辈祝福（永久攻/防/速 +30）',
                    blessing: '奇遇祝福（战后回血+30% / 奖励+30%）',
                    ruins_ascendant: '飞升者的馈赠（经验获取 +200%）',
                    ruins_sword_immortal: '剑仙遗留（速度永久 +50%）',
                    strange_esper_blessing: '奇怪的异能（无视限制学习公共技能）'
                };
                const SUB_DANGER_LABELS = {
                    ruins_danger: '坍塌陷阱（扣除 20% 生命）',
                    swamp_danger: '毒瘴迷失（后续 3 次必遇怪物）',
                    robbery_danger: '打劫（损失 30% 铜币）',
                    disguised_shop: '伪装商店（黑店伏击陷阱）'
                };

                const getRoadSubEntries = (road, ev, unlockedMap) => {
                    if (ev.key === 'adventure' && Array.isArray(road.subAdventures) && road.subAdventures.length > 0) {
                        const eqPct = Math.round(100 / road.subAdventures.length);
                        return road.subAdventures.map(sk => ({
                            unlocked: !!unlockedMap['sub_adv_' + sk],
                            label: SUB_ADV_LABELS[sk] || sk,
                            pct: `${eqPct}%`
                        }));
                    }
                    if (ev.key === 'danger' && Array.isArray(road.subDangers) && road.subDangers.length > 0) {
                        const eqPct = Math.round(100 / road.subDangers.length);
                        return road.subDangers.map(dk => ({
                            unlocked: !!unlockedMap['sub_dang_' + dk],
                            label: SUB_DANGER_LABELS[dk] || dk,
                            pct: `${eqPct}%`
                        }));
                    }
                    // 解析包含子概率说明的事件（如 "30% 精英... / 70% ..." 或普通/精英遭遇）
                    const mMatches = ev.label.match(/【([^】]+)】/g);
                    if (mMatches && mMatches.length > 0) {
                        const subs = [];
                        if (/精英/.test(ev.label)) subs.push({ unlocked: true, label: '精英遭遇：' + mMatches.join(' / '), pct: ev.pct + '%' });
                        else if (/普通/.test(ev.label)) subs.push({ unlocked: true, label: '普通遭遇：' + mMatches.join(' / '), pct: ev.pct + '%' });
                        else if (/英雄|首领/.test(ev.label)) subs.push({ unlocked: true, label: '高危遭遇：' + mMatches.join(' / '), pct: ev.pct + '%' });
                        if (/（([^）]+)）/.test(ev.label)) {
                            const detailTxt = ev.label.match(/（([^）]+)）/)[1];
                            subs.push({ unlocked: true, label: '详细机制：' + detailTxt, pct: '触发说明' });
                        }
                        return subs;
                    }
                    return [];
                };

                listEl.innerHTML = ROAD_BESTIARY_CONFIG.map(road => {
                    const unlockedMap = (state.roadBestiaryStatus && state.roadBestiaryStatus[road.id]) || {};
                    const unlockedEvents = road.events.filter(e => !!unlockedMap[e.key]);
                    const comp = getRoadCompletionInfo(road);
                    const knownPct = comp.pct;
                    const unknownPct = Math.max(0, 100 - knownPct);
                    const isRoadOpened = unlockedEvents.length > 0;
                    const isExpanded = !!state._roadTreeExpanded[road.id];

                    return `
                        <div class="rounded-2xl border overflow-hidden transition ${isRoadOpened ? 'bg-slate-900/95 border-slate-700' : 'bg-slate-950/60 border-slate-800/70 opacity-75'}">
                            <button type="button" data-road-toggle="${road.id}" class="btn-road-tree-toggle w-full p-3.5 text-left space-y-2 hover:bg-slate-800/40 transition">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center space-x-2 min-w-0">
                                        <span class="text-xs text-slate-400">${isExpanded ? '▾' : '▸'}</span>
                                        <span class="text-sm font-black truncate ${isRoadOpened ? 'text-amber-400' : 'text-slate-500'}">${road.name}</span>
                                        <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex-shrink-0">${road.unlockHint}</span>
                                    </div>
                                    <span class="text-[11px] font-black flex-shrink-0 ${knownPct >= 100 ? 'text-emerald-400' : (isRoadOpened ? 'text-sky-400' : 'text-slate-500')}">
                                        ${knownPct >= 100 ? '🏅 100%' : (isRoadOpened ? `${knownPct}%` : '🔒 0%')}
                                    </span>
                                </div>
                                <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                    <div class="h-full ${knownPct >= 100 ? 'bg-emerald-400' : 'bg-amber-400'} transition-all" style="width:${knownPct}%"></div>
                                </div>
                            </button>

                            ${isExpanded ? `
                                <div class="px-3.5 pb-3.5 pt-1 border-t border-slate-800/80 space-y-1.5 text-xs">
                                    ${isRoadOpened ? `
                                        ${unlockedEvents.map(ev => {
                                            const subKey = `${road.id}:${ev.key}`;
                                            const subs = getRoadSubEntries(road, ev, unlockedMap);
                                            const subOpen = !!state._roadSubExpanded[subKey];
                                            const shortTitle = ev.label.replace(/（[^）]*）/g, '').trim();
                                            return `
                                                <div class="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                                                    <button type="button" data-road-sub="${subKey}" class="btn-road-sub-toggle w-full flex items-center justify-between p-2.5 text-left gap-2 hover:bg-slate-900/80 transition">
                                                        <span class="text-slate-200 font-bold leading-snug">
                                                            ${subs.length > 0 ? `<span class="text-amber-400 mr-1">${subOpen ? '▾' : '▸'}</span>` : '• '}
                                                            ${shortTitle}
                                                        </span>
                                                        <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black text-[11px] flex-shrink-0">${ev.pct}%</span>
                                                    </button>
                                                    ${subOpen && subs.length > 0 ? `
                                                        <div class="px-3 pb-2.5 pt-1 border-t border-slate-800/70 space-y-1 bg-slate-900/60">
                                                            ${subs.map(su => `
                                                                <div class="flex items-center justify-between text-[11px] pl-2 border-l-2 ${su.unlocked ? 'border-amber-500/50 text-slate-300' : 'border-slate-700 text-slate-500'}">
                                                                    <span class="pr-2">${su.unlocked ? su.label : '???（未遭遇）'}</span>
                                                                    <span class="text-[10px] font-bold flex-shrink-0 ${su.unlocked ? 'text-sky-300' : 'text-slate-600'}">${su.unlocked ? su.pct : '??%'}</span>
                                                                </div>
                                                            `).join('')}
                                                        </div>
                                                    ` : ''}
                                                </div>
                                            `;
                                        }).join('')}
                                        ${unknownPct > 0 ? `
                                            <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/50 border border-dashed border-slate-700 gap-2">
                                                <span class="text-slate-500">❓ ???（未解锁事件）</span>
                                                <span class="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 font-black text-[11px] flex-shrink-0">${unknownPct}%</span>
                                            </div>
                                        ` : ''}
                                    ` : `
                                        <p class="text-[11px] text-slate-500 py-1">❓ 100% 未知 —— 进入一次【${road.name}】即可解锁该道路事件树</p>
                                    `}
                                </div>
                            ` : ''}
                        </div>
                    `;
                }).join('');

                listEl.querySelectorAll('.btn-road-tree-toggle').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        const rid = btn.getAttribute('data-road-toggle');
                        state._roadTreeExpanded[rid] = !state._roadTreeExpanded[rid];
                        renderBestiaryModal();
                    };
                });
                listEl.querySelectorAll('.btn-road-sub-toggle').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        const sk = btn.getAttribute('data-road-sub');
                        state._roadSubExpanded[sk] = !state._roadSubExpanded[sk];
                        renderBestiaryModal();
                    };
                });
                return;
            }

            let killedCount = 0, seenCount = 0;
            MONSTER_BESTIARY.forEach(m => {
                const st = state.bestiaryStatus[m.id];
                if (st === 'killed') { killedCount++; seenCount++; }
                else if (st === 'defeated_by' || st === 'met_name_only') { seenCount++; }
            });

            progressEl.textContent = `已击败解锁 ${killedCount} / ${MONSTER_BESTIARY.length} · 已遭遇 ${seenCount} / ${MONSTER_BESTIARY.length}`;
            listEl.innerHTML = '';

            MONSTER_BESTIARY.forEach((monster, idx) => {
                const st = state.bestiaryStatus[monster.id] || 'unmet';
                const isSelected = state.selectedMonsterId === monster.id;
                const item = document.createElement('div');

                if (st === 'unmet') {
                    item.className = 'p-3.5 rounded-xl border border-slate-800/60 bg-slate-950/60 flex items-center justify-between opacity-60';
                    item.innerHTML = `
                        <div class="flex items-center space-x-3">
                            <span class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-slate-600">${idx + 1}</span>
                            <div>
                                <p class="text-sm font-bold text-slate-500">???</p>
                                <p class="text-[11px] text-slate-600">未遇到过该目标</p>
                            </div>
                        </div>
                        <span class="text-xs text-slate-600 font-bold">🔒 未遭遇</span>
                    `;
                } else if (st === 'met_name_only') {
                    item.className = 'p-3.5 rounded-xl border border-slate-800 bg-slate-900/80 flex items-center justify-between';
                    item.innerHTML = `
                        <div class="space-y-1 pr-2">
                            <div class="flex items-center space-x-2">
                                <span class="text-sm font-bold text-slate-200">${monster.name}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">仅知名称</span>
                            </div>
                            <p class="text-[11px] text-slate-500">???（击败该目标后解锁完整属性与技能）</p>
                        </div>
                        <span class="text-xs text-slate-500 font-bold flex-shrink-0">🔒 未知</span>
                    `;
                } else if (st === 'defeated_by') {
                    item.className = `p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        isSelected ? 'border-amber-500 bg-slate-800/90' : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                    }`;
                    item.innerHTML = `
                        <div class="space-y-1 pr-2">
                            <div class="flex items-center space-x-2">
                                <span class="text-sm font-bold text-slate-200">${monster.name}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded bg-rose-950/90 text-rose-400 border border-rose-700/50">曾被其击败</span>
                            </div>
                            <p class="text-xs text-amber-400/90">可能出现的道路：${monster.roads}</p>
                            <p class="text-[11px] text-slate-500">击败该目标后可解锁全部属性与技能</p>
                        </div>
                        <span class="text-xs text-rose-400 font-bold flex-shrink-0">仅解锁道路 ▸</span>
                    `;
                    item.onclick = () => {
                        playClickSfx();
                        state.selectedMonsterId = monster.id;
                        renderBestiaryModal();
                    };
                } else {
                    item.className = `p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        isSelected ? 'stage-card-active' : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                    }`;
                    item.innerHTML = `
                        <div class="space-y-1 pr-2">
                            <div class="flex items-center space-x-2">
                                <span class="text-sm font-bold text-amber-400">${monster.name}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${monster.tier}</span>
                                <span class="text-[10px] px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-400 border border-emerald-700/50">已击败解锁</span>
                            </div>
                            <p class="text-xs text-slate-300">可能出现的道路：${monster.roads}</p>
                        </div>
                        <span class="text-xs text-amber-400 font-bold flex-shrink-0">详情 ▸</span>
                    `;
                    item.onclick = () => {
                        playClickSfx();
                        state.selectedMonsterId = monster.id;
                        renderBestiaryModal();
                    };
                }
                listEl.appendChild(item);
            });

            if (!state.selectedMonsterId || !state.bestiaryStatus[state.selectedMonsterId] || state.bestiaryStatus[state.selectedMonsterId] === 'unmet' || state.bestiaryStatus[state.selectedMonsterId] === 'met_name_only') {
                detailEl.classList.add('hidden');
                detailEl.innerHTML = '';
                return;
            }

            const selectedMonster = MONSTER_BESTIARY.find(m => m.id === state.selectedMonsterId);
            const selectedStatus = state.bestiaryStatus[state.selectedMonsterId];
            detailEl.classList.remove('hidden');

            if (selectedStatus === 'defeated_by') {
                detailEl.innerHTML = `
                    <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h3 class="text-sm font-black text-slate-100">${selectedMonster.name}</h3>
                        <button id="btn-close-detail" class="text-xs text-slate-400 hover:text-white">收起</button>
                    </div>
                    <p class="text-xs text-amber-400">可能出现的道路：${selectedMonster.roads}</p>
                    <p class="text-xs text-slate-500">🔒 怪物所有属性与技能尚未解锁（击败该目标后可查看）</p>
                `;
            } else {
                const skillsHtml = selectedMonster.skills.length > 0
                    ? selectedMonster.skills.map(sk => `
                        <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-amber-400">【${sk.name}】</span>
                                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">${sk.type}</span>
                            </div>
                            <p class="text-xs text-slate-300">${sk.desc}</p>
                        </div>
                    `).join('')
                    : `<p class="text-xs text-slate-500">无特殊技能</p>`;

                detailEl.innerHTML = `
                    <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                        <h3 class="text-sm font-black text-amber-400">${selectedMonster.name}（${selectedMonster.initialLevel}）</h3>
                        <button id="btn-close-detail" class="text-xs text-slate-400 hover:text-white">收起</button>
                    </div>
                    <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1 text-xs">
                        <p><span class="text-slate-400">可能出现的道路：</span><span class="text-amber-400">${selectedMonster.roads}</span></p>
                        <p><span class="text-slate-400">初始面板：</span>${selectedMonster.baseStats}</p>
                        <p><span class="text-slate-400">五维换算：</span>${selectedMonster.fiveDims}</p>
                        <p><span class="text-slate-400">成长规则：</span>${selectedMonster.growth}</p>
                    </div>
                    <div class="space-y-1.5">${skillsHtml}</div>
                `;
            }

            const closeBtn = document.getElementById('btn-close-detail');
            if (closeBtn) closeBtn.onclick = () => { state.selectedMonsterId = null; renderBestiaryModal(); };
        }

        // =========================================================================
        // 八、 初始化事件绑定
        // =========================================================================
        window.onload = function () {
            startAmbientVisualEngine();
            renderStageList();
            renderDifficultySection();
            renderAccountUI();
            updateHomeMedalBadge();
            const navStagesBtn = document.getElementById('btn-home-nav-stages');
            const navChalBtn = document.getElementById('btn-home-nav-challenge');
            const navOnlineBtn = document.getElementById('btn-home-nav-online');
            const navShopBtn = document.getElementById('btn-home-nav-shop');
            if (navStagesBtn) navStagesBtn.onclick = () => { playClickSfx(); switchHomeTab('stages'); renderStageList(); };
            if (navChalBtn) navChalBtn.onclick = () => { playClickSfx(); switchHomeTab('challenge'); renderStageList(); };
            if (navOnlineBtn) navOnlineBtn.onclick = () => { playClickSfx(); switchHomeTab('online'); renderStageList(); };
            if (navShopBtn) navShopBtn.onclick = () => { playClickSfx(); switchHomeTab('shop'); };
            setTimeout(() => showUpdateChangelogModal(false), 450);

            // 首页 -> 进入关卡准备界面（开放新手教程与剧情～1）
            document.getElementById('btn-start-stage').onclick = () => {
                playClickSfx();
                const curStageObj = STAGES.find(s => s.id === state.selectedStageId);
                if (!curStageObj || !isStageUnlocked(curStageObj)) {
                    showToast('该关卡尚未解锁或暂未开放（需通关剧情～5）！');
                    return;
                }
                if (curStageObj.id === 'custom') {
                    launchCustomSandboxRun({
                        classId: 'freelancer',
                        inheritedAdvClassId: '',
                        level: 1,
                        diffId: 'normal',
                        talentId: '',
                        monsters: [{ id: 'lone_wolf', level: 1 }]
                    });
                    showToast('🛠️ 已进入训练营（散人 Lv.1 vs 落单的狼 Lv.1）！点右上角【⚙️ 调整战术】实时调试');
                    return;
                }

                openPrepScreen();
            };

            // 准备界面按钮
            document.getElementById('btn-prep-back-home').onclick = () => {
                playClickSfx();
                if (state.prepStep === 2) {
                    state.prepStep = 1;
                    renderPrepScreen();
                } else {
                    switchView('view-home');
                }
            };

            document.getElementById('btn-prep-next').onclick = () => {
                playClickSfx();
                const isChallenge = state.selectedStageId === 'damage' || state.selectedStageId === 'survival';
                const isDaily = state.selectedStageId === 'daily';
                const dailyMods = isDaily ? getDailyChallengeMods() : null;
                const noTalent = isChallenge || (dailyMods && dailyMods.talentCount === 0);
                if (state.prepStep === 1 && !noTalent) {
                    state.prepStep = 2;
                    renderPrepScreen();
                } else {
                    startGameRun();
                }
            };

            document.getElementById('btn-random-talent').onclick = () => {
                playClickSfx();
                const pick = TALENTS[Math.floor(Math.random() * TALENTS.length)];
                state.selectedTalentId = pick.id;
                showToast(`🎲 随机抽中天赋：${pick.name}`);
                renderPrepScreen();
            };

            document.getElementById('btn-quit-run').onclick = () => {
                playClickSfx();
                if (state.run && state.run.mode === 'endless') {
                    saveActiveRunSnapshot();
                    const isNew = recordEndlessBestProgress(state.run);
                    showToast(isNew
                        ? `💾 已保存第 ${state.run.floor} 层无限进度，并刷新全服无限榜最高纪录！`
                        : `💾 已保存第 ${state.run.floor} 层无限进度（下次可在首页点击继续闯关）！`);
                }
                state.run = null;
                switchView('view-home');
                renderStageList();
            };

            window.notifyInfoCocoonCharModalOpened = function () {
                if (state.run && state.run.phase === 'battle' && state.run.battle && state.run.battle.infoCocoonActive && isInfoCocoonFullyUnlocked()) {
                    const icBoss = getAliveMonsters(state.run.battle).find(x => x.id === 'info_cocoon_calamity');
                    if (icBoss) {
                        icBoss.nextRoundBonusActs = (icBoss.nextRoundBonusActs || 0) + 1;
                        addBattleLog(state.run.battle, `👁️ 【已知信息】你查看了角色属性面板，【信息茧房】下回合行动次数 +1！`);
                    }
                }
            };
            const charModal = document.getElementById('char-modal');
            document.getElementById('btn-open-char-modal').onclick = () => {
                playClickSfx();
                window.notifyInfoCocoonCharModalOpened();
                renderCharModal();
                charModal.classList.remove('hidden');
            };
            document.getElementById('btn-close-char-modal').onclick = () => {
                if (typeof state.attrTutorialStep === 'number' && state.attrTutorialStep >= 0) {
                    return showToast('📘 请先点击【下一步】完成属性教学哦（仅此一次）！');
                }
                charModal.classList.add('hidden');
            };

            const bagModal = document.getElementById('bag-modal');
            const openBagBtn = document.getElementById('btn-open-bag-modal');
            if (openBagBtn && bagModal) {
                openBagBtn.onclick = () => {
                    playClickSfx();
                    renderCharModal();
                    charModal.classList.remove('hidden');
                };
            }
            const closeBagBtn = document.getElementById('btn-close-bag-modal');
            if (closeBagBtn && bagModal) closeBagBtn.onclick = () => bagModal.classList.add('hidden');

            const inspectModal = document.getElementById('monster-inspect-modal');
            document.getElementById('btn-close-inspect-modal').onclick = () => inspectModal.classList.add('hidden');

            const bestiaryModal = document.getElementById('bestiary-modal');
            document.getElementById('btn-open-bestiary').onclick = () => {
                playClickSfx();
                renderBestiaryModal();
                bestiaryModal.classList.remove('hidden');
            };
            document.getElementById('btn-close-bestiary').onclick = () => bestiaryModal.classList.add('hidden');

            const achModal = document.getElementById('achievement-modal');
            document.getElementById('btn-open-achievements').onclick = () => {
                playClickSfx();
                renderAchievementModal();
                achModal.classList.remove('hidden');
            };
            document.getElementById('btn-close-achievements').onclick = () => achModal.classList.add('hidden');

            const lbModal = document.getElementById('leaderboard-modal');
            document.getElementById('btn-open-leaderboard').onclick = () => {
                playClickSfx();
                lbModal.classList.remove('hidden');
                if (typeof window.__openAndFetchLeaderboard === 'function') {
                    window.__openAndFetchLeaderboard();
                }
            };
            document.getElementById('btn-close-leaderboard').onclick = () => lbModal.classList.add('hidden');

            const settingsModal = document.getElementById('settings-modal');
            document.getElementById('btn-open-settings').onclick = () => settingsModal.classList.remove('hidden');
            document.getElementById('btn-close-settings').onclick = () => settingsModal.classList.add('hidden');

            document.getElementById('btn-do-login').onclick = async () => {
                const acc = document.getElementById('input-account').value.trim();
                const pwd = document.getElementById('input-password').value;
                if (!acc) return showToast('请输入账号名称');
                if (!pwd) return showToast('请输入登录密码');

                const isExisting = Object.prototype.hasOwnProperty.call(state.registeredAccounts, acc);
                if (isExisting && state.registeredAccounts[acc] !== pwd) {
                    return showToast('密码错误！该账号已绑定原密码，不能使用不同密码登录');
                }

                if (!isExisting) {
                    state.registeredAccounts[acc] = pwd;
                    try { localStorage.removeItem(getAccountStorageKey(acc)); } catch (e) {}
                }

                state.userAccount = acc;
                loadSpecificAccountProgress(acc);

                if (typeof window.__pullCustomAccountCloud === 'function') {
                    await window.__pullCustomAccountCloud(acc);
                } else {
                    savePersistedGameData();
                }

                renderAccountUI();
                renderStageList();
                showToast(isExisting ? `账号【${acc}】登录成功` : `新账号【${acc}】注册成功（全新进度）`);
            };

            document.getElementById('btn-do-logout').onclick = async () => {
                if (typeof window.__doCloudLogout === 'function') {
                    await window.__doCloudLogout();
                } else {
                    state.userAccount = null;
                    resetPlayerProgressState();
                    savePersistedGameData(true);
                    renderAccountUI();
                    renderStageList();
                    showToast('已退出登录并切换回初始游客状态');
                }
            };

            document.getElementById('toggle-bgm').onclick = () => {
                state.settings.bgm = !state.settings.bgm;
                updateToggleUI('toggle-bgm', state.settings.bgm);
            };
            document.getElementById('toggle-sfx').onclick = () => {
                state.settings.sfx = !state.settings.sfx;
                updateToggleUI('toggle-sfx', state.settings.sfx);
            };
            document.getElementById('toggle-shake').onclick = () => {
                state.settings.shake = !state.settings.shake;
                updateToggleUI('toggle-shake', state.settings.shake);
            };
            const redeemBtn = document.getElementById('btn-do-redeem');
            if (redeemBtn) {
                redeemBtn.onclick = () => {
                    const inp = document.getElementById('input-redeem-code');
                    const code = (inp ? inp.value : '').trim().toLowerCase();
                    if (!code) return showToast('请输入兑换码');

                    if (code === 'huolong666') {
                        playBattleSfx('levelup');
                        if (inp) inp.value = '';
                        if (state.unlockedAchievements['ach_insider']) {
                            showToast('🎉 您已解锁隐藏成就【内部玩家】，可在【🏆 成就】中随时开关 ×10 加成！');
                            return;
                        }
                        state.unlockedAchievements['ach_insider'] = true;
                        state.insiderBuffEnabled = true;
                        if (state.run && state.run.player) {
                            state.run.usedInsiderBuff = true;
                            const nd = computePlayerDerived(state.run.player);
                            state.run.player.hp = nd.maxHp;
                            state.run.player.mp = nd.maxMp;
                            renderRunView();
                        }
                        savePersistedGameData();
                        showToast('🎉 兑换成功！解锁隐藏炫彩成就【内部玩家】（全属性 ×10 已开启，挑战榜不计分）！');
                    } else {
                        playClickSfx();
                        showToast('❌ 无效的兑换码，请检查是否输入正确');
                    }
                };
            }
        };


        // =========================================================================
        // v72 大更新核心扩展：4导航栏、更新公告弹窗、自定义沙盒测试关、一键升级技能、跳层与魔界
        // =========================================================================
        const CURRENT_CHANGELOG_VERSION = 'v74';
        function showUpdateChangelogModal(force = false) {
            try {
                const seen = localStorage.getItem('ia_seen_changelog_ver');
                if (!force && seen === CURRENT_CHANGELOG_VERSION) return;
                localStorage.setItem('ia_seen_changelog_ver', CURRENT_CHANGELOG_VERSION);
            } catch (e) {}
            let modal = document.getElementById('v72-changelog-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'v72-changelog-modal';
                modal.className = 'fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4';
                modal.innerHTML = `
                    <div class="w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-2xl overflow-hidden">
                        <div class="px-4 py-3 bg-gradient-to-r from-amber-950/90 to-slate-900 border-b border-amber-500/40 flex items-center justify-between">
                            <span class="text-sm font-black text-amber-300">📢 《无限冒险》重磅大更新公告 (${CURRENT_CHANGELOG_VERSION})</span>
                            <button id="btn-close-changelog" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">✕</button>
                        </div>
                        <div class="p-4 overflow-y-auto space-y-2.5 text-xs text-slate-200 leading-relaxed">
                            <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                                <div class="font-black text-amber-300 mb-1">🌟 全新牧师高级职业【神圣天使】与史诗～3</div>
                                <div>• 圣地由召唤师/审判者转职【神圣天使】（含觉醒反转Debuff、神圣审判、神圣庇佑）。</div>
                                <div>• 史诗～3（1-110关）开放：100层后解锁【魔界】道路，终极 Boss【元素生命（五行）】/ 非人【战争】/ 超越【板块运动】（三形态天灾），并修复史诗 100 层圣地！</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
                                <div class="font-black text-sky-300 mb-1">🗺️ 主页四导航、跳层开打 & 训练营</div>
                                <div>• 底部升级为「关卡 / 挑战 / 联机 / 商店」四栏；挑战/无限/每日/自定义关改为通关剧情 5 解锁。</div>
                                <div>• 挑战关支持直跳第 4 关；无限关 1000 层后切【超越】，支持 100 层与每千层跳层起手（含散人专属成长与技能书）。</div>
                                <div>• 新增【训练营】：自由选择已解锁职业与对手进场，局内随时通过训练营面板实时升级、无敌、无限蓝与换怪！</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                                <div class="font-black text-emerald-300 mb-1">⚔️ 10 个新单职业技能、技能书上限 & 一键升级</div>
                                <div>• 新增战士【生死一线】、法师【引火/星火/借火/燎原】、坦克【打断】、射手【预判】、牧师【全体净化/召唤量产剑/召唤引爆傀儡】及公共【格挡】。</div>
                                <div>• 【净化声波】升级为【净化心灵】，【霸体】免疫斩杀且全游戏百分比减伤对全类型伤害生效，【火精灵】改精神独立【火】，角色面板支持一键升级技能！</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30">
                                <div class="font-black text-purple-300 mb-1">✨ 打击感改良 & 天灾法则</div>
                                <div>• 超 10 次同伤连击合并显示「伤害×次数」大字，格挡/反击/终结一击慢动作演出；所有天灾新增【天灾】双重减伤与速度差 -80% 法则。</div>
                            </div>
                        </div>
                        <div class="p-3 border-t border-slate-800 bg-slate-950/60">
                            <button id="btn-ok-changelog" class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">我知道了，开始冒险！</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
                modal.querySelector('#btn-close-changelog').onclick = () => modal.classList.add('hidden');
                modal.querySelector('#btn-ok-changelog').onclick = () => modal.classList.add('hidden');
            }
            modal.classList.remove('hidden');
        }

        // 自定义测试房（王者训练营模式）：简洁开局选人选怪，局内随时打开训练营指令面板实时调试
        function launchCustomSandboxRun(preset) {
            const clsCfg = getClassConfig(preset.classId);
            const advCfg = preset.inheritedAdvClassId ? getClassConfig(preset.inheritedAdvClassId) : null;
            const inhList = (clsCfg && clsCfg.isHighTier && preset.inheritedAdvClassId)
                ? [advCfg && advCfg.baseClassId, preset.inheritedAdvClassId].filter(Boolean)
                : [];
            const p = initPlayerStats(preset.talentId || null, preset.classId, preset.level || 1, inhList);
            if (inhList.length > 0) {
                p.inheritedClasses = Array.from(new Set([...(p.inheritedClasses || []), ...inhList]));
                Object.values(CLASS_SKILLS).forEach(sk => {
                    if (inhList.includes(sk.classId) && !p.learnedSkills.some(x => x.id === sk.id)) {
                        p.learnedSkills.push({
                            id: sk.id, name: sk.name, level: 1,
                            maxCap: sk.isUnupgradable ? 1 : (sk.isAdvSkill ? 6 : 3),
                            bookMaxCap: 0, uses: 0, maxUses: 10,
                            desc: sk.desc, isExclusive: true, isPassive: !!sk.isPassive, classId: sk.classId
                        });
                    }
                });
            }
            const _sbD = computePlayerDerived(p);
            p.hp = _sbD.maxHp;
            p.mp = _sbD.maxMp;
            p.bag.selectSkillBook1 = 999;
            p.bag.selectSkillBook2 = 999;
            p.bag.selectSkillBook3 = 999;
            const prevDiff = state.selectedDifficultyId; state.selectedDifficultyId = preset.diffId || 'normal';
            const mons = (preset.monsters || []).map(mo => createMonsterInstance(mo.id, mo.level || 1, 1.0));
            state.selectedDifficultyId = prevDiff;
            state.run = {
                mode: 'custom',
                isCustomSandbox: true,
                customGodMode: false,
                customInfMp: false,
                customFullProf: false,
                customUncapSkill: false,
                customMonsterGodMode: false,
                customPreset: JSON.parse(JSON.stringify(preset)),
                currentEvent: { type: 'training_camp', monsters: mons },
                difficultyId: preset.diffId || 'normal',
                floor: 1,
                maxFloor: 1,
                phase: 'battle',
                player: p,
                usedInsiderBuff: true,
                battle: null
            };
            window.__relaunchCustomSandbox = () => launchCustomSandboxRun(preset);
            switchView('view-run');
            initCombatState(mons, false, false);
            renderRunView();
        }

        function openCustomSandboxModal() {
            const unlockedClsList = CLASSES.filter(c => c.unlockedDefault || (state.unlockedClasses && state.unlockedClasses[c.id]));
            const unlockedMonList = MONSTER_BESTIARY.filter(m => state.bestiaryStatus && state.bestiaryStatus[m.id] && state.bestiaryStatus[m.id] !== 'unmet');
            const makeDefaultPreset = () => ({
                classId: unlockedClsList[0]?.id || 'freelancer',
                inheritedAdvClassId: '',
                level: 1,
                diffId: 'normal',
                talentId: '',
                monsters: [{ id: unlockedMonList[0]?.id || 'lone_wolf', level: 1 }]
            });
            let preset = null;
            try {
                const raw = localStorage.getItem('ia_custom_sandbox_preset');
                if (raw) preset = JSON.parse(raw);
            } catch (e) {}
            if (!preset || !unlockedClsList.some(c => c.id === preset.classId)) preset = makeDefaultPreset();
            if (!preset.monsters || preset.monsters.length === 0) preset.monsters = [{ id: unlockedMonList[0]?.id || 'lone_wolf', level: 1 }];

            let modal = document.getElementById('custom-sandbox-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'custom-sandbox-modal';
                modal.className = 'fixed inset-0 z-[90] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3';
                document.body.appendChild(modal);
            }

            const getAdvLineage = (highClsId) => {
                const highCfg = getClassConfig(highClsId);
                if (!highCfg || !highCfg.isHighTier) return [];
                const advMap = {
                    wanfa_tianzun: [],
                    destiny_master: ['gunslinger', 'rifleman'],
                    war_god_demon: ['berserker', 'combo_guard'],
                    arrow_sun_moon: ['ballista', 'myriad_arrows'],
                    holy_angel: ['summoner', 'inquisitor'],
                    eternal_anchor: ['knight', 'fortress'],
                    dual_slayer: ['shadow_assassin', 'phantom_shadow'],
                    fantasy_archgod: ['archmage', 'mind_controller'],
                    qi_sovereign: ['qi_refining', 'qi_master'],
                    pure_sword_dao: ['sword_grandmaster', 'sword_saint']
                };
                const ids = advMap[highClsId] || CLASSES.filter(c => c.baseClassId === highCfg.baseClassId && !c.isHighTier).map(c => c.id);
                return ids.map(id => getClassConfig(id)).filter(Boolean);
            };

            const syncForm = () => {
                const clsEl = modal.querySelector('#sb-class');
                if (!clsEl) return;
                preset.classId = clsEl.value;
                const inhEl = modal.querySelector('#sb-inherit-adv');
                preset.inheritedAdvClassId = inhEl ? inhEl.value : '';
                preset.talentId = modal.querySelector('#sb-talent')?.value || '';
                preset.diffId = modal.querySelector('#sb-diff')?.value || 'normal';
                modal.querySelectorAll('.sb-mon-sel').forEach(sel => {
                    const i = parseInt(sel.getAttribute('data-mi'), 10);
                    if (preset.monsters[i]) preset.monsters[i].id = sel.value;
                });
                modal.querySelectorAll('.sb-mon-lv').forEach(inp => {
                    const i = parseInt(inp.getAttribute('data-mi'), 10);
                    if (preset.monsters[i]) preset.monsters[i].level = Math.max(1, parseInt(inp.value, 10) || 1);
                });
            };

            const renderForm = () => {
                const curCls = getClassConfig(preset.classId) || unlockedClsList[0];
                const isHigh = !!(curCls && curCls.isHighTier);
                const advOpts = isHigh ? getAdvLineage(curCls.id) : [];
                if (isHigh && advOpts.length > 0 && !advOpts.some(a => a.id === preset.inheritedAdvClassId)) {
                    preset.inheritedAdvClassId = advOpts[0].id;
                }
                if (!isHigh) preset.inheritedAdvClassId = '';

                modal.innerHTML = `
                    <div class="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-sky-500/60 shadow-2xl overflow-hidden">
                        <div class="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                            <span class="text-sm font-black text-sky-300">🛠️ 自定义训练营</span>
                            <button id="btn-close-sandbox" type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">✕</button>
                        </div>
                        <div class="p-4 overflow-y-auto space-y-3 text-xs">
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                <div class="font-bold text-amber-300">1. 选择出战职业与天赋</div>
                                <select id="sb-class" class="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100">
                                    ${unlockedClsList.map(c => `<option value="${c.id}" ${preset.classId === c.id ? 'selected' : ''}>${c.name}${c.isHighTier ? ' [高阶]' : ((c.isAdvanced || c.baseClassId) ? ' [进阶]' : '')}</option>`).join('')}
                                </select>
                                ${isHigh && advOpts.length > 0 ? `
                                    <select id="sb-inherit-adv" class="w-full p-1.5 rounded bg-slate-900 border border-purple-500/50 text-purple-200 text-[11px]">
                                        ${advOpts.map(a => `<option value="${a.id}" ${preset.inheritedAdvClassId === a.id ? 'selected' : ''}>继承进阶：${a.name}</option>`).join('')}
                                    </select>
                                ` : ''}
                                <select id="sb-talent" class="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-[11px]">
                                    <option value="">开局天赋：无</option>
                                    ${TALENTS.map(t => `<option value="${t.id}" ${preset.talentId === t.id ? 'selected' : ''}>天赋：${t.name}</option>`).join('')}
                                </select>
                            </div>
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                <div class="flex items-center justify-between">
                                    <span class="font-bold text-rose-300">2. 选择训练对手 (1-5只)</span>
                                    <button id="sb-add-mon" type="button" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold">+ 添加</button>
                                </div>
                                <div class="space-y-1.5">
                                    ${(preset.monsters || []).map((mo, idx) => `
                                        <div class="flex items-center gap-1.5">
                                            <select data-mi="${idx}" class="sb-mon-sel flex-1 p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 text-[11px]">
                                                ${(unlockedMonList.length ? unlockedMonList : MONSTER_BESTIARY.slice(0, 1)).map(m => `<option value="${m.id}" ${mo.id === m.id ? 'selected' : ''}>${m.name} (${m.tier})</option>`).join('')}
                                            </select>
                                            <input data-mi="${idx}" type="number" min="1" max="9999" value="${mo.level || 1}" class="sb-mon-lv w-16 p-1.5 rounded bg-slate-900 border border-slate-700 text-amber-300 text-[11px]">
                                            ${preset.monsters.length > 1 ? `<button data-rm="${idx}" type="button" class="sb-rm-mon px-1.5 py-1 rounded bg-slate-800 text-rose-400 text-[10px]">删</button>` : ''}
                                        </div>
                                    `).join('')}
                                </div>
                                <div class="flex items-center gap-2 pt-1">
                                    <span class="text-slate-400">难度:</span>
                                    <select id="sb-diff" class="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 text-[11px]">
                                        ${DIFFICULTIES.map(df => `<option value="${df.id}" ${preset.diffId === df.id ? 'selected' : ''}>${df.shortName}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                            <p class="text-[11px] text-slate-400">💡 进场后点击右上角 <b class="text-sky-300">【🛠️ 训练营】</b> 即可像训练营一样随时升级、无敌、无限蓝、回满状态、切换/刷新怪物！</p>
                        </div>
                        <div class="p-3 border-t border-slate-800 bg-slate-950">
                            <button id="btn-launch-sandbox" type="button" class="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">🚀 进入训练营</button>
                        </div>
                    </div>
                `;
                modal.querySelector('#btn-close-sandbox').onclick = () => { syncForm(); modal.classList.add('hidden'); };
                modal.querySelector('#sb-class').onchange = () => { syncForm(); renderForm(); };
                modal.querySelector('#sb-add-mon').onclick = () => {
                    syncForm();
                    if (preset.monsters.length >= 5) return showToast('最多同时编队 5 只怪物');
                    preset.monsters.push({ id: unlockedMonList[0]?.id || 'lone_wolf', level: 1 });
                    renderForm();
                };
                modal.querySelectorAll('.sb-rm-mon').forEach(b => b.onclick = () => {
                    syncForm();
                    preset.monsters.splice(parseInt(b.getAttribute('data-rm'), 10), 1);
                    renderForm();
                });
                modal.querySelector('#btn-launch-sandbox').onclick = () => {
                    syncForm();
                    try { localStorage.setItem('ia_custom_sandbox_preset', JSON.stringify(preset)); } catch (e) {}
                    modal.classList.add('hidden');
                    launchCustomSandboxRun(JSON.parse(JSON.stringify(preset)));
                };
            };
            renderForm();
            modal.classList.remove('hidden');
        }

        // 局内训练营【⚙️ 调整战术】实时调试面板（职业3列联动 / 技能3列联动 / 怪物2列联动 + 增删 + 锁血/无限蓝/技能破限/难度）
        function openTrainingCampPanel() {
            const run = state.run;
            if (!run || !run.isCustomSandbox || !run.player) return;

            let modal = document.getElementById('training-camp-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'training-camp-modal';
                modal.className = 'fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5';
                document.body.appendChild(modal);
            }

            if (!run._tcUi) {
                run._tcUi = {
                    tab: 'player', // 'player' | 'enemy'
                    clsBasicId: 'freelancer',
                    clsAdvId: '',
                    skCat: 'public', // 'public' | 'class' | 'exclusive' | 'passive'
                    skClsFilter: 'all',
                    skLv: 10,
                    monTier: '普通',
                    monId: 'lone_wolf',
                    monLv: 1
                };
            }
            const ui = run._tcUi;

            const basicClasses = CLASSES.filter(c => !c.isAdvanced && !c.isHighTier);
            const advClasses = CLASSES.filter(c => c.isAdvanced && !c.isHighTier);
            const highClasses = CLASSES.filter(c => c.isHighTier);

            const HIGH_ADV_LINEAGE = {
                wanfa_tianzun: [],
                destiny_master: ['gunslinger', 'rifleman'],
                war_god_demon: ['berserker', 'combo_guard'],
                arrow_sun_moon: ['ballista', 'myriad_arrows'],
                holy_angel: ['summoner', 'inquisitor'],
                eternal_anchor: ['knight', 'fortress'],
                dual_slayer: ['shadow_assassin', 'phantom_shadow'],
                fantasy_archgod: ['archmage', 'mind_controller'],
                qi_sovereign: ['qi_refining', 'qi_master'],
                pure_sword_dao: ['sword_grandmaster', 'sword_saint']
            };

            const applyLiveClassChange = (targetClassId, inhList = []) => {
                const p = run.player;
                const oldLv = p.level || 1;
                const oldLearned = p.learnedSkills || [];
                const fresh = initPlayerStats(null, targetClassId, oldLv, inhList);
                fresh.inheritedClasses = Array.from(new Set([...(fresh.inheritedClasses || []), ...inhList]));
                Object.values(CLASS_SKILLS).forEach(sk => {
                    if (fresh.inheritedClasses.includes(sk.classId) && !fresh.learnedSkills.some(x => x.id === sk.id)) {
                        fresh.learnedSkills.push({
                            id: sk.id, name: sk.name, level: 1,
                            maxCap: sk.isUnupgradable ? 1 : (sk.isAdvSkill ? 6 : 3),
                            bookMaxCap: 0, uses: 0, maxUses: 10,
                            desc: sk.desc, isExclusive: true, isPassive: !!sk.isPassive, classId: sk.classId
                        });
                    }
                });
                // 保留已学公共技能
                oldLearned.forEach(sk => {
                    const cfg = ALL_SKILLS[sk.id];
                    if (cfg && cfg.isPublic && !fresh.learnedSkills.some(x => x.id === sk.id)) {
                        fresh.learnedSkills.push(JSON.parse(JSON.stringify(sk)));
                    }
                });
                fresh.bag.selectSkillBook1 = 999;
                fresh.bag.selectSkillBook2 = 999;
                fresh.bag.selectSkillBook3 = 999;
                const nd = computePlayerDerived(fresh);
                fresh.hp = nd.maxHp;
                fresh.mp = nd.maxMp;
                run.player = fresh;
                showToast(`🔄 已切换出战职业为【${fresh.className} Lv.${fresh.level}】`);
                renderPanel();
                renderRunView();
            };

            const renderPanel = () => {
                const p = run.player;
                const clsCfg = getClassConfig(p.classId);
                const isHigh = !!(clsCfg && clsCfg.isHighTier);
                const d = computePlayerDerived(p);
                const b = run.battle;
                const curMons = (b && Array.isArray(b.monsters)) ? b.monsters : [];

                // 职业3列联动计算
                const curBasicObj = basicClasses.find(c => c.id === ui.clsBasicId) || basicClasses[0];
                const matchingAdv = advClasses.filter(c => c.baseClassId === curBasicObj.id);
                const curAdvObj = matchingAdv.find(c => c.id === ui.clsAdvId) || null;
                const matchingHigh = highClasses.filter(hc => {
                    if (hc.id === 'wanfa_tianzun') return true;
                    if (curBasicObj.id === 'freelancer') return false;
                    const advIds = HIGH_ADV_LINEAGE[hc.id] || [];
                    if (curAdvObj) return advIds.includes(curAdvObj.id);
                    return hc.baseClassId === curBasicObj.id || advIds.some(aid => matchingAdv.some(a => a.id === aid));
                });

                // 技能3列联动计算
                const allSkillsArr = Object.values(ALL_SKILLS);
                const skCats = [
                    { id: 'public', label: '公共' },
                    { id: 'class', label: '职业' },
                    { id: 'exclusive', label: '专属' },
                    { id: 'passive', label: '被动' }
                ];
                const skCatFiltered = allSkillsArr.filter(sk => {
                    if (ui.skCat === 'public') return !!sk.isPublic && (!sk.allowedClasses || sk.allowedClasses.length === 0) && !sk.isPassive;
                    if (ui.skCat === 'class') return !!sk.isPublic && Array.isArray(sk.allowedClasses) && sk.allowedClasses.length > 0 && !sk.isPassive;
                    if (ui.skCat === 'exclusive') return !sk.isPublic && !sk.isPassive;
                    return !!sk.isPassive; // 'passive'
                });
                const skClsOptions = [{ id: 'all', name: '全部' }];
                if (ui.skCat === 'public' || ui.skCat === 'passive') {
                    skClsOptions.push({ id: 'universal', name: '通用' });
                }
                CLASSES.forEach(c => {
                    const hasAny = skCatFiltered.some(sk =>
                        sk.classId === c.id || (Array.isArray(sk.allowedClasses) && sk.allowedClasses.includes(c.id))
                    );
                    if (hasAny) skClsOptions.push({ id: c.id, name: c.name });
                });
                if (!skClsOptions.some(o => o.id === ui.skClsFilter)) ui.skClsFilter = 'all';
                const skFinalList = skCatFiltered.filter(sk => {
                    if (ui.skClsFilter === 'all') return true;
                    if (ui.skClsFilter === 'universal') return !sk.classId && (!sk.allowedClasses || sk.allowedClasses.length === 0);
                    return sk.classId === ui.skClsFilter || (Array.isArray(sk.allowedClasses) && sk.allowedClasses.includes(ui.skClsFilter));
                });

                // 怪物2列联动计算
                const MON_TIERS = ['普通', '精英', '首领', '英雄', '人祸', '天灾'];
                const getTierBucket = (m) => {
                    const t = String(m.tier || '');
                    if (t.includes('天灾')) return '天灾';
                    if (t.includes('人祸')) return '人祸';
                    if (t.includes('英雄')) return '英雄';
                    if (t.includes('首领')) return '首领';
                    if (t.includes('精英')) return '精英';
                    return '普通';
                };
                const tierMonsters = MONSTER_BESTIARY.filter(m => getTierBucket(m) === ui.monTier);
                if (!tierMonsters.some(m => m.id === ui.monId) && tierMonsters[0]) {
                    ui.monId = tierMonsters[0].id;
                }

                modal.innerHTML = `
                    <div class="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-slate-900 border border-sky-500/60 shadow-2xl overflow-hidden">
                        <div class="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                            <div>
                                <span class="text-sm font-black text-sky-300">⚙️ 调整战术 · 训练营实时面板</span>
                                <p class="text-[10px] text-slate-400 mt-0.5">${p.className} Lv.${p.level} · 一/二/三级技能书无限</p>
                            </div>
                            <button id="btn-close-tc" type="button" class="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">✕</button>
                        </div>

                        <div class="px-3 py-2 bg-slate-950 border-b border-slate-800 grid grid-cols-2 gap-2 flex-shrink-0">
                            <button id="tc-tab-player" type="button" class="py-1.5 rounded-xl text-xs font-black transition ${ui.tab === 'player' ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300 border border-slate-700'}">👤 我方职业与技能</button>
                            <button id="tc-tab-enemy" type="button" class="py-1.5 rounded-xl text-xs font-black transition ${ui.tab === 'enemy' ? 'bg-rose-500 text-white shadow' : 'bg-slate-800 text-slate-300 border border-slate-700'}">👾 敌方怪物与难度</button>
                        </div>

                        <div class="p-3 overflow-y-auto space-y-3 text-xs scroll-container">
                            ${ui.tab === 'player' ? `
                                <!-- 1. 等级与重置 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="flex items-center justify-between">
                                        <span class="font-black text-amber-300">📊 等级与状态（可用属性点: ${p.freePoints || 0}）</span>
                                        <button id="btn-tc-reset-player" type="button" class="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/40 text-[10px] font-black">🔄 重置</button>
                                    </div>
                                    <div class="flex items-center gap-1.5">
                                        <span class="text-slate-400 flex-shrink-0">等级:</span>
                                        <input id="tc-lv-input" type="number" min="1" max="9999" value="${p.level}" class="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-black text-xs">
                                        <button id="btn-tc-apply-lv" type="button" class="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px]">应用</button>
                                        <button id="btn-tc-maxlv" type="button" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px]">满级</button>
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <button id="btn-tc-uncap" type="button" class="py-1.5 rounded-lg border font-bold text-[11px] ${run.customUncapSkill ? 'bg-purple-500 text-white border-purple-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">🔓 技能等级上限取消：${run.customUncapSkill ? '开' : '关'}</button>
                                        <button id="btn-tc-god" type="button" class="py-1.5 rounded-lg border font-bold text-[11px] ${run.customGodMode ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">🛡️ 锁血：${run.customGodMode ? '开' : '关'}</button>
                                        <button id="btn-tc-infmp" type="button" class="py-1.5 rounded-lg border font-bold text-[11px] ${run.customInfMp ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">💧 无限蓝：${run.customInfMp ? '开' : '关'}</button>
                                        <button id="btn-tc-prof" type="button" class="py-1.5 rounded-lg border font-bold text-[11px] ${run.customFullProf ? 'bg-indigo-500 text-white border-indigo-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">📘 满熟练度：${run.customFullProf ? '开' : '关'}</button>
                                        <button id="btn-tc-heal" type="button" class="py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[11px]">💚 回满血蓝</button>
                                        <button id="btn-tc-nocd" type="button" class="py-1.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold text-[11px]">⚡ 清空冷却</button>
                                    </div>
                                    ${isHigh ? `<button id="btn-tc-awaken" type="button" class="w-full py-1.5 rounded-lg border font-bold text-[11px] ${p.isAwakened ? 'bg-yellow-500 text-slate-950 border-yellow-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">✨ 高阶觉醒：${p.isAwakened ? '已觉醒' : '未觉醒（点击切换）'}</button>` : ''}
                                </div>

                                <!-- 2. 职业 3 列联动选择器：初级 → 进阶 → 高级 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="font-black text-amber-300">🧙 职业切换（初级 → 进阶 → 高级 三列联动）</div>
                                    <div class="grid grid-cols-3 gap-1.5">
                                        <div class="space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">初级</div>
                                            <div class="max-h-36 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${basicClasses.map(c => `
                                                    <button type="button" data-tc-basic="${c.id}" class="btn-tc-basic w-full px-1.5 py-1 rounded-lg text-[10px] font-bold text-left truncate border ${ui.clsBasicId === c.id ? 'bg-amber-500 text-slate-950 border-amber-400' : (p.classId === c.id ? 'bg-amber-950/60 text-amber-300 border-amber-500/40' : 'bg-slate-900 text-slate-300 border-slate-800')}">${c.name}</button>
                                                `).join('')}
                                            </div>
                                        </div>
                                        <div class="space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">进阶</div>
                                            <div class="max-h-36 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${matchingAdv.length > 0 ? matchingAdv.map(c => `
                                                    <button type="button" data-tc-adv="${c.id}" class="btn-tc-adv w-full px-1.5 py-1 rounded-lg text-[10px] font-bold text-left truncate border ${ui.clsAdvId === c.id ? 'bg-sky-500 text-slate-950 border-sky-400' : (p.classId === c.id ? 'bg-sky-950/60 text-sky-300 border-sky-500/40' : 'bg-slate-900 text-slate-300 border-slate-800')}">${c.name}</button>
                                                `).join('') : '<div class="text-[10px] text-slate-600 text-center py-4">无进阶</div>'}
                                            </div>
                                        </div>
                                        <div class="space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">高级</div>
                                            <div class="max-h-36 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${matchingHigh.length > 0 ? matchingHigh.map(c => `
                                                    <button type="button" data-tc-high="${c.id}" class="btn-tc-high w-full px-1.5 py-1 rounded-lg text-[10px] font-bold text-left truncate border ${p.classId === c.id ? 'bg-purple-500 text-white border-purple-400' : 'bg-slate-900 text-purple-200 border-purple-500/30'}">${c.name}</button>
                                                `).join('') : '<div class="text-[10px] text-slate-600 text-center py-4">先选初/进阶</div>'}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- 3. 技能 3 列联动选择器：分类 → 职业 → 具体技能 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="font-black text-emerald-300">📘 技能添加/设级（三列联动）</span>
                                        <div class="flex items-center gap-1">
                                            <span class="text-[10px] text-slate-400">目标Lv:</span>
                                            <input id="tc-add-sk-lv" type="number" min="1" max="999" value="${ui.skLv || 10}" class="w-14 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 text-[11px] font-bold">
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-12 gap-1.5">
                                        <div class="col-span-3 space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">类型</div>
                                            ${skCats.map(cat => `
                                                <button type="button" data-tc-skcat="${cat.id}" class="btn-tc-skcat w-full py-1.5 rounded-lg text-[10px] font-black border ${ui.skCat === cat.id ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-300 border-slate-800'}">${cat.label}</button>
                                            `).join('')}
                                        </div>
                                        <div class="col-span-4 space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">职业</div>
                                            <div class="max-h-40 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${skClsOptions.map(opt => `
                                                    <button type="button" data-tc-skcls="${opt.id}" class="btn-tc-skcls w-full px-1.5 py-1 rounded-lg text-[10px] font-bold text-left truncate border ${ui.skClsFilter === opt.id ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 text-slate-300 border-slate-800'}">${opt.name}</button>
                                                `).join('')}
                                            </div>
                                        </div>
                                        <div class="col-span-5 space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">点击学习/设级</div>
                                            <div class="max-h-40 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${skFinalList.length > 0 ? skFinalList.map(sk => {
                                                    const learned = p.learnedSkills.find(x => x.id === sk.id);
                                                    return `<button type="button" data-tc-picksk="${sk.id}" class="btn-tc-picksk w-full px-1.5 py-1 rounded-lg text-[10px] font-bold text-left truncate border ${learned ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40' : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-emerald-500/40'}">${sk.name}${learned ? ` Lv.${learned.level}` : ''}</button>`;
                                                }).join('') : '<div class="text-[10px] text-slate-600 text-center py-4">无匹配技能</div>'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ` : `
                                <!-- 敌方与难度面板 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="flex items-center justify-between">
                                        <span class="font-black text-rose-300">⚔️ 当前场上怪物（${curMons.length} / 5）</span>
                                        <button id="btn-tc-mon-god" type="button" class="px-2.5 py-1 rounded-lg border font-black text-[10px] ${run.customMonsterGodMode ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">🛡️ 怪物锁血：${run.customMonsterGodMode ? '开' : '关'}</button>
                                    </div>
                                    <div class="space-y-1">
                                        ${curMons.length > 0 ? curMons.map((m, idx) => `
                                            <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
                                                <span class="text-[11px] font-bold text-slate-200 truncate">${idx + 1}. ${m.name} Lv.${m.level} (${m.tier || '普通'})</span>
                                                <button type="button" data-tc-rmmon="${idx}" class="btn-tc-rmmon px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/40 font-black text-xs flex-shrink-0">－</button>
                                            </div>
                                        `).join('') : '<div class="text-[11px] text-slate-500 text-center py-2">当前场上无怪物</div>'}
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5 pt-1">
                                        <button id="btn-tc-heal-mon" type="button" class="py-1.5 rounded-lg bg-rose-500/20 text-rose-200 border border-rose-500/40 font-bold text-[11px]">❤️ 敌方回满血</button>
                                        <button id="btn-tc-reset-battle" type="button" class="py-1.5 rounded-lg bg-purple-500/20 text-purple-200 border border-purple-500/40 font-bold text-[11px]">🔄 重置本场战斗</button>
                                    </div>
                                </div>

                                <!-- 怪物 2 列联动选择器：阶位 → 具体怪物 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="font-black text-rose-300">👾 怪物选择（两列联动）</span>
                                        <div class="flex items-center gap-1">
                                            <span class="text-[10px] text-slate-400">怪物Lv:</span>
                                            <input id="tc-mon-lv" type="number" min="1" max="9999" value="${ui.monLv || 1}" class="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 text-[11px] font-bold">
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-12 gap-1.5">
                                        <div class="col-span-4 space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">品阶</div>
                                            ${MON_TIERS.map(t => `
                                                <button type="button" data-tc-montier="${t}" class="btn-tc-montier w-full py-1.5 rounded-lg text-[10px] font-black border ${ui.monTier === t ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-900 text-slate-300 border-slate-800'}">${t}</button>
                                            `).join('')}
                                        </div>
                                        <div class="col-span-8 space-y-1">
                                            <div class="text-[10px] text-slate-400 font-bold text-center">具体怪物</div>
                                            <div class="max-h-44 overflow-y-auto space-y-1 pr-0.5 scroll-container">
                                                ${tierMonsters.map(m => `
                                                    <button type="button" data-tc-pickmon="${m.id}" class="btn-tc-pickmon w-full px-2 py-1.5 rounded-lg text-[11px] font-bold text-left truncate border ${ui.monId === m.id ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-200 border-slate-800'}">${m.name}</button>
                                                `).join('')}
                                            </div>
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5 pt-1">
                                        <button id="btn-tc-add-mon" type="button" class="py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">＋ 添加到场上</button>
                                        <button id="btn-tc-spawn-mon" type="button" class="py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs">🔄 替换为单只</button>
                                    </div>
                                </div>

                                <!-- 难度切换 -->
                                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                                    <div class="font-black text-amber-300">🎚️ 难度切换（即时刷新场上怪物数值）</div>
                                    <div class="grid grid-cols-4 gap-1.5">
                                        ${DIFFICULTIES.map(df => `
                                            <button type="button" data-tc-diff="${df.id}" class="btn-tc-diff py-1.5 rounded-lg text-[11px] font-black border ${run.difficultyId === df.id ? 'bg-amber-500 text-slate-950 border-amber-400 shadow' : 'bg-slate-900 text-slate-300 border-slate-800'}">${df.shortName}</button>
                                        `).join('')}
                                    </div>
                                </div>
                            `}
                        </div>
                    </div>
                `;

                modal.querySelector('#btn-close-tc').onclick = () => modal.classList.add('hidden');
                modal.querySelector('#tc-tab-player').onclick = () => { playClickSfx(); ui.tab = 'player'; renderPanel(); };
                modal.querySelector('#tc-tab-enemy').onclick = () => { playClickSfx(); ui.tab = 'enemy'; renderPanel(); };

                if (ui.tab === 'player') {
                    const setTargetLevel = (targetLv) => {
                        const clamped = Math.max(1, Math.min(9999, parseInt(targetLv, 10) || 1));
                        const prevD = computePlayerDerived(p);
                        const delta = clamped - p.level;
                        p.level = clamped;
                        if (delta > 0) p.freePoints = (p.freePoints || 0) + delta * 5;
                        const newD = computePlayerDerived(p);
                        p.hp = newD.maxHp;
                        p.mp = newD.maxMp;
                        showToast(`⬆️ 已调整至 Lv.${p.level}（可用属性点：${p.freePoints}）`);
                        renderPanel();
                        renderRunView();
                    };
                    modal.querySelector('#btn-tc-apply-lv').onclick = () => {
                        playClickSfx();
                        setTargetLevel(modal.querySelector('#tc-lv-input').value);
                    };
                    modal.querySelector('#btn-tc-maxlv').onclick = () => {
                        playClickSfx();
                        const targetLv = isHigh ? 400 : (p.classId === 'freelancer' ? 400 : 120);
                        setTargetLevel(targetLv);
                    };
                    modal.querySelector('#btn-tc-reset-player').onclick = () => {
                        playClickSfx();
                        ui.clsBasicId = 'freelancer';
                        ui.clsAdvId = '';
                        const fresh = initPlayerStats(null, 'freelancer', 1, []);
                        fresh.bag.selectSkillBook1 = 999;
                        fresh.bag.selectSkillBook2 = 999;
                        fresh.bag.selectSkillBook3 = 999;
                        const nd = computePlayerDerived(fresh);
                        fresh.hp = nd.maxHp;
                        fresh.mp = nd.maxMp;
                        run.player = fresh;
                        showToast('🔄 已重置为【散人 Lv.1】初始状态！');
                        renderPanel();
                        renderRunView();
                    };
                    modal.querySelector('#btn-tc-uncap').onclick = () => { playClickSfx(); run.customUncapSkill = !run.customUncapSkill; renderPanel(); renderRunView(); };
                    modal.querySelector('#btn-tc-god').onclick = () => { playClickSfx(); run.customGodMode = !run.customGodMode; renderPanel(); };
                    modal.querySelector('#btn-tc-infmp').onclick = () => { playClickSfx(); run.customInfMp = !run.customInfMp; renderPanel(); renderRunView(); };
                    modal.querySelector('#btn-tc-prof').onclick = () => { playClickSfx(); run.customFullProf = !run.customFullProf; renderPanel(); renderRunView(); };
                    modal.querySelector('#btn-tc-heal').onclick = () => { playClickSfx(); p.hp = d.maxHp; p.mp = d.maxMp; showToast('💚 我方血量与能量已回满！'); renderRunView(); };
                    modal.querySelector('#btn-tc-nocd').onclick = () => {
                        playClickSfx();
                        if (p.skillCooldowns) p.skillCooldowns = {};
                        p.learnedSkills.forEach(s => { s.cdLeft = 0; });
                        showToast('⚡ 我方技能冷却已全部清空！');
                        renderRunView();
                    };
                    const awBtn = modal.querySelector('#btn-tc-awaken');
                    if (awBtn) awBtn.onclick = () => {
                        playClickSfx();
                        p.isAwakened = !p.isAwakened;
                        p.className = p.isAwakened ? `${clsCfg.name}·觉醒` : clsCfg.name;
                        if (p.isAwakened && p.classId === 'pure_sword_dao' && !p._pureSwordAwakenBonusDone) {
                            p._pureSwordAwakenBonusDone = true;
                            const ps = p.learnedSkills.find(s => s.id === 'pure_sword');
                            if (ps) { ps.level += 10; ps.maxCap = Math.max(ps.maxCap || 15, 45); }
                        }
                        if (p.isAwakened && p.classId === 'dual_slayer') {
                            p.inheritedClasses = Array.from(new Set([...(p.inheritedClasses || []), 'assassin', 'shadow_assassin', 'phantom_shadow']));
                        }
                        const nd = computePlayerDerived(p);
                        p.hp = Math.min(nd.maxHp, p.hp); p.mp = Math.min(nd.maxMp, p.mp);
                        renderPanel(); renderRunView();
                    };

                    // 职业 3 列点击
                    modal.querySelectorAll('.btn-tc-basic').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const cid = btn.getAttribute('data-tc-basic');
                            ui.clsBasicId = cid;
                            ui.clsAdvId = '';
                            applyLiveClassChange(cid, []);
                        };
                    });
                    modal.querySelectorAll('.btn-tc-adv').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const cid = btn.getAttribute('data-tc-adv');
                            ui.clsAdvId = cid;
                            const advObj = getClassConfig(cid);
                            applyLiveClassChange(cid, advObj && advObj.baseClassId ? [advObj.baseClassId] : []);
                        };
                    });
                    modal.querySelectorAll('.btn-tc-high').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const cid = btn.getAttribute('data-tc-high');
                            let inh = [];
                            if (cid === 'wanfa_tianzun') {
                                if (ui.clsBasicId && ui.clsBasicId !== 'freelancer') inh.push(ui.clsBasicId);
                                if (ui.clsAdvId) inh.push(ui.clsAdvId);
                            } else {
                                const advIds = HIGH_ADV_LINEAGE[cid] || [];
                                const chosenAdv = (ui.clsAdvId && advIds.includes(ui.clsAdvId)) ? ui.clsAdvId : (advIds[0] || '');
                                const advObj = chosenAdv ? getClassConfig(chosenAdv) : null;
                                inh = [advObj && advObj.baseClassId, chosenAdv].filter(Boolean);
                            }
                            applyLiveClassChange(cid, inh);
                        };
                    });

                    // 技能 3 列点击
                    const skLvInput = modal.querySelector('#tc-add-sk-lv');
                    if (skLvInput) skLvInput.onchange = () => { ui.skLv = Math.max(1, parseInt(skLvInput.value, 10) || 1); };
                    modal.querySelectorAll('.btn-tc-skcat').forEach(btn => {
                        btn.onclick = () => { playClickSfx(); ui.skCat = btn.getAttribute('data-tc-skcat'); ui.skClsFilter = 'all'; renderPanel(); };
                    });
                    modal.querySelectorAll('.btn-tc-skcls').forEach(btn => {
                        btn.onclick = () => { playClickSfx(); ui.skClsFilter = btn.getAttribute('data-tc-skcls'); renderPanel(); };
                    });
                    modal.querySelectorAll('.btn-tc-picksk').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const sid = btn.getAttribute('data-tc-picksk');
                            const slv = Math.max(1, parseInt(modal.querySelector('#tc-add-sk-lv')?.value, 10) || 10);
                            ui.skLv = slv;
                            const cfg = ALL_SKILLS[sid];
                            if (!cfg) return;
                            const ex = p.learnedSkills.find(s => s.id === sid);
                            if (ex) { ex.level = slv; ex.maxCap = Math.max(ex.maxCap || 15, slv); }
                            else p.learnedSkills.push({ id: cfg.id, name: cfg.name, level: slv, maxCap: Math.max(15, slv), bookMaxCap: 15, uses: 0, maxUses: 10, desc: cfg.desc, isExclusive: !cfg.isPublic, isPassive: !!cfg.isPassive, classId: cfg.classId || null });
                            showToast(`📘 已习得/设置【${cfg.name} Lv.${slv}】`);
                            renderPanel();
                            renderRunView();
                        };
                    });
                } else {
                    // 敌方与难度事件
                    const monLvInput = modal.querySelector('#tc-mon-lv');
                    if (monLvInput) monLvInput.onchange = () => { ui.monLv = Math.max(1, parseInt(monLvInput.value, 10) || 1); };
                    modal.querySelector('#btn-tc-mon-god').onclick = () => {
                        playClickSfx();
                        run.customMonsterGodMode = !run.customMonsterGodMode;
                        renderPanel();
                    };
                    modal.querySelectorAll('.btn-tc-rmmon').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            if (!b || !b.monsters || b.monsters.length <= 1) return showToast('场上至少保留 1 只测试怪物');
                            const rmIdx = parseInt(btn.getAttribute('data-tc-rmmon'), 10);
                            b.monsters.splice(rmIdx, 1);
                            if (typeof b.targetIdx === 'number') {
                                b.targetIdx = Math.max(0, Math.min(b.targetIdx, b.monsters.length - 1));
                            }
                            renderPanel();
                            renderRunView();
                        };
                    });
                    modal.querySelectorAll('.btn-tc-montier').forEach(btn => {
                        btn.onclick = () => { playClickSfx(); ui.monTier = btn.getAttribute('data-tc-montier'); renderPanel(); };
                    });
                    modal.querySelectorAll('.btn-tc-pickmon').forEach(btn => {
                        btn.onclick = () => { playClickSfx(); ui.monId = btn.getAttribute('data-tc-pickmon'); renderPanel(); };
                    });
                    modal.querySelector('#btn-tc-add-mon').onclick = () => {
                        playClickSfx();
                        if (curMons.length >= 5) return showToast('场上最多同时存在 5 只怪物');
                        const mlv = Math.max(1, parseInt(modal.querySelector('#tc-mon-lv')?.value, 10) || 1);
                        ui.monLv = mlv;
                        const prevD = state.selectedDifficultyId; state.selectedDifficultyId = run.difficultyId || 'normal';
                        const newM = createMonsterInstance(ui.monId, mlv, 1.0);
                        state.selectedDifficultyId = prevD;
                        if (b && Array.isArray(b.monsters)) {
                            b.monsters.push(newM);
                        } else {
                            initCombatState([newM], false, false);
                        }
                        showToast(`➕ 已添加【${newM.name} Lv.${mlv}】到战场！`);
                        renderPanel();
                        renderRunView();
                    };
                    modal.querySelector('#btn-tc-spawn-mon').onclick = () => {
                        playClickSfx();
                        const mlv = Math.max(1, parseInt(modal.querySelector('#tc-mon-lv')?.value, 10) || 1);
                        ui.monLv = mlv;
                        const prevD = state.selectedDifficultyId; state.selectedDifficultyId = run.difficultyId || 'normal';
                        const freshMons = [createMonsterInstance(ui.monId, mlv, 1.0)];
                        state.selectedDifficultyId = prevD;
                        initCombatState(freshMons, false, false);
                        showToast(`🔄 已切换对手为【${freshMons[0].name} Lv.${mlv}】`);
                        renderPanel();
                        renderRunView();
                    };
                    modal.querySelector('#btn-tc-heal-mon').onclick = () => {
                        playClickSfx();
                        if (b && b.monsters) {
                            b.monsters.forEach(m => { if (m.hp > 0) { m.hp = m.maxHp; m.mp = m.maxMp; m.shield = 0; } });
                            showToast('❤️ 敌方已回满血蓝！');
                            renderRunView();
                        }
                    };
                    modal.querySelector('#btn-tc-reset-battle').onclick = () => {
                        playClickSfx();
                        const nd = computePlayerDerived(p);
                        p.hp = nd.maxHp; p.mp = nd.maxMp;
                        if (b && b.monsters) {
                            const prevD1 = state.selectedDifficultyId; state.selectedDifficultyId = run.difficultyId || 'normal';
                            const freshMons = b.monsters.map(m => createMonsterInstance(m.id, m.level, 1.0));
                            state.selectedDifficultyId = prevD1;
                            initCombatState(freshMons, false, false);
                        }
                        modal.classList.add('hidden');
                        renderRunView();
                    };
                    modal.querySelectorAll('.btn-tc-diff').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const newDiffId = btn.getAttribute('data-tc-diff');
                            run.difficultyId = newDiffId;
                            state.selectedDifficultyId = newDiffId;
                            if (b && b.monsters && b.monsters.length > 0) {
                                const freshMons = b.monsters.map(m => createMonsterInstance(m.id, m.level, 1.0));
                                initCombatState(freshMons, false, false);
                            }
                            const dfObj = DIFFICULTIES.find(x => x.id === newDiffId);
                            showToast(`🎚️ 已切换难度为【${dfObj ? dfObj.shortName : newDiffId}】并刷新场上怪物`);
                            renderPanel();
                            renderRunView();
                        };
                    });
                }
            };
            renderPanel();
            modal.classList.remove('hidden');
        }

        // 角色面板一键升级技能（支持 +1 / +5 / +10 / 一键升满）
        function openQuickUpgradeSkillModal(skillId) {
            const p = state.run && state.run.player;
            if (!p) return;
            const sk = p.learnedSkills.find(s => s.id === skillId);
            if (!sk) return;
            const cap = getSkillMaxLevelCap(p, sk);
            if (cap <= 1 || sk.level >= cap) return showToast('该技能已满级或不可升级！');
            const _sbUncap = !!(state.run && state.run.isCustomSandbox && state.run.customUncapSkill);
            const books = [
                { key: 'selectSkillBook1', name: '一级自选书', maxCap: _sbUncap ? 999 : 3, cnt: p.bag.selectSkillBook1 || 0 },
                { key: 'selectSkillBook2', name: '二级自选书', maxCap: _sbUncap ? 999 : 6, cnt: p.bag.selectSkillBook2 || 0 },
                { key: 'selectSkillBook3', name: '三级自选书', maxCap: _sbUncap ? 999 : 9, cnt: p.bag.selectSkillBook3 || 0 }
            ].filter(b => b.cnt > 0);
            if (books.length === 0) return showToast('背包里暂无自选技能书（随机技能书仅支持随机升级）！');
            let modal = document.getElementById('quick-upg-skill-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'quick-upg-skill-modal';
                modal.className = 'fixed inset-0 z-[92] bg-slate-950/85 flex items-center justify-center p-4';
                document.body.appendChild(modal);
            }
            modal.innerHTML = `
                <div class="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-400/60 p-4 space-y-3 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-amber-300">⚡ 一键升级【${sk.name}】 (Lv.${sk.level}/${cap >= 9999 ? '∞' : cap})</span>
                        <button id="btn-close-qupg" class="px-2 py-0.5 rounded bg-slate-800 text-slate-300">✕</button>
                    </div>
                    <div class="space-y-2">
                        ${books.map(b => `
                            <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                                <div class="flex justify-between font-bold text-slate-200">
                                    <span>📘 ${b.name}（剩余 ${b.cnt} 本）</span>
                                    <span class="text-amber-300 text-[10px]">书上限 Lv.${b.maxCap >= 9999 ? '∞' : b.maxCap}</span>
                                </div>
                                <div class="grid grid-cols-4 gap-1.5">
                                    ${[1, 5, 10, 9999].map(step => `<button data-bk="${b.key}" data-bcap="${b.maxCap}" data-step="${step}" class="btn-qupg-do py-1 rounded bg-amber-500/20 hover:bg-amber-500/40 text-amber-200 border border-amber-500/40 font-bold text-[10px]">${step === 9999 ? '升满' : '+' + step + '级'}</button>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            modal.querySelector('#btn-close-qupg').onclick = () => modal.classList.add('hidden');
            modal.querySelectorAll('.btn-qupg-do').forEach(btn => {
                btn.onclick = () => {
                    const bk = btn.getAttribute('data-bk');
                    const bcap = parseInt(btn.getAttribute('data-bcap'), 10) || 15;
                    const step = parseInt(btn.getAttribute('data-step'), 10) || 1;
                    // 用更高级技能书自动抬高上限
                    if (bcap > (sk.bookMaxCap || 0) && bcap < 9999) sk.bookMaxCap = bcap;
                    const effCap = getSkillMaxLevelCap(p, sk);
                    const avail = p.bag[bk] || 0;
                    const need = Math.max(0, effCap - sk.level);
                    const actual = Math.min(avail, step === 9999 ? (effCap >= 9999 ? avail : need) : Math.min(step, need));
                    if (actual <= 0) return showToast('已达当前技能书上限或书本不足！');
                    if (!(state.run && state.run.isCustomSandbox)) p.bag[bk] -= actual;
                    sk.level += actual;
                    showToast(`⚡ 【${sk.name}】消耗 ${actual} 本书一键升至 Lv.${sk.level}！`);
                    modal.classList.add('hidden');
                    if (typeof renderCharModal === 'function') renderCharModal();
                    renderRunView();
                };
            });
            modal.classList.remove('hidden');
        }
