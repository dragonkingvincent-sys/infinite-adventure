        import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { getAuth, GoogleAuthProvider, signInWithPopup, signInAnonymously, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import { getFirestore, doc, setDoc, getDoc, deleteDoc, collection, getDocs, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        const firebaseConfig = {
            apiKey: "AIzaSyCorxE4e7KGsRuaoHUN2wJhabPTb6KFKoI",
            authDomain: "wuxianshilian.firebaseapp.com",
            projectId: "wuxianshilian",
            storageBucket: "wuxianshilian.firebasestorage.app",
            messagingSenderId: "835922547190",
            appId: "1:835922547190:web:0624c0e21d8ad1bbe7f7d7",
            measurementId: "G-80WZJBFRS9"
        };

        const DIFF_NAME_MAP = {
            easy: '简单',
            normal: '普通',
            hard: '困难',
            challenge: '挑战',
            hell: '地狱',
            inhuman: '非人',
            transcend: '超越'
        };

        function getTopSkillProfSummary(skillProfMap) {
            let bestId = null, bestName = '', bestCount = 0;
            Object.entries(skillProfMap || {}).forEach(([skId, val]) => {
                const cnt = Number(val) || 0;
                if (cnt > bestCount && PUBLIC_SKILLS[skId]) {
                    bestCount = cnt; bestId = skId; bestName = PUBLIC_SKILLS[skId].name;
                }
            });
            return { id: bestId, name: bestName, count: bestCount };
        }

        function getTopClassProfSummary(classProfMap) {
            let bestId = null, bestName = '', bestCount = 0;
            Object.entries(classProfMap || {}).forEach(([cid, val]) => {
                const cnt = Number(val) || 0;
                const cls = CLASSES.find(c => c.id === cid);
                if (cnt > bestCount && cls && !cls.isHighTier) {
                    bestCount = cnt; bestId = cid; bestName = cls.name;
                }
            });
            return { id: bestId, name: bestName, count: bestCount };
        }

        function computeStageProgressSummary(stageClearRecords) {
            const rec = stageClearRecords || {};
            const stageOrder = [
                { id: 'tutorial', name: '新手教程', weight: 100 },
                { id: 'story_1', name: '剧情～1', weight: 1000 },
                { id: 'story_2', name: '剧情～2', weight: 3000 },
                { id: 'story_3', name: '剧情～3', weight: 6000 },
                { id: 'story_4', name: '剧情～4', weight: 10000 },
                { id: 'story_5', name: '剧情～5', weight: 15000 },
                { id: 'epic_1', name: '史诗～1', weight: 30000 },
                { id: 'epic_2', name: '史诗～2', weight: 60000 },
                { id: 'epic_3', name: '史诗～3', weight: 100000 },
                { id: 'epic_4', name: '史诗～4', weight: 150000 }
            ];
            const diffOrder = [
                { id: 'easy', name: '简单', weight: 10 },
                { id: 'normal', name: '普通', weight: 25 },
                { id: 'hard', name: '困难', weight: 50 },
                { id: 'challenge', name: '挑战', weight: 80 },
                { id: 'hell', name: '地狱', weight: 150 },
                { id: 'inhuman', name: '非人', weight: 300 },
                { id: 'transcend', name: '超越', weight: 600 }
            ];

            let totalScore = 0;
            let bestLabel = '尚未通关章节';
            let clearedBadgesCount = 0;

            stageOrder.forEach(st => {
                const stRec = rec[st.id];
                if (stRec) {
                    diffOrder.forEach(df => {
                        if (stRec[df.id]) {
                            totalScore += st.weight + df.weight;
                            clearedBadgesCount += 1;
                            bestLabel = `已通关：${st.name}（${df.name}）`;
                        }
                    });
                }
            });

            return { totalScore, bestLabel, clearedBadgesCount };
        }

        function formatCompactNumber(num) {
            return formatBigNum(num);
        }

        function buildPlayerEquippedBadgeHtml(achId) {
            if (!achId) return '';
            if (String(achId).startsWith('custom:')) {
                const parts = String(achId).split(':');
                const tier = parts[1] || 'white';
                const txt = parts.slice(2).join(':');
                const st = getAchievementTierStyle(tier);
                return `<span class="inline-block whitespace-nowrap text-[10px] px-1.5 py-0.5 rounded border ${st.badgeClass}"><span class="${st.textClass}">【${txt}】</span></span>`;
            }
            const ach = ACHIEVEMENTS.find(a => a.id === achId);
            if (!ach) return '';
            const st = getAchievementTierStyle(ach.tier);
            return `<span class="inline-block whitespace-nowrap text-[10px] px-1.5 py-0.5 rounded border ${st.badgeClass}"><span class="${st.textClass}">【${ach.name}】</span></span>`;
        }

        try {
            const app = initializeApp(firebaseConfig);
            const auth = getAuth(app);
            const db = getFirestore(app);
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });

            let currentLeaderboardTab = 'stage';
            let currentLeaderboardDiff = 'all';
            let cachedLeaderboardPlayers = [];

            async function ensureCloudAuth() {
                if (auth.currentUser) return auth.currentUser;
                try {
                    const cred = await signInAnonymously(auth);
                    return cred.user;
                } catch (e) {
                    return null;
                }
            }

            const googleBtn = document.getElementById('btn-google-login');
            if (googleBtn) {
                googleBtn.onclick = async () => {
                    try {
                        await signInWithPopup(auth, provider);
                    } catch (err) {
                        showToast('Google 登录失败或已取消：' + err.message);
                    }
                };
            }

            onAuthStateChanged(auth, async (user) => {
                if (user && !user.isAnonymous) {
                    const accountKey = user.displayName || user.email || ('google_' + user.uid.slice(-6));
                    state.userAccount = accountKey;
                    state.isGoogleUser = true;
                    state.googleUid = user.uid;
                    state.playerNickname = null;
                    loadSpecificAccountProgress(accountKey);

                    let needSetNickname = true;
                    try {
                        const savedLocalNick = localStorage.getItem(getNicknameStorageKey(accountKey));
                        if (savedLocalNick && savedLocalNick.trim()) {
                            state.playerNickname = savedLocalNick.trim();
                            needSetNickname = false;
                        }
                    } catch (e) {}

                    try {
                        const userDocRef = doc(db, 'users', user.uid);
                        const snap = await getDoc(userDocRef);
                        if (snap.exists()) {
                            const data = snap.data();
                            if (data.unlockedClasses) Object.assign(state.unlockedClasses, data.unlockedClasses);
                            if (data.bestiaryStatus) {
                const _bRank = { unmet: 0, met_name_only: 1, defeated_by: 2, killed: 3 };
                Object.entries(data.bestiaryStatus).forEach(([k, v]) => {
                    if ((_bRank[v] || 0) > (_bRank[state.bestiaryStatus[k]] || 0)) state.bestiaryStatus[k] = v;
                });
            }
                            if (data.unlockedAchievements) Object.assign(state.unlockedAchievements, data.unlockedAchievements);
                            if (data.stageClearRecords) { Object.entries(data.stageClearRecords).forEach(([sk, sv]) => { if (!state.stageClearRecords[sk]) state.stageClearRecords[sk] = {}; Object.assign(state.stageClearRecords[sk], sv || {}); }); }
                            state.challengeRecords = mergeBestChallengeRecords(state.challengeRecords, data.challengeRecords || {
                                damage: { maxDamage: data.damageMax || 0, bestRounds: data.damageRounds || 0, maxStage: data.damageStage || 1, diffId: data.damageDiff || 'normal' },
                                survival: { maxRounds: data.survivalRounds || 0, totalDamageTaken: data.survivalDamageTaken || 0, maxStage: data.survivalStage || 1, diffId: data.survivalDiff || 'normal' }
                            });
                            if (data.equippedAchievementId !== undefined) {
                                state.equippedAchievementId = data.equippedAchievementId;
                            }
                            if (data.highTierClassUnlocked !== undefined) {
                                state.highTierClassUnlocked = !!data.highTierClassUnlocked;
                            }
                            if (data.medalClaimed) Object.assign(state.medalClaimed, data.medalClaimed);
                            if (typeof data.medals === 'number') state.medals = data.medals;
                            if (data.infoCocoonFirstMeetDone) state.infoCocoonFirstMeetDone = true;
                            if (data.roadBestiaryStatus) {
                                Object.entries(data.roadBestiaryStatus).forEach(([rk, rv]) => {
                                    if (!state.roadBestiaryStatus[rk]) state.roadBestiaryStatus[rk] = {};
                                    Object.assign(state.roadBestiaryStatus[rk], rv || {});
                                });
                            }
                            if (data.skillBestiaryStatus) Object.assign(state.skillBestiaryStatus, data.skillBestiaryStatus);
                            if (data.skillProficiency) {
                                Object.entries(data.skillProficiency).forEach(([sk, sv]) => {
                                    state.skillProficiency[sk] = Math.max(state.skillProficiency[sk] || 0, Number(sv) || 0);
                                });
                            }
                            if (data.classProficiency) {
                                Object.entries(data.classProficiency).forEach(([ck, cv]) => {
                                    state.classProficiency[ck] = Math.max(state.classProficiency[ck] || 0, Number(cv) || 0);
                                });
                            }
                            if (Array.isArray(data.customTitles)) {
                                data.customTitles.forEach(ct => {
                                    if (ct && ct.text && !state.customTitles.some(x => x.tier === ct.tier && x.text === ct.text)) {
                                        state.customTitles.push(ct);
                                    }
                                });
                            }
                            if (typeof syncAllMilestoneMedals === "function") syncAllMilestoneMedals(true);
                            updateHomeMedalBadge();
                            if (data.playerNickname && data.playerNickname.trim()) {
                                state.playerNickname = data.playerNickname.trim();
                                try { localStorage.setItem(getNicknameStorageKey(accountKey), state.playerNickname); } catch (e) {}
                                needSetNickname = false;
                            }
                            savePersistedGameData(true);
                        } else {
                            savePersistedGameData(false);
                        }
                    } catch (e) {
                        loadSpecificAccountProgress(accountKey);
                    }

                    renderAccountUI();
                    renderStageList();
                    if (needSetNickname) {
                        openNicknameModal(true);
                    } else {
                        showToast(`🎉 欢迎回来，${getPlayerDisplayName()}！`);
                    }
                }
            });

            window.__pullCustomAccountCloud = async (accName) => {
                const user = await ensureCloudAuth();
                if (!user) {
                    savePersistedGameData(true);
                    return;
                }
                try {
                    const docId = `acc_${encodeURIComponent(accName)}`;
                    const userDocRef = doc(db, 'users', docId);
                    const snap = await getDoc(userDocRef);
                    if (snap.exists()) {
                        const data = snap.data();
                        if (data.unlockedClasses) Object.assign(state.unlockedClasses, data.unlockedClasses);
                        if (data.bestiaryStatus) {
                const _bRank = { unmet: 0, met_name_only: 1, defeated_by: 2, killed: 3 };
                Object.entries(data.bestiaryStatus).forEach(([k, v]) => {
                    if ((_bRank[v] || 0) > (_bRank[state.bestiaryStatus[k]] || 0)) state.bestiaryStatus[k] = v;
                });
            }
                        if (data.unlockedAchievements) Object.assign(state.unlockedAchievements, data.unlockedAchievements);
                        if (data.stageClearRecords) { Object.entries(data.stageClearRecords).forEach(([sk, sv]) => { if (!state.stageClearRecords[sk]) state.stageClearRecords[sk] = {}; Object.assign(state.stageClearRecords[sk], sv || {}); }); }
                        state.challengeRecords = mergeBestChallengeRecords(state.challengeRecords, data.challengeRecords || {
                            damage: { maxDamage: data.damageMax || 0, bestRounds: data.damageRounds || 0, maxStage: data.damageStage || 1, diffId: data.damageDiff || 'normal' },
                            survival: { maxRounds: data.survivalRounds || 0, totalDamageTaken: data.survivalDamageTaken || 0, maxStage: data.survivalStage || 1, diffId: data.survivalDiff || 'normal' }
                        });
                        if (data.equippedAchievementId !== undefined) state.equippedAchievementId = data.equippedAchievementId;
                        if (data.highTierClassUnlocked !== undefined) state.highTierClassUnlocked = !!data.highTierClassUnlocked;
                            if (data.medalClaimed) Object.assign(state.medalClaimed, data.medalClaimed);
                            if (typeof data.medals === 'number') state.medals = data.medals;
                            if (data.infoCocoonFirstMeetDone) state.infoCocoonFirstMeetDone = true;
                            if (data.roadBestiaryStatus) {
                                Object.entries(data.roadBestiaryStatus).forEach(([rk, rv]) => {
                                    if (!state.roadBestiaryStatus[rk]) state.roadBestiaryStatus[rk] = {};
                                    Object.assign(state.roadBestiaryStatus[rk], rv || {});
                                });
                            }
                            if (data.skillBestiaryStatus) Object.assign(state.skillBestiaryStatus, data.skillBestiaryStatus);
                            if (data.skillProficiency) {
                                Object.entries(data.skillProficiency).forEach(([sk, sv]) => {
                                    state.skillProficiency[sk] = Math.max(state.skillProficiency[sk] || 0, Number(sv) || 0);
                                });
                            }
                            if (data.classProficiency) {
                                Object.entries(data.classProficiency).forEach(([ck, cv]) => {
                                    state.classProficiency[ck] = Math.max(state.classProficiency[ck] || 0, Number(cv) || 0);
                                });
                            }
                            if (Array.isArray(data.customTitles)) {
                                data.customTitles.forEach(ct => {
                                    if (ct && ct.text && !state.customTitles.some(x => x.tier === ct.tier && x.text === ct.text)) {
                                        state.customTitles.push(ct);
                                    }
                                });
                            }
                            updateHomeMedalBadge();
                        savePersistedGameData(true);
                    } else {
                        savePersistedGameData(false);
                    }
                } catch (e) {
                    savePersistedGameData(true);
                }
            };

            window.__doCloudLogout = async () => {
                try { await signOut(auth); } catch (e) {}
                state.userAccount = null;
                state.playerNickname = null;
                state.isGoogleUser = false;
                state.googleUid = null;
                document.getElementById('input-password').value = '';
                try { localStorage.setItem('RG_CURRENT_USER', ''); } catch (e) {}
                resetPlayerProgressState();
                renderAccountUI();
                renderStageList();
                showToast('已退出登录，当前进度已安全隔离');
            };

            // 同步到云端时：先读取云端已有文档做一次最高记录合并（防止低分覆盖云端高分）
            window.__syncToCloud = async (payload) => {
                if (!state.userAccount) return;
                const user = await ensureCloudAuth();
                if (!user) return;
                try {
                    const playerName = getPlayerDisplayName();
                    const docId = (!user.isAnonymous)
                        ? user.uid
                        : `acc_${encodeURIComponent(state.userAccount)}`;
                    const userDocRef = doc(db, 'users', docId);

                    let mergedChal = state.challengeRecords || {
                        damage: { maxDamage: 0, bestRounds: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                        survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                        endless: { maxFloor: 0, diffId: 'normal', byDiff: {} },
                        daily: null
                    };
                    let prevCloudClassId = null;

                    try {
                        const existingSnap = await getDoc(userDocRef);
                        if (existingSnap.exists()) {
                            const cData = existingSnap.data();
                            if (cData.currentClassId && cData.currentClassId !== 'freelancer') {
                                prevCloudClassId = cData.currentClassId;
                            }
                            const cloudChal = {
                                ...(cData.challengeRecords || {}),
                                damage: cData.challengeRecords?.damage || { maxDamage: cData.damageMax || 0, bestRounds: cData.damageRounds || 0, maxStage: cData.damageStage || 1, diffId: cData.damageDiff || 'normal' },
                                survival: cData.challengeRecords?.survival || { maxRounds: cData.survivalRounds || 0, totalDamageTaken: cData.survivalDamageTaken || 0, maxStage: cData.survivalStage || 1, diffId: cData.survivalDiff || 'normal' },
                                endless: cData.challengeRecords?.endless || { maxFloor: cData.endlessMaxFloor || 0, diffId: cData.endlessDiff || 'normal' },
                                daily: cData.challengeRecords?.daily || (cData.dailyClearDate ? { dateStr: cData.dailyClearDate, minRounds: cData.dailyMinRounds || 0 } : null)
                            };
                            mergedChal = mergeBestChallengeRecords(mergedChal, cloudChal);
                            state.challengeRecords = mergedChal;
                        }
                    } catch (ignoreErr) {}

                    const achCount = Object.keys(payload.unlockedAchievements || {}).filter(k => payload.unlockedAchievements[k]).length;
                    const stageSummary = computeStageProgressSummary(payload.stageClearRecords);
                    const topSkill = getTopSkillProfSummary(payload.skillProficiency || state.skillProficiency);
                    const topClass = getTopClassProfSummary(payload.classProficiency || state.classProficiency);
                    const activeRunClass = state.run && state.run.player && state.run.player.classId;
                    const bestRecordedClass = mergedChal.endless?.classId || mergedChal.damage?.classId || mergedChal.survival?.classId || null;
                    const resolvedSyncClassId = activeRunClass
                        || (state.selectedClassId && state.selectedClassId !== 'freelancer' ? state.selectedClassId : null)
                        || bestRecordedClass
                        || prevCloudClassId
                        || (topClass && topClass.id && topClass.count > 0 ? topClass.id : null)
                        || 'freelancer';

                    await setDoc(userDocRef, {
                        playerName,
                        accountName: state.userAccount || null,
                        playerNickname: state.playerNickname || null,
                        unlockedClasses: payload.unlockedClasses || {},
                        bestiaryStatus: payload.bestiaryStatus || {},
                        unlockedAchievements: payload.unlockedAchievements || {},
                        achievementCount: achCount,
                        stageClearRecords: payload.stageClearRecords || {},
                        stageScore: stageSummary.totalScore,
                        stageProgressLabel: stageSummary.bestLabel,
                        clearedBadgesCount: stageSummary.clearedBadgesCount,
                        challengeRecords: mergedChal,
                        damageMax: mergedChal.damage?.maxDamage || 0,
                        damageRounds: mergedChal.damage?.bestRounds || 0,
                        damageStage: mergedChal.damage?.maxStage || 0,
                        damageDiff: mergedChal.damage?.diffId || 'normal',
                        survivalRounds: mergedChal.survival?.maxRounds || 0,
                        survivalDamageTaken: mergedChal.survival?.totalDamageTaken || 0,
                        survivalStage: mergedChal.survival?.maxStage || 0,
                        survivalDiff: mergedChal.survival?.diffId || 'normal',
                        equippedAchievementId: payload.equippedAchievementId || null,
                        highTierClassUnlocked: !!payload.highTierClassUnlocked,
                        endlessMaxFloor: mergedChal.endless?.maxFloor || 0,
                        endlessDiff: mergedChal.endless?.diffId || 'normal',
                        dailyClearDate: state.challengeRecords?.daily?.dateStr || null,
                        dailyMinRounds: state.challengeRecords?.daily?.minRounds || 0,
                        medals: typeof payload.medals === 'number' ? payload.medals : (state.medals || 0),
                        medalClaimed: payload.medalClaimed || state.medalClaimed || {},
                        customTitles: Array.isArray(payload.customTitles) ? payload.customTitles : (state.customTitles || []),
                        roadBestiaryStatus: payload.roadBestiaryStatus || state.roadBestiaryStatus || {},
                        infoCocoonFirstMeetDone: !!(payload.infoCocoonFirstMeetDone || state.infoCocoonFirstMeetDone),
                        skillBestiaryStatus: payload.skillBestiaryStatus || state.skillBestiaryStatus || {},
                        skillProficiency: payload.skillProficiency || state.skillProficiency || {},
                        classProficiency: payload.classProficiency || state.classProficiency || {},
                        topSkillId: topSkill.id,
                        topSkillName: topSkill.name,
                        topSkillProf: topSkill.count,
                        topClassId: topClass.id,
                        topClassName: topClass.name,
                        topClassProf: topClass.count,
                        currentClassId: resolvedSyncClassId,
                        updatedAt: Date.now()
                    }, { merge: true });
                } catch (e) {
                    console.warn('__syncToCloud failed:', e);
                }
            };

            function computeSkillProfTierSummary(profMap) {
                const counts = [0, 0, 0, 0]; // [生疏(10+), 熟练(100+), 大成(1000+), 出神入化(10000+)]
                let total = 0;
                Object.values(profMap || {}).forEach(v => {
                    const n = Number(v) || 0;
                    total += n;
                    if (n >= 10000) counts[3] += 1;
                    else if (n >= 1000) counts[2] += 1;
                    else if (n >= 100) counts[1] += 1;
                    else if (n >= 10) counts[0] += 1;
                });
                return { counts, total };
            }
            function computeClassProfTierSummary(profMap) {
                const counts = [0, 0, 0]; // [1星(1000+), 2星(10000+), 3星(50000+)]
                let total = 0;
                Object.values(profMap || {}).forEach(v => {
                    const n = Number(v) || 0;
                    total += n;
                    if (n >= 50000) counts[2] += 1;
                    else if (n >= 10000) counts[1] += 1;
                    else if (n >= 1000) counts[0] += 1;
                });
                return { counts, total };
            }
            function compareProfTieBreak(aCounts, bCounts, aTotal, bTotal) {
                for (let i = Math.max(aCounts.length, bCounts.length) - 1; i >= 0; i--) {
                    const diff = (bCounts[i] || 0) - (aCounts[i] || 0);
                    if (diff !== 0) return diff;
                }
                return (bTotal || 0) - (aTotal || 0);
            }
            function getLeaderboardClassLineage(classId) {
                if (!classId) return 'freelancer';
                if (classId === 'wanfa_tianzun' || classId === 'all_methods') return 'wanfa_tianzun';
                if (classId === 'war_god_demon') return 'warrior';
                if (classId === 'arrow_sun_moon') return 'archer';
                if (classId === 'destiny_master') return 'sniper';
                if (classId === 'holy_angel') return 'priest';
                if (classId === 'eternal_anchor') return 'tank';
                if (classId === 'dual_slayer') return 'assassin';
                if (classId === 'fantasy_archgod') return 'mage';
                if (classId === 'qi_sovereign') return 'qigong';
                if (classId === 'pure_sword_dao') return 'swordsman';
                const cls = (typeof CLASSES !== 'undefined' && Array.isArray(CLASSES))
                    ? CLASSES.find(c => c.id === classId)
                    : getClassConfig(classId);
                return cls && cls.baseClassId ? cls.baseClassId : (cls ? cls.id : 'freelancer');
            }
            function resolveLeaderboardEntryClassId(entry, mode) {
                if (!entry) return 'freelancer';
                const modeCls = entry.challengeRecords && entry.challengeRecords[mode] && entry.challengeRecords[mode].classId;
                if (modeCls) return modeCls;
                if (entry.currentClassId && entry.currentClassId !== 'freelancer') return entry.currentClassId;
                if (entry.classId && entry.classId !== 'freelancer') return entry.classId;
                if (entry.topClassId && (entry.topClassProf || 0) > 0 && entry.topClassId !== 'freelancer') return entry.topClassId;
                return entry.currentClassId || entry.classId || 'freelancer';
            }
            const CLASS_LINEAGE_TABS = [
                { id: 'all', name: '全职业' },
                { id: 'freelancer', name: '散人' },
                { id: 'warrior', name: '战士' },
                { id: 'archer', name: '射手' },
                { id: 'mage', name: '法师' },
                { id: 'tank', name: '坦克' },
                { id: 'swordsman', name: '剑客' },
                { id: 'assassin', name: '刺客' },
                { id: 'priest', name: '牧师' },
                { id: 'qigong', name: '气功师' },
                { id: 'sniper', name: '狙击手' },
                { id: 'wanfa_tianzun', name: '万法天尊' }
            ];
            function getPlayerChallengeStatForDiff(playerItem, mode, diffFilter) {
                const chal = playerItem.challengeRecords && playerItem.challengeRecords[mode];
                if (mode === 'endless') {
                    if (diffFilter === 'all') {
                        return { maxFloor: playerItem.endlessMaxFloor || chal?.maxFloor || 0, diffId: playerItem.endlessDiff || chal?.diffId || 'normal' };
                    }
                    const byDiff = chal && chal.byDiff && chal.byDiff[diffFilter];
                    if (byDiff) return { maxFloor: byDiff.maxFloor || 0, diffId: diffFilter };
                    const topDiff = playerItem.endlessDiff || chal?.diffId || 'normal';
                    return { maxFloor: topDiff === diffFilter ? (playerItem.endlessMaxFloor || chal?.maxFloor || 0) : 0, diffId: diffFilter };
                }
                if (diffFilter === 'all') {
                    if (mode === 'damage') {
                        const maxD = playerItem.damageMax || chal?.maxDamage || 0;
                        return {
                            maxDamage: maxD,
                            bestRounds: playerItem.damageRounds || chal?.bestRounds || 0,
                            maxStage: playerItem.damageStage || chal?.maxStage || (maxD > 0 ? 1 : 0),
                            diffId: playerItem.damageDiff || chal?.diffId || 'normal'
                        };
                    } else {
                        const maxR = playerItem.survivalRounds || chal?.maxRounds || 0;
                        return {
                            maxRounds: maxR,
                            totalDamageTaken: playerItem.survivalDamageTaken || chal?.totalDamageTaken || 0,
                            maxStage: playerItem.survivalStage || chal?.maxStage || (maxR > 0 ? 1 : 0),
                            diffId: playerItem.survivalDiff || chal?.diffId || 'normal'
                        };
                    }
                } else {
                    const byDiff = chal && chal.byDiff && chal.byDiff[diffFilter];
                    if (byDiff) {
                        return {
                            ...byDiff,
                            maxStage: byDiff.maxStage || ((byDiff.maxDamage > 0 || byDiff.maxRounds > 0) ? 1 : 0),
                            diffId: diffFilter
                        };
                    }
                    const topDiff = (mode === 'damage' ? playerItem.damageDiff : playerItem.survivalDiff) || chal?.diffId || 'normal';
                    if (topDiff === diffFilter) {
                        if (mode === 'damage') {
                            const maxD = playerItem.damageMax || chal?.maxDamage || 0;
                            return { maxDamage: maxD, bestRounds: playerItem.damageRounds || chal?.bestRounds || 0, maxStage: playerItem.damageStage || chal?.maxStage || (maxD > 0 ? 1 : 0), diffId: topDiff };
                        } else {
                            const maxR = playerItem.survivalRounds || chal?.maxRounds || 0;
                            return { maxRounds: maxR, totalDamageTaken: playerItem.survivalDamageTaken || chal?.totalDamageTaken || 0, maxStage: playerItem.survivalStage || chal?.maxStage || (maxR > 0 ? 1 : 0), diffId: topDiff };
                        }
                    }
                    return mode === 'damage'
                        ? { maxDamage: 0, bestRounds: 0, maxStage: 0, diffId: diffFilter }
                        : { maxRounds: 0, totalDamageTaken: 0, maxStage: 0, diffId: diffFilter };
                }
            }

            function renderLeaderboardList() {
                const listEl = document.getElementById('leaderboard-list');
                const myRankEl = document.getElementById('my-rank-summary');
                const diffFilterBox = document.getElementById('leaderboard-diff-filter');
                const diffLabelEl = document.getElementById('lb-current-diff-label');
                const tabs = {
                    stage: document.getElementById('tab-rank-stage'),
                    endless: document.getElementById('tab-rank-endless'),
                    ach: document.getElementById('tab-rank-ach'),
                    damage: document.getElementById('tab-rank-damage'),
                    survival: document.getElementById('tab-rank-survival'),
                    daily: document.getElementById('tab-rank-daily'),
                    skill_prof: document.getElementById('tab-rank-skill'),
                    class_prof: document.getElementById('tab-rank-class')
                };

                Object.entries(tabs).forEach(([k, btn]) => {
                    if (!btn) return;
                    if (k === currentLeaderboardTab) {
                        btn.className = 'flex-shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black transition bg-amber-500 text-slate-950 shadow';
                    } else {
                        btn.className = 'flex-shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black transition bg-slate-800 text-slate-300 border border-slate-700';
                    }
                });

                if (diffFilterBox) {
                    if (currentLeaderboardTab === 'damage' || currentLeaderboardTab === 'survival' || currentLeaderboardTab === 'endless') {
                        diffFilterBox.classList.remove('hidden');
                        const curLineageObj = CLASS_LINEAGE_TABS.find(t => t.id === currentLeaderboardDiff);
                        const curLineageName = curLineageObj ? curLineageObj.name : '全职业';
                        if (diffLabelEl) {
                            diffLabelEl.textContent = currentLeaderboardDiff === 'all'
                                ? (currentLeaderboardTab === 'endless'
                                    ? '当前：全职业总榜（最高层数）'
                                    : (currentLeaderboardTab === 'damage' ? '当前：全职业总榜（关卡→少回合→高伤害）' : '当前：全职业总榜（关卡→多回合→高承伤）'))
                                : `当前：仅看【${curLineageName}】职业系排行`;
                        }
                        diffFilterBox.querySelectorAll('.btn-lb-diff').forEach(btn => {
                            const dKey = btn.getAttribute('data-lb-diff');
                            const isHighTab = dKey === 'wanfa_tianzun';
                            if (dKey === currentLeaderboardDiff) {
                                btn.className = 'btn-lb-diff flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-black bg-sky-500 text-slate-950 shadow';
                            } else if (isHighTab) {
                                btn.className = 'btn-lb-diff flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-950/60 text-amber-300 border border-amber-500/40';
                            } else {
                                btn.className = 'btn-lb-diff flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700';
                            }
                        });
                    } else {
                        diffFilterBox.classList.add('hidden');
                    }
                }

                const algoPanel = document.getElementById('rank-algo-panel');
                if (algoPanel) {
                    const algoMap = {
                        stage: ['1. 关卡最高推进积分（由高到低）', '2. 成就解锁数量（由多到少）'],
                        endless: ['1. 最高到达层数（由高到低）'],
                        ach: ['1. 成就解锁总数（由多到少）', '2. 关卡最高推进积分（由高到低）'],
                        damage: ['1. 到达关卡数（由高到低）', '2. 累计消耗回合数（越少越靠前）', '3. 累计造成总伤害（由高到低）'],
                        survival: ['1. 到达关卡数（由高到低）', '2. 累计撑过总回合（由多到少）', '3. 累计承受总伤害（由高到低）'],
                        daily: ['1. 今日完成每日挑战（已通关优先）', '2. 通关总回合数（越少越靠前）'],
                        skill_prof: ['1. 最高单项技能熟练度（满级并列按满级数）', '2. 各阶位技能达成数量', '3. 全部公共技能总熟练度', '4. 成就解锁总数（由多到少）'],
                        class_prof: ['1. 最高单项职业熟练度（满级并列按满级数）', '2. 各阶位职业达成数量', '3. 全部职业总熟练度', '4. 成就解锁总数（由多到少）']
                    };
                    const rules = algoMap[currentLeaderboardTab] || algoMap.stage;
                    algoPanel.innerHTML = `<div class="font-black text-sky-300">📐 排序优先级（从上到下）：</div>` +
                        rules.map(r => `<div class="pl-2 text-slate-200 leading-snug">${r}</div>`).join('') +
                        `<div class="text-[10px] text-slate-500 pt-0.5">※ 已登录账号打开排行榜时自动同步成绩，游客模式仅本地预览</div>`;
                }

                let listData = [...cachedLeaderboardPlayers];
                const todayDailyKey = getDailyChallengeMods().dateStr;
                if (currentLeaderboardTab === 'daily') {
                    listData = listData.filter(p => p.isMe || (p.dailyClearDate === todayDailyKey && (p.dailyMinRounds || 0) > 0));
                }
                if (['damage', 'survival', 'endless'].includes(currentLeaderboardTab) && currentLeaderboardDiff !== 'all') {
                    listData = listData.filter(p => getLeaderboardClassLineage(resolveLeaderboardEntryClassId(p, currentLeaderboardTab)) === currentLeaderboardDiff);
                }

                // 1. 排序逻辑
                const sorted = listData.sort((a, b) => {
                    if (currentLeaderboardTab === 'stage') {
                        if (b.stageScore !== a.stageScore) return b.stageScore - a.stageScore;
                        return b.achievementCount - a.achievementCount;
                    } else if (currentLeaderboardTab === 'endless') {
                        const statA = getPlayerChallengeStatForDiff(a, 'endless', 'all');
                        const statB = getPlayerChallengeStatForDiff(b, 'endless', 'all');
                        if ((statB.maxFloor || 0) <= 0 && (statA.maxFloor || 0) <= 0) return 0;
                        if ((statB.maxFloor || 0) <= 0) return -1;
                        if ((statA.maxFloor || 0) <= 0) return 1;
                        if (isBetterEndlessRecord(statB, statA, currentLeaderboardDiff !== 'all')) return 1;
                        if (isBetterEndlessRecord(statA, statB, currentLeaderboardDiff !== 'all')) return -1;
                        return 0;
                    } else if (currentLeaderboardTab === 'daily') {
                        const aOk = a.dailyClearDate === todayDailyKey && (a.dailyMinRounds || 0) > 0;
                        const bOk = b.dailyClearDate === todayDailyKey && (b.dailyMinRounds || 0) > 0;
                        if (!aOk && !bOk) return 0;
                        if (!bOk) return -1;
                        if (!aOk) return 1;
                        return a.dailyMinRounds - b.dailyMinRounds;
                    } else if (currentLeaderboardTab === 'skill_prof') {
                        const aMaxed = (a.topSkillProf || 0) >= 10000;
                        const bMaxed = (b.topSkillProf || 0) >= 10000;
                        if (aMaxed && bMaxed) {
                            const cmp = compareProfTieBreak(a.skillTierCounts || [0,0,0,0], b.skillTierCounts || [0,0,0,0], a.skillProfTotal || 0, b.skillProfTotal || 0);
                            if (cmp !== 0) return cmp;
                        }
                        if ((b.topSkillProf || 0) !== (a.topSkillProf || 0)) return (b.topSkillProf || 0) - (a.topSkillProf || 0);
                        const cmp2 = compareProfTieBreak(a.skillTierCounts || [0,0,0,0], b.skillTierCounts || [0,0,0,0], a.skillProfTotal || 0, b.skillProfTotal || 0);
                        if (cmp2 !== 0) return cmp2;
                        return (b.achievementCount || 0) - (a.achievementCount || 0);
                    } else if (currentLeaderboardTab === 'class_prof') {
                        const aMaxed = (a.topClassProf || 0) >= 50000;
                        const bMaxed = (b.topClassProf || 0) >= 50000;
                        if (aMaxed && bMaxed) {
                            const cmp = compareProfTieBreak(a.classTierCounts || [0,0,0], b.classTierCounts || [0,0,0], a.classProfTotal || 0, b.classProfTotal || 0);
                            if (cmp !== 0) return cmp;
                        }
                        if ((b.topClassProf || 0) !== (a.topClassProf || 0)) return (b.topClassProf || 0) - (a.topClassProf || 0);
                        const cmp2 = compareProfTieBreak(a.classTierCounts || [0,0,0], b.classTierCounts || [0,0,0], a.classProfTotal || 0, b.classProfTotal || 0);
                        if (cmp2 !== 0) return cmp2;
                        return (b.achievementCount || 0) - (a.achievementCount || 0);
                    } else if (currentLeaderboardTab === 'ach') {
                        if (b.achievementCount !== a.achievementCount) return b.achievementCount - a.achievementCount;
                        return b.stageScore - a.stageScore;
                    } else if (currentLeaderboardTab === 'damage') {
                        const statA = getPlayerChallengeStatForDiff(a, 'damage', 'all');
                        const statB = getPlayerChallengeStatForDiff(b, 'damage', 'all');
                        if ((statB.maxDamage || 0) <= 0 && (statA.maxDamage || 0) <= 0) return 0;
                        if ((statB.maxDamage || 0) <= 0) return -1;
                        if ((statA.maxDamage || 0) <= 0) return 1;
                        if (isBetterDamageRecord(statB, statA, currentLeaderboardDiff !== 'all')) return 1;
                        if (isBetterDamageRecord(statA, statB, currentLeaderboardDiff !== 'all')) return -1;
                        return 0;
                    } else {
                        const statA = getPlayerChallengeStatForDiff(a, 'survival', 'all');
                        const statB = getPlayerChallengeStatForDiff(b, 'survival', 'all');
                        if ((statB.maxRounds || 0) <= 0 && (statA.maxRounds || 0) <= 0) return 0;
                        if ((statB.maxRounds || 0) <= 0) return -1;
                        if ((statA.maxRounds || 0) <= 0) return 1;
                        if (isBetterSurvivalRecord(statB, statA, currentLeaderboardDiff !== 'all')) return 1;
                        if (isBetterSurvivalRecord(statA, statB, currentLeaderboardDiff !== 'all')) return -1;
                        return 0;
                    }
                });

                // 2. 更新我的当前排名
                const myIdx = sorted.findIndex(x => x.isMe);
                if (myRankEl) {
                    myRankEl.textContent = myIdx >= 0
                        ? `我的当前排名：第 ${myIdx + 1} 名（共 ${sorted.length} 位玩家）`
                        : `共 ${sorted.length} 位玩家上榜`;
                }

                if (sorted.length === 0) {
                    listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-500">暂无上榜记录</div>`;
                    return;
                }

                // 3. 渲染玩家卡片（含超大数字自动缩写与防挤压布局）
                listEl.innerHTML = sorted.map((item, idx) => {
                    const rank = idx + 1;
                    const rankBadge = rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`));
                    const rankColor = rank === 1
                        ? 'border-amber-400/70 bg-amber-950/20'
                        : (rank === 2 ? 'border-slate-400/50 bg-slate-900/90' : (rank === 3 ? 'border-amber-700/60 bg-slate-900/90' : 'border-slate-800 bg-slate-950/80'));
                    const meHighlight = item.isMe ? 'ring-1 ring-sky-400 border-sky-400/80 bg-sky-950/30' : '';
                    const titleHtml = buildPlayerEquippedBadgeHtml(item.equippedAchievementId);

                    let subLine = '';
                    let rightHtml = '';

                    if (currentLeaderboardTab === 'stage') {
                        subLine = item.stageProgressLabel || '尚未通关章节';
                        rightHtml = `<div class="text-xs font-black text-amber-400 whitespace-nowrap">🏰 ${item.stageScore || 0} 分</div>
                                     <div class="text-[10px] text-slate-400 whitespace-nowrap">通关徽章 ${item.clearedBadgesCount || 0}</div>`;
                    } else if (currentLeaderboardTab === 'endless') {
                        const eStat = getPlayerChallengeStatForDiff(item, 'endless', 'all');
                        const diffLabel = DIFF_NAME_MAP[eStat.diffId] || '普通';
                        subLine = eStat.maxFloor > 0
                            ? `<span class="inline-block whitespace-nowrap px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/40 text-[10px] mr-1">${diffLabel}难度</span><span class="whitespace-nowrap">最高到达第 ${eStat.maxFloor} 层</span>`
                            : `尚未参与${currentLeaderboardDiff === 'all' ? '' : `【${diffLabel}】`}无限挑战`;
                        rightHtml = `<div class="text-xs font-black text-purple-400 whitespace-nowrap">♾️ ${eStat.maxFloor > 0 ? `第 ${eStat.maxFloor} 层` : '无记录'}</div>
                                     <div class="text-[10px] text-slate-400 whitespace-nowrap">${eStat.maxFloor > 0 ? `${diffLabel}难度` : '—'}</div>`;
                    } else if (currentLeaderboardTab === 'daily') {
                        const okToday = item.dailyClearDate === todayDailyKey && (item.dailyMinRounds || 0) > 0;
                        subLine = okToday ? `今日（${todayDailyKey}）60关已通关 · 回合越少排名越高` : `今日（${todayDailyKey}）尚未通关每日挑战`;
                        rightHtml = `<div class="text-xs font-black text-emerald-400 whitespace-nowrap">${okToday ? `⚡ ${item.dailyMinRounds} 回合` : '未通关'}</div>
                                     <div class="text-[10px] text-slate-400 whitespace-nowrap">今日记录</div>`;
                    } else if (currentLeaderboardTab === 'skill_prof') {
                        const cnt = item.topSkillProf || 0;
                        const sc = item.skillTierCounts || [0, 0, 0, 0];
                        let tierLbl = '未入门';
                        for (let ti = SKILL_PROF_TIERS.length - 1; ti >= 0; ti--) {
                            if (cnt >= SKILL_PROF_TIERS[ti].min) { tierLbl = SKILL_PROF_TIERS[ti].label; break; }
                        }
                        const distParts = [];
                        if (sc[3] > 0) distParts.push(`出神入化×${sc[3]}`);
                        if (sc[2] > 0) distParts.push(`大成×${sc[2]}`);
                        if (sc[1] > 0) distParts.push(`熟练×${sc[1]}`);
                        if (sc[0] > 0) distParts.push(`生疏×${sc[0]}`);
                        const distText = distParts.length > 0 ? `<div class="text-[10px] text-slate-400 mt-0.5">段位分布：${distParts.join(' · ')}</div>` : '';
                        subLine = cnt > 0
                            ? `<span class="inline-block px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-500/40 text-[10px] mr-1">最高：【${item.topSkillName || '未知'}】</span><span>${tierLbl}</span>${distText}`
                            : '暂未提升公共技能熟练度';
                        rightHtml = '<div class="text-xs font-black text-sky-400 whitespace-nowrap">📘 ' + (cnt > 0 ? cnt.toLocaleString() : '0') + ' 次</div><div class="text-[10px] text-amber-300 whitespace-nowrap">' + (sc[3] > 0 ? `出神×${sc[3]}` : (cnt > 0 ? tierLbl : '—')) + '</div>';
                    } else if (currentLeaderboardTab === 'class_prof') {
                        const cnt = item.topClassProf || 0;
                        const cc = item.classTierCounts || [0, 0, 0];
                        let starLbl = '0星';
                        for (let ci = CLASS_PROF_TIERS.length - 1; ci >= 0; ci--) {
                            if (cnt >= CLASS_PROF_TIERS[ci].min) { starLbl = CLASS_PROF_TIERS[ci].label; break; }
                        }
                        const distParts = [];
                        if (cc[2] > 0) distParts.push(`★★★3星×${cc[2]}`);
                        if (cc[1] > 0) distParts.push(`★★2星×${cc[1]}`);
                        if (cc[0] > 0) distParts.push(`★1星×${cc[0]}`);
                        const distText = distParts.length > 0 ? `<div class="text-[10px] text-slate-400 mt-0.5">星级分布：${distParts.join(' · ')}</div>` : '';
                        subLine = cnt > 0
                            ? `<span class="inline-block px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/40 text-[10px] mr-1">最高：【${item.topClassName || '未知'}】</span><span>${starLbl}</span>${distText}`
                            : '暂未提升职业熟练度';
                        rightHtml = '<div class="text-xs font-black text-purple-300 whitespace-nowrap">🎓 ' + (cnt > 0 ? cnt.toLocaleString() : '0') + ' 次</div><div class="text-[10px] text-amber-300 whitespace-nowrap">' + (cc[2] > 0 ? `3星×${cc[2]}` : (cnt > 0 ? starLbl : '—')) + '</div>';
                    } else if (currentLeaderboardTab === 'ach') {
                        subLine = item.stageProgressLabel || '冒险探索中';
                        rightHtml = `<div class="text-xs font-black text-amber-400 whitespace-nowrap">🏆 ${item.achievementCount || 0} 项</div>
                                     <div class="text-[10px] text-slate-400 whitespace-nowrap">成就进度</div>`;
                    } else if (currentLeaderboardTab === 'damage') {
                        const dStat = getPlayerChallengeStatForDiff(item, 'damage', 'all');
                        const diffLabel = DIFF_NAME_MAP[dStat.diffId] || '普通';
                        const stgNum = dStat.maxStage || 1;
                        subLine = dStat.maxDamage > 0
                            ? `<span class="inline-block whitespace-nowrap px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[10px] mr-1">${diffLabel}·第${stgNum}/4关</span><span class="whitespace-nowrap">消耗 ${dStat.bestRounds || 1} 回合</span>`
                            : `尚未参与${currentLeaderboardDiff === 'all' ? '' : `【${diffLabel}】`}伤害挑战`;
                        rightHtml = `<div class="text-xs font-black text-rose-400 whitespace-nowrap">⚡ ${dStat.maxDamage > 0 ? `第${stgNum}/4关 · ${dStat.bestRounds || 1}回合` : '无记录'}</div>
                                     <div class="text-[10px] text-amber-300 font-semibold whitespace-nowrap">💥 伤害 ${formatCompactNumber(dStat.maxDamage)}</div>`;
                    } else {
                        const sStat = getPlayerChallengeStatForDiff(item, 'survival', 'all');
                        const diffLabel = DIFF_NAME_MAP[sStat.diffId] || '普通';
                        const stgNum = sStat.maxStage || 1;
                        subLine = sStat.maxRounds > 0
                            ? `<span class="inline-block whitespace-nowrap px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] mr-1">${diffLabel}·第${stgNum}/4关</span><span class="whitespace-nowrap">承伤 ${formatCompactNumber(sStat.totalDamageTaken)}</span>`
                            : `尚未参与${currentLeaderboardDiff === 'all' ? '' : `【${diffLabel}】`}生存挑战`;
                        rightHtml = `<div class="text-xs font-black text-emerald-400 whitespace-nowrap">🛡️ ${sStat.maxRounds || 0} 回合</div>
                                     <div class="text-[10px] text-slate-300 font-semibold whitespace-nowrap">${sStat.maxRounds > 0 ? `第 ${stgNum}/4 关 · 承伤 ${formatCompactNumber(sStat.totalDamageTaken)}` : '无记录'}</div>`;
                    }

                    return `
                        <div class="p-3 rounded-xl border ${rankColor} ${meHighlight} flex items-center justify-between gap-2 transition">
                            <div class="flex items-center space-x-2.5 flex-1 min-w-0">
                                <div class="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-xs font-black ${rank <= 3 ? 'text-amber-400 text-base' : 'text-slate-400'} flex-shrink-0">
                                    ${rankBadge}
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div class="flex flex-wrap items-center gap-1">
                                        <span class="text-xs font-black ${item.isMe ? 'text-sky-300' : 'text-slate-100'} truncate max-w-full">${item.playerName}${item.isMe ? ' (我)' : ''}</span>
                                        ${titleHtml}
                                    </div>
                                    <p class="text-[11px] text-amber-400/90 mt-0.5 leading-snug">${subLine}</p>
                                </div>
                            </div>
                            <div class="text-right flex-shrink-0">
                                ${rightHtml}
                            </div>
                        </div>
                    `;
                }).join('');
            }

            window.__openAndFetchLeaderboard = async (defaultTab = null) => {
                if (defaultTab) currentLeaderboardTab = defaultTab;
                const statusEl = document.getElementById('leaderboard-status-text');
                statusEl.textContent = '🔄 正在同步并拉取全服联机排行榜...';

                const myAchCount = ACHIEVEMENTS.filter(a => state.unlockedAchievements[a.id]).length;
                const myStageSummary = computeStageProgressSummary(state.stageClearRecords);
                const myTopSkill = getTopSkillProfSummary(state.skillProficiency);
                const myTopClass = getTopClassProfSummary(state.classProficiency);
                const myChal = state.challengeRecords || {
                    damage: { maxDamage: 0, bestRounds: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                    survival: { maxRounds: 0, totalDamageTaken: 0, maxStage: 0, diffId: 'normal', byDiff: {} },
                    endless: { maxFloor: 0, diffId: 'normal', byDiff: {} }
                };
                const myName = state.userAccount ? getPlayerDisplayName() : '未登录游客（仅本地预览）';
                const normKey = (s) => (s ? String(s).trim().toLowerCase() : '');
                const mergeLeaderboardRow = (a, b) => {
                    if (!a) return b;
                    if (!b) return a;
                    const bestChal = mergeBestChallengeRecords(a.challengeRecords, b.challengeRecords);
                    const todayKey = getDailyChallengeMods().dateStr;
                    const aDailyOk = a.dailyClearDate === todayKey && (a.dailyMinRounds || 0) > 0;
                    const bDailyOk = b.dailyClearDate === todayKey && (b.dailyMinRounds || 0) > 0;
                    const bestDailyRounds = (aDailyOk && bDailyOk)
                        ? Math.min(a.dailyMinRounds, b.dailyMinRounds)
                        : (aDailyOk ? a.dailyMinRounds : (bDailyOk ? b.dailyMinRounds : 0));
                    const pickNonFreeClass = (...ids) => ids.find(id => id && id !== 'freelancer') || 'freelancer';
                    return {
                        playerName: a.isMe ? (a.playerName || b.playerName) : (b.playerName || a.playerName),
                        achievementCount: Math.max(a.achievementCount || 0, b.achievementCount || 0),
                        stageScore: Math.max(a.stageScore || 0, b.stageScore || 0),
                        stageProgressLabel: (a.stageScore || 0) >= (b.stageScore || 0) ? a.stageProgressLabel : b.stageProgressLabel,
                        clearedBadgesCount: Math.max(a.clearedBadgesCount || 0, b.clearedBadgesCount || 0),
                        challengeRecords: bestChal,
                        damageMax: bestChal.damage?.maxDamage || 0,
                        damageRounds: bestChal.damage?.bestRounds || 0,
                        damageStage: bestChal.damage?.maxStage || 0,
                        damageDiff: bestChal.damage?.diffId || 'normal',
                        survivalRounds: bestChal.survival?.maxRounds || 0,
                        survivalDamageTaken: bestChal.survival?.totalDamageTaken || 0,
                        survivalStage: bestChal.survival?.maxStage || 0,
                        survivalDiff: bestChal.survival?.diffId || 'normal',
                        endlessMaxFloor: bestChal.endless?.maxFloor || 0,
                        endlessDiff: bestChal.endless?.diffId || 'normal',
                        dailyClearDate: (aDailyOk || bDailyOk) ? todayKey : (a.dailyClearDate || b.dailyClearDate || null),
                        dailyMinRounds: bestDailyRounds,
                        equippedAchievementId: a.equippedAchievementId || b.equippedAchievementId || null,
                        topSkillId: (a.topSkillProf || 0) >= (b.topSkillProf || 0) ? a.topSkillId : b.topSkillId,
                        topSkillName: (a.topSkillProf || 0) >= (b.topSkillProf || 0) ? a.topSkillName : b.topSkillName,
                        topSkillProf: Math.max(a.topSkillProf || 0, b.topSkillProf || 0),
                        skillTierCounts: (a.skillProfTotal || 0) >= (b.skillProfTotal || 0) ? a.skillTierCounts : b.skillTierCounts,
                        skillProfTotal: Math.max(a.skillProfTotal || 0, b.skillProfTotal || 0),
                        topClassId: (a.topClassProf || 0) >= (b.topClassProf || 0) ? a.topClassId : b.topClassId,
                        topClassName: (a.topClassProf || 0) >= (b.topClassProf || 0) ? a.topClassName : b.topClassName,
                        topClassProf: Math.max(a.topClassProf || 0, b.topClassProf || 0),
                        classTierCounts: (a.classProfTotal || 0) >= (b.classProfTotal || 0) ? a.classTierCounts : b.classTierCounts,
                        classProfTotal: Math.max(a.classProfTotal || 0, b.classProfTotal || 0),
                        currentClassId: pickNonFreeClass(a.currentClassId, b.currentClassId, bestChal.endless?.classId, bestChal.damage?.classId, bestChal.survival?.classId, a.topClassId, b.topClassId),
                        isMe: !!(a.isMe || b.isMe)
                    };
                };

                const myInitClassId = (state.run && state.run.player && state.run.player.classId)
                    || (state.selectedClassId && state.selectedClassId !== 'freelancer' ? state.selectedClassId : null)
                    || myChal.endless?.classId || myChal.damage?.classId || myChal.survival?.classId
                    || (myTopClass && myTopClass.count > 0 ? myTopClass.id : null)
                    || 'freelancer';

                const playersMap = new Map();
                playersMap.set('ME_LOCAL', {
                    playerName: myName,
                    achievementCount: myAchCount,
                    stageScore: myStageSummary.totalScore,
                    stageProgressLabel: myStageSummary.bestLabel,
                    clearedBadgesCount: myStageSummary.clearedBadgesCount,
                    challengeRecords: myChal,
                    damageMax: myChal.damage?.maxDamage || 0,
                    damageRounds: myChal.damage?.bestRounds || 0,
                    damageStage: myChal.damage?.maxStage || 0,
                    damageDiff: myChal.damage?.diffId || 'normal',
                    survivalRounds: myChal.survival?.maxRounds || 0,
                    survivalDamageTaken: myChal.survival?.totalDamageTaken || 0,
                    survivalStage: myChal.survival?.maxStage || 0,
                    survivalDiff: myChal.survival?.diffId || 'normal',
                    endlessMaxFloor: myChal.endless?.maxFloor || 0,
                    endlessDiff: myChal.endless?.diffId || 'normal',
                    dailyClearDate: myChal.daily?.dateStr || null,
                    dailyMinRounds: myChal.daily?.minRounds || 0,
                    equippedAchievementId: state.equippedAchievementId,
                    topSkillId: myTopSkill.id,
                    topSkillName: myTopSkill.name,
                    topSkillProf: myTopSkill.count,
                    skillTierCounts: computeSkillProfTierSummary(state.skillProficiency).counts,
                    skillProfTotal: computeSkillProfTierSummary(state.skillProficiency).total,
                    topClassId: myTopClass.id,
                    topClassName: myTopClass.name,
                    topClassProf: myTopClass.count,
                    classTierCounts: computeClassProfTierSummary(state.classProficiency).counts,
                    classProfTotal: computeClassProfTierSummary(state.classProficiency).total,
                    currentClassId: myInitClassId,
                    isMe: true
                });

                try {
                    const authedUser = await ensureCloudAuth();
                    const activeAuthUser = authedUser || auth.currentUser;
                    const myCloudDocId = (activeAuthUser && !activeAuthUser.isAnonymous)
                        ? activeAuthUser.uid
                        : (state.userAccount ? `acc_${encodeURIComponent(state.userAccount)}` : null);
                    const myAccountDocId = state.userAccount ? `acc_${encodeURIComponent(state.userAccount)}` : null;
                    const myAccNorm = normKey(state.userAccount);
                    const myNameNorm = state.userAccount ? normKey(myName) : '';

                    if (state.userAccount && typeof window.__syncToCloud === 'function') {
                        await window.__syncToCloud({
                            unlockedClasses: state.unlockedClasses,
                            bestiaryStatus: state.bestiaryStatus,
                            roadBestiaryStatus: state.roadBestiaryStatus,
                            unlockedAchievements: state.unlockedAchievements,
                            stageClearRecords: state.stageClearRecords,
                            challengeRecords: state.challengeRecords,
                            equippedAchievementId: state.equippedAchievementId,
                            highTierClassUnlocked: state.highTierClassUnlocked,
                            medals: state.medals || 0,
                            medalClaimed: state.medalClaimed || {},
                            skillBestiaryStatus: state.skillBestiaryStatus || {},
                            skillProficiency: state.skillProficiency || {},
                            classProficiency: state.classProficiency || {},
                            customTitles: state.customTitles || []
                        });
                    }
                    const snap = await getDocs(collection(db, 'users'));
                    snap.forEach(docSnap => {
                        const d = docSnap.data();
                        if (!d || !d.playerName) return;
                        const pName = d.playerName;
                        const achCnt = typeof d.achievementCount === 'number'
                            ? d.achievementCount
                            : Object.keys(d.unlockedAchievements || {}).filter(k => d.unlockedAchievements[k]).length;
                        const stSum = computeStageProgressSummary(d.stageClearRecords);
                        const dMax = d.damageMax || d.challengeRecords?.damage?.maxDamage || 0;
                        const dRds = d.damageRounds || d.challengeRecords?.damage?.bestRounds || 0;
                        const dStg = d.damageStage || d.challengeRecords?.damage?.maxStage || (dMax > 0 ? 1 : 0);
                        const dDiff = d.damageDiff || d.challengeRecords?.damage?.diffId || 'normal';
                        const sRds = d.survivalRounds || d.challengeRecords?.survival?.maxRounds || 0;
                        const sTaken = d.survivalDamageTaken || d.challengeRecords?.survival?.totalDamageTaken || 0;
                        const sStg = d.survivalStage || d.challengeRecords?.survival?.maxStage || (sRds > 0 ? 1 : 0);
                        const sDiff = d.survivalDiff || d.challengeRecords?.survival?.diffId || 'normal';
                        const eFl = d.endlessMaxFloor || d.challengeRecords?.endless?.maxFloor || 0;
                        const eDiff = d.endlessDiff || d.challengeRecords?.endless?.diffId || 'normal';

                        const cloudChalObj = {
                            ...(d.challengeRecords || {}),
                            damage: d.challengeRecords?.damage || { maxDamage: dMax, bestRounds: dRds, maxStage: dStg, diffId: dDiff, byDiff: {} },
                            survival: d.challengeRecords?.survival || { maxRounds: sRds, totalDamageTaken: sTaken, maxStage: sStg, diffId: sDiff, byDiff: {} },
                            endless: d.challengeRecords?.endless || { maxFloor: eFl, diffId: eDiff, byDiff: {} },
                            daily: d.challengeRecords?.daily || (d.dailyClearDate ? { dateStr: d.dailyClearDate, minRounds: d.dailyMinRounds || 0 } : null)
                        };

                        const cTopSk = d.topSkillProf ? { id: d.topSkillId, name: d.topSkillName, count: d.topSkillProf } : getTopSkillProfSummary(d.skillProficiency);
                        const cTopCl = d.topClassProf ? { id: d.topClassId, name: d.topClassName, count: d.topClassProf } : getTopClassProfSummary(d.classProficiency);
                        const docAccNorm = normKey(d.accountName || (docSnap.id.startsWith('acc_') ? decodeURIComponent(docSnap.id.slice(4)) : ''));
                        const docNameNorm = normKey(pName);
                        const isCurrentUser = !!(
                            (myCloudDocId && docSnap.id === myCloudDocId)
                            || (myAccountDocId && docSnap.id === myAccountDocId)
                            || (myAccNorm && docAccNorm && myAccNorm === docAccNorm)
                            || (myNameNorm && docNameNorm && myNameNorm === docNameNorm)
                        );
                        const cloudRow = {
                            playerName: pName,
                            achievementCount: achCnt,
                            stageScore: stSum.totalScore,
                            stageProgressLabel: stSum.bestLabel,
                            clearedBadgesCount: stSum.clearedBadgesCount,
                            challengeRecords: cloudChalObj,
                            damageMax: dMax,
                            damageRounds: dRds,
                            damageStage: dStg,
                            damageDiff: dDiff,
                            survivalRounds: sRds,
                            survivalDamageTaken: sTaken,
                            survivalStage: sStg,
                            survivalDiff: sDiff,
                            endlessMaxFloor: eFl,
                            endlessDiff: eDiff,
                            dailyClearDate: d.dailyClearDate || null,
                            dailyMinRounds: d.dailyMinRounds || 0,
                            equippedAchievementId: d.equippedAchievementId || null,
                            topSkillId: cTopSk.id,
                            topSkillName: cTopSk.name,
                            topSkillProf: cTopSk.count,
                            skillTierCounts: computeSkillProfTierSummary(d.skillProficiency).counts,
                            skillProfTotal: computeSkillProfTierSummary(d.skillProficiency).total,
                            topClassId: cTopCl.id,
                            topClassName: cTopCl.name,
                            topClassProf: cTopCl.count,
                            classTierCounts: computeClassProfTierSummary(d.classProficiency).counts,
                            classProfTotal: computeClassProfTierSummary(d.classProficiency).total,
                            currentClassId: (d.currentClassId && d.currentClassId !== 'freelancer')
                                ? d.currentClassId
                                : (cloudChalObj.endless?.classId || cloudChalObj.damage?.classId || cloudChalObj.survival?.classId || (cTopCl.count > 0 ? cTopCl.id : null) || d.classId || 'freelancer'),
                            isMe: isCurrentUser
                        };
                        if (isCurrentUser) {
                            const mergedMe = mergeLeaderboardRow(playersMap.get('ME_LOCAL'), cloudRow);
                            state.challengeRecords = mergedMe.challengeRecords;
                            playersMap.set('ME_LOCAL', mergedMe);
                        } else {
                            const dedupKey = docAccNorm || docNameNorm || docSnap.id;
                            playersMap.set(dedupKey, mergeLeaderboardRow(playersMap.get(dedupKey), cloudRow));
                        }
                    });

                    if (state.userAccount) {
                        savePersistedGameData(false);
                    }
                    statusEl.textContent = `✅ 全服数据已实时同步（共 ${playersMap.size} 位冒险者上榜）`;
                } catch (e) {
                    statusEl.textContent = '⚠️ 当前处于离线/受限网络，仅显示本机进度';
                }

                cachedLeaderboardPlayers = Array.from(playersMap.values());
                // 自动检测当前登录玩家是否登顶无限榜 / 伤害榜 / 生存榜并解锁对应世界第一称号
                if (state.userAccount && cachedLeaderboardPlayers.length > 0) {
                    const newlyRankAch = [];
                    const endTop = [...cachedLeaderboardPlayers].filter(x => (x.endlessMaxFloor || 0) > 0).sort((a, b) => {
                        const rA = { maxFloor: a.endlessMaxFloor, diffId: a.endlessDiff };
                        const rB = { maxFloor: b.endlessMaxFloor, diffId: b.endlessDiff };
                        return isBetterEndlessRecord(rB, rA, true) ? 1 : (isBetterEndlessRecord(rA, rB, true) ? -1 : 0);
                    })[0];
                    if (endTop && endTop.isMe) unlockAchievement('ach_rank_endless', newlyRankAch);
                    const dmgTop = [...cachedLeaderboardPlayers].filter(x => (x.damageMax || 0) > 0).sort((a, b) => {
                        const rA = { maxDamage: a.damageMax, bestRounds: a.damageRounds, maxStage: a.damageStage, diffId: a.damageDiff };
                        const rB = { maxDamage: b.damageMax, bestRounds: b.damageRounds, maxStage: b.damageStage, diffId: b.damageDiff };
                        return isBetterDamageRecord(rB, rA, true) ? 1 : (isBetterDamageRecord(rA, rB, true) ? -1 : 0);
                    })[0];
                    if (dmgTop && dmgTop.isMe) unlockAchievement('ach_rank_damage', newlyRankAch);
                    const survTop = [...cachedLeaderboardPlayers].filter(x => (x.survivalRounds || 0) > 0).sort((a, b) => {
                        const rA = { maxRounds: a.survivalRounds, totalDamageTaken: a.survivalDamageTaken, maxStage: a.survivalStage, diffId: a.survivalDiff };
                        const rB = { maxRounds: b.survivalRounds, totalDamageTaken: b.survivalDamageTaken, maxStage: b.survivalStage, diffId: b.survivalDiff };
                        return isBetterSurvivalRecord(rB, rA, true) ? 1 : (isBetterSurvivalRecord(rA, rB, true) ? -1 : 0);
                    })[0];
                    if (survTop && survTop.isMe) unlockAchievement('ach_rank_survival', newlyRankAch);
                    if (newlyRankAch.length > 0) {
                        savePersistedGameData(false);
                        showToast(`👑 恭喜登顶全服榜首，解锁专属成就：${newlyRankAch.join('、')}！`);
                    }
                }
                renderLeaderboardList();
            };

            document.getElementById('tab-rank-stage').onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'stage'; renderLeaderboardList();
            };
            const tabEnd = document.getElementById('tab-rank-endless');
            if (tabEnd) tabEnd.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'endless'; renderLeaderboardList();
            };
            document.getElementById('tab-rank-ach').onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'ach'; renderLeaderboardList();
            };
            const tabDmg = document.getElementById('tab-rank-damage');
            if (tabDmg) tabDmg.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'damage'; renderLeaderboardList();
            };
            const tabSurv = document.getElementById('tab-rank-survival');
            if (tabSurv) tabSurv.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'survival'; renderLeaderboardList();
            };
            const tabDailyRank = document.getElementById('tab-rank-daily');
            if (tabDailyRank) tabDailyRank.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'daily'; renderLeaderboardList();
            };
            const tabSkRank = document.getElementById('tab-rank-skill');
            if (tabSkRank) tabSkRank.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'skill_prof'; renderLeaderboardList();
            };
            const tabClRank = document.getElementById('tab-rank-class');
            if (tabClRank) tabClRank.onclick = () => {
                playClickSfx(); currentLeaderboardTab = 'class_prof'; renderLeaderboardList();
            };
            document.querySelectorAll('.btn-lb-diff').forEach(btn => {
                btn.onclick = () => {
                    playClickSfx();
                    currentLeaderboardDiff = btn.getAttribute('data-lb-diff') || 'all';
                    renderLeaderboardList();
                };
            });
            const algoToggleBtn = document.getElementById('btn-toggle-rank-algo');
            if (algoToggleBtn) {
                algoToggleBtn.onclick = () => {
                    playClickSfx();
                    const pEl = document.getElementById('rank-algo-panel');
                    if (pEl) {
                        const hidden = pEl.classList.toggle('hidden');
                        algoToggleBtn.textContent = hidden ? '📐 排名算法 ▾' : '📐 排名算法 ▴';
                    }
                };
            }
            // =========================================================================
            // 九、 实时联机 PvP 系统（在线列表 / 1v1·2v2 邀请 / 10级10书准备 / 战斗 / 日月榜）
            // =========================================================================
            function getPvpMyId() {
                if (auth.currentUser && !auth.currentUser.isAnonymous) return auth.currentUser.uid;
                if (state.userAccount) return `acc_${encodeURIComponent(state.userAccount)}`;
                try {
                    let gid = localStorage.getItem('RG_PVP_GUEST_ID');
                    if (!gid) {
                        gid = 'guest_' + Math.random().toString(36).slice(2, 8);
                        localStorage.setItem('RG_PVP_GUEST_ID', gid);
                    }
                    return gid;
                } catch (e) {
                    return 'guest_temp';
                }
            }

            function getPvpMyName() {
                if (state.userAccount) return getPlayerDisplayName();
                return '游客_' + getPvpMyId().slice(-4);
            }

            function getTodayDateKey() {
                const n = new Date();
                return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
            }

            function getThisMonthKey() {
                const n = new Date();
                return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
            }

            const pvpState = {
                view: 'lobby', // 'lobby' | 'room'
                lobbyTab: 'online', // 'online' | 'rank'
                rankPeriod: 'daily', // 'daily' | 'monthly'
                inviteMode: '1v1', // '1v1' | '2v2'
                onlinePlayers: [],
                roomId: null,
                roomData: null,
                roomUnsub: null,
                inviteUnsub: null,
                pendingInvite: null,
                prepBookMode: null, // 'learn' | 'upgrade' | null
                selectedTargetId: null,
                recordedWinRoomId: null,
                rankList: []
            };

            // 1. 在线心跳（使用 Firestore 服务端时间防客户端时钟偏差，每 25 秒上报一次，75 秒内活跃显示在线）
            let _lastOnlineHeartbeatId = null;
            async function sendOnlineHeartbeat() {
                try {
                    await ensureCloudAuth();
                    const myId = getPvpMyId();
                    if (_lastOnlineHeartbeatId && _lastOnlineHeartbeatId !== myId) {
                        const staleId = _lastOnlineHeartbeatId;
                        deleteDoc(doc(db, 'pvp_online', staleId)).catch(() => {});
                    }
                    _lastOnlineHeartbeatId = myId;
                    await setDoc(doc(db, 'pvp_online', myId), {
                        playerId: myId,
                        playerName: getPvpMyName(),
                        titleId: state.equippedAchievementId || null,
                        status: pvpState.roomId ? (pvpState.roomData?.phase === 'battle' ? 'in_battle' : 'in_room') : 'idle',
                        lastSeen: Date.now(),
                        serverLastSeen: serverTimestamp()
                    }, { merge: true });
                } catch (e) {}
            }

            function cleanupMyOnlinePresence() {
                try {
                    const myId = _lastOnlineHeartbeatId || getPvpMyId();
                    if (myId) deleteDoc(doc(db, 'pvp_online', myId)).catch(() => {});
                } catch (e) {}
            }
            window.addEventListener('pagehide', cleanupMyOnlinePresence);
            window.addEventListener('beforeunload', cleanupMyOnlinePresence);
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) sendOnlineHeartbeat();
            });

            // 2. 监听发给自己的实时邀请
            async function startListenMyInvites() {
                await ensureCloudAuth();
                const myId = getPvpMyId();
                if (pvpState.inviteUnsub) pvpState.inviteUnsub();
                pvpState.inviteUnsub = onSnapshot(doc(db, 'pvp_invites', myId), (snap) => {
                    const banner = document.getElementById('pvp-invite-banner');
                    if (!snap.exists()) {
                        if (banner) banner.classList.add('hidden');
                        return;
                    }
                    const inv = snap.data();
                    const isFresh = inv && inv.status === 'pending' && (Date.now() - (inv.createdAt || 0) < 65000);
                    if (isFresh && inv.roomId && inv.roomId !== pvpState.roomId) {
                        pvpState.pendingInvite = inv;
                        document.getElementById('pvp-invite-mode-badge').textContent = inv.mode === '2v2' ? '2v2 组队切磋' : '1v1 单挑切磋';
                        document.getElementById('pvp-invite-text').textContent = `【${inv.fromName}】邀请你加入房间 ${inv.roomId} 进行 ${inv.mode} 切磋！`;
                        if (banner) banner.classList.remove('hidden');
                        playBattleSfx('levelup');
                    } else {
                        if (banner) banner.classList.add('hidden');
                    }
                });
            }

            // 延时启动心跳与邀请监听
            setTimeout(() => {
                sendOnlineHeartbeat();
                startListenMyInvites();
                setInterval(() => {
                    if (!document.hidden) sendOnlineHeartbeat();
                }, 25000);
            }, 1500);

            document.getElementById('btn-pvp-decline-invite').onclick = async () => {
                playClickSfx();
                document.getElementById('pvp-invite-banner').classList.add('hidden');
                try {
                    await setDoc(doc(db, 'pvp_invites', getPvpMyId()), { status: 'declined' }, { merge: true });
                } catch (e) {}
                pvpState.pendingInvite = null;
            };

            document.getElementById('btn-pvp-accept-invite').onclick = async () => {
                playClickSfx();
                document.getElementById('pvp-invite-banner').classList.add('hidden');
                const inv = pvpState.pendingInvite;
                pvpState.pendingInvite = null;
                if (!inv || !inv.roomId) return;
                try {
                    await setDoc(doc(db, 'pvp_invites', getPvpMyId()), { status: 'accepted' }, { merge: true });
                } catch (e) {}
                document.getElementById('pvp-modal').classList.remove('hidden');
                await joinPvpRoom(inv.roomId);
            };

            // 3. 构建 PvP 角色初始数据（Lv.10 + 满级自由点 + 10本自选书）
            function buildPvpPlayerData(classId = 'freelancer', team = 'A') {
                const cls = getClassConfig(classId);
                const allowedLvs = getClassAllowedStartLevels(cls.id);
                const baseStartLv = Math.max(1, ...(allowedLvs || [1]));
                const pvpLv = baseStartLv + 10; // 在职业熟练度解锁的入场等级基础上固定 +10 级！
                const lvUps = Math.max(0, pvpLv - 1);
                const tempP = initPlayerStats(null, classId, pvpLv);
                const dimPerLv = (cls.isHighTier || cls.isAdvanced) ? 2 : 1;
                const freePerLv = cls.isHighTier ? 10 : (cls.isAdvanced ? 7 : 5);
                tempP.level = pvpLv;
                tempP.str = cls.initDims.str + lvUps * dimPerLv;
                tempP.vit = cls.initDims.vit + lvUps * dimPerLv;
                tempP.agi = cls.initDims.agi + lvUps * dimPerLv;
                tempP.int = cls.initDims.int + lvUps * dimPerLv;
                tempP.wis = cls.initDims.wis + lvUps * dimPerLv;
                tempP.bonusHp = lvUps * 100;
                tempP.freePoints = lvUps * freePerLv;
                tempP.ignoreAchievements = true;
                const d = computePlayerDerived(tempP);

                return {
                    id: getPvpMyId(),
                    ignoreAchievements: true,
                    name: getPvpMyName(),
                    titleId: state.equippedAchievementId || null,
                    team,
                    ready: false,
                    classId: cls.id,
                    className: cls.name,
                    energyName: cls.energyName,
                    level: pvpLv,
                    str: tempP.str,
                    vit: tempP.vit,
                    agi: tempP.agi,
                    int: tempP.int,
                    wis: tempP.wis,
                    bonusHp: tempP.bonusHp,
                    bonusMp: 0,
                    bonusAtk: 0,
                    bonusDef: 0,
                    bonusSpd: 0,
                    bonusSpi: 0,
                    freePoints: tempP.freePoints,
                    selectBooksLeft: 10,
                    learnedSkills: tempP.learnedSkills,
                    hp: d.maxHp,
                    maxHp: d.maxHp,
                    mp: d.maxMp,
                    maxMp: d.maxMp,
                    atk: d.atk,
                    def: d.def,
                    spd: d.spd,
                    spi: d.spi,
                    hit: d.hit,
                    eva: d.eva,
                    shield: 0,
                    shieldDef: 0,
                    defStance: false,
                    thornsTurns: 0,
                    thornsLv: 1,
                    stealthTurns: cls.id === 'assassin' || cls.id === 'shadow_assassin' ? 1 : 0,
                    frenzyTurns: 0,
                    frenzyAtkPct: 0,
                    empowerPct: 0,
                    bleedStacks: 0,
                    bleedDmg: 0,
                    poisonStacks: 0,
                    erosionStacks: 0,
                    erosionTurns: 0,
                    speedAcc: 0,
                    actionsLeft: 0,
                    skipNextTurn: false,
                    chainLinked: false,
                    holyHealTurns: 0,
                    holyHealVal: 0,
                    rapidReloadCharges: 0,
                    swordHeartUsedThisRound: false,
                    swordMarkStacks: 0,
                    empowerStacks: 0,
                    meditationSpiPct: 0,
                    shadowFlurrySpiPct: 0,
                    thornsStance: false,
                    bloodthirstTurns: 0,
                    bloodthirstPct: 0,
                    heavyWoundTurns: 0
                };
            }

            function recalcPvpPlayerDerived(pl) {
                const d = computePlayerDerived({
                    ...pl,
                    ignoreAchievements: true,
                    talentId: null,
                    talentIds: [],
                    spdPctBonus: 0,
                    expMultBonus: 0
                });
                pl.maxHp = d.maxHp;
                pl.maxMp = d.maxMp;
                pl.hp = d.maxHp;
                pl.mp = d.maxMp;
                pl.atk = d.atk;
                pl.def = d.def;
                pl.spd = d.spd;
                pl.spi = d.spi;
                pl.hit = d.hit;
                pl.eva = d.eva;
            }

            // 4. 拉取在线玩家列表（基于服务端时间戳过滤，拦截未来时钟僵尸号并自动清理过期记录）
            async function fetchOnlinePlayers() {
                try {
                    await ensureCloudAuth();
                    await sendOnlineHeartbeat();
                    const snap = await getDocs(collection(db, 'pvp_online'));
                    const myId = getPvpMyId();
                    const readServerMs = (val) => {
                        if (!val) return 0;
                        if (typeof val.toMillis === 'function') return val.toMillis();
                        if (typeof val.seconds === 'number') return val.seconds * 1000;
                        return 0;
                    };
                    let serverNow = Date.now();
                    snap.forEach(docSnap => {
                        if (docSnap.id === myId) {
                            const ms = readServerMs(docSnap.data()?.serverLastSeen);
                            if (ms > 0) serverNow = ms;
                        }
                    });
                    const list = [];
                    let cleanedCount = 0;
                    snap.forEach(docSnap => {
                        const d = docSnap.data();
                        if (!d || !d.playerId) return;
                        const srvMs = readServerMs(d.serverLastSeen);
                        const effTs = srvMs > 0 ? srvMs : (Number(d.lastSeen) || 0);
                        const age = serverNow - effTs;
                        const isValidOnline = effTs > 0 && age >= -10000 && age < 75000;
                        if (isValidOnline || d.playerId === myId) {
                            list.push({ ...d, _effLastSeen: effTs, isMe: d.playerId === myId });
                        } else if (cleanedCount < 20 && (age > 300000 || (srvMs === 0 && age < -60000))) {
                            cleanedCount += 1;
                            deleteDoc(doc(db, 'pvp_online', docSnap.id)).catch(() => {});
                        }
                    });
                    list.sort((a, b) => (a.isMe ? -1 : (b.isMe ? 1 : ((b._effLastSeen || 0) - (a._effLastSeen || 0)))));
                    pvpState.onlinePlayers = list;
                } catch (e) {
                    pvpState.onlinePlayers = [];
                }
            }

            // 5. 拉取每日 / 每月切磋胜场排行榜
            async function fetchPvpLeaderboard() {
                try {
                    await ensureCloudAuth();
                    const snap = await getDocs(collection(db, 'pvp_leaderboard'));
                    const today = getTodayDateKey();
                    const month = getThisMonthKey();
                    const myId = getPvpMyId();
                    const arr = [];
                    snap.forEach(docSnap => {
                        const d = docSnap.data();
                        if (!d || !d.playerName) return;
                        const dWins = d.dailyDate === today ? (d.dailyWins || 0) : 0;
                        const mWins = d.monthlyKey === month ? (d.monthlyWins || 0) : 0;
                        arr.push({
                            playerId: docSnap.id,
                            playerName: d.playerName,
                            titleId: d.titleId || null,
                            dailyWins: dWins,
                            monthlyWins: mWins,
                            totalWins: d.totalWins || 0,
                            isMe: docSnap.id === myId
                        });
                    });
                    pvpState.rankList = arr;
                } catch (e) {
                    pvpState.rankList = [];
                }
            }

            // 6. 记录切磋胜场（每日 +1、每月 +1）
            async function recordMyPvpVictory(roomId) {
                if (pvpState.recordedWinRoomId === roomId) return;
                pvpState.recordedWinRoomId = roomId;
                try {
                    await ensureCloudAuth();
                    const myId = getPvpMyId();
                    const ref = doc(db, 'pvp_leaderboard', myId);
                    const snap = await getDoc(ref);
                    const today = getTodayDateKey();
                    const month = getThisMonthKey();
                    let dailyWins = 1;
                    let monthlyWins = 1;
                    let totalWins = 1;
                    if (snap.exists()) {
                        const old = snap.data();
                        dailyWins = old.dailyDate === today ? (old.dailyWins || 0) + 1 : 1;
                        monthlyWins = old.monthlyKey === month ? (old.monthlyWins || 0) + 1 : 1;
                        totalWins = (old.totalWins || 0) + 1;
                    }
                    await setDoc(ref, {
                        playerId: myId,
                        playerName: getPvpMyName(),
                        titleId: state.equippedAchievementId || null,
                        dailyDate: today,
                        dailyWins,
                        monthlyKey: month,
                        monthlyWins,
                        totalWins,
                        updatedAt: Date.now()
                    }, { merge: true });
                    showToast(`🏆 切磋胜利！今日胜场 ${dailyWins} / 本月胜场 ${monthlyWins}，已同步至切磋排行榜！`);
                } catch (e) {}
            }

            // 7. 创建房间 / 发送邀请 / 加入房间
            async function createPvpRoom(mode = '1v1', inviteTarget = null) {
                await ensureCloudAuth();
                const roomId = String(Math.floor(1000 + Math.random() * 9000));
                const myId = getPvpMyId();
                const myPlayer = buildPvpPlayerData('freelancer', 'A');
                const roomPayload = {
                    roomId,
                    mode,
                    hostId: myId,
                    phase: 'prep',
                    round: 1,
                    turnPlayerId: null,
                    winnerTeam: null,
                    players: { [myId]: myPlayer },
                    logs: [`⚔️ 房间 ${roomId}（${mode}）已创建，请先选职业、加点并使用 10 本自选技能书！`],
                    updatedAt: Date.now()
                };
                await setDoc(doc(db, 'pvp_rooms', roomId), roomPayload);
                if (inviteTarget) {
                    await sendPvpInvite(inviteTarget.playerId, inviteTarget.playerName, roomId, mode);
                }
                subscribePvpRoom(roomId);
            }

            async function sendPvpInvite(targetId, targetName, roomId, mode) {
                try {
                    await setDoc(doc(db, 'pvp_invites', targetId), {
                        fromId: getPvpMyId(),
                        fromName: getPvpMyName(),
                        roomId,
                        mode,
                        createdAt: Date.now(),
                        status: 'pending'
                    });
                    showToast(`📨 已向【${targetName}】发送 ${mode} 切磋邀请（房间号 ${roomId}）！`);
                } catch (e) {
                    showToast('发送邀请失败，请稍后重试');
                }
            }

            async function joinPvpRoom(roomId) {
                await ensureCloudAuth();
                const cleanId = String(roomId || '').trim();
                if (!cleanId) return showToast('请输入 4 位房间号');
                const ref = doc(db, 'pvp_rooms', cleanId);
                const snap = await getDoc(ref);
                if (!snap.exists()) return showToast(`未找到房间 ${cleanId}，请核对房间号`);
                const data = snap.data();
                const myId = getPvpMyId();
                const playersObj = data.players || {};
                const maxPlayers = data.mode === '2v2' ? 4 : 2;
                if (!playersObj[myId]) {
                    if (data.phase !== 'prep') return showToast('该房间已开战，无法中途加入');
                    const curList = Object.values(playersObj);
                    if (curList.length >= maxPlayers) return showToast('该房间人数已满！');
                    const countA = curList.filter(x => x.team === 'A').length;
                    const countB = curList.filter(x => x.team === 'B').length;
                    const assignTeam = countB < countA ? 'B' : 'A';
                    playersObj[myId] = buildPvpPlayerData('freelancer', assignTeam);
                    await setDoc(ref, {
                        players: playersObj,
                        logs: [...(data.logs || []), `👋 【${getPvpMyName()}】加入了房间（分配至 ${assignTeam} 队）！`].slice(-20),
                        updatedAt: Date.now()
                    }, { merge: true });
                }
                subscribePvpRoom(cleanId);
            }

            function subscribePvpRoom(roomId) {
                if (pvpState.roomUnsub) pvpState.roomUnsub();
                pvpState.roomId = roomId;
                pvpState.view = 'room';
                pvpState.prepBookMode = null;
                pvpState.recordedWinRoomId = null;
                sendOnlineHeartbeat();

                pvpState.roomUnsub = onSnapshot(doc(db, 'pvp_rooms', roomId), async (snap) => {
                    if (!snap.exists()) {
                        showToast('房间已解散');
                        leavePvpRoomLocal();
                        renderPvpModal();
                        return;
                    }
                    const data = snap.data();
                    pvpState.roomData = data;

                    // 检查是否全部人已准备 -> 由房主自动开启对局
                    if (data.phase === 'prep' && data.hostId === getPvpMyId()) {
                        const list = Object.values(data.players || {});
                        const needCount = data.mode === '2v2' ? 4 : 2;
                        const cntA = list.filter(x => x.team === 'A').length;
                        const cntB = list.filter(x => x.team === 'B').length;
                        const allReady = list.length === needCount && cntA === cntB && list.every(x => x.ready);
                        if (allReady) {
                            const initPlayers = JSON.parse(JSON.stringify(data.players || {}));
                            const initLogs = [...(data.logs || []), `🔥 全部玩家准备完毕！切磋正式开始（独立速度槽多动制）！`];
                            const rInfo = startPvpNewRound(initPlayers, 1, initLogs);
                            await setDoc(doc(db, 'pvp_rooms', roomId), {
                                phase: 'battle',
                                round: rInfo.round,
                                refSpd: rInfo.refSpd,
                                turnPlayerId: rInfo.turnPlayerId,
                                players: initPlayers,
                                logs: initLogs.slice(-24),
                                updatedAt: Date.now()
                            }, { merge: true });
                            return;
                        }
                    }

                    // 对局结束时，胜方自动记录每日/每月胜场
                    if (data.phase === 'finished' && data.winnerTeam) {
                        const me = (data.players || {})[getPvpMyId()];
                        if (me && me.team === data.winnerTeam) {
                            playBattleSfx('win');
                            recordMyPvpVictory(roomId);
                        }
                    }

                    renderPvpModal();

                    // 双端同步播放最新一次攻击/技能的视觉特效与飘字
                    if (data.lastActionVfx && data.lastActionVfx.seq && data.lastActionVfx.seq !== pvpState.lastPlayedVfxSeq) {
                        pvpState.lastPlayedVfxSeq = data.lastActionVfx.seq;
                        const vfx = data.lastActionVfx;
                        setTimeout(() => playPvpSyncedVfx(vfx), 50);
                    }
                });
            }
            function playPvpSyncedVfx(vfx) {
                if (!vfx) return;
                const actorRect = getElementCenterRect(`pvp-fighter-${vfx.actorId}`);
                const targetRects = (vfx.targetIds || [])
                    .map(tid => getElementCenterRect(`pvp-fighter-${tid}`))
                    .filter(Boolean);
                const fallbackRect = targetRects[0] || actorRect;

                if (vfx.actionType === 'attack') {
                    const hits = Math.max(1, vfx.hitCount || 1);
                    const sfxKey = vfx.vfxStyle === 'cannon_beam' ? 'cannon_shot'
                        : (vfx.vfxStyle === 'arrow' ? 'arrow_shot' : (vfx.vfxStyle === 'magic_bolt' ? 'magic_bolt' : 'slash_single'));
                    for (let i = 0; i < hits; i++) {
                        setTimeout(() => {
                            playSignatureSfx(sfxKey);
                            playSingleImpactVfx(fallbackRect, vfx.vfxStyle || 'slash', i === 0 ? (vfx.label || '') : '');
                        }, i * 130);
                    }
                    if (vfx.tookDmg) triggerHurtShake();
                } else if (vfx.actionType === 'defend') {
                    playSignatureSfx('shield_up');
                    playSingleImpactVfx(actorRect, 'shield', '🛡️ 防御+100%');
                } else if (vfx.actionType === 'skill' && vfx.skillId) {
                    const useRects = vfx.isSelfOrAlly ? (targetRects.length > 0 ? targetRects : [actorRect]) : targetRects;
                    playPlayerSkillVfxAndSfx(vfx.skillId, useRects, vfx.hitCount || 1, vfx.label || vfx.skillName || '');
                    if (vfx.tookDmg) triggerHurtShake();
                }

                // 给受击/施法卡片加上闪烁或前冲动画
                if (vfx.actorId) {
                    const aEl = document.getElementById(`pvp-fighter-${vfx.actorId}`);
                    if (aEl) {
                        aEl.classList.remove('monster-lunge-anim');
                        void aEl.offsetWidth;
                        aEl.classList.add('monster-lunge-anim');
                    }
                }
                if (vfx.tookDmg && Array.isArray(vfx.targetIds)) {
                    vfx.targetIds.forEach(tid => {
                        const tEl = document.getElementById(`pvp-fighter-${tid}`);
                        if (tEl) {
                            tEl.classList.remove('monster-hit-anim');
                            void tEl.offsetWidth;
                            tEl.classList.add('monster-hit-anim');
                        }
                    });
                }
            }

            function leavePvpRoomLocal() {
                if (pvpState.roomUnsub) {
                    pvpState.roomUnsub();
                    pvpState.roomUnsub = null;
                }
                pvpState.roomId = null;
                pvpState.roomData = null;
                pvpState.view = 'lobby';
                pvpState.selectedTargetId = null;
                sendOnlineHeartbeat();
            }

            // 8. PvP 实时战斗动作提交（普攻 / 防御 / 主动技能）
            // 8A. 计算 PvP 玩家实时战斗属性（完整吃满强化全属性、狂战士燃血、冥想/影狂精神加成）
            function getPvpEffStats(pl) {
                const empMult = 1 + (pl.empowerPct || 0) / 100;
                const frenzyMult = 1 + (pl.frenzyTurns > 0 ? (pl.frenzyAtkPct || 100) / 100 : 0);
                const spiBuffMult = 1 + ((pl.meditationSpiPct || 0) + (pl.shadowFlurrySpiPct || 0)) / 100;
                let berserkAtk = 1.0;
                let berserkSpd = 1.0;
                if (pl.classId === 'berserker') {
                    const lostPct = Math.max(0, Math.min(99, Math.floor(((pl.maxHp - pl.hp) / Math.max(1, pl.maxHp)) * 100)));
                    berserkAtk += (lostPct * 2) / 100;
                    berserkSpd += (lostPct * 1) / 100;
                }
                const tauntMult = pl.tauntDefTurns > 0 ? (pl.tauntDefPct || 50) / 100 : 0;
                const defStanceMult = pl.defStance ? 1.0 : 0;
                const thornsDefMult = pl.thornsStance ? (0.5 * (pl.thornsLv || 1)) : 0;
                return {
                    atk: Math.max(1, Math.round((pl.atk || 1) * empMult * frenzyMult * berserkAtk)),
                    def: Math.max(0, Math.round((pl.def || 0) * empMult * (1 + defStanceMult + tauntMult + thornsDefMult))),
                    spd: Math.max(1, Math.round((pl.spd || 1) * empMult * berserkSpd)),
                    spi: Math.max(0, Math.round((pl.spi || 0) * empMult * spiBuffMult)),
                    hit: Math.max(0, Math.round((pl.hit || 0) * empMult)),
                    eva: Math.max(0, Math.round((pl.eva || 0) * empMult))
                };
            }

            // 8B. PvP 新回合开始：统一结算回合初被动、持续状态，并按【独立速度槽】为每位玩家分配行动次数
            function startPvpNewRound(players, roundNum, logs) {
                let curRound = roundNum;
                let refSpd = 10;
                let turnPlayerId = null;

                for (let safety = 0; safety < 10; safety++) {
                    const alive = Object.values(players).filter(x => x.hp > 0);
                    if (alive.length === 0) break;

                    // 回合初结算（每位存活玩家每回合只结算 1 次，不会因多动重复回血/掉血）
                    alive.forEach(pl => {
                        pl.defStance = false;
                        pl.thornsStance = false;
                        pl.swordHeartUsedThisRound = false;
                        pl.swordMarkStacks = 0;

                        if (hasPlayerClassPassive(pl, 'priest') && !pl.paladinInitDone) {
                            pl.paladinInitDone = true;
                            const palLv = pl.classId === 'summoner' ? 15 : 10;
                            const palShield = 200 * palLv;
                            pl.shield = (pl.shield || 0) + palShield;
                            logs.push(`🛡️ 【${pl.name}】被动【圣骑士】护佑提供 ${palShield} 点护盾！`);
                        }
                        if (hasPlayerClassPassive(pl, 'qigong')) {
                            pl.mp = Math.min(pl.maxMp, pl.mp + Math.round(pl.maxMp * 0.10));
                        }
                        if (pl.classId === 'archmage') {
                            pl.mp = Math.min(pl.maxMp, pl.mp + Math.round(pl.maxMp * 0.10));
                        }
                        if (pl.classId === 'knight') {
                            pl.hp = Math.min(pl.maxHp, pl.hp + Math.round(pl.maxHp * 0.05));
                        }
                        if (pl.classId === 'qi_refining') {
                            const shAdd = Math.round(pl.maxMp * 0.10);
                            pl.shield = (pl.shield || 0) + shAdd;
                            pl.shieldDef = Math.max(pl.shieldDef || 0, Math.round(pl.maxMp * 0.20));
                        }
                        if (pl.holyHealTurns > 0 && pl.holyHealVal > 0) {
                            pl.holyHealTurns -= 1;
                            pl.hp = Math.min(pl.maxHp, pl.hp + pl.holyHealVal);
                            logs.push(`💚 【${pl.name}】【圣愈术】持续回复 +${pl.holyHealVal} 生命！`);
                        }
                        if (pl.bleedStacks > 0) {
                            const bDmg = Math.max(1, Math.round((pl.bleedDmg || 10) * pl.bleedStacks));
                            pl.hp = Math.max(1, pl.hp - bDmg);
                            logs.push(`🩸 【${pl.name}】受流血伤害 -${bDmg}`);
                        }
                        if (pl.erosionTurns > 0 && pl.erosionStacks > 0) {
                            const eDmg = Math.max(1, Math.round((pl.erosionDmg || 25) * pl.erosionStacks));
                            pl.hp = Math.max(1, pl.hp - eDmg);
                            pl.erosionTurns -= 1;
                            logs.push(`🟣 【${pl.name}】受魔力侵蚀 -${eDmg}`);
                        }
                    });

                    const aliveAfterDot = Object.values(players).filter(x => x.hp > 0);
                    if (aliveAfterDot.length === 0) break;

                    // 严格按单人模式设定：速度基准线 refSpd = 所有存活单位有效速度的最小值
                    refSpd = Math.max(1, Math.min(...aliveAfterDot.map(x => getPvpEffStats(x).spd)));

                    aliveAfterDot.forEach(pl => {
                        if (pl.skipNextTurn) {
                            pl.skipNextTurn = false;
                            pl.actionsLeft = 0;
                            logs.push(`⏳ 【${pl.name}】因释放【冥想/强袭】，本回合跳过行动！`);
                            return;
                        }
                        const effSpd = getPvpEffStats(pl).spd;
                        pl.speedAcc = (pl.speedAcc || 0) + effSpd;

                        // 剑客/剑道宗师【剑心】额外行动次数
                        let extraActs = 0;
                        const shSk = (pl.learnedSkills || []).find(s => s.id === 'sword_heart');
                        if (curRound === 1 && (hasPlayerClassPassive(pl, 'swordsman') || shSk)) {
                            extraActs = shSk ? shSk.level : 1;
                        } else if (curRound > 1 && pl.classId === 'sword_grandmaster') {
                            extraActs = 1;
                        }

                        const baseActs = Math.floor(pl.speedAcc / refSpd);
                        pl.speedAcc = pl.speedAcc % refSpd;
                        const senseBonus = pl.battleSenseBonusActs || 0;
                        pl.battleSenseBonusActs = 0;
                        pl.actionsLeft = baseActs + extraActs + senseBonus;
                    });

                    const canAct = aliveAfterDot
                        .filter(x => (x.actionsLeft || 0) > 0)
                        .sort((a, b) => {
                            if (curRound === 1) {
                                const aFirst = (a.learnedSkills || []).some(s => s.id === 'absolute_first') ? 1 : 0;
                                const bFirst = (b.learnedSkills || []).some(s => s.id === 'absolute_first') ? 1 : 0;
                                if (aFirst !== bFirst) return bFirst - aFirst;
                            }
                            return getPvpEffStats(b).spd - getPvpEffStats(a).spd;
                        });

                    if (canAct.length > 0) {
                        turnPlayerId = canAct[0].id;
                        logs.push(`⚡ 【第 ${curRound} 回合】速度基准 ${refSpd}，由【${canAct[0].name}】(剩余${canAct[0].actionsLeft}动)优先行动！`);
                        break;
                    }
                    curRound += 1;
                }

                if (!turnPlayerId) {
                    const fallback = Object.values(players).filter(x => x.hp > 0).sort((a, b) => getPvpEffStats(b).spd - getPvpEffStats(a).spd)[0];
                    if (fallback) {
                        fallback.actionsLeft = 1;
                        turnPlayerId = fallback.id;
                    }
                }
                return { round: curRound, refSpd, turnPlayerId };
            }

            // 8C. PvP 实时战斗动作提交（普攻 / 防御 / 主动技能）
            async function submitPvpAction(actionType, skillId = null) {
                const room = pvpState.roomData;
                if (!room || room.phase !== 'battle') return;
                const myId = getPvpMyId();
                if (room.turnPlayerId !== myId) return showToast('还没轮到你的回合哦！');

                const players = JSON.parse(JSON.stringify(room.players || {}));
                const me = players[myId];
                if (!me || me.hp <= 0 || (me.actionsLeft || 0) <= 0) return;

                const enemies = Object.values(players).filter(x => x.team !== me.team && x.hp > 0);
                const allies = Object.values(players).filter(x => x.team === me.team && x.hp > 0);
                if (enemies.length === 0) return;

                let target = enemies.find(e => e.id === pvpState.selectedTargetId) || enemies[0];
                pvpState.selectedTargetId = target.id;

                const newLogs = [...(room.logs || [])];
                const addLog = (txt) => newLogs.push(txt);
                let myEff = getPvpEffStats(me);

                const applyPvpLifesteal = (dmgVal, pct) => {
                    if (dmgVal <= 0 || pct <= 0) return;
                    const heal = Math.round(dmgVal * (pct / 100));
                    if (heal <= 0) return;
                    const over = (me.hp + heal) - me.maxHp;
                    me.hp = Math.min(me.maxHp, me.hp + heal);
                    if (hasPlayerClassPassive(me, 'warrior') && over > 0) {
                        me.shield = (me.shield || 0) + over;
                        addLog(`🛡️ 【${me.name}】被动【超限】将溢出吸血 ${over} 点转化为护盾！`);
                    }
                };

                // 底层单次扣血（含护盾、气功血气相连、反击、反伤、以及【链接锁链】2v2传导与单体3倍）
                let inChainLink = false;
                const applyPvpRawLoss = (defender, dmg, attackerTriggersCounter = true) => {
                    if (!defender || defender.hp <= 0 || dmg <= 0) return 0;
                    let finalDmg = dmg;
                    let chainOthers = [];
                    if (defender.chainLinked && !inChainLink) {
                        const linkedEnemies = Object.values(players).filter(x => x.team === defender.team && x.hp > 0 && x.chainLinked);
                        if (linkedEnemies.length <= 1) {
                            finalDmg = dmg * 2;
                            addLog(`⛓️ 【链接锁链】单体爆发！对【${defender.name}】直接造成 2 倍伤害（${finalDmg}）！`);
                        } else {
                            chainOthers = linkedEnemies.filter(x => x.id !== defender.id);
                        }
                    }

                    let rem = defender.superArmorTurns > 0 ? Math.max(1, Math.round(finalDmg * 0.70)) : finalDmg;
                    if (defender.shield > 0) {
                        if (defender.shieldDef > 0) rem = Math.max(0, rem - defender.shieldDef);
                        const abs = Math.min(defender.shield, rem);
                        defender.shield -= abs;
                        rem -= abs;
                        if (defender.shield <= 0) defender.shieldDef = 0;
                    }
                    if (rem > 0) {
                        if (hasPlayerClassPassive(defender, 'qigong') && defender.hp - rem < 1 && defender.mp > 0) {
                            const need = rem - (defender.hp - 1);
                            const absorb = Math.min(defender.mp, need);
                            defender.mp -= absorb;
                            rem -= absorb;
                        }
                        defender.hp = Math.max(0, defender.hp - rem);
                    }

                    if (attackerTriggersCounter) {
                        const defEff = getPvpEffStats(defender);
                        if (hasPlayerClassPassive(defender, 'tank') && me.hp > 0) {
                            const cDmg = calcDamageWithDefense(defEff.def * 3, myEff.def, false, 1.0);
                            if (cDmg > 0) {
                                me.hp = Math.max(0, me.hp - cDmg);
                                addLog(`🗡️ 【${defender.name}】触发反击【${me.name}】-${cDmg}！`);
                            }
                        }
                        if (defender.thornsTurns > 0 && me.hp > 0) {
                            const tDmg = Math.max(1, Math.round(defEff.def * (1 + (defender.thornsLv || 1))));
                            me.hp = Math.max(0, me.hp - tDmg);
                            addLog(`🌵 【${defender.name}】反伤【${me.name}】-${tDmg}！`);
                        }
                    }

                    if (chainOthers.length > 0 && !inChainLink) {
                        inChainLink = true;
                        try {
                            chainOthers.forEach(o => {
                                if (o.hp > 0) {
                                    applyPvpRawLoss(o, finalDmg, false);
                                    addLog(`⛓️ 【链接锁链】伤害传导：队友【${o.name}】同步承受 ${finalDmg} 点伤害！`);
                                }
                            });
                        } finally {
                            inChainLink = false;
                        }
                    }
                    return finalDmg;
                };

                const dealPvpDmg = (defender, raw, ignoreDef = false) => {
                    if (!defender || defender.hp <= 0) return 0;
                    if (defender.dodgeCharges && defender.dodgeCharges > 0) {
                        defender.dodgeCharges -= 1;
                        addLog(`🌑 【${defender.name}】触发【影子庇佑】，无视了本次攻击（剩余 ${defender.dodgeCharges} 次）！`);
                        return 0;
                    }
                    myEff = getPvpEffStats(me);
                    const defEff = getPvpEffStats(defender);
                    const pvpDodgeLayers = [];
                    if (defender.slipperyFootTurns > 0) pvpDodgeLayers.push({ name: '脚滑', pct: 90 });
                    if (defender.battleSenseTurns > 0 && defender.battleSenseEvaPct > 0) pvpDodgeLayers.push({ name: '战斗意识', pct: defender.battleSenseEvaPct });
                    const hitRes = (me.classId === 'mind_controller')
                        ? { isDodged: false, dmgMult: 1.0 }
                        : resolveHitAndEvade(myEff.hit, Math.max(0, defEff.eva - (me.classId === 'ballista' ? 20 : 0)), pvpDodgeLayers, defender.shadowEraseTurns > 0 ? 100 : 0);
                    if (hitRes.isDodged && defender.battleSenseTurns > 0) {
                        defender.battleSenseBonusActs = (defender.battleSenseBonusActs || 0) + 1;
                    }
                    if (hitRes.isDodged) {
                        addLog(`💨 【${defender.name}】闪避了【${me.name}】的攻击！`);
                        return 0;
                    }
                    let finalRaw = raw;
                    if (me.stealthTurns > 0) {
                        me.stealthTurns = 0;
                        finalRaw = Math.round(finalRaw * (Math.random() < 0.30 ? 3.0 : 2.0));
                    }
                    if (hasPlayerClassPassive(me, 'swordsman') && (me.swordMarkStacks || 0) > 0) {
                        finalRaw = Math.round(finalRaw * (1 + me.swordMarkStacks * 0.20));
                    }
                    if (hasPlayerClassPassive(me, 'warrior') && me.shield > 0) {
                        const shCost = Math.floor(me.shield * 0.20);
                        finalRaw += Math.round(me.shield * 0.20);
                        me.shield = Math.max(0, me.shield - shCost);
                    }
                    if (me.classId === 'knight') finalRaw += Math.round(me.hp * 0.10);
                    if (me.classId === 'mind_controller') finalRaw += Math.max(0, defEff.eva * 5);

                    let effTargetDef = defEff.def;
                    if (me.classId === 'ballista') effTargetDef = Math.round(effTargetDef * 0.70);
                    if (me.piercingTurns > 0) {
                        const pierPct = Math.min(100, 40 + ((me.piercingLv || 1) - 1) * 20);
                        effTargetDef = Math.max(0, Math.round(effTargetDef * (1 - pierPct / 100)));
                    }

                    let dmg = calcDamageWithDefense(finalRaw, effTargetDef, ignoreDef || me.classId === 'sword_grandmaster', hitRes.dmgMult);
                    if (me.classId === 'shadow_assassin' && myEff.spi > 0) {
                        const sCost = Math.max(1, Math.round(me.maxMp * 0.03));
                        if (me.mp >= sCost) {
                            me.mp -= sCost;
                            dmg += myEff.spi * 2;
                        }
                    }

                    if (dmg <= 0) {
                        addLog(`🛡️ 【${me.name}】未能击穿【${defender.name}】的防御（0伤害）！`);
                        return 0;
                    }
                    if (hasPlayerClassPassive(me, 'swordsman')) {
                        me.swordMarkStacks = (me.swordMarkStacks || 0) + 1;
                    }
                    return applyPvpRawLoss(defender, dmg, true);
                };

                let vfxPayload = {
                    seq: Date.now(),
                    actorId: me.id,
                    targetIds: [target.id],
                    actionType,
                    skillId: skillId || null,
                    skillName: '',
                    vfxStyle: 'slash',
                    hitCount: 1,
                    isSelfOrAlly: false,
                    tookDmg: false,
                    label: ''
                };

                let actionCost = 1;

                // 执行单个技能（封装为函数，供普通施法与【万法天尊·万法】共用）
                const executeSinglePvpSkill = (sk, isFromAllMethods = false) => {
                    myEff = getPvpEffStats(me);
                    const curEnemies = Object.values(players).filter(x => x.team !== me.team && x.hp > 0);
                    const curAllies = Object.values(players).filter(x => x.team === me.team && x.hp > 0);
                    const curTarget = curEnemies.find(e => e.id === target.id) || curEnemies[0];
                    if (curEnemies.length === 0) return;

                    if (sk.id === 'holy_heal' || sk.id === 'group_heal') {
                        const heal = Math.max(30, Math.round(myEff.spi * (5 + (sk.level - 1))));
                        vfxPayload.isSelfOrAlly = true;
                        if (sk.id === 'group_heal') {
                            curAllies.forEach(a => { a.hp = Math.min(a.maxHp, a.hp + heal); });
                            vfxPayload.targetIds = curAllies.map(a => a.id);
                            addLog(`💚 【${me.name}】释放【群体治疗 Lv.${sk.level}】，友方全体回复 +${heal} 生命！`);
                        } else {
                            me.hp = Math.min(me.maxHp, me.hp + heal);
                            const hotTurns = 2 + (sk.level > 3 ? (sk.level - 3) : 0);
                            me.holyHealTurns = hotTurns;
                            me.holyHealVal = Math.round(heal * 0.30);
                            vfxPayload.targetIds = [me.id];
                            addLog(`✨ 【${me.name}】释放【圣愈术 Lv.${sk.level}】，回复 +${heal} 生命（后续 ${hotTurns} 回合每回 +${me.holyHealVal}）！`);
                        }
                        vfxPayload.label = `+${heal}`;
                    } else if (['mana_shield', 'group_shield', 'blood_shield', 'burn_origin', 'man_sword_unity', 'summon_stone_spirit', 'skillful_force'].includes(sk.id)) {
                        let sh = 0;
                        if (sk.id === 'mana_shield') {
                            sh = Math.round(myEff.spi * 10);
                            me.shieldDef = Math.max(me.shieldDef || 0, Math.round(myEff.spi * (1 + (sk.level - 1) * 0.5)));
                        } else if (sk.id === 'blood_shield') {
                            me.hp = Math.max(1, me.hp - Math.round(me.hp * 0.05));
                            sh = Math.round(me.hp * (2 + sk.level - 1));
                        } else if (sk.id === 'burn_origin') {
                            sh = Math.round(me.maxMp * (2 + sk.level - 1));
                        } else if (sk.id === 'man_sword_unity') {
                            const layers = 5 + (sk.level - 1) * 2;
                            me.dodgeCharges = (me.dodgeCharges || 0) + layers;
                            sh = Math.round(me.maxMp * (0.10 + (sk.level - 1) * 0.05) * layers);
                        } else if (sk.id === 'summon_stone_spirit') {
                            sh = Math.max(50, Math.round(myEff.spi * 2 * sk.level));
                        } else if (sk.id === 'skillful_force') {
                            me.dodgeCharges = (me.dodgeCharges || 0) + 3;
                            sh = sk.level > 1 ? Math.round(me.maxMp * 0.10 * (sk.level - 1)) : 0;
                        } else {
                            const hasMate = curAllies.length > 1;
                            sh = Math.round(me.maxHp * (0.30 + (sk.level - 1) * 0.15) * (hasMate ? 1 : 2));
                        }
                        vfxPayload.isSelfOrAlly = true;
                        if (sk.id === 'group_shield' || sk.id === 'summon_stone_spirit') {
                            curAllies.forEach(a => { a.shield = (a.shield || 0) + sh; });
                            vfxPayload.targetIds = curAllies.map(a => a.id);
                            addLog(`🛡️ 【${me.name}】释放【${sk.name} Lv.${sk.level}】，友方全体获得 +${sh} 护盾！`);
                        } else {
                            me.shield = (me.shield || 0) + sh;
                            vfxPayload.targetIds = [me.id];
                            addLog(`🛡️ 【${me.name}】释放【${sk.name} Lv.${sk.level}】，获得 +${sh} 护盾！`);
                        }
                        vfxPayload.label = `🛡️+${sh}`;
                    } else if (sk.id === 'empower') {
                        const addP = 50 * sk.level;
                        curAllies.forEach(a => {
                            const oldMult = 1 + (a.empowerPct || 0) / 100;
                            a.empowerStacks = Math.min(3, (a.empowerStacks || 0) + 1);
                            a.empowerPct = a.empowerStacks * addP;
                            const newMult = 1 + a.empowerPct / 100;
                            if (newMult > oldMult) {
                                const ratio = newMult / oldMult;
                                const oldMax = a.maxHp;
                                a.maxHp = Math.round(a.maxHp * ratio);
                                a.hp = Math.min(a.maxHp, a.hp + Math.max(0, a.maxHp - oldMax));
                            }
                        });
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = curAllies.map(a => a.id);
                        vfxPayload.label = `⬆️+${addP}%`;
                        addLog(`⬆️ 【${me.name}】释放【强化 Lv.${sk.level}】，友方全属性（含血量/攻/防/速/精/命/闪）累计提升！`);
                    } else if (sk.id === 'thorns') {
                        me.thornsStance = true;
                        me.thornsTurns = 5;
                        me.thornsLv = sk.level;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🌵反伤';
                        addLog(`🌵 【${me.name}】开启【反伤 Lv.${sk.level}】（防御+${50 * sk.level}%，5回合受击反伤）！`);
                    } else if (sk.id === 'frenzy' || sk.id === 'khorne_rage') {
                        me.frenzyTurns = 3 + sk.level;
                        me.frenzyAtkPct = 100 + (sk.level - 1) * 50;
                        me.bloodthirstTurns = Math.max(me.bloodthirstTurns || 0, 3 + sk.level);
                        me.bloodthirstPct = Math.max(me.bloodthirstPct || 0, 30 + (sk.level - 1) * 10);
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `🔥${sk.name}`;
                        addLog(`🔥 【${me.name}】开启【${sk.name} Lv.${sk.level}】，攻击力与吸血大幅提升！`);
                    } else if (sk.id === 'stealth') {
                        me.stealthTurns = 2;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🌑强隐';
                        addLog(`🌑 【${me.name}】进入【强隐 Lv.${sk.level}】，下次攻击伤害翻倍！`);
                    } else if (sk.id === 'contemplate_all') {
                        me.mp = me.maxMp;
                        if (!isFromAllMethods) actionCost = Math.max(1, me.actionsLeft || 1);
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🧘回满';
                        addLog(`🧘 【${me.name}】释放【观想万物】，跳过本回合剩余行动并回满 100% 能量！`);
                    } else if (sk.id === 'sword_heart') {
                        const addActs = 3 + (sk.level - 1);
                        me.swordHeartUsedThisRound = true;
                        me.actionsLeft = (me.actionsLeft || 1) + addActs + 1;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `🗡️行动+${addActs}`;
                        addLog(`🗡️ 【${me.name}】释放【剑心 Lv.${sk.level}】，本回合额外行动次数 +${addActs}！`);
                    } else if (sk.id === 'strength_boost') {
                        const addStr = (sk.level * 4) * (1 + Math.floor(sk.level / 3));
                        me.str = (me.str || 10) + addStr;
                        const oldHp = me.hp, oldMp = me.mp;
                        recalcPvpPlayerDerived(me);
                        me.hp = Math.min(me.maxHp, oldHp);
                        me.mp = Math.min(me.maxMp, oldMp);
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `💪力量+${addStr}`;
                        addLog(`💪 【${me.name}】释放【力量加强 Lv.${sk.level}】，本战力量 +${addStr}（当前攻击 ${me.atk}）！`);
                    } else if (sk.id === 'slippery_foot') {
                        me.slipperyFootTurns = 2;
                        me.slipperyFootEvaPct = 90;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '💨脚滑90%';
                        addLog(`💨 【${me.name}】释放【脚滑 Lv.${sk.level}】，下回合获得 90% 独立技能闪避！`);
                    } else if (sk.id === 'rapid_reload') {
                        me.rapidReloadCharges = (me.rapidReloadCharges || 0) + 1 + 5 * sk.level;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🏹快速装填';
                        addLog(`🏹 【${me.name}】释放【快速装填 Lv.${sk.level}】，接下来 ${me.rapidReloadCharges} 次普攻仅消耗 1 次行动！`);
                    } else if (sk.id === 'piercing_arrow') {
                        me.piercingTurns = 5;
                        me.piercingLv = sk.level;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🏹穿甲箭';
                        addLog(`🏹 【${me.name}】开启【穿甲箭 Lv.${sk.level}】（5回合无视大量防御）！`);
                    } else if (sk.id === 'arrow_rain') {
                        me.arrowRainTurns = 5;
                        me.arrowRainLv = sk.level;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🌧️箭雨';
                        addLog(`🌧️ 【${me.name}】开启【箭雨 Lv.${sk.level}】（5回合普攻大幅强化并溅射）！`);
                    } else if (sk.id === 'taunt') {
                        me.tauntDefTurns = 3;
                        me.tauntDefPct = 50 * sk.level;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `📣防+${me.tauntDefPct}%`;
                        addLog(`📣 【${me.name}】释放【嘲讽 Lv.${sk.level}】，自身防御提升 +${me.tauntDefPct}%！`);
                    } else if (sk.id === 'meditation') {
                        const addP = 100 + (sk.level - 1) * 20;
                        me.meditationSpiPct = (me.meditationSpiPct || 0) + addP;
                        me.skipNextTurn = true;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `🧘精+${addP}%`;
                        addLog(`🧘 【${me.name}】进入【冥想 Lv.${sk.level}】：本战精神强度 +${addP}%（下回合跳过行动）！`);
                    } else if (sk.id === 'shadow_blessing') {
                        const addC = 5 + (sk.level - 1);
                        me.dodgeCharges = (me.dodgeCharges || 0) + addC;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `🌑庇佑×${me.dodgeCharges}`;
                        addLog(`🌑 【${me.name}】开启【影子庇佑 Lv.${sk.level}】，可无视接下来 ${me.dodgeCharges} 次攻击！`);
                    } else if (sk.id === 'shadow_erase') {
                        curTarget.shadowEraseTurns = 3 + (sk.level - 1);
                        vfxPayload.label = '🌑闪避-100%';
                        addLog(`🌑 【${me.name}】对【${curTarget.name}】释放【影子抹除 Lv.${sk.level}】，使其闪避率 -100% 持续 ${curTarget.shadowEraseTurns} 回合！`);
                    } else if (sk.id === 'clear_conscience') {
                        me.bleedStacks = 0; me.erosionStacks = 0; me.erosionTurns = 0; me.chainLinked = false;
                        curEnemies.forEach(en => { en.shield = 0; en.shieldDef = 0; en.empowerPct = 0; en.dodgeCharges = 0; });
                        const addP = 50 * sk.level;
                        me.empowerPct = (me.empowerPct || 0) + addP;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `✨无愧+${addP}%`;
                        addLog(`✨ 【${me.name}】释放【无愧于心 Lv.${sk.level}】：净化自身负面、驱散敌方所有护盾与增益，全属性 +${addP}%！`);
                    } else if (sk.id === 'infinite_vitality') {
                        const hpCost = Math.max(1, Math.round(me.maxHp * 0.05));
                        me.hp = Math.max(1, me.hp - hpCost);
                        const addPct = 5 + (sk.level - 1) * 2;
                        me.maxHp = Math.round(me.maxHp * (1 + addPct / 100));
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `🔥血上限+${addPct}%`;
                        addLog(`🔥 【${me.name}】开启【无限血气 Lv.${sk.level}】，本战生命上限提升 +${addPct}%！`);
                    } else if (sk.id === 'mind_sync') {
                        const boost = Math.max(5, Math.round(myEff.spi * 0.05 * sk.level));
                        curAllies.forEach(a => { a.atk += boost; a.def += boost; a.spd += boost; a.spi += boost; a.hit += boost; a.eva += boost; });
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = curAllies.map(a => a.id);
                        vfxPayload.label = `🧠全属+${boost}`;
                        addLog(`🧠 【${me.name}】释放【精神同步 Lv.${sk.level}】，友方全体全属性 +${boost}！`);
                    } else if (sk.id === 'purify_soundwave') {
                        me.bleedStacks = 0; me.erosionStacks = 0; me.erosionTurns = 0; me.chainLinked = false;
                        curTarget.shield = 0; curTarget.empowerPct = 0;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = '🔊净化驱散';
                        addLog(`🔊 【${me.name}】释放【净化心灵 Lv.${sk.level}】，净化自身负面并驱散【${curTarget.name}】增益！`);
                    } else if (sk.id === 'chain_link') {
                        curEnemies.forEach(en => { en.chainLinked = true; en.chainLinkTurns = 5; });
                        vfxPayload.targetIds = curEnemies.map(e => e.id);
                        vfxPayload.label = '⛓️链接锁链';
                        addLog(`⛓️ 【${me.name}】释放【链接锁链 Lv.${sk.level}】：敌方全体被锁链相连（2v2等额传导，单体受击3倍伤害）！`);
                    } else if (sk.id === 'despair_devour') {
                        const rawPct = 0.20 + (sk.level - 1) * 0.05;
                        const weakenPct = Math.min(0.50, rawPct);
                        const gainPct = rawPct > 0.50 ? (rawPct * 2 - 0.50) : rawPct;
                        const statPool = [
                            { k: 'atk', label: '攻击力' },
                            { k: 'def', label: '防御力' },
                            { k: 'spd', label: '速度' },
                            { k: 'spi', label: '精神强度' }
                        ];
                        const pick = statPool[Math.floor(Math.random() * statPool.length)];
                        const baseV = Math.max(10, curTarget[pick.k] || 10);
                        const lossV = Math.max(1, Math.round(baseV * weakenPct));
                        const gainV = Math.max(1, Math.round(baseV * gainPct));
                        curTarget[pick.k] = Math.max(1, (curTarget[pick.k] || 1) - lossV);
                        me[pick.k] = (me[pick.k] || 0) + gainV;
                        vfxPayload.targetIds = [curTarget.id];
                        vfxPayload.label = `🌑吞噬${pick.label}`;
                        addLog(`🌑 【${me.name}】对【${curTarget.name}】释放【绝望吞噬 Lv.${sk.level}】：削弱其 ${Math.round(weakenPct * 100)}% ${pick.label}(-${lossV})，自身获得 +${gainV}！`);
                    } else if (['blood_aura', 'compressed_qi', 'enhance_summons', 'wolf_king_call', 'wolf_king_call_mutant'].includes(sk.id)) {
                        const addP = 25 * sk.level;
                        me.empowerPct = (me.empowerPct || 0) + addP;
                        vfxPayload.isSelfOrAlly = true;
                        vfxPayload.targetIds = [me.id];
                        vfxPayload.label = `✨${sk.name}`;
                        addLog(`✨ 【${me.name}】施展【${sk.name} Lv.${sk.level}】，自身全属性提升 +${addP}%！`);
                    } else if (sk.id === 'super_armor') {
                        me.superArmorTurns = 3;
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = '🛡️霸体(3回)';
                        addLog(`🛡️ 【${me.name}】开启【霸体 Lv.${sk.level}】：3回合免疫负面且受伤-30%！`);
                    } else if (sk.id === 'condense') {
                        me.condenseTurns = 3; me.condenseLv = sk.level;
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = '🌀凝聚';
                        addLog(`🌀 【${me.name}】开启【凝聚 Lv.${sk.level}】：3回合内蓝耗大幅降低且技能威力提升！`);
                    } else if (sk.id === 'swift_motion') {
                        me.swiftMotionTurns = 1 + Math.floor(sk.level / 3); me.swiftMotionLv = sk.level;
                        const sDmg = dealPvpDmg(curTarget, Math.round(myEff.spd * (2 * sk.level)), false);
                        vfxPayload.tookDmg = sDmg > 0; vfxPayload.label = `💨速动-${sDmg}`;
                        addLog(`💨 【${me.name}】施展【速动 Lv.${sk.level}】高速突袭【${curTarget.name}】，造成 ${sDmg} 点伤害！`);
                    } else if (sk.id === 'battle_sense') {
                        me.battleSenseTurns = 5 + Math.max(0, sk.level - 5);
                        me.battleSenseEvaPct = Math.min(50, 30 + (sk.level - 1) * 5);
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = `⚡战意+${me.battleSenseEvaPct}%`;
                        addLog(`⚡ 【${me.name}】开启【战斗意识 Lv.${sk.level}】：独立闪避 +${me.battleSenseEvaPct}%，闪避后下回合行动+1！`);
                    } else if (sk.id === 'assassinate') {
                        const remA = Math.max(1, (me.actionsLeft || 1) - 1) + 2 * (sk.level - 1);
                        const savedSt = me.stealthTurns;
                        const aDmg = dealPvpDmg(curTarget, Math.round(remA * myEff.spd), false);
                        if (hasPlayerClassPassive(me, 'assassin') && savedSt > 0) me.stealthTurns = savedSt;
                        vfxPayload.hitCount = Math.min(8, remA); vfxPayload.tookDmg = aDmg > 0; vfxPayload.label = `🗡️暗杀-${aDmg}`;
                        addLog(`🗡️ 【${me.name}】施展【暗杀 Lv.${sk.level}】命中【${curTarget.name}】，造成 ${aDmg} 点高速斩杀伤害！`);
                    } else if (sk.id === 'five_elements') {
                        let wxTotal = 0;
                        for (let wi = 0; wi < 5; wi++) {
                            if (curTarget.hp <= 0) break;
                            wxTotal += dealPvpDmg(curTarget, Math.round(myEff.spi * (1.2 + (sk.level - 1) * 0.4)), wi === 3);
                        }
                        const wxHeal = Math.round(myEff.spi * sk.level);
                        me.hp = Math.min(me.maxHp, me.hp + wxHeal);
                        vfxPayload.hitCount = 5; vfxPayload.tookDmg = wxTotal > 0; vfxPayload.label = `☯️五行-${wxTotal}`;
                        addLog(`☯️ 【${me.name}】施展【五行 Lv.${sk.level}】5道元素连击【${curTarget.name}】共造伤 ${wxTotal} 并回血 +${wxHeal}！`);
                    } else if (sk.id === 'all_methods' && !isFromAllMethods) {
                        me.mp = 0;
                        const others = (me.learnedSkills || []).filter(s => s.id !== 'all_methods' && s.id !== 'contemplate_all' && !(ALL_SKILLS[s.id] && ALL_SKILLS[s.id].isPassive));
                        addLog(`🌌 【${me.name}】倾尽所有万能释放【万法 Lv.${sk.level}】，一口气连放 ${others.length} 个主动技能！`);
                        others.forEach(subSk => {
                            if (me.hp > 0 && Object.values(players).some(x => x.team !== me.team && x.hp > 0)) {
                                executeSinglePvpSkill(subSk, true);
                            }
                        });
                        vfxPayload.skillId = 'all_methods';
                        vfxPayload.label = '🌌万法齐鸣';
                 } else if (sk.id === 'micro_control') {
                     const spentQi = Math.max(1, Math.round(me.maxMp * 0.10));
                     const rawDmg = spentQi * 2 * sk.level;
                     let sumD = 0;
                     let killedAny = false;
                     curEnemies.forEach(en => {
                         const seg = dealPvpDmg(en, rawDmg, false);
                         sumD += seg;
                         if (en.hp <= 0) killedAny = true;
                     });
                     if (killedAny) {
                         const rec = Math.round(me.maxMp * 0.20);
                         const over = (me.mp + rec) - me.maxMp;
                         me.mp = Math.min(me.maxMp, me.mp + rec);
                         if (over > 0) me.shield = (me.shield || 0) + over;
                     }
                     vfxPayload.targetIds = curEnemies.map(e => e.id);
                     vfxPayload.tookDmg = sumD > 0;
                     vfxPayload.label = `☯️-${sumD}`;
                     addLog(`☯️ 【${me.name}】释放【操控入微 Lv.${sk.level}】，对敌方全体共造成 ${sumD} 点伤害${killedAny ? '（触发斩杀回气！）' : ''}！`);
                    } else if (sk.id === 'stress_response') {
                        const lostPct = Math.max(0, 1 - (me.hp / Math.max(1, me.maxHp)));
                        const mult = 1.5 + lostPct * (2.0 + sk.level * 0.5);
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.atk * mult), false);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `💢应激-${dmg}`;
                        addLog(`💢 【${me.name}】释放【应激反应 Lv.${sk.level}】斩击【${curTarget.name}】，造成 ${dmg} 点伤害！`);
                    } else if (sk.id === 'synergy_strike') {
                        const raw = myEff.atk * (1.5 + sk.level * 0.3) + (me.shield || 0) * 0.5;
                        const dmg = dealPvpDmg(curTarget, Math.round(raw), false);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `🛡️协同-${dmg}`;
                        addLog(`🛡️ 【${me.name}】释放【协同打击 Lv.${sk.level}】命中【${curTarget.name}】，造成 ${dmg} 点伤害！`);
                    } else if (sk.id === 'rapid_burst') {
                        const maxStk = 3 + (sk.level - 1);
                        const addStk = 1 + Math.floor(sk.level / 3);
                        me.rapidBurstStacks = Math.min(maxStk, (me.rapidBurstStacks || 0) + addStk);
                        me.rapidBurstTurns = 2;
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = `✨连发×${me.rapidBurstStacks}`;
                        addLog(`✨ 【${me.name}】开启【连发 Lv.${sk.level}】叠至 ${me.rapidBurstStacks}/${maxStk} 层（持续2回合）！`);
                    } else if (sk.id === 'arrow_barrage' || sk.id === 'machine_gun') {
                        const hits = sk.id === 'machine_gun' ? (4 + sk.level) : (3 + Math.floor(sk.level / 2));
                        let tot = 0;
                        for (let i = 0; i < hits; i++) {
                            if (curTarget.hp <= 0) break;
                            tot += dealPvpDmg(curTarget, Math.round(myEff.atk * 0.9), false);
                        }
                        vfxPayload.hitCount = hits; vfxPayload.tookDmg = tot > 0; vfxPayload.label = `🏹-${tot}`;
                        addLog(`🏹 【${me.name}】释放【${sk.name} Lv.${sk.level}】(${hits}连射)，共造成 ${tot} 点伤害！`);
                    } else if (sk.id === 'phantom_threat' || sk.id === 'phantom_mirage') {
                        me.stealthTurns = Math.max(me.stealthTurns || 0, 2);
                        me.slipperyFootTurns = Math.max(me.slipperyFootTurns || 0, 1);
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.spd * (1.5 + sk.level * 0.4)), true);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `🌑幻影-${dmg}`;
                        addLog(`🌑 【${me.name}】释放【${sk.name} Lv.${sk.level}】隐身突袭【${curTarget.name}】，造成 ${dmg} 点真伤！`);
                    } else if (sk.id === 'despair_shield' || sk.id === 'qi_mirror') {
                        const sh = Math.round(me.maxHp * (0.40 + sk.level * 0.15));
                        me.shield = (me.shield || 0) + sh;
                        me.superArmorTurns = Math.max(me.superArmorTurns || 0, 2);
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = `🛡️+${sh}`;
                        addLog(`🛡️ 【${me.name}】开启【${sk.name} Lv.${sk.level}】，获得 +${sh} 护盾与减伤！`);
                    } else if (sk.id === 'courting_death') {
                        me.thornsTurns = Math.max(me.thornsTurns || 0, 3);
                        me.thornsLv = Math.max(me.thornsLv || 1, sk.level);
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = '😈作死';
                        addLog(`😈 【${me.name}】开启【作死 Lv.${sk.level}】，进入高额反伤姿态！`);
                    } else if (sk.id === 'sword_awe' || sk.id === 'enlightened' || sk.id === 'qi_pressure') {
                        const raw = (sk.id === 'qi_pressure' ? myEff.spi : Math.max(myEff.atk, myEff.spi)) * (2.0 + sk.level * 0.6);
                        const dmg = dealPvpDmg(curTarget, Math.round(raw), true);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `⚔️-${dmg}`;
                        addLog(`⚔️ 【${me.name}】释放【${sk.name} Lv.${sk.level}】无视防御命中【${curTarget.name}】，造成 ${dmg} 点伤害！`);
                    } else if (sk.id === 'slow_heal' || sk.id === 'holy_rain') {
                        const h = Math.max(50, Math.round(myEff.spi * (3 + sk.level)));
                        curAllies.forEach(a => { a.hp = Math.min(a.maxHp, a.hp + h); });
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = curAllies.map(a => a.id); vfxPayload.label = `💚+${h}`;
                        addLog(`💚 【${me.name}】释放【${sk.name} Lv.${sk.level}】，友方全体回复 +${h} 生命！`);
                    } else if (sk.id === 'quick_reload') {
                        const pen = Math.max(20, 100 - (sk.level - 1) * 5);
                        me.hit = Math.max(0, (me.hit || 0) - pen);
                        me.mp = me.maxMp;
                        vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = '🔄快速上膛';
                        addLog(`🔄 【${me.name}】释放【快速上膛 Lv.${sk.level}】，回满能量（${me.mp}/${me.maxMp}），本战命中 -${pen}！`);
                    } else if (sk.id === 'rapid_snipe' || sk.id === 'one_shot_snipe' || sk.id === 'precision_hit' || sk.id === 'destined_hit') {
                        const mult = sk.id === 'one_shot_snipe' ? (4.0 + sk.level * 1.2) : (2.2 + sk.level * 0.6);
                        const dmg = dealPvpDmg(curTarget, Math.round((myEff.atk + myEff.hit * 2) * mult), sk.id === 'destined_hit');
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `🎯-${dmg}`;
                        addLog(`🎯 【${me.name}】释放【${sk.name} Lv.${sk.level}】精准命中【${curTarget.name}】，造成 ${dmg} 点伤害！`);
                    } else if (sk.id === 'roll_dice') {
                        const roll = Math.floor(Math.random() * 6) + 1;
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.atk * roll * (0.8 + sk.level * 0.2)), roll === 6);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `🎲${roll}点-${dmg}`;
                        addLog(`🎲 【${me.name}】投掷骰子掷出 ${roll} 点！对【${curTarget.name}】造成 ${dmg} 点伤害！`);
                    } else if (sk.id === 'hit_intercept') {
                        me.dodgeCharges = (me.dodgeCharges || 0) + 1 + Math.floor(sk.level / 2);
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.atk * (1.2 + sk.level * 0.3)), false);
                        vfxPayload.tookDmg = dmg > 0; vfxPayload.label = `🛡️拦截-${dmg}`;
                        addLog(`🛡️ 【${me.name}】释放【命中拦截 Lv.${sk.level}】造成 ${dmg} 点伤害并获得攻击抵挡！`);
                    } else if (['mana_bomb', 'cleave_sweep', 'mind_blast', 'summon_fire_spirit', 'ghost_miasma'].includes(sk.id)) {
                        const baseStat = (sk.id === 'cleave_sweep') ? myEff.atk : (sk.id === 'ghost_miasma' ? Math.round(me.maxMp * (0.02 + (sk.level - 1) * 0.01)) : Math.max(myEff.spi, myEff.atk));
                        const mult = sk.id === 'ghost_miasma' ? 1.0 : (sk.id === 'cleave_sweep' ? (3.0 + (sk.level - 1)) : (1.6 + (sk.level - 1) * 0.5));
                        let sumD = 0;
                        curEnemies.forEach(en => {
                            sumD += dealPvpDmg(en, Math.round(baseStat * mult), sk.id === 'ghost_miasma');
                        });
                        if (sk.id === 'cleave_sweep') applyPvpLifesteal(sumD, me.bloodthirstPct || 30);
                        vfxPayload.targetIds = curEnemies.map(e => e.id);
                        vfxPayload.tookDmg = sumD > 0;
                        vfxPayload.label = `-${sumD}`;
                        addLog(`💥 【${me.name}】释放群体技【${sk.name} Lv.${sk.level}】，对敌方全体共造成 ${sumD} 点伤害！`);
                    } else if (sk.id === 'mana_erosion' || sk.id === 'wolf_bite' || sk.id === 'poison_arrow') {
                        const baseStat = sk.id === 'mana_erosion' ? myEff.spi : myEff.atk;
                        const dmg = dealPvpDmg(curTarget, Math.round(baseStat * (1.2 + (sk.level - 1) * 0.4)), sk.id !== 'wolf_bite');
                        if (dmg > 0) {
                        if (sk.id === 'mana_erosion') {
                            curTarget.erosionStacks = (curTarget.erosionStacks || 0) + 1 + Math.floor(sk.level / 3);
                            curTarget.erosionTurns = 5;
                            curTarget.erosionDmg = Math.max(15, Math.round(myEff.spi * (1.5 + (sk.level - 1) * 0.5)));
                        } else {
                            curTarget.bleedStacks = (curTarget.bleedStacks || 0) + 1 + Math.floor(sk.level / 3);
                            curTarget.bleedDmg = Math.max(10, Math.round(dmg * (0.30 + (sk.level - 1) * 0.10)));
                        }
                        }
                        vfxPayload.tookDmg = dmg > 0;
                        vfxPayload.label = `-${dmg}`;
                        addLog(`☠️ 【${me.name}】对【${curTarget.name}】释放【${sk.name} Lv.${sk.level}】造成 ${dmg} 点伤害并附加持续负面！`);
                    } else if (sk.id === 'heavy_strike') {
                        const woundPct = Math.min(0.60, 0.20 + (sk.level - 1) * 0.05);
                        const execThreshold = Math.min(0.50, 0.20 + (sk.level - 1) * 0.05);
                        if ((curTarget.hp / curTarget.maxHp) <= execThreshold) {
                            curTarget.hp = 0;
                            vfxPayload.tookDmg = true;
                            vfxPayload.label = '💀重击斩杀!';
                            addLog(`⚡ 【${me.name}】【重击 Lv.${sk.level}】触发残血斩杀，直接斩杀了【${curTarget.name}】！`);
                        } else {
                            const dmg = dealPvpDmg(curTarget, Math.round(myEff.atk * 1.5), false);
                            if (curTarget.hp > 0 && !curTarget.heavyWoundTurns) {
                                curTarget.maxHp = Math.max(1, Math.round(curTarget.maxHp * (1 - woundPct)));
                                curTarget.hp = Math.min(curTarget.hp, curTarget.maxHp);
                            }
                            curTarget.heavyWoundTurns = 3;
                            vfxPayload.tookDmg = dmg > 0;
                            vfxPayload.label = `-${dmg}`;
                            addLog(`🔨 【${me.name}】【重击 Lv.${sk.level}】对【${curTarget.name}】造成 ${dmg} 点伤害并施加【重伤】(血上限-${Math.round(woundPct * 100)}%)！`);
                        }
                    } else if (sk.id === 'charged_shot') {
                        const needAct = Math.max(1, 3 - Math.floor(sk.level / 3));
                        if (!isFromAllMethods) actionCost = Math.min(me.actionsLeft || 1, needAct);
                        const mult = 10.0 + (sk.level - 1) * 2.0;
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.atk * mult), false);
                        vfxPayload.tookDmg = dmg > 0;
                        vfxPayload.label = `🎯-${dmg}`;
                        addLog(`🎯 【${me.name}】耗${actionCost}动轰出【蓄力一击 Lv.${sk.level}】，对【${curTarget.name}】造成 ${dmg} 点巨额伤害！`);
                    } else if (sk.id === 'assault') {
                        const mult = 2.0 + (sk.level - 1) * 0.5;
                        const dmg = dealPvpDmg(curTarget, Math.round(myEff.spd * mult), false);
                        vfxPayload.tookDmg = dmg > 0;
                        vfxPayload.label = `⚡-${dmg}`;
                        addLog(`⚡ 【${me.name}】发动【强袭 Lv.${sk.level}】（不退隐）对【${curTarget.name}】造成 ${dmg} 点伤害（速度×${mult.toFixed(1)}）！`);
                    } else if (sk.id === 'mana_impact') {
                        const mult = 7.0 + (sk.level - 1) * 1.0;
                        const pureDmg = Math.max(1, Math.round(myEff.spi * mult));
                        curTarget.shield = 0;
                        curTarget.dodgeCharges = 0;
                        const dmg = applyPvpRawLoss(curTarget, pureDmg, false);
                        vfxPayload.tookDmg = dmg > 0;
                        vfxPayload.label = `☄️-${dmg}`;
                        addLog(`☄️ 【${me.name}】释放【魔力冲击 Lv.${sk.level}】无视护盾与闪避，轰击【${curTarget.name}】造成 ${dmg} 点真实伤害！`);
                    } else if (sk.id === 'shadow_flurry') {
                        const hits = 10 + (sk.level - 1) * 2;
                        const pct = 0.25 + (sk.level - 1) * 0.05;
                        let totalD = 0;
                        for (let h = 0; h < hits; h++) {
                            if (curTarget.hp <= 0) break;
                            totalD += dealPvpDmg(curTarget, Math.max(1, Math.round(getPvpEffStats(me).atk * pct)), false);
                            me.shadowFlurrySpiPct = (me.shadowFlurrySpiPct || 0) + 10;
                        }
                        vfxPayload.hitCount = hits;
                        vfxPayload.tookDmg = totalD > 0;
                        vfxPayload.label = `-${totalD}`;
                        addLog(`🌑 【${me.name}】【影子狂击 Lv.${sk.level}】连斩 ${hits} 次，对【${curTarget.name}】共造成 ${totalD} 点伤害！`);
                    } else if (sk.id === 'boundless_sword_qi') {
                        if (!isFromAllMethods) actionCost = Math.min(me.actionsLeft || 1, 3);
                        const pct = 0.10 + (sk.level - 1) * 0.05;
                        const singleRaw = Math.max(1, Math.round(me.maxMp * pct));
                        let totalD = 0;
                        for (let h = 0; h < 20; h++) {
                            if (curTarget.hp <= 0) break;
                            totalD += dealPvpDmg(curTarget, singleRaw, true);
                        }
                        vfxPayload.hitCount = 20;
                        vfxPayload.tookDmg = totalD > 0;
                        vfxPayload.label = `-${totalD}`;
                        addLog(`⚔️ 【${me.name}】耗${actionCost}动倾泻【无边剑气 Lv.${sk.level}】(20段)，对【${curTarget.name}】共造成 ${totalD} 点真伤！`);
                    } else {
                        const isSpiSkill = ['ghost_spike', 'dimension_slash', 'mind_trauma'].includes(sk.id);
                        const isMpSkill = ['qigong_wave', 'ten_thousand_swords'].includes(sk.id);
                        let hits = 1;
                        if (sk.id === 'ten_thousand_swords') hits = 3 + (sk.level - 1);
                        else if (sk.id === 'wild_chop') hits = 5 + (sk.level - 1);

                        const totalBaseVal = isMpSkill
                            ? Math.round(me.maxMp * (sk.id === 'ten_thousand_swords' ? (0.05 * sk.level * hits) : (0.10 * sk.level)))
                            : (isSpiSkill ? myEff.spi : myEff.atk) * (1.8 + (sk.level - 1) * 0.6);
                        const singleRaw = Math.max(1, Math.round(totalBaseVal / hits));
                        const ignoreD = sk.id === 'ghost_spike';

                        let dmg = 0;
                        for (let h = 0; h < hits; h++) {
                            if (curTarget.hp <= 0) break;
                            dmg += dealPvpDmg(curTarget, singleRaw, ignoreD);
                        }
                     if (sk.id === 'raging_strike') {
                         applyPvpLifesteal(dmg, 50);
                         me.bloodthirstTurns = Math.max(me.bloodthirstTurns || 0, 3 + (sk.level - 1));
                         me.bloodthirstPct = Math.max(me.bloodthirstPct || 0, 30 + (sk.level - 1) * 10);
                     } else if (sk.id === 'wild_chop') {
                         applyPvpLifesteal(dmg, me.bloodthirstPct || 30);
                     }
                        vfxPayload.hitCount = hits;
                        vfxPayload.tookDmg = dmg > 0;
                        vfxPayload.label = dmg > 0 ? `-${dmg}` : '🛡️0';
                        addLog(`⚡ 【${me.name}】释放【${sk.name} Lv.${sk.level}】${hits > 1 ? `(${hits}连击)` : ''}命中【${curTarget.name}】，造成 ${dmg} 点伤害！`);
                    }
                };

                if (actionType === 'attack') {
               if (me.classId === 'ballista' && !(me.rapidReloadCharges > 0) && (me.actionsLeft || 0) < 2) {
                   return showToast('弩炮手【装弹】：普攻需要消耗 2 次行动（当前仅剩 1 次）！');
               }
                    const hits = hasPlayerClassPassive(me, 'archer') ? 2 : 1;
                    let total = 0;
                    for (let i = 0; i < hits; i++) {
                        if (target.hp <= 0) break;
                        let raw = me.classId === 'ballista' ? myEff.atk * 4 : myEff.atk;
                        if (hasPlayerClassPassive(me, 'mage')) raw += myEff.spi;
                        if (me.arrowRainTurns > 0) raw = Math.round(raw * (1.5 + ((me.arrowRainLv || 1) - 1) * 0.5));
                        const seg = dealPvpDmg(target, raw, false);
                        total += seg;
                        if (me.arrowRainTurns > 0 && seg > 0) {
                            const splash = Math.max(1, Math.round(seg * (0.30 + ((me.arrowRainLv || 1) - 1) * 0.10)));
                            enemies.forEach(o => { if (o.id !== target.id && o.hp > 0) applyPvpRawLoss(o, splash, false); });
                        }
                        if (me.rapidBurstTurns > 0 && (me.rapidBurstStacks || 0) > 0 && target.hp > 0) {
                            for (let rb = 0; rb < me.rapidBurstStacks; rb++) {
                                if (target.hp <= 0) break;
                                total += dealPvpDmg(target, Math.max(1, Math.round(myEff.spd)), false);
                            }
                        }
                    }
                    if (me.frenzyTurns > 0 || me.bloodthirstTurns > 0) applyPvpLifesteal(total, me.bloodthirstPct || 30);
                    if (me.classId === 'ballista') {
                        if (me.rapidReloadCharges > 0) {
                            me.rapidReloadCharges -= 1;
                            actionCost = 1;
                        } else {
                            actionCost = 2;
                        }
                    }
                    addLog(`⚔️ 【${me.name}】普攻${hits > 1 ? '(2连发)' : ''}【${target.name}】，共造成 ${total} 点伤害！`);
                    vfxPayload.hitCount = hits;
                    vfxPayload.tookDmg = total > 0;
                    vfxPayload.label = total > 0 ? `-${total}` : '🛡️0';
                    vfxPayload.vfxStyle = me.classId === 'ballista' ? 'cannon_beam'
                        : (hasPlayerClassPassive(me, 'archer') ? 'arrow' : (hasPlayerClassPassive(me, 'mage') ? 'magic_bolt' : 'slash'));
                } else if (actionType === 'defend') {
                    me.defStance = true;
                    addLog(`🛡️ 【${me.name}】进入基础防御姿态（防御力 +100%）！`);
                    vfxPayload.isSelfOrAlly = true;
                    vfxPayload.targetIds = [me.id];
                } else if (actionType === 'rest') {
                    const rHp = Math.max(1, Math.round(me.maxHp * 0.30));
                    const rMp = Math.max(1, Math.round(me.maxMp * 0.30));
                    me.hp = Math.min(me.maxHp, me.hp + rHp);
                    me.mp = Math.min(me.maxMp, me.mp + rMp);
                    actionCost = Math.max(1, me.actionsLeft || 1);
                    addLog(`💤 【${me.name}】选择【休息】，跳过剩余行动回复 +${rHp} 生命与 +${rMp} 能量！`);
                    vfxPayload.actionType = 'defend'; vfxPayload.isSelfOrAlly = true; vfxPayload.targetIds = [me.id]; vfxPayload.label = '💤休息回30%';
                } else if (actionType === 'skill' && skillId) {
                    const sk = (me.learnedSkills || []).find(s => s.id === skillId);
                    if (!sk) return;
                    if (sk.id === 'sword_heart' && me.swordHeartUsedThisRound) {
                        return showToast('【剑心】主动效果每回合限用 1 次！');
                    }
               if (sk.id === 'charged_shot') {
                   const needAct = Math.max(1, 3 - Math.floor(sk.level / 3));
                   if ((me.actionsLeft || 0) < needAct) return showToast(`【蓄力一击】需要 ${needAct} 次行动！`);
               }
               if (sk.id === 'boundless_sword_qi' && (me.actionsLeft || 0) < 3) {
                   return showToast('【无边剑气】需要 3 次行动！');
               }
                    const cost = getSkillMpCost(me, sk);
                    if (me.mp < cost) return showToast(`${me.energyName || '精力'}不足（需 ${cost} 点）！`);
                    me.mp = Math.max(0, me.mp - cost);
                    vfxPayload.skillName = sk.name;
                    executeSinglePvpSkill(sk, false);
                }

                // 扣除本次消耗的行动次数
                me.actionsLeft = Math.max(0, (me.actionsLeft || 1) - actionCost);

                // 胜负判定
                const aliveA = Object.values(players).filter(x => x.team === 'A' && x.hp > 0);
                const aliveB = Object.values(players).filter(x => x.team === 'B' && x.hp > 0);
                if (aliveA.length === 0 || aliveB.length === 0) {
                    const winTeam = aliveA.length > 0 ? 'A' : 'B';
                    addLog(`🏆 切磋结束！【${winTeam} 队】获得最终胜利！`);
                    await setDoc(doc(db, 'pvp_rooms', room.roomId), {
                        players,
                        phase: 'finished',
                        winnerTeam: winTeam,
                        lastActionVfx: vfxPayload,
                        logs: newLogs.slice(-24),
                        updatedAt: Date.now()
                    }, { merge: true });
                    return;
                }

                // === 独立速度槽调度：若自己还有剩余行动则继续连动；否则切给本回合还有行动的最快者；全员用完则进入下一回合 ===
                let nextTurnId = null;
                let nextRound = room.round || 1;
                let nextRefSpd = room.refSpd || 10;

                if (me.hp > 0 && me.actionsLeft > 0) {
                    nextTurnId = me.id;
                } else {
                    const remainingActors = Object.values(players)
                        .filter(x => x.hp > 0 && (x.actionsLeft || 0) > 0)
                        .sort((a, b) => getPvpEffStats(b).spd - getPvpEffStats(a).spd);

                    if (remainingActors.length > 0) {
                        nextTurnId = remainingActors[0].id;
                    } else {
                        // 本回合所有存活玩家行动次数耗尽 -> 回合末 Buff 递减 -> 开启新回合重新累积速度槽
                        Object.values(players).forEach(pl => {
                            if (pl.thornsTurns > 0) pl.thornsTurns -= 1;
                            if (pl.frenzyTurns > 0) pl.frenzyTurns -= 1;
                            if (pl.bloodthirstTurns > 0) pl.bloodthirstTurns -= 1;
                            if (pl.slipperyFootTurns > 0) pl.slipperyFootTurns -= 1;
                            if (pl.piercingTurns > 0) pl.piercingTurns -= 1;
                            if (pl.arrowRainTurns > 0) pl.arrowRainTurns -= 1;
                            if (pl.rapidBurstTurns > 0) { pl.rapidBurstTurns -= 1; if (pl.rapidBurstTurns <= 0) pl.rapidBurstStacks = 0; }
                            if (pl.tauntDefTurns > 0) pl.tauntDefTurns -= 1;
                            if (pl.stealthTurns > 0) pl.stealthTurns -= 1;
                            if (pl.heavyWoundTurns > 0) pl.heavyWoundTurns -= 1;
                            if (pl.superArmorTurns > 0) pl.superArmorTurns -= 1;
                            if (pl.condenseTurns > 0) pl.condenseTurns -= 1;
                            if (pl.swiftMotionTurns > 0) pl.swiftMotionTurns -= 1;
                            if (pl.battleSenseTurns > 0) pl.battleSenseTurns -= 1;
                            if (pl.shadowEraseTurns > 0) pl.shadowEraseTurns -= 1;
                            if (pl.chainLinkTurns > 0) { pl.chainLinkTurns -= 1; if (pl.chainLinkTurns <= 0) pl.chainLinked = false; }
                        });
                        const rInfo = startPvpNewRound(players, nextRound + 1, newLogs);
                        nextRound = rInfo.round;
                        nextRefSpd = rInfo.refSpd;
                        nextTurnId = rInfo.turnPlayerId;
                    }
                }

                await setDoc(doc(db, 'pvp_rooms', room.roomId), {
                    players,
                    round: nextRound,
                    refSpd: nextRefSpd,
                    turnPlayerId: nextTurnId,
                    lastActionVfx: vfxPayload,
                    logs: newLogs.slice(-24),
                    updatedAt: Date.now()
                }, { merge: true });
            }
            
            // 9. 渲染 PvP 主弹窗（大厅 / 排行榜 / 战前准备 / 实时战斗）
            function renderPvpModal() {
                const body = document.getElementById('pvp-modal-body');
                const tabsEl = document.getElementById('pvp-lobby-tabs');
                const titleEl = document.getElementById('pvp-modal-title');
                const subEl = document.getElementById('pvp-modal-sub');
                if (!body) return;

                if (pvpState.view === 'room' && pvpState.roomData) {
                    tabsEl.classList.add('hidden');
                    const room = pvpState.roomData;
                    titleEl.textContent = `⚔️ 切磋房间 ${room.roomId}（${room.mode}）`;
                    subEl.textContent = room.phase === 'prep'
                        ? '战前准备：选职业(直达Lv.10) + 加点 + 10本自选技能书 → 全员准备自动开战'
                        : (room.phase === 'battle' ? `第 ${room.round || 1} 回合实时对战中` : '切磋已结束');

                    if (room.phase === 'prep') {
                        renderPvpPrepView(body, room);
                    } else {
                        renderPvpBattleView(body, room);
                    }
                    return;
                }

                // 大厅视图
                tabsEl.classList.remove('hidden');
                titleEl.textContent = '⚔️ 好友切磋 · 实时联机 PvP';
                subEl.textContent = `我的切磋名：${getPvpMyName()} · 三档开局切磋 · 熟练度加成`;

                const tabOn = document.getElementById('tab-pvp-online');
                const tabRk = document.getElementById('tab-pvp-rank');
                tabOn.className = pvpState.lobbyTab === 'online'
                    ? 'py-2 rounded-xl text-xs font-black bg-amber-500 text-slate-950 shadow'
                    : 'py-2 rounded-xl text-xs font-black bg-slate-800 text-slate-300 border border-slate-700';
                tabRk.className = pvpState.lobbyTab === 'rank'
                    ? 'py-2 rounded-xl text-xs font-black bg-amber-500 text-slate-950 shadow'
                    : 'py-2 rounded-xl text-xs font-black bg-slate-800 text-slate-300 border border-slate-700';

                if (pvpState.lobbyTab === 'online') {
                    const onlineHtml = pvpState.onlinePlayers.length > 0
                        ? pvpState.onlinePlayers.map(pl => `
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="flex items-center space-x-1.5">
                                        <span class="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                                        <span class="text-xs font-black ${pl.isMe ? 'text-sky-300' : 'text-slate-100'} truncate">${pl.playerName}${pl.isMe ? ' (我)' : ''}</span>
                                        ${buildPlayerEquippedBadgeHtml(pl.titleId)}
                                    </div>
                                    <div class="text-[10px] text-slate-400 mt-0.5">${pl.status === 'in_battle' ? '⚔️ 切磋中' : (pl.status === 'in_room' ? '⏳ 房间准备中' : '🟢 空闲在线')}</div>
                                </div>
                                ${pl.isMe ? '<span class="text-[10px] text-slate-500">在线</span>' : `
                                    <div class="flex items-center space-x-1.5 flex-shrink-0">
                                        <button data-inv-id="${pl.playerId}" data-inv-name="${pl.playerName}" data-inv-mode="1v1" class="btn-pvp-direct-inv px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px]">邀1v1</button>
                                        <button data-inv-id="${pl.playerId}" data-inv-name="${pl.playerName}" data-inv-mode="2v2" class="btn-pvp-direct-inv px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-[11px]">邀2v2</button>
                                    </div>
                                `}
                            </div>
                        `).join('')
                        : '<div class="p-6 text-center text-xs text-slate-500">当前暂无其他在线玩家，可点上方创建房间把 4 位房间号发给朋友！</div>';

                    body.innerHTML = `
                        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
                            <div class="grid grid-cols-2 gap-2">
                                <button id="btn-pvp-create-1v1" class="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black">⚔️ 创建 1v1 房间</button>
                                <button id="btn-pvp-create-2v2" class="py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-black">🔥 创建 2v2 房间</button>
                            </div>
                            <div class="flex items-center space-x-2">
                                <input id="input-pvp-room-id" type="text" maxlength="4" placeholder="输入 4 位房间号加入" class="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500">
                                <button id="btn-pvp-join-room" class="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">加入房间</button>
                            </div>
                        </div>

                        <div class="flex items-center justify-between px-1">
                            <span class="text-xs font-bold text-emerald-400">🟢 当前在线玩家（${pvpState.onlinePlayers.length} 人）</span>
                            <button id="btn-pvp-refresh-online" class="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold">🔄 刷新在线</button>
                        </div>
                        <div class="space-y-2">${onlineHtml}</div>
                    `;

                    document.getElementById('btn-pvp-create-1v1').onclick = () => { playClickSfx(); createPvpRoom('1v1'); };
                    document.getElementById('btn-pvp-create-2v2').onclick = () => { playClickSfx(); createPvpRoom('2v2'); };
                    document.getElementById('btn-pvp-join-room').onclick = () => {
                        playClickSfx();
                        joinPvpRoom(document.getElementById('input-pvp-room-id').value);
                    };
                    document.getElementById('btn-pvp-refresh-online').onclick = async () => {
                        playClickSfx();
                        await fetchOnlinePlayers();
                        renderPvpModal();
                        showToast('🔄 已刷新在线玩家列表');
                    };
                    body.querySelectorAll('.btn-pvp-direct-inv').forEach(btn => {
                        btn.onclick = () => {
                            playClickSfx();
                            const tid = btn.getAttribute('data-inv-id');
                            const tname = btn.getAttribute('data-inv-name');
                            const mode = btn.getAttribute('data-inv-mode');
                            createPvpRoom(mode, { playerId: tid, playerName: tname });
                        };
                    });
                } else {
                    // 切磋排行榜（每日 / 每月胜利次数排名）
                    const isDaily = pvpState.rankPeriod === 'daily';
                    const sorted = [...pvpState.rankList]
                        .filter(x => (isDaily ? x.dailyWins : x.monthlyWins) > 0 || x.isMe)
                        .sort((a, b) => isDaily ? (b.dailyWins - a.dailyWins) : (b.monthlyWins - a.monthlyWins));

                    body.innerHTML = `
                        <div class="grid grid-cols-2 gap-2">
                            <button id="btn-pvp-rank-daily" class="py-2 rounded-xl text-xs font-black ${isDaily ? 'bg-sky-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300 border border-slate-700'}">📅 每日胜场榜（${getTodayDateKey()}）</button>
                            <button id="btn-pvp-rank-monthly" class="py-2 rounded-xl text-xs font-black ${!isDaily ? 'bg-sky-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300 border border-slate-700'}">🗓️ 每月胜场榜（${getThisMonthKey()}）</button>
                        </div>
                        <div class="space-y-2">
                            ${sorted.length === 0
                                ? '<div class="p-6 text-center text-xs text-slate-500">本期暂无切磋胜场记录，快邀请好友打一局抢占榜首！</div>'
                                : sorted.map((it, i) => {
                                    const wins = isDaily ? it.dailyWins : it.monthlyWins;
                                    const badge = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
                                    return `
                                        <div class="p-3 rounded-xl border ${it.isMe ? 'border-sky-400 bg-sky-950/30' : 'border-slate-800 bg-slate-950'} flex items-center justify-between">
                                            <div class="flex items-center space-x-2.5 min-w-0">
                                                <span class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-xs font-black text-amber-400">${badge}</span>
                                                <div class="min-w-0">
                                                    <div class="text-xs font-black text-slate-100 truncate">${it.playerName}${it.isMe ? ' (我)' : ''} ${buildPlayerEquippedBadgeHtml(it.titleId)}</div>
                                                    <div class="text-[10px] text-slate-400">历史总胜场：${it.totalWins} 胜</div>
                                                </div>
                                            </div>
                                            <div class="text-right flex-shrink-0">
                                                <div class="text-sm font-black text-amber-400">${wins} 胜</div>
                                                <div class="text-[10px] text-slate-400">${isDaily ? '今日胜场' : '本月胜场'}</div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')
                            }
                        </div>
                    `;
                    document.getElementById('btn-pvp-rank-daily').onclick = () => { playClickSfx(); pvpState.rankPeriod = 'daily'; renderPvpModal(); };
                    document.getElementById('btn-pvp-rank-monthly').onclick = () => { playClickSfx(); pvpState.rankPeriod = 'monthly'; renderPvpModal(); };
                }
            }

            // 10. 渲染战前准备大厅（选职业 -> Lv.10加点 -> 10本自选书 -> 全员准备开战）
            function renderPvpPrepView(body, room) {
                const myId = getPvpMyId();
                const playersObj = room.players || {};
                const me = playersObj[myId];
                if (!me) return;

                const teamA = Object.values(playersObj).filter(x => x.team === 'A');
                const teamB = Object.values(playersObj).filter(x => x.team === 'B');
                const maxPerTeam = room.mode === '2v2' ? 2 : 1;
                const unlockedList = CLASSES.filter(c => c.unlockedDefault || state.unlockedClasses[c.id]);

                const cls = getClassConfig(me.classId);
                const isWanfa = me.classId === 'wanfa_tianzun';
                const canLearn = (sk) => {
                    if (!sk || !sk.isPublic) return false;
                    if (sk.tankExclusiveOnly && !hasPlayerClassPassive(me, 'tank')) return false;
                    if (isWanfa || me.classId === 'freelancer' || !sk.allowedClasses) return true;
                    return sk.allowedClasses.some(cid => hasPlayerClassPassive(me, cid));
                };
                const pool = Object.values(PUBLIC_SKILLS).filter(canLearn);
                const unlearned = pool.filter(sk => !(me.learnedSkills || []).some(s => s.id === sk.id));
                const upgradable = (me.learnedSkills || []).filter(s => s.level < getSkillMaxLevelCap(me, s));

                const renderSlot = (arr, label, color) => `
                    <div class="p-2.5 rounded-xl bg-slate-950 border ${color} space-y-1.5">
                        <div class="text-[11px] font-black text-slate-200">${label}（${arr.length}/${maxPerTeam}）</div>
                        ${arr.map(x => `
                            <div class="flex items-center justify-between text-[11px] bg-slate-900 px-2 py-1 rounded-lg">
                                <span class="truncate font-bold text-slate-100">${x.name} <span class="text-amber-400">[${x.className}]</span></span>
                                <span class="${x.ready ? 'text-emerald-400 font-black' : 'text-slate-500'}">${x.ready ? '✅已准备' : '配置中'}</span>
                            </div>
                        `).join('')}
                        ${arr.length < maxPerTeam ? `<div class="text-[10px] text-slate-500 text-center py-1">等待好友加入...</div>` : ''}
                    </div>
                `;

                const otherOnline = pvpState.onlinePlayers.filter(x => !x.isMe && !playersObj[x.playerId]);

                body.innerHTML = `
                    <!-- 双方队伍槽位 -->
                    <div class="grid grid-cols-2 gap-2">
                        ${renderSlot(teamA, '🔵 A 队', 'border-sky-500/40')}
                        ${renderSlot(teamB, '🔴 B 队', 'border-rose-500/40')}
                    </div>

                    <div class="flex items-center justify-between gap-2 text-[11px]">
                        <span class="text-slate-400">房间号：<b class="text-amber-400 text-sm">${room.roomId}</b></span>
                        <div class="flex items-center space-x-1.5">
                            ${room.mode === '2v2' && !me.ready ? `<button id="btn-pvp-switch-team" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold">🔄 换队</button>` : ''}
                            <button id="btn-pvp-leave-room" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 font-bold">退出房间</button>
                        </div>
                    </div>

                    ${otherOnline.length > 0 ? `
                        <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                            <div class="text-[11px] font-bold text-emerald-400">📨 邀请其他在线玩家加入本房间：</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${otherOnline.map(op => `<button data-room-inv-id="${op.playerId}" data-room-inv-name="${op.playerName}" class="btn-room-inv-online px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-bold">+ 邀 ${op.playerName}</button>`).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <!-- 1. 三段式职业选择（初阶 → 进阶 → 高级；熟练度入场等级固定 +10 级） -->
                    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs ${me.ready ? 'opacity-60 pointer-events-none' : ''}">
                        <div class="flex items-center justify-between">
                            <span class="font-black text-amber-400">1. 选择出战职业（当前 Lv.${me.level} · 熟练度入场+10级）</span>
                        </div>
                        <div class="space-y-1.5">
                            <div class="text-[10px] text-slate-400 font-bold">① 初阶职业：</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${unlockedList.filter(c => !c.isAdvanced && !c.isHighTier).map(c => {
                                    const lvHint = Math.max(1, ...(getClassAllowedStartLevels(c.id) || [1])) + 10;
                                    return `<button data-pvp-cls="${c.id}" class="btn-pvp-pick-cls px-2 py-1 rounded-lg text-[11px] font-black border transition ${me.classId === c.id ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">${c.name} <span class="opacity-75 text-[9px]">Lv.${lvHint}</span></button>`;
                                }).join('')}
                            </div>
                            ${unlockedList.some(c => c.isAdvanced) ? `
                                <div class="text-[10px] text-sky-400 font-bold pt-1">② 进阶职业：</div>
                                <div class="flex flex-wrap gap-1.5">
                                    ${unlockedList.filter(c => c.isAdvanced).map(c => {
                                        const lvHint = Math.max(1, ...(getClassAllowedStartLevels(c.id) || [1])) + 10;
                                        return `<button data-pvp-cls="${c.id}" class="btn-pvp-pick-cls px-2 py-1 rounded-lg text-[11px] font-black border transition ${me.classId === c.id ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 text-sky-200 border-sky-700/50'}">${c.name} <span class="opacity-75 text-[9px]">Lv.${lvHint}</span></button>`;
                                    }).join('')}
                                </div>
                            ` : ''}
                            ${unlockedList.some(c => c.isHighTier) ? `
                                <div class="text-[10px] text-amber-300 font-bold pt-1">③ 高级职业：</div>
                                <div class="flex flex-wrap gap-1.5">
                                    ${unlockedList.filter(c => c.isHighTier).map(c => {
                                        const lvHint = Math.max(1, ...(getClassAllowedStartLevels(c.id) || [1])) + 10;
                                        return `<button data-pvp-cls="${c.id}" class="btn-pvp-pick-cls px-2 py-1 rounded-lg text-[11px] font-black border transition ${me.classId === c.id ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-yellow-300' : 'bg-slate-900 text-amber-200 border-amber-500/50'}">${c.name} <span class="opacity-75 text-[9px]">Lv.${lvHint}</span></button>`;
                                    }).join('')}
                                </div>
                            ` : ''}
                        </div>
                        <div class="grid grid-cols-4 gap-1 text-[10px] text-slate-300 bg-slate-900 p-2 rounded-lg">
                            <span>血:<b>${me.maxHp}</b></span><span>蓝:<b>${me.maxMp}</b></span>
                            <span>攻:<b>${me.atk}</b></span><span>防:<b>${me.def}</b></span>
                            <span>速:<b>${me.spd}</b></span><span>精:<b>${me.spi}</b></span>
                            <span>命:<b>${me.hit}</b></span><span>闪:<b>${me.eva}</b></span>
                        </div>
                    </div>

                    <!-- 2. Lv.10 五维自由加点 -->
                    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs ${me.ready ? 'opacity-60 pointer-events-none' : ''}">
                        <div class="flex items-center justify-between">
                            <span class="font-black text-emerald-400">2. Lv.${me.level} 五维加点（剩 ${me.freePoints} 点）</span>
                            <button id="btn-pvp-reset-pts" class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">🔄 重置</button>
                        </div>
                        <div class="space-y-1.5">
                            ${[
                                { k: 'str', n: '力量', v: me.str },
                                { k: 'vit', n: '体质', v: me.vit },
                                { k: 'agi', n: '敏捷', v: me.agi },
                                { k: 'int', n: '智力', v: me.int },
                                { k: 'wis', n: '智慧', v: me.wis }
                            ].map(it => `
                                <div class="flex items-center justify-between bg-slate-900 px-2.5 py-1.5 rounded-lg">
                                    <span class="font-bold text-slate-200">${it.n}：${it.v}</span>
                                    <div class="flex items-center space-x-1">
                                        <button data-pk="${it.k}" data-pa="1" class="btn-pvp-add-stat px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[10px]">+1</button>
                                        <button data-pk="${it.k}" data-pa="10" class="btn-pvp-add-stat px-2 py-0.5 rounded bg-amber-500/25 text-amber-300 border border-amber-500/40 font-black text-[10px]">+10</button>
                                        <button data-pk="${it.k}" data-pa="all" class="btn-pvp-add-stat px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-black text-[10px]">全加</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- 3. 10 本自选技能书 -->
                    <div class="p-3 rounded-xl bg-slate-950 border border-sky-500/40 space-y-2 text-xs ${me.ready ? 'opacity-60 pointer-events-none' : ''}">
                        <div class="flex items-center justify-between">
                            <span class="font-black text-sky-400">3. 自选技能书（剩余 ${me.selectBooksLeft} / 10 本）</span>
                            <span class="text-[10px] text-slate-400">已学 ${(me.learnedSkills || []).length} 个</span>
                        </div>
                        ${me.selectBooksLeft > 0 ? `
                            <div class="grid grid-cols-2 gap-1.5">
                                <button id="btn-pvp-bm-learn" class="py-1.5 rounded-lg font-black text-[11px] ${pvpState.prepBookMode === 'learn' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-amber-300 border border-amber-500/40'}">📖 学新技能(${unlearned.length})</button>
                                <button id="btn-pvp-bm-upg" class="py-1.5 rounded-lg font-black text-[11px] ${pvpState.prepBookMode === 'upgrade' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-emerald-300 border border-emerald-500/40'}">⬆️ 升已学技能(${upgradable.length})</button>
                            </div>
                            ${pvpState.prepBookMode === 'learn' ? `
                                <div class="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto scroll-container pt-1">
                                    ${unlearned.map(sk => `<button data-pvp-learn="${sk.id}" class="btn-pvp-learn-sk p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-left text-[11px] font-bold text-amber-300">【${sk.name}】</button>`).join('')}
                                </div>
                            ` : ''}
                            ${pvpState.prepBookMode === 'upgrade' ? `
                                <div class="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto scroll-container pt-1">
                                    ${upgradable.map(sk => `<button data-pvp-upg="${sk.id}" class="btn-pvp-upg-sk p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-left text-[11px] font-bold text-emerald-300">【${sk.name}】Lv.${sk.level}→${sk.level + 1}</button>`).join('')}
                                </div>
                            ` : ''}
                        ` : '<div class="text-[11px] text-emerald-400">✅ 10 本自选技能书已全部使用完毕！</div>'}
                    </div>

                    <!-- 底部准备大按钮 -->
                    <button id="btn-pvp-toggle-ready" class="w-full py-3.5 rounded-2xl font-black text-sm shadow-lg transition ${
                        me.ready
                            ? 'bg-slate-800 text-amber-400 border border-amber-500/50'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950'
                    }">
                        ${me.ready ? '⏳ 已准备（等待其他人全部准备...点击可取消）' : '✅ 配置完毕，点击准备！'}
                    </button>
                `;

                const syncMeToRoom = async (updatedMe) => {
                    await setDoc(doc(db, 'pvp_rooms', room.roomId), {
                        players: { [myId]: updatedMe },
                        updatedAt: Date.now()
                    }, { merge: true });
                };

                const leaveBtn = document.getElementById('btn-pvp-leave-room');
                if (leaveBtn) leaveBtn.onclick = async () => {
                    playClickSfx();
                    const copy = { ...playersObj };
                    delete copy[myId];
                    try {
                        if (Object.keys(copy).length === 0) await deleteDoc(doc(db, 'pvp_rooms', room.roomId));
                        else await setDoc(doc(db, 'pvp_rooms', room.roomId), { ...room, players: copy, hostId: Object.keys(copy)[0], updatedAt: Date.now() }, { merge: false });
                    } catch (e) {}
                    leavePvpRoomLocal();
                    renderPvpModal();
                };

                const switchBtn = document.getElementById('btn-pvp-switch-team');
                if (switchBtn) switchBtn.onclick = () => {
                    playClickSfx();
                    const nextTeam = me.team === 'A' ? 'B' : 'A';
                    const targetArr = nextTeam === 'A' ? teamA : teamB;
                    if (targetArr.length >= maxPerTeam) return showToast(`${nextTeam} 队人数已满！`);
                    syncMeToRoom({ ...me, team: nextTeam });
                };

                body.querySelectorAll('.btn-room-inv-online').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        sendPvpInvite(btn.getAttribute('data-room-inv-id'), btn.getAttribute('data-room-inv-name'), room.roomId, room.mode);
                    };
                });

                body.querySelectorAll('.btn-pvp-pick-cls').forEach(btn => {
                    btn.onclick = () => {
                        playClickSfx();
                        const cid = btn.getAttribute('data-pvp-cls');
                        const fresh = buildPvpPlayerData(cid, me.team);
                        pvpState.prepBookMode = null;
                        syncMeToRoom(fresh);
                    };
                });

                const resetBtn = document.getElementById('btn-pvp-reset-pts');
                if (resetBtn) resetBtn.onclick = () => {
                    playClickSfx();
                    const fresh = buildPvpPlayerData(me.classId, me.team);
                    fresh.selectBooksLeft = me.selectBooksLeft;
                    fresh.learnedSkills = me.learnedSkills;
                    syncMeToRoom(fresh);
                };

                body.querySelectorAll('.btn-pvp-add-stat').forEach(btn => {
                    btn.onclick = () => {
                        if (me.freePoints <= 0) return;
                        playClickSfx();
                        const k = btn.getAttribute('data-pk');
                        const a = btn.getAttribute('data-pa');
                        const add = a === 'all' ? me.freePoints : Math.min(me.freePoints, parseInt(a, 10) || 1);
                        const copy = { ...me, [k]: me[k] + add, freePoints: me.freePoints - add };
                        recalcPvpPlayerDerived(copy);
                        syncMeToRoom(copy);
                    };
                });

                const bmLearn = document.getElementById('btn-pvp-bm-learn');
                if (bmLearn) bmLearn.onclick = () => { playClickSfx(); pvpState.prepBookMode = pvpState.prepBookMode === 'learn' ? null : 'learn'; renderPvpModal(); };
                const bmUpg = document.getElementById('btn-pvp-bm-upg');
                if (bmUpg) bmUpg.onclick = () => { playClickSfx(); pvpState.prepBookMode = pvpState.prepBookMode === 'upgrade' ? null : 'upgrade'; renderPvpModal(); };

                body.querySelectorAll('.btn-pvp-learn-sk').forEach(btn => {
                    btn.onclick = () => {
                        if (me.selectBooksLeft <= 0) return;
                        playClickSfx();
                        const skId = btn.getAttribute('data-pvp-learn');
                        const sk = ALL_SKILLS[skId];
                        if (!sk) return;
                        const copy = JSON.parse(JSON.stringify(me));
                        copy.learnedSkills.push({ id: sk.id, name: sk.name, level: me.classId === 'wanfa_tianzun' ? 6 : 1, maxCap: cls.isHighTier ? 15 : (sk.isAdvSkill ? 6 : 3), desc: sk.desc, isExclusive: !sk.isPublic });
                        copy.selectBooksLeft -= 1;
                        syncMeToRoom(copy);
                    };
                });

                body.querySelectorAll('.btn-pvp-upg-sk').forEach(btn => {
                    btn.onclick = () => {
                        if (me.selectBooksLeft <= 0) return;
                        playClickSfx();
                        const skId = btn.getAttribute('data-pvp-upg');
                        const copy = JSON.parse(JSON.stringify(me));
                        const targetSk = copy.learnedSkills.find(s => s.id === skId);
                        if (!targetSk) return;
                        const _pvpUnupg = ['guardian_passive', 'ten_thousand_poisons', 'pursuit_combo', 'phantom_mirage', 'sword_awe', 'enlightened', 'myriad_swords_one', 'domain_passive', 'super_armor', 'law_passive', 'all_methods', 'contemplate_all', 'precision_hit', 'destined_hit', 'roll_dice', 'rapid_fire_passive', 'qi_mirror', 'life_death_line', 'borrow_fire', 'interrupt_skill', 'predict_dodge', 'demon_realm_domain', 'qi_magnanimity'];
                        if (_pvpUnupg.includes(targetSk.id) || (targetSk.id === 'pure_dao' && !(copy.classId === 'pure_sword_dao' && copy.isAwakened))) return showToast(`【${targetSk.name}】为不可升级技能！`);
                        targetSk.level += 1;
                        copy.selectBooksLeft -= 1;
                        syncMeToRoom(copy);
                    };
                });

                document.getElementById('btn-pvp-toggle-ready').onclick = () => {
                    playClickSfx();
                    syncMeToRoom({ ...me, ready: !me.ready });
                };
            }

            // 11. 渲染实时 PvP 战斗画面
            function renderPvpBattleView(body, room) {
                const myId = getPvpMyId();
                const playersObj = room.players || {};
                const me = playersObj[myId];
                if (!me) return;

                const enemies = Object.values(playersObj).filter(x => x.team !== me.team);
                const allies = Object.values(playersObj).filter(x => x.team === me.team);
                const aliveEnemies = enemies.filter(x => x.hp > 0);
                if (aliveEnemies.length > 0 && !aliveEnemies.some(e => e.id === pvpState.selectedTargetId)) {
                    pvpState.selectedTargetId = aliveEnemies[0].id;
                }

                const isMyTurn = room.phase === 'battle' && room.turnPlayerId === myId && me.hp > 0;
                const turnActor = playersObj[room.turnPlayerId];
                const activeSkills = (me.learnedSkills || []).filter(s => !(ALL_SKILLS[s.id] && ALL_SKILLS[s.id].isPassive));

                const renderFighterCard = (f, isEnemy) => {
                    const hpPct = Math.max(0, Math.min(100, Math.round((f.hp / f.maxHp) * 100)));
                    const shVal = f.shield || 0;
                    const shPct = shVal > 0 ? Math.min(100, Math.max(8, Math.round((shVal / f.maxHp) * 100))) : 0;
                    const isTarget = isEnemy && f.id === pvpState.selectedTargetId && f.hp > 0;
                    const isActing = room.turnPlayerId === f.id && room.phase === 'battle';
                    const pvpBadges = [];
                    if (f.superArmorTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-amber-950 text-amber-300 border border-amber-400 text-[9px]">🛡️霸体(' + f.superArmorTurns + ')</span>');
                    if (f.stealthTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-purple-950 text-purple-300 border border-purple-400 text-[9px]">🌑隐身</span>');
                    if (f.thornsTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/50 text-[9px]">🌵反伤</span>');
                    if (f.battleSenseTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-sky-950 text-sky-300 border border-sky-400 text-[9px]">⚡战意</span>');
                    if (f.slipperyFootTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-sky-950 text-sky-300 border border-sky-400 text-[9px]">💨脚滑90%</span>');
                    if (f.empowerPct > 0) pvpBadges.push('<span class="px-1 rounded bg-amber-950 text-amber-300 border border-amber-500/50 text-[9px]">⬆️强化+' + f.empowerPct + '%</span>');
                    if (f.chainLinked) pvpBadges.push('<span class="px-1 rounded bg-indigo-950 text-indigo-300 border border-indigo-400 text-[9px]">⛓️锁链</span>');
                    if (f.shadowEraseTurns > 0) pvpBadges.push('<span class="px-1 rounded bg-purple-950 text-purple-200 border border-purple-400 text-[9px]">🌑闪避-100%</span>');
                    if (f.bleedStacks > 0) pvpBadges.push('<span class="px-1 rounded bg-rose-950 text-rose-300 border border-rose-500/50 text-[9px]">🩸流血×' + f.bleedStacks + '</span>');
                    if (f.erosionStacks > 0) pvpBadges.push('<span class="px-1 rounded bg-purple-950 text-purple-300 border border-purple-500/50 text-[9px]">🟣侵蚀×' + f.erosionStacks + '</span>');
                    const pvpBadgesHtml = pvpBadges.length > 0 ? '<div class="flex flex-wrap gap-1 mt-1">' + pvpBadges.join('') + '</div>' : '';
                    return `
                        <div id="pvp-fighter-${f.id}" data-pvp-target="${f.id}" class="${isEnemy ? 'pvp-enemy-card cursor-pointer' : ''} relative p-2.5 rounded-xl border transition ${
                            f.hp <= 0 ? 'bg-slate-950/50 border-slate-800 opacity-45'
                                : (isActing ? 'border-amber-400 bg-amber-950/30 shadow-md'
                                    : (isTarget ? 'border-rose-500 bg-slate-900' : 'border-slate-800 bg-slate-950'))
                        }">
                            <div class="flex items-center justify-between text-xs mb-1 gap-1">
                                <span class="font-black ${isEnemy ? 'text-rose-300' : 'text-sky-300'} truncate">${isTarget ? '🎯 ' : ''}${f.name} [${f.className}]</span>
                                <span class="text-[10px] flex-shrink-0 ${f.hp <= 0 ? 'text-slate-500' : 'text-amber-400 font-bold'}">${f.hp <= 0 ? '💀阵亡' : (isActing ? `⚡行动中(剩${f.actionsLeft || 0}动)` : `速:${getPvpEffStats(f).spd}(${f.speedAcc || 0}/${room.refSpd || 10}) 行:${f.actionsLeft || 0}`)}${f.chainLinked ? ' ⛓️' : ''}</span>
                            </div>
                            <div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden mb-1 relative">
                                <div class="h-full ${isEnemy ? 'bg-rose-500' : 'bg-emerald-500'} transition-all" style="width:${hpPct}%"></div>
                                ${shVal > 0 ? `<div class="absolute top-0 left-0 h-full bg-gradient-to-r from-sky-400/90 to-cyan-300/95 transition-all pointer-events-none" style="width:${shPct}%"></div>` : ''}
                            </div>
                            <div class="flex items-center justify-between text-[10px] text-slate-300 gap-1">
                                <span class="truncate">HP:${f.hp}/${f.maxHp}${shVal > 0 ? ` <span class="px-1 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-400/60 font-black">🛡️+${shVal}</span>` : ''}</span>
                                <span class="flex-shrink-0">${f.energyName || '蓝'}:${f.mp}/${f.maxMp}</span>
                            </div>
                            ${pvpBadgesHtml}
                        </div>
                    `;
                };

                body.innerHTML = `
                    <!-- 敌方阵营 -->
                    <div class="space-y-1.5">
                        <div class="text-[11px] font-bold text-rose-400">🔴 敌方阵营（点击切换目标）</div>
                        <div class="grid ${enemies.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                            ${enemies.map(e => renderFighterCard(e, true)).join('')}
                        </div>
                    </div>

                    <!-- 回合状态与实时战报 -->
                    <div class="p-2.5 rounded-xl bg-slate-950 border ${isMyTurn ? 'border-amber-400' : 'border-slate-800'} space-y-1.5">
                        <div class="text-xs font-black text-center ${isMyTurn ? 'text-amber-400' : 'text-slate-300'}">
                            ${room.phase === 'finished'
                                ? `🏆 切磋结束！【${room.winnerTeam} 队】获胜！${room.winnerTeam === me.team ? '（恭喜你赢下本局！）' : ''}`
                                : (isMyTurn ? '⚡ 轮到你行动！请选择攻击、防御或技能' : `⏳ 等待【${turnActor ? turnActor.name : '...'}】行动中...`)}
                        </div>
                        <div class="max-h-28 overflow-y-auto scroll-container space-y-0.5 text-[10px] text-slate-300 border-t border-slate-800 pt-1.5">
                            ${(room.logs || []).slice().reverse().map(l => `<div>${l}</div>`).join('')}
                        </div>
                    </div>

                    <!-- 我方阵营 -->
                    <div class="space-y-1.5">
                        <div class="flex items-center justify-between"><span class="text-[11px] font-bold text-sky-400">🔵 我方阵营</span>${room.phase === 'battle' ? '<button id="btn-pvp-surrender" type="button" class="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 font-bold">🏳️ 认输/结束</button>' : ''}</div>
                        <div class="grid ${allies.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                            ${allies.map(a => renderFighterCard(a, false)).join('')}
                        </div>
                    </div>

                    <!-- 战斗操作面板 / 结算按钮 -->
                    ${room.phase === 'finished' ? `
                        <button id="btn-pvp-finish-back" class="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow">
                            🏆 返回切磋大厅查看排行榜
                        </button>
                    ` : `
                        <div class="space-y-2 ${!isMyTurn ? 'opacity-50 pointer-events-none' : ''}">
                            <div class="grid grid-cols-3 gap-1.5">
                                <button id="btn-pvp-atk" class="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">🗡️ 攻击</button>
                                <button id="btn-pvp-def" class="py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">🛡️ 防御</button>
                                <button id="btn-pvp-rest" class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs">💤 休息</button>
                            </div>
                            <div class="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto scroll-container">
                                ${activeSkills.map(sk => {
                                    const c = getSkillMpCost(me, sk);
                                    return `
                                        <button data-pvp-cast="${sk.id}" class="btn-pvp-cast-sk p-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 border border-indigo-500/50 text-left">
                                            <div class="flex items-center justify-between text-xs font-black text-indigo-300">
                                                <span class="truncate">✨ ${sk.name} Lv.${sk.level}</span>
                                                <span class="text-[10px] text-sky-400">-${c}</span>
                                            </div>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `}
                `;

                body.querySelectorAll('.pvp-enemy-card').forEach(card => {
                    card.onclick = () => {
                        const tid = card.getAttribute('data-pvp-target');
                        if (playersObj[tid] && playersObj[tid].hp > 0) {
                            pvpState.selectedTargetId = tid;
                            renderPvpModal();
                        }
                    };
                });

                const backBtn = document.getElementById('btn-pvp-finish-back');
                if (backBtn) backBtn.onclick = async () => {
                    playClickSfx();
                    leavePvpRoomLocal();
                    pvpState.lobbyTab = 'rank';
                    await fetchPvpLeaderboard();
                    renderPvpModal();
                };

                const atkBtn = document.getElementById('btn-pvp-atk');
                if (atkBtn) atkBtn.onclick = () => submitPvpAction('attack');
                const defBtn = document.getElementById('btn-pvp-def');
                if (defBtn) defBtn.onclick = () => submitPvpAction('defend');
                const restBtn = document.getElementById('btn-pvp-rest');
                if (restBtn) restBtn.onclick = () => submitPvpAction('rest');
                const surrBtn = document.getElementById('btn-pvp-surrender');
                if (surrBtn) surrBtn.onclick = async () => {
                    playClickSfx();
                    const oppTeam = me.team === 'A' ? 'B' : 'A';
                    await setDoc(doc(db, 'pvp_rooms', room.roomId), {
                        phase: 'finished', winnerTeam: oppTeam,
                        logs: [...(room.logs || []), '🏳️ 【' + me.name + '】主动认输，【' + oppTeam + ' 队】获胜！'].slice(-24),
                        updatedAt: Date.now()
                    }, { merge: true });
                };
                body.querySelectorAll('.btn-pvp-cast-sk').forEach(btn => {
                    btn.onclick = () => submitPvpAction('skill', btn.getAttribute('data-pvp-cast'));
                });
            }

            // 12. 绑定入口与弹窗按钮
            window.__openPvpModal = async (defaultTab = 'online') => {
                pvpState.lobbyTab = defaultTab;
                document.getElementById('pvp-modal').classList.remove('hidden');
                if (pvpState.view === 'lobby') {
                    if (defaultTab === 'online') await fetchOnlinePlayers();
                    else await fetchPvpLeaderboard();
                }
                renderPvpModal();
            };

            // ==================== 史诗剧情～1 2-4人实时联机 Co-op 引擎 ====================
            const epicCoopState = { roomId: null, roomData: null, unsub: null, selectedStageId: 'epic_1' };
            const EPIC_COOP_CHAPTERS = [
                { id: 'epic_1', name: '史诗～1' },
                { id: 'epic_2', name: '史诗～2' },
                { id: 'epic_3', name: '史诗～3' },
                { id: 'epic_4', name: '史诗～4' }
            ];
            function isEpicCoopChapterUnlocked(stageId) {
                const stObj = STAGES.find(s => s.id === stageId);
                return stObj ? isStageUnlocked(stObj) : isEpicUnlocked();
            }

            async function createEpicCoopRoom(diffId = 'hard', stageId = null) {
                const chosenStage = stageId || epicCoopState.selectedStageId || 'epic_1';
                if (!isEpicCoopChapterUnlocked(chosenStage)) {
                    const ch = EPIC_COOP_CHAPTERS.find(x => x.id === chosenStage);
                    return showToast(`🔒 尚未解锁【${ch ? ch.name : chosenStage}】，请先通关前置史诗困难及以上！`);
                }
                await ensureCloudAuth();
                const roomId = 'E' + String(Math.floor(1000 + Math.random() * 9000));
                const myId = getPvpMyId();
                const myPl = buildPvpPlayerData(state.selectedClassId || 'freelancer', 'A');
                myPl.ready = false;
                const chMeta = EPIC_COOP_CHAPTERS.find(x => x.id === chosenStage) || EPIC_COOP_CHAPTERS[0];
                const payload = {
                    roomId,
                    hostId: myId,
                    stageId: chMeta.id,
                    stageName: chMeta.name,
                    difficultyId: ['hard', 'challenge', 'hell', 'inhuman', 'transcend'].includes(diffId) ? diffId : 'hard',
                    phase: 'prep',
                    floor: 1,
                    maxFloor: 110,
                    votes: {},
                    tieBreakNeeded: false,
                    roads: [
                        { type: '山洞', icon: '⛰️', preview: `${chMeta.name}山洞探索` },
                        { type: '树林', icon: '🌲', preview: `${chMeta.name}树林探索` },
                        { type: '小路', icon: '🛤️', preview: `${chMeta.name}小路探索` }
                    ],
                    players: { [myId]: myPl },
                    logs: [`🌌 【${chMeta.name}】联机房间 ${roomId} 已创建（2~4人 · 选路投票平票房主决定）。`],
                    updatedAt: Date.now()
                };
                await setDoc(doc(db, 'epic_coop_rooms', roomId), payload);
                subscribeEpicCoopRoom(roomId);
            }

            async function joinEpicCoopRoom(roomId) {
                if (!isEpicUnlocked()) return showToast('🔒 仅限已解锁史诗关卡的玩家加入！');
                await ensureCloudAuth();
                const cleanId = String(roomId || '').trim().toUpperCase();
                if (!cleanId) return showToast('请输入史诗房间号');
                const ref = doc(db, 'epic_coop_rooms', cleanId);
                const snap = await getDoc(ref);
                if (!snap.exists()) return showToast(`未找到史诗房间 ${cleanId}`);
                const data = snap.data();
                const myId = getPvpMyId();
                const pls = data.players || {};
                if (!pls[myId]) {
                    if (data.phase !== 'prep') return showToast('该史诗房间已出发，无法中途加入');
                    if (Object.keys(pls).length >= 4) return showToast('该史诗房间已满 4 人！');
                    const myPl = buildPvpPlayerData(state.selectedClassId || 'freelancer', 'A');
                    myPl.ready = false;
                    pls[myId] = myPl;
                    await setDoc(ref, {
                        players: pls,
                        logs: [...(data.logs || []), `👋 【${getPvpMyName()}】加入了史诗联机队伍！`].slice(-24),
                        updatedAt: Date.now()
                    }, { merge: true });
                }
                subscribeEpicCoopRoom(cleanId);
            }

            function subscribeEpicCoopRoom(roomId) {
                if (epicCoopState.unsub) epicCoopState.unsub();
                epicCoopState.roomId = roomId;
                epicCoopState.unsub = onSnapshot(doc(db, 'epic_coop_rooms', roomId), (snap) => {
                    if (!snap.exists()) {
                        epicCoopState.roomId = null;
                        epicCoopState.roomData = null;
                        renderEpicCoopModal();
                        return;
                    }
                    epicCoopState.roomData = snap.data();
                    renderEpicCoopModal();
                });
            }

            function renderEpicCoopModal() {
                const modal = document.getElementById('pvp-modal');
                const body = document.getElementById('pvp-modal-body');
                const tabsEl = document.getElementById('pvp-lobby-tabs');
                const titleEl = document.getElementById('pvp-modal-title');
                const subEl = document.getElementById('pvp-modal-sub');
                if (!modal || !body) return;
                modal.classList.remove('hidden');
                tabsEl.classList.add('hidden');

                const room = epicCoopState.roomData;
                if (!room) {
                    const selStg = epicCoopState.selectedStageId || 'epic_1';
                    titleEl.textContent = '🌌 史诗剧情（1~3章）联机大厅（2~4人）';
                    subEl.textContent = '支持史诗～1 / 史诗～2 / 史诗～3 共斗 · 选路投票（平票房主定）';
                    body.innerHTML = `
                        <div class="p-3.5 rounded-xl bg-slate-950 border border-purple-500/40 space-y-3">
                            <div class="text-xs font-black text-purple-300">1. 选择史诗章节</div>
                            <div class="grid grid-cols-3 gap-1.5">
                                ${EPIC_COOP_CHAPTERS.map(ch => {
                                    const unl = isEpicCoopChapterUnlocked(ch.id);
                                    const active = selStg === ch.id;
                                    return `<button data-ec-stage="${ch.id}" class="btn-ec-stage py-2 rounded-lg border text-[11px] font-black transition ${active ? 'bg-amber-500 text-slate-950 border-amber-400 shadow' : (unl ? 'bg-slate-900 text-purple-200 border-purple-500/40 hover:border-amber-400' : 'bg-slate-950 text-slate-600 border-slate-800 opacity-60')}">${unl ? ch.name : '🔒 ' + ch.name}</button>`;
                                }).join('')}
                            </div>
                            <div class="text-xs font-black text-purple-300 pt-1">2. 选择难度并创建房间</div>
                            <div class="grid grid-cols-5 gap-1">
                                ${['hard', 'challenge', 'hell', 'inhuman', 'transcend'].map(did => {
                                    const d = DIFFICULTIES.find(x => x.id === did);
                                    return `<button data-ec-create="${did}" class="btn-ec-create py-2 rounded-lg bg-purple-950/80 hover:bg-purple-800 border border-purple-500/50 text-purple-200 text-[11px] font-black">${d ? d.shortName : did}</button>`;
                                }).join('')}
                            </div>
                        </div>
                        <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <div class="text-xs font-black text-amber-300">🔑 加入已有史诗房间</div>
                            <div class="flex gap-2">
                                <input id="inp-ec-room-id" type="text" placeholder="输入房间号如 E1234" class="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white" />
                                <button id="btn-ec-join" class="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">加入</button>
                            </div>
                        </div>
                    `;
                    body.querySelectorAll('.btn-ec-stage').forEach(b => {
                        b.onclick = () => {
                            const sid = b.getAttribute('data-ec-stage');
                            if (!isEpicCoopChapterUnlocked(sid)) return showToast('🔒 需先通关前一章史诗（困难及以上）解锁该章节联机！');
                            epicCoopState.selectedStageId = sid;
                            renderEpicCoopModal();
                        };
                    });
                    body.querySelectorAll('.btn-ec-create').forEach(b => {
                        b.onclick = () => createEpicCoopRoom(b.getAttribute('data-ec-create'), epicCoopState.selectedStageId);
                    });
                    const jBtn = body.querySelector('#btn-ec-join');
                    if (jBtn) jBtn.onclick = () => joinEpicCoopRoom(body.querySelector('#inp-ec-room-id')?.value);
                    return;
                }

                const myId = getPvpMyId();
                const isHost = room.hostId === myId;
                const pls = Object.values(room.players || {});
                const diffObj = DIFFICULTIES.find(d => d.id === room.difficultyId) || DIFFICULTIES[2];
                titleEl.textContent = `🌌 ${room.stageName || "史诗～1"} 联机 ${room.roomId}（${diffObj.shortName} · ${pls.length}/4人）`;
                subEl.textContent = `第 ${room.floor || 1} / 110 关 · ${room.phase === 'prep' ? '队伍集结中' : (room.phase === 'road_vote' ? '全队选路投票中' : '联机战斗中')}`;

                if (room.phase === 'prep') {
                    const allReady = pls.length >= 2 && pls.every(x => x.ready);
                    body.innerHTML = `
                        <div class="space-y-2">
                            <div class="text-xs font-black text-purple-300">👥 队伍成员（需 2~4 人准备后由房主出发）</div>
                            ${pls.map(pl => `
                                <div class="p-2.5 rounded-xl bg-slate-950 border ${pl.ready ? 'border-emerald-500/60' : 'border-slate-800'} flex items-center justify-between text-xs">
                                    <span>${pl.id === room.hostId ? '👑 ' : ''}${pl.name} [${pl.className}]</span>
                                    <span class="font-bold ${pl.ready ? 'text-emerald-400' : 'text-amber-400'}">${pl.ready ? '已准备 ✓' : '准备中...'}</span>
                                </div>
                            `).join('')}
                            <div class="grid grid-cols-2 gap-2 pt-2">
                                <button id="btn-ec-ready" class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs">${room.players[myId]?.ready ? '取消准备' : '✅ 准备就绪'}</button>
                                ${isHost ? `<button id="btn-ec-start" class="py-2.5 rounded-xl ${allReady ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} font-black text-xs">🚀 出发闯关</button>` : '<div class="py-2.5 text-center text-[11px] text-slate-400">等待房主出发...</div>'}
                            </div>
                            <button id="btn-ec-leave" class="w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-xs">退出房间</button>
                        </div>
                    `;
                    body.querySelector('#btn-ec-ready').onclick = async () => {
                        const cur = room.players[myId];
                        if (!cur) return;
                        cur.ready = !cur.ready;
                        await setDoc(doc(db, 'epic_coop_rooms', room.roomId), { players: room.players, updatedAt: Date.now() }, { merge: true });
                    };
                    const sBtn = body.querySelector('#btn-ec-start');
                    if (sBtn && allReady) {
                        sBtn.onclick = async () => {
                            await setDoc(doc(db, 'epic_coop_rooms', room.roomId), {
                                phase: 'road_vote',
                                votes: {},
                                tieBreakNeeded: false,
                                logs: [...(room.logs || []), `🚀 全员就绪！开始【${room.stageName || "史诗～1"}】第 1 关选路投票！`].slice(-24),
                                updatedAt: Date.now()
                            }, { merge: true });
                        };
                    }
                    body.querySelector('#btn-ec-leave').onclick = () => {
                        if (epicCoopState.unsub) epicCoopState.unsub();
                        epicCoopState.roomId = null; epicCoopState.roomData = null;
                        renderEpicCoopModal();
                    };
                } else if (room.phase === 'road_vote') {
                    const votes = room.votes || {};
                    const counts = [0, 0, 0];
                    Object.values(votes).forEach(v => { if (counts[v] !== undefined) counts[v] += 1; });
                    const votedCount = Object.keys(votes).length;
                    const maxVote = Math.max(...counts);
                    const topIdxs = counts.map((c, idx) => c === maxVote ? idx : -1).filter(i => i >= 0);
                    const isTie = votedCount >= pls.length && topIdxs.length > 1;
                    body.innerHTML = `
                        <div class="space-y-2.5">
                            <div class="p-2.5 rounded-xl bg-slate-950 border ${isTie ? 'border-amber-400' : 'border-purple-500/50'} text-xs text-center">
                                ${isTie ? '⚖️ 投票出现平票！请房主最终点击选路决定！' : `🗳️ 第 ${room.floor} 关选路投票（已投 ${votedCount} / ${pls.length} 人）`}
                            </div>
                            ${(room.roads || []).map((rd, idx) => `
                                <button data-ec-vote="${idx}" class="btn-ec-vote w-full p-3 rounded-xl border text-left transition ${votes[myId] === idx ? 'border-amber-400 bg-amber-950/30' : 'border-slate-800 bg-slate-950 hover:border-purple-400'}">
                                    <div class="flex items-center justify-between text-xs font-black text-purple-200">
                                        <span>${rd.icon} 【${rd.type}】</span>
                                        <span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-[10px]">${counts[idx]} 票</span>
                                    </div>
                                    <p class="text-[11px] text-slate-400 mt-1">${rd.preview}</p>
                                </button>
                            `).join('')}
                        </div>
                    `;
                    body.querySelectorAll('.btn-ec-vote').forEach(b => {
                        b.onclick = async () => {
                            const pickIdx = parseInt(b.getAttribute('data-ec-vote'), 10);
                            if (isTie && isHost) {
                                // 平票房主最终拍板
                                await setDoc(doc(db, 'epic_coop_rooms', room.roomId), {
                                    phase: 'battle',
                                    chosenRoadIdx: pickIdx,
                                    logs: [...(room.logs || []), `👑 平票由房主拍板选择了【${room.roads[pickIdx].type}】！`].slice(-24),
                                    updatedAt: Date.now()
                                }, { merge: true });
                                return;
                            }
                            votes[myId] = pickIdx;
                            const newCounts = [0, 0, 0];
                            Object.values(votes).forEach(v => { if (newCounts[v] !== undefined) newCounts[v] += 1; });
                            const allVoted = Object.keys(votes).length >= pls.length;
                            const mx = Math.max(...newCounts);
                            const winners = newCounts.map((c, i) => c === mx ? i : -1).filter(i => i >= 0);
                            if (allVoted && winners.length === 1) {
                                const winIdx = winners[0];
                                await setDoc(doc(db, 'epic_coop_rooms', room.roomId), {
                                    votes,
                                    phase: 'battle',
                                    chosenRoadIdx: winIdx,
                                    logs: [...(room.logs || []), `🗳️ 投票通过！全队进入【${room.roads[winIdx].type}】！`].slice(-24),
                                    updatedAt: Date.now()
                                }, { merge: true });
                            } else {
                                await setDoc(doc(db, 'epic_coop_rooms', room.roomId), { votes, updatedAt: Date.now() }, { merge: true });
                            }
                        };
                    });
                } else {
                    body.innerHTML = `
                        <div class="p-3.5 rounded-xl bg-slate-950 border border-purple-500/50 space-y-2.5 text-xs">
                            <div class="font-black text-amber-300 text-center">⚔️ 第 ${room.floor} / 110 关 · 史诗联机进行中</div>
                            <div class="max-h-40 overflow-y-auto space-y-1 text-[11px] text-slate-300">
                                ${(room.logs || []).slice().reverse().map(l => `<div>${l}</div>`).join('')}
                            </div>
                            ${isHost ? `<button id="btn-ec-next-floor" class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black">➡️ 推进至下一关</button>` : '<div class="text-center text-slate-400">等待房主推进关卡...</div>'}
                        </div>
                    `;
                    const nfBtn = body.querySelector('#btn-ec-next-floor');
                    if (nfBtn) nfBtn.onclick = async () => {
                        const nextFl = Math.min(110, (room.floor || 1) + 1);
                        await setDoc(doc(db, 'epic_coop_rooms', room.roomId), {
                            phase: 'road_vote',
                            floor: nextFl,
                            votes: {},
                            logs: [...(room.logs || []), `➡️ 全队推进至第 ${nextFl} 关！`].slice(-24),
                            updatedAt: Date.now()
                        }, { merge: true });
                    };
                }
            }

            window.__openEpicCoopModal = () => {
                if (!isEpicUnlocked()) {
                    return showToast('🔒 仅限已解锁【史诗关卡（通关剧情～5困难及以上）】的玩家联机！');
                }
                renderEpicCoopModal();
            };

            document.getElementById('btn-close-pvp-modal').onclick = () => {
                playClickSfx();
                document.getElementById('pvp-modal').classList.add('hidden');
            };
            document.getElementById('tab-pvp-online').onclick = async () => {
                playClickSfx();
                pvpState.lobbyTab = 'online';
                await fetchOnlinePlayers();
                renderPvpModal();
            };
            document.getElementById('tab-pvp-rank').onclick = async () => {
                playClickSfx();
                pvpState.lobbyTab = 'rank';
                await fetchPvpLeaderboard();
                renderPvpModal();
            };

        } catch (e) {
            console.warn("Firebase 初始化异常:", e);
        }
