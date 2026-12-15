        let audioCtx = null;
        let masterGain = null;
        let bgmBus = null;
        let sfxBus = null;
        let reverbSend = null;
        let delaySend = null;
        let noiseBuffer = null;
        let bgmStep = 0;
        let bgmNextNoteTime = 0;
        let bgmSchedulerTimer = null;

        // 程序化生成 2.4 秒音乐厅立体声混响脉冲响应（Impulse Response），赋予所有乐器电影级空间感
        function createConcertHallImpulse(ctx, duration = 2.4, decay = 2.8) {
            const sr = ctx.sampleRate;
            const len = Math.floor(sr * duration);
            const buf = ctx.createBuffer(2, len, sr);
            for (let ch = 0; ch < 2; ch++) {
                const data = buf.getChannelData(ch);
                for (let i = 0; i < len; i++) {
                    const env = Math.pow(1 - i / len, decay);
                    // 加入轻微早期反射质感与立体声去相关
                    const early = i < sr * 0.06 ? (Math.sin(i * 0.08 + ch) * 0.25) : 0;
                    data[i] = ((Math.random() * 2 - 1) + early) * env;
                }
            }
            return buf;
        }

        function ensureAudio() {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();

                // 主总线压缩器，防止多声部交响与十连斩爆音削波
                const comp = audioCtx.createDynamicsCompressor();
                comp.threshold.value = -12;
                comp.knee.value = 18;
                comp.ratio.value = 5;
                comp.attack.value = 0.004;
                comp.release.value = 0.18;

                masterGain = audioCtx.createGain();
                masterGain.gain.value = 0.88;
                masterGain.connect(comp);
                comp.connect(audioCtx.destination);

                // 分离 BGM 与 SFX 独立母线，层次清晰绝不打架
                bgmBus = audioCtx.createGain();
                bgmBus.gain.value = 0.52;
                bgmBus.connect(masterGain);

                sfxBus = audioCtx.createGain();
                sfxBus.gain.value = 0.85;
                sfxBus.connect(masterGain);

                // 立体声大厅混响总线
                const convolver = audioCtx.createConvolver();
                convolver.buffer = createConcertHallImpulse(audioCtx, 1.4, 2.5)
                const revFilter = audioCtx.createBiquadFilter();
                revFilter.type = 'lowpass';
                revFilter.frequency.value = 3400;
                const revWet = audioCtx.createGain();
                revWet.gain.value = 0.42;
                reverbSend = audioCtx.createGain();
                reverbSend.gain.value = 1.0;
                reverbSend.connect(convolver);
                convolver.connect(revFilter);
                revFilter.connect(revWet);
                revWet.connect(masterGain);

                // 立体声回声延迟总线（给水晶竖琴、魔导师法术与史诗主奏增加空灵感）
                const delayNode = audioCtx.createDelay(1.0);
                delayNode.delayTime.value = 0.27;
                const delayFb = audioCtx.createGain();
                delayFb.gain.value = 0.32;
                const delayFilter = audioCtx.createBiquadFilter();
                delayFilter.type = 'lowpass';
                delayFilter.frequency.value = 2400;
                const delayWet = audioCtx.createGain();
                delayWet.gain.value = 0.28;
                delaySend = audioCtx.createGain();
                delaySend.gain.value = 1.0;
                delaySend.connect(delayNode);
                delayNode.connect(delayFilter);
                delayFilter.connect(delayFb);
                delayFb.connect(delayNode);
                delayFilter.connect(delayWet);
                delayWet.connect(masterGain);

                // 预生成 1 秒白噪声缓冲
                const sr = audioCtx.sampleRate;
                noiseBuffer = audioCtx.createBuffer(1, sr, sr);
                const data = noiseBuffer.getChannelData(0);
                for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;

                startBgmLoop();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        }

        // 高质感带滤波器与混响发送的通用合成器发声函数
        function playTone(freq, endFreq, type, duration, vol = 0.35, delay = 0, useReverb = 0.22, targetBus = null) {
            if (!audioCtx || !masterGain) return;
            const t0 = audioCtx.currentTime + delay;
            const osc = audioCtx.createOscillator();
            const filter = audioCtx.createBiquadFilter();
            const gain = audioCtx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(Math.max(20, freq), t0);
            if (endFreq && endFreq !== freq) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
            }

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(type === 'sawtooth' || type === 'square' ? Math.min(4800, freq * 5) : 9000, t0);
            filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), t0 + duration);

            gain.gain.setValueAtTime(0.0008, t0);
            gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, duration * 0.22));
            gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(targetBus || sfxBus || masterGain);

            if (useReverb > 0 && reverbSend) {
                const rGain = audioCtx.createGain();
                rGain.gain.value = useReverb;
                gain.connect(rGain);
                rGain.connect(reverbSend);
            }

            osc.start(t0);
            osc.stop(t0 + duration + 0.03);
        }

        function playNoise(duration = 0.12, vol = 0.25, filterFreq = 1200, filterType = 'bandpass', delay = 0, targetBus = null) {
            if (!audioCtx || !masterGain || !noiseBuffer) return;
            const t0 = audioCtx.currentTime + delay;
            const src = audioCtx.createBufferSource();
            src.buffer = noiseBuffer;
            const filter = audioCtx.createBiquadFilter();
            filter.type = filterType;
            filter.frequency.setValueAtTime(filterFreq, t0);
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(vol, t0);
            gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(targetBus || sfxBus || masterGain);
            src.start(t0);
            src.stop(t0 + duration + 0.03);
        }

        // ================= 交响配乐四大高定乐器（精准音频时钟触发） =================
        // 1. 温暖立体声失谐弦乐 Pad（史诗氛围铺底）
        function playOrchestraPad(freqs, t0, dur, vol = 0.085, cutoff = 1100) {
            if (!audioCtx || !bgmBus) return;
            freqs.forEach(f => {
                [-5, 5].forEach(detuneCents => {
                    const osc = audioCtx.createOscillator();
                    const filter = audioCtx.createBiquadFilter();
                    const gain = audioCtx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(f, t0);
                    osc.detune.setValueAtTime(detuneCents, t0);

                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(cutoff * 0.55, t0);
                    filter.frequency.linearRampToValueAtTime(cutoff, t0 + dur * 0.4);
                    filter.frequency.linearRampToValueAtTime(cutoff * 0.6, t0 + dur);

                    gain.gain.setValueAtTime(0.0005, t0);
                    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.32, dur * 0.3));
                    gain.gain.setValueAtTime(vol * 0.85, t0 + dur * 0.72);
                    gain.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(bgmBus);
                    if (reverbSend) {
                        const r = audioCtx.createGain();
                        r.gain.value = 0.55;
                        gain.connect(r);
                        r.connect(reverbSend);
                    }
                    osc.start(t0);
                    osc.stop(t0 + dur + 0.06);
                });
            });
        }

        // 2. 水晶竖琴 / FM 钟琴（清澈空灵，适合星空探索、首页与圣地）
        function playCrystalHarp(freq, t0, dur = 0.75, vol = 0.14) {
            if (!audioCtx || !bgmBus) return;
            const carrier = audioCtx.createOscillator();
            const mod = audioCtx.createOscillator();
            const modGain = audioCtx.createGain();
            const gain = audioCtx.createGain();

            carrier.type = 'sine';
            carrier.frequency.setValueAtTime(freq, t0);
            mod.type = 'triangle';
            mod.frequency.setValueAtTime(freq * 2, t0);
            modGain.gain.setValueAtTime(freq * 0.9, t0);
            modGain.gain.exponentialRampToValueAtTime(1, t0 + Math.min(0.22, dur * 0.4));

            gain.gain.setValueAtTime(0.0008, t0);
            gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

            mod.connect(modGain);
            modGain.connect(carrier.frequency);
            carrier.connect(gain);
            gain.connect(bgmBus);

            if (reverbSend) {
                const r = audioCtx.createGain(); r.gain.value = 0.65;
                gain.connect(r); r.connect(reverbSend);
            }
            if (delaySend) {
                const d = audioCtx.createGain(); d.gain.value = 0.40;
                gain.connect(d); d.connect(delaySend);
            }
            carrier.start(t0); mod.start(t0);
            carrier.stop(t0 + dur + 0.04); mod.stop(t0 + dur + 0.04);
        }

        // 3. 史诗铜管 / 弦乐主奏（带滤镜动态扫频，用于首领战与英雄战）
        function playEpicLead(freq, t0, dur = 0.28, vol = 0.14, bright = 2400) {
            if (!audioCtx || !bgmBus) return;
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const filter = audioCtx.createBiquadFilter();
            const gain = audioCtx.createGain();

            osc1.type = 'sawtooth';
            osc2.type = 'triangle';
            osc1.frequency.setValueAtTime(freq, t0);
            osc2.frequency.setValueAtTime(freq * 1.003, t0);

            filter.type = 'lowpass';
            filter.Q.value = 2.4;
            filter.frequency.setValueAtTime(bright * 1.2, t0);
            filter.frequency.exponentialRampToValueAtTime(Math.max(420, bright * 0.45), t0 + dur);

            gain.gain.setValueAtTime(0.0008, t0);
            gain.gain.linearRampToValueAtTime(vol, t0 + 0.018);
            gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

            osc1.connect(filter); osc2.connect(filter);
            filter.connect(gain);
            gain.connect(bgmBus);
            if (reverbSend) {
                const r = audioCtx.createGain(); r.gain.value = 0.48;
                gain.connect(r); r.connect(reverbSend);
            }
            osc1.start(t0); osc2.start(t0);
            osc1.stop(t0 + dur + 0.04); osc2.stop(t0 + dur + 0.04);
        }

        // 4. 电影感打击乐（深沉定音鼓 / 战鼓 / 军鼓 / 踩镲）
        function playCinematicDrum(kind, t0, vol = 0.25) {
            if (!audioCtx || !bgmBus) return;
            if (kind === 'kick') {
                const osc = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(135, t0);
                osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.14);
                g.gain.setValueAtTime(vol, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
                osc.connect(g); g.connect(bgmBus);
                osc.start(t0); osc.stop(t0 + 0.24);
            } else if (kind === 'snare') {
                const src = audioCtx.createBufferSource();
                src.buffer = noiseBuffer;
                const flt = audioCtx.createBiquadFilter();
                flt.type = 'bandpass'; flt.frequency.setValueAtTime(1600, t0);
                const g = audioCtx.createGain();
                g.gain.setValueAtTime(vol * 0.75, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
                src.connect(flt); flt.connect(g); g.connect(bgmBus);
                if (reverbSend) { const r = audioCtx.createGain(); r.gain.value = 0.3; g.connect(r); r.connect(reverbSend); }
                src.start(t0); src.stop(t0 + 0.15);
            } else if (kind === 'hat') {
                const src = audioCtx.createBufferSource();
                src.buffer = noiseBuffer;
                const flt = audioCtx.createBiquadFilter();
                flt.type = 'highpass'; flt.frequency.setValueAtTime(6800, t0);
                const g = audioCtx.createGain();
                g.gain.setValueAtTime(vol * 0.35, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
                src.connect(flt); flt.connect(g); g.connect(bgmBus);
                src.start(t0); src.stop(t0 + 0.055);
            }
        }

        // 获取当前游戏所处的音乐与视觉场景类型
        function getCurrentSceneMood() {
            const run = state.run;
            if (!run) return 'home';
            if (['village', 'town', 'sanctuary'].includes(run.phase)) return 'safe';
            if (run.phase === 'battle' && run.battle) {
                const alive = run.battle.monsters.filter(m => m.hp > 0 && !m.escaped);
                if (alive.some(m => m.tier === '英雄')) return 'hero';
                if (alive.some(m => m.tier === '首领' || m.tier === '终极首领')) return 'boss';
                return 'battle';
            }
            if (run.floor >= 41) return 'void';
            if (run.floor >= 31) return 'otherworld';
            return 'explore';
        }

        // 高精度 Lookahead 交响乐调度器（零卡顿、7 场景自适应无缝过渡）
        function scheduleBgmStep(step, t0) {
            const mood = getCurrentSceneMood();
            const bar = Math.floor(step / 16) % 4;
            const beatInBar = step % 16;

            if (mood === 'hero') {
                // 【英雄终焉交响】D小调史诗进行：Dm - Bb - C - A
                const chords = [
                    [146.83, 220.00, 293.66, 349.23],
                    [116.54, 174.61, 233.08, 293.66],
                    [130.81, 196.00, 261.63, 329.63],
                    [110.00, 164.81, 220.00, 277.18]
                ];
                const mel = [587.33, 0, 659.25, 698.46, 880.00, 0, 783.99, 698.46, 659.25, 0, 587.33, 523.25, 587.33, 659.25, 698.46, 880.00];
                const arp = [293.66, 349.23, 440.00, 587.33, 440.00, 349.23, 293.66, 440.00];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 2.3, 0.075, 1900);
                if (beatInBar % 2 === 0) playCrystalHarp(arp[(beatInBar / 2) % 8] * (bar === 1 ? 0.89 : 1), t0, 0.38, 0.085);
                if (mel[beatInBar] > 0) playEpicLead(mel[beatInBar], t0, 0.26, 0.13, 3200);
                if (beatInBar % 4 === 0 || beatInBar === 10 || beatInBar === 14) playCinematicDrum('kick', t0, 0.34);
                if (beatInBar === 4 || beatInBar === 12) playCinematicDrum('snare', t0, 0.22);
                if (beatInBar % 2 === 1) playCinematicDrum('hat', t0, 0.16);
            } else if (mood === 'boss') {
                // 【首领激战】A小调摇滚管弦：Am - F - G - Em
                const chords = [
                    [110.00, 164.81, 220.00, 261.63],
                    [87.31, 130.81, 174.61, 220.00],
                    [98.00, 146.83, 196.00, 246.94],
                    [82.41, 123.47, 164.81, 196.00]
                ];
                const mel = [440.00, 0, 523.25, 0, 659.25, 587.33, 523.25, 493.88, 440.00, 0, 392.00, 440.00, 523.25, 0, 493.88, 0];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 2.4, 0.07, 1500);
                if (mel[beatInBar] > 0) playEpicLead(mel[beatInBar], t0, 0.25, 0.12, 2600);
                if (beatInBar % 4 === 0) playCinematicDrum('kick', t0, 0.30);
                if (beatInBar === 4 || beatInBar === 12) playCinematicDrum('snare', t0, 0.18);
                if (beatInBar % 2 === 0) playCinematicDrum('hat', t0, 0.13);
            } else if (mood === 'battle') {
                // 【普通战斗】紧凑冒险律动：Em - C - D - Bm
                const chords = [
                    [164.81, 196.00, 246.94],
                    [130.81, 164.81, 196.00],
                    [146.83, 185.00, 220.00],
                    [123.47, 146.83, 185.00]
                ];
                const mel = [329.63, 0, 392.00, 0, 493.88, 0, 440.00, 392.00, 329.63, 0, 293.66, 0, 329.63, 392.00, 440.00, 0];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 2.5, 0.055, 1200);
                if (mel[beatInBar] > 0) playEpicLead(mel[beatInBar], t0, 0.22, 0.095, 2000);
                if (beatInBar === 0 || beatInBar === 8 || beatInBar === 10) playCinematicDrum('kick', t0, 0.24);
                if (beatInBar === 4 || beatInBar === 12) playCinematicDrum('snare', t0, 0.13);
            } else if (mood === 'safe') {
                // 【村庄/城镇/圣地】温暖治愈凯尔特竖琴：C - G - Am - F
                const chords = [
                    [130.81, 196.00, 261.63, 329.63],
                    [98.00, 146.83, 196.00, 246.94],
                    [110.00, 164.81, 220.00, 261.63],
                    [87.31, 130.81, 174.61, 220.00]
                ];
                const harpSeq = [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 587.33, 523.25, 0, 440.00, 0, 392.00, 0, 440.00, 0];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 3.0, 0.05, 850);
                if (harpSeq[beatInBar] > 0) playCrystalHarp(harpSeq[beatInBar], t0, 0.95, 0.11);
            } else if (mood === 'void' || mood === 'otherworld') {
                // 【异界/末地探索】深邃空灵虚空音阶
                const chords = [
                    [110.00, 155.56, 220.00],
                    [98.00, 146.83, 207.65],
                    [123.47, 174.61, 246.94],
                    [110.00, 164.81, 220.00]
                ];
                const notes = [440.00, 0, 0, 523.25, 0, 622.25, 0, 0, 587.33, 0, 440.00, 0, 392.00, 0, 0, 0];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 3.1, 0.06, 780);
                if (notes[beatInBar] > 0) playCrystalHarp(notes[beatInBar], t0, 1.25, 0.105);
            } else {
                // 【首页 / 道路探索】宁静奇幻星空主题：Am9 - Fmaj7 - Cmaj7 - G6
                const chords = [
                    [110.00, 164.81, 246.94, 261.63],
                    [87.31, 130.81, 174.61, 220.00],
                    [130.81, 196.00, 246.94, 329.63],
                    [98.00, 146.83, 196.00, 293.66]
                ];
                const starMel = [523.25, 0, 0, 493.88, 0, 392.00, 0, 440.00, 523.25, 0, 659.25, 0, 587.33, 0, 493.88, 0];
                if (beatInBar === 0) playOrchestraPad(chords[bar], t0, 3.0, 0.055, 920);
                if (starMel[beatInBar] > 0) playCrystalHarp(starMel[beatInBar], t0, 1.05, 0.115);
            }
        }

        function startBgmLoop() {
            if (bgmSchedulerTimer) return;
            bgmNextNoteTime = audioCtx.currentTime + 0.08;
            bgmSchedulerTimer = setInterval(() => {
                if (!audioCtx || audioCtx.state !== 'running') return;
                if (!state.settings.bgm || document.hidden) {
                    bgmNextNoteTime = audioCtx.currentTime + 0.1;
                    return;
                }
                const mood = getCurrentSceneMood();
                // 不同场景动态调整 BPM（首页舒缓 ~98 BPM，战斗 ~126 BPM，英雄战高燃 ~148 BPM）
                const stepDur = mood === 'hero' ? 0.102 : (mood === 'boss' ? 0.115 : (mood === 'battle' ? 0.125 : 0.158));
                while (bgmNextNoteTime < audioCtx.currentTime + 0.18) {
                    scheduleBgmStep(bgmStep, bgmNextNoteTime);
                    bgmNextNoteTime += stepDur;
                    bgmStep = (bgmStep + 1) % 64;
                }
            }, 40);
        }

        function playClickSfx() {
            try {
                ensureAudio();
                if (!state.settings.sfx) return;
                playTone(980, 560, 'triangle', 0.055, 0.22, 0, 0.12);
            } catch (e) {}
        }

        function playSignatureSfx(key, extraCount = 1) {
            try {
                ensureAudio();
                if (!state.settings.sfx) return;
                const spdMult = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : (state.battleSpeed === 2 ? 2 : 1);
                const s = (t) => t / spdMult;

                switch (key) {
                    case 'plague_miasma':
                        playNoise(0.14, 0.24, 520, 'bandpass', 0);
                        playTone(190, 95, 'sawtooth', 0.16, 0.24, 0, 0.18);
                        playTone(285, 140, 'triangle', 0.14, 0.18, 0.03, 0.22);
                        break;
                    case 'time_rift':
                        playTone(880, 1480, 'sine', 0.09, 0.20, 0, 0.28);
                        playTone(1480, 520, 'triangle', 0.12, 0.18, 0.04, 0.30);
                        break;
                    case 'famine_wail':
                        playNoise(0.15, 0.22, 360, 'lowpass', 0);
                        playTone(150, 72, 'sawtooth', 0.18, 0.26, 0, 0.16);
                        break;
                    case 'bone_crack':
                        playNoise(0.07, 0.32, 2600, 'highpass', 0);
                        playTone(540, 180, 'square', 0.06, 0.20, 0, 0.14);
                        break;
                    case 'wolf_howl':
                        playTone(340, 620, 'triangle', 0.12, 0.22, 0, 0.26);
                        playTone(620, 410, 'sine', 0.11, 0.16, 0.05, 0.28);
                        break;
                    case 'cosmic_chime':
                        playTone(660, 1320, 'sine', 0.12, 0.20, 0, 0.36);
                        playTone(990, 1980, 'triangle', 0.10, 0.15, 0.02, 0.36);
                        break;
                    case 'slash_single':
                        // 刀砍入肉的厚重湿润劈砍感
                        playNoise(0.11, 0.36, 980, 'bandpass', 0);
                        playNoise(0.08, 0.24, 340, 'lowpass', 0.015);
                        playTone(210, 58, 'sawtooth', 0.12, 0.38, 0, 0.16);
                        playTone(125, 42, 'sine', 0.14, 0.34, 0.01, 0.14);
                        break;
                    case 'warrior_roar':
                        playNoise(0.24, 0.26, 480, 'bandpass', 0);
                        playTone(165, 92, 'sawtooth', 0.28, 0.36, 0, 0.30);
                        playTone(110, 62, 'triangle', 0.30, 0.32, 0.02, 0.28);
                        break;
                    case 'limb_sever':
                        playNoise(0.09, 0.40, 1300, 'bandpass', 0);
                        playTone(460, 88, 'sawtooth', 0.11, 0.36, 0, 0.18);
                        playTone(150, 48, 'square', 0.10, 0.26, 0.02, 0.16);
                        break;
                    case 'bone_snap':
                        playNoise(0.06, 0.44, 3200, 'highpass', 0);
                        playTone(920, 220, 'square', 0.06, 0.34, 0, 0.12);
                        playNoise(0.08, 0.34, 900, 'bandpass', 0.03);
                        playTone(240, 65, 'sawtooth', 0.10, 0.30, 0.03, 0.18);
                        break;
                    case 'warrior_hmph':
                        playTone(190, 125, 'triangle', 0.14, 0.26, 0, 0.16);
                        playNoise(0.08, 0.12, 650, 'lowpass', 0.01);
                        break;
                    case 'wuxia_dash':
                        playNoise(0.14, 0.26, 2600, 'bandpass', 0);
                        playTone(520, 1320, 'sine', 0.10, 0.16, 0, 0.16);
                        playNoise(0.10, 0.18, 1200, 'highpass', 0.04);
                        break;
                    case 'heartbeat_thump':
                        playTone(72, 34, 'sine', 0.14, 0.55, 0, 0.18);
                        playTone(54, 28, 'triangle', 0.12, 0.35, 0, 0.14);
                        playTone(78, 36, 'sine', 0.16, 0.62, s(0.18), 0.20);
                        playTone(58, 30, 'triangle', 0.13, 0.38, s(0.18), 0.16);
                        break;
                    case 'fist_barrage':
                        playNoise(0.06, 0.34, 520, 'lowpass', 0);
                        playTone(195, 48, 'sine', 0.10, 0.44, 0, 0.14);
                        playTone(125, 36, 'triangle', 0.09, 0.34, 0.01, 0.12);
                        break;
                    case 'flame_ignite':
                        playNoise(0.24, 0.32, 1100, 'bandpass', 0);
                        playTone(260, 640, 'sawtooth', 0.22, 0.24, 0, 0.28);
                        playTone(390, 880, 'triangle', 0.20, 0.20, 0.04, 0.30);
                        break;
                    case 'war_god_awaken':
                        playNoise(0.32, 0.42, 420, 'lowpass', 0);
                        playTone(95, 38, 'sine', 0.36, 0.58, 0, 0.38);
                        playTone(170, 85, 'sawtooth', 0.34, 0.40, 0.04, 0.38);
                        playTone(255, 128, 'triangle', 0.28, 0.28, 0.08, 0.36);
                        break;
                    case 'sword_chime':
                        playNoise(0.06, 0.22, 3600, 'highpass', 0);
                        playTone(1380 + Math.random() * 440, 640, 'triangle', 0.11, 0.26, 0, 0.35);
                        playTone(2280 + Math.random() * 380, 1180, 'sine', 0.09, 0.16, 0.01, 0.40);
                        break;
                    case 'shadow_slice':
                        playNoise(0.08, 0.25, 1700, 'bandpass', 0);
                        playTone(440 + Math.random() * 240, 95, 'sawtooth', 0.09, 0.28, 0, 0.25);
                        playTone(980, 280, 'sine', 0.08, 0.15, 0.01, 0.32);
                        break;
                    case 'axe_chop':
                        playNoise(0.12, 0.38, 680, 'lowpass', 0);
                        playTone(300, 58, 'sawtooth', 0.15, 0.44, 0, 0.20);
                        playTone(135, 38, 'square', 0.14, 0.34, 0.01, 0.15);
                        break;
                    case 'punch_heavy':
                        playNoise(0.15, 0.45, 400, 'lowpass', 0);
                        playTone(185, 36, 'sine', 0.22, 0.62, 0, 0.22);
                        playTone(115, 30, 'triangle', 0.18, 0.46, 0.01, 0.20);
                        break;
                    case 'arrow_shot':
                        playTone(360, 1020, 'triangle', 0.06, 0.24, 0, 0.15);
                        playNoise(0.07, 0.28, 3400, 'bandpass', 0.03);
                        playTone(640, 190, 'sawtooth', 0.08, 0.22, 0.04, 0.15);
                        break;
                    case 'cannon_shot':
                        playTone(150, 540, 'sawtooth', 0.12, 0.32, 0, 0.25);
                        playNoise(0.28, 0.50, 480, 'lowpass', 0.08);
                        playTone(240, 34, 'square', 0.30, 0.54, 0.08, 0.30);
                        break;
                    case 'dimension_slash':
                        playTone(2500, 620, 'sine', 0.15, 0.34, 0, 0.45);
                        playNoise(0.16, 0.38, 4200, 'highpass', 0.02);
                        playTone(175, 32, 'sawtooth', 0.36, 0.52, 0.10, 0.40);
                        playNoise(0.25, 0.42, 360, 'lowpass', 0.12);
                        break;
                    case 'arcane_beam':
                        [440, 659.25, 880, 1318.5].forEach((f, idx) => {
                            playTone(f, f * 1.15, 'sine', 0.24, 0.24, s(idx * 0.035), 0.45);
                        });
                        playNoise(0.25, 0.28, 1900, 'bandpass', 0.05);
                        playTone(220, 90, 'sawtooth', 0.28, 0.32, 0.08, 0.35);
                        break;
                    case 'magic_bolt':
                        playTone(900 + Math.random() * 340, 430, 'sine', 0.12, 0.26, 0, 0.38);
                        playTone(1350 + Math.random() * 240, 680, 'triangle', 0.09, 0.18, 0.01, 0.35);
                        break;
                    case 'qigong_blast':
                        playTone(220, 700, 'sine', 0.16, 0.35, 0, 0.32);
                        playNoise(0.22, 0.34, 960, 'bandpass', 0.08);
                        playTone(540, 110, 'triangle', 0.25, 0.42, 0.10, 0.35);
                        break;
                    case 'poison_splash':
                        playNoise(0.24, 0.32, 2600, 'bandpass', 0);
                        playTone(390, 170, 'sawtooth', 0.18, 0.25, 0, 0.28);
                        playTone(310, 130, 'triangle', 0.20, 0.24, 0.06, 0.28);
                        break;
                    case 'bite_chomp':
                        playNoise(0.09, 0.40, 1100, 'bandpass', 0);
                        playTone(360, 85, 'sawtooth', 0.11, 0.44, 0, 0.18);
                        playTone(280, 70, 'square', 0.10, 0.36, 0.06, 0.15);
                        break;
                    case 'chain_rattle':
                        for (let i = 0; i < 4; i++) {
                            playTone(1120 + i * 240, 840, 'square', 0.05, 0.20, s(i * 0.045), 0.28);
                            playNoise(0.04, 0.20, 3600, 'highpass', s(i * 0.045));
                        }
                        break;
                    case 'ghost_wail':
                        playTone(680, 290, 'sine', 0.34, 0.32, 0, 0.55);
                        playTone(720, 310, 'triangle', 0.36, 0.24, 0.04, 0.55);
                        playNoise(0.26, 0.20, 1400, 'bandpass', 0.02);
                        break;
                    case 'sonic_wave':
                        playTone(520, 1240, 'sine', 0.18, 0.30, 0, 0.45);
                        playTone(1240, 320, 'sine', 0.26, 0.30, 0.14, 0.45);
                        playTone(260, 620, 'triangle', 0.20, 0.22, 0.06, 0.35);
                        break;
                    case 'doomsday_laser':
                        playTone(95, 42, 'sawtooth', 0.58, 0.50, 0, 0.42);
                        playTone(190, 580, 'sawtooth', 0.28, 0.36, 0, 0.38);
                        playNoise(0.45, 0.48, 650, 'lowpass', 0.15);
                        playTone(880, 110, 'square', 0.42, 0.40, 0.18, 0.45);
                        break;
                    case 'all_methods_cosmic':
                        [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, idx) => {
                            playTone(f, f * 1.04, 'triangle', 0.42, 0.22, s(idx * 0.05), 0.60);
                            playTone(f * 0.5, f, 'sine', 0.36, 0.16, s(idx * 0.05), 0.55);
                        });
                        playNoise(0.35, 0.30, 1600, 'bandpass', 0.12);
                        break;
                    case 'coin_steal':
                        playTone(1568, 2093, 'sine', 0.09, 0.28, 0, 0.35);
                        playTone(2093, 2637, 'sine', 0.11, 0.28, 0.06, 0.35);
                        playTone(1318, 1760, 'triangle', 0.09, 0.20, 0.11, 0.30);
                        break;
                    case 'shield_up':
                        playTone(392, 587.33, 'triangle', 0.18, 0.32, 0, 0.45);
                        playTone(783.99, 1174.66, 'sine', 0.24, 0.26, 0.06, 0.50);
                        break;
                    case 'heal_chime':
                        [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
                            playTone(f, f * 1.02, 'sine', 0.26, 0.26, i * 0.055, 0.55);
                        });
                        break;
                    case 'buff_power':
                        playTone(220, 440, 'sawtooth', 0.18, 0.26, 0, 0.35);
                        playTone(330, 660, 'triangle', 0.22, 0.28, 0.05, 0.40);
                        playTone(440, 880, 'sine', 0.26, 0.24, 0.10, 0.45);
                        break;
                    case 'summon_portal':
                        [293.66, 369.99, 440.00, 587.33].forEach((f, i) => {
                            playTone(f, f * 1.25, 'triangle', 0.24, 0.25, i * 0.06, 0.52);
                        });
                        playNoise(0.24, 0.20, 900, 'bandpass', 0.04);
                        break;
                    case 'stealth_vanish':
                        playNoise(0.20, 0.24, 2800, 'highpass', 0);
                        playTone(540, 180, 'sine', 0.22, 0.22, 0, 0.40);
                        break;
                    case 'taunt_roar':
                        playTone(165, 88, 'sawtooth', 0.30, 0.42, 0, 0.35);
                        playNoise(0.25, 0.32, 600, 'lowpass', 0.02);
                        break;
                    case 'rifle_burst':
                        playTone(520, 180, 'sawtooth', 0.06, 0.16, 0, 0.08);
                        playTone(460, 150, 'square', 0.06, 0.14, 0.06, 0.08);
                        playTone(580, 200, 'sawtooth', 0.06, 0.16, 0.12, 0.08);
                        break;
                    case 'gun_reload':
                        playTone(740, 980, 'triangle', 0.06, 0.18, 0, 0.08);
                        playTone(1120, 880, 'square', 0.07, 0.16, 0.08, 0.09);
                        break;
                    case 'shield_clang':
                        playTone(260, 140, 'triangle', 0.18, 0.24, 0, 0.20);
                        playTone(520, 390, 'sine', 0.14, 0.14, 0.03, 0.16);
                        break;
                    case 'sword_awe':
                        playTone(980, 320, 'sine', 0.28, 0.22, 0, 0.30);
                        playTone(490, 190, 'triangle', 0.26, 0.18, 0.04, 0.28);
                        break;
                    case 'enlighten_bell':
                        playTone(880, 880, 'sine', 0.34, 0.20, 0, 0.36);
                        playTone(1320, 1320, 'sine', 0.28, 0.14, 0.05, 0.30);
                        break;
                    case 'qi_pressure':
                        playTone(190, 68, 'sine', 0.32, 0.28, 0, 0.35);
                        playTone(320, 110, 'triangle', 0.24, 0.18, 0.04, 0.26);
                        break;
                    case 'toxic_heal':
                        playTone(640, 920, 'sine', 0.16, 0.18, 0, 0.18);
                        playTone(420, 260, 'sawtooth', 0.14, 0.12, 0.06, 0.16);
                        break;
                    case 'phantom_whoosh':
                        playTone(780, 240, 'sine', 0.14, 0.18, 0, 0.16);
                        playTone(540, 180, 'triangle', 0.12, 0.14, 0.05, 0.14);
                        break;
                    case 'combo_horn':
                        playTone(392, 523, 'triangle', 0.14, 0.20, 0, 0.16);
                        playTone(523, 659, 'triangle', 0.16, 0.20, 0.09, 0.18);
                        break;
                    case 'sniper_suppressed':
                        playTone(260, 72, 'triangle', 0.055, 0.28, 0, 0.08);
                        playNoise(0.055, 0.22, 3400, 'highpass', 0);
                        playNoise(0.035, 0.14, 1400, 'bandpass', 0.015);
                        break;
                    case 'magic_explosion':
                        playTone(170, 32, 'sawtooth', 0.34, 0.42, 0, 0.35);
                        playTone(540, 140, 'triangle', 0.24, 0.24, 0.02, 0.32);
                        playNoise(0.32, 0.38, 650, 'lowpass', 0);
                        playNoise(0.18, 0.22, 2600, 'bandpass', 0.04);
                        break;
                    case 'dice_roll':
                        playTone(700, 900, 'sine', 0.05, 0.16, 0, 0.06);
                        playTone(920, 680, 'sine', 0.05, 0.16, 0.06, 0.06);
                        playTone(1040, 1280, 'sine', 0.09, 0.18, 0.12, 0.10);
                        break;
                    case 'destiny_orbit':
                        playTone(660, 1320, 'sine', 0.22, 0.18, 0, 0.24);
                        playTone(990, 1480, 'triangle', 0.18, 0.14, 0.07, 0.20);
                        break;
                    case 'boss_warning':
                        playTone(110, 82.41, 'sawtooth', 0.55, 0.38, 0, 0.55);
                        playTone(220, 164.81, 'triangle', 0.55, 0.30, 0.05, 0.55);
                        playNoise(0.35, 0.28, 500, 'lowpass', 0.04);
                        break;
                    default:
                        playBattleSfx(key, extraCount);
                        break;
                }
            } catch (e) {}
        }

        function playBattleSfx(type = 'hit', comboCount = 3) {
            try {
                ensureAudio();
                if (!state.settings.sfx) return;
                if (type === 'hit') {
                    playSignatureSfx('slash_single');
                } else if (type === 'multi_hit') {
                    const hits = Math.min(10, Math.max(2, comboCount || 3));
                    for (let i = 0; i < hits; i++) {
                        const baseF = 540 + (i % 5) * 130;
                        playTone(baseF, baseF * 0.3, 'sawtooth', 0.07, 0.30, i * 0.055, 0.24);
                        playNoise(0.05, 0.20, 2400, 'bandpass', i * 0.055);
                    }
                } else if (type === 'heavy_skill') {
                    playSignatureSfx('cannon_shot');
                } else if (type === 'magic_skill') {
                    playSignatureSfx('arcane_beam');
                } else if (type === 'debuff_skill') {
                    playSignatureSfx('poison_splash');
                } else if (type === 'buff_heal') {
                    playSignatureSfx('heal_chime');
                } else if (type === 'counter') {
                    playTone(1480, 960, 'triangle', 0.08, 0.40, 0, 0.35);
                    playNoise(0.08, 0.28, 3200, 'highpass', 0.02);
                    playTone(880, 160, 'sawtooth', 0.15, 0.42, 0.05, 0.28);
                } else if (type === 'def') {
                    playSignatureSfx('shield_up');
                } else if (type === 'skill') {
                    playSignatureSfx('buff_power');
                } else if (type === 'levelup') {
                    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => {
                        playTone(f, f, 'triangle', 0.22, 0.32, i * 0.08, 0.55);
                        playTone(f * 0.5, f * 0.5, 'sine', 0.22, 0.22, i * 0.08, 0.50);
                    });
                } else if (type === 'win') {
                    const notes = [
                        { f: 523.25, d: 0.11, t: 0.00 },
                        { f: 523.25, d: 0.11, t: 0.11 },
                        { f: 523.25, d: 0.11, t: 0.22 },
                        { f: 659.25, d: 0.24, t: 0.34 },
                        { f: 587.33, d: 0.15, t: 0.58 },
                        { f: 659.25, d: 0.15, t: 0.74 },
                        { f: 783.99, d: 0.48, t: 0.90 }
                    ];
                    notes.forEach(n => {
                        playTone(n.f, n.f, 'triangle', n.d, 0.34, n.t, 0.55);
                        playTone(n.f * 0.5, n.f * 0.5, 'sine', n.d, 0.24, n.t, 0.50);
                    });
                }
            } catch (e) {}
        }

        function getBattleSpeedMult() {
            const sp = state && state.battleSpeed;
            if (sp === 99) return 20;
            if (sp === 4) return 4;
            if (sp === 2) return 2;
            return 1;
        }

        function combatSleep(ms) {
            if (state && state.battleSpeed === 99) {
                return new Promise(resolve => setTimeout(resolve, 8));
            }
            const spdMult = getBattleSpeedMult();
            const floorMs = spdMult >= 4 ? 12 : 20;
            return new Promise(resolve => setTimeout(resolve, Math.max(floorMs, Math.round(ms / spdMult))));
        }

        function triggerBattleMicroShake(heavy = false) {
            if (typeof document === 'undefined') return;
            if (state && state.battleSpeed === 99 && !heavy) return;
            const target = document.getElementById('view-run') || document.body;
            if (!target) return;
            target.classList.remove('battle-screen-shake');
            void target.offsetWidth;
            target.classList.add('battle-screen-shake');
            setTimeout(() => { if (target) target.classList.remove('battle-screen-shake'); }, 190);
        }

        function playImpactThudSfx(heavy = false) {
            try {
                if (typeof state !== 'undefined' && state.sfxMuted) return;
                const ctx = typeof getAudioCtx === 'function' ? getAudioCtx() : null;
                if (!ctx) return;
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(heavy ? 115 : 88, now);
                osc.frequency.exponentialRampToValueAtTime(heavy ? 28 : 36, now + (heavy ? 0.095 : 0.065));
                gain.gain.setValueAtTime(heavy ? 0.24 : 0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.11 : 0.075));
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + (heavy ? 0.12 : 0.08));
            } catch (e) {}
        }

        // ================= 60fps 双 Canvas 极限视觉引擎（动态星空极光 + 物理火花剑弧） =================
        const vfxParticles = [];
        const vfxArcs = [];
        let visualEngineStarted = false;

        function startAmbientVisualEngine() {
            if (visualEngineStarted) return;
            visualEngineStarted = true;

            const bgCanvas = document.getElementById('ambient-bg-canvas');
            const fxCanvas = document.getElementById('vfx-canvas');
            if (!bgCanvas || !fxCanvas) return;
            const bgCtx = bgCanvas.getContext('2d', { alpha: false });
            const fxCtx = fxCanvas.getContext('2d');

            const stars = Array.from({ length: 42 }, () => ({
                x: Math.random(), y: Math.random() * 0.78,
                r: 0.7 + Math.random() * 1.4,
                phase: Math.random() * Math.PI * 2,
                spd: 0.03 + Math.random() * 0.04
            }));

            const floaters = Array.from({ length: 18 }, () => ({
                x: Math.random(), y: Math.random(),
                vy: -(0.0008 + Math.random() * 0.0018),
                vx: (Math.random() - 0.5) * 0.0008,
                r: 1.2 + Math.random() * 2.0,
                alpha: 0.28 + Math.random() * 0.55
            }));

            let shootingStar = null;
            let frame = 0;

            function resizeCanvases() {
                const root = document.getElementById('app-root');
                // 底层氛围画布用 1x 分辨率即可呈现细腻极光星空，像素计算量直接减少 75%
                if (root) {
                    const rr = root.getBoundingClientRect();
                    bgCanvas.width = Math.max(1, Math.floor(rr.width));
                    bgCanvas.height = Math.max(1, Math.floor(rr.height));
                }
                fxCanvas.width = Math.max(1, Math.floor(window.innerWidth));
                fxCanvas.height = Math.max(1, Math.floor(window.innerHeight));
            }
            resizeCanvases();
            window.addEventListener('resize', resizeCanvases);

            const moodPalette = {
                home:       { top: '#0b1026', mid: '#1a1b4b', bot: '#090d16', aurora1: 'rgba(99,102,241,0.22)', aurora2: 'rgba(168,85,247,0.18)', floater: '#93c5fd' },
                explore:    { top: '#081420', mid: '#0f293a', bot: '#080c14', aurora1: 'rgba(16,185,129,0.16)', aurora2: 'rgba(56,189,248,0.16)', floater: '#6ee7b7' },
                safe:       { top: '#171226', mid: '#31203d', bot: '#0c0d16', aurora1: 'rgba(251,191,36,0.18)', aurora2: 'rgba(245,158,11,0.12)', floater: '#fde68a' },
                otherworld: { top: '#120826', mid: '#2e1065', bot: '#090714', aurora1: 'rgba(192,132,252,0.24)', aurora2: 'rgba(56,189,248,0.20)', floater: '#d8b4fe' },
                void:       { top: '#090414', mid: '#1e0b36', bot: '#05040a', aurora1: 'rgba(139,92,246,0.24)', aurora2: 'rgba(236,72,153,0.16)', floater: '#c084fc' },
                battle:     { top: '#140c1c', mid: '#2a1224', bot: '#0b0c14', aurora1: 'rgba(244,63,94,0.16)', aurora2: 'rgba(245,158,11,0.14)', floater: '#fda4af' },
                boss:       { top: '#1f0812', mid: '#450a1a', bot: '#0a0810', aurora1: 'rgba(239,68,68,0.24)', aurora2: 'rgba(245,158,11,0.20)', floater: '#fbbf24' },
                hero:       { top: '#1b0624', mid: '#581c3a', bot: '#09040e', aurora1: 'rgba(244,63,94,0.28)', aurora2: 'rgba(168,85,247,0.26)', floater: '#f472b6' }
            };

            let fxWasActive = false;

            function renderFrame() {
                requestAnimationFrame(renderFrame);
                if (document.hidden) return;
                frame += 1;

                // --- 1. 底层背景采用 30fps（每 2 帧画 1 次），视觉依然丝滑但功耗减半 ---
                if (frame % 2 === 0) {
                    const w = bgCanvas.width;
                    const h = bgCanvas.height;
                    const mood = getCurrentSceneMood();
                    const pal = moodPalette[mood] || moodPalette.home;

                    const grad = bgCtx.createLinearGradient(0, 0, 0, h);
                    grad.addColorStop(0, pal.top);
                    grad.addColorStop(0.55, pal.mid);
                    grad.addColorStop(1, pal.bot);
                    bgCtx.fillStyle = grad;
                    bgCtx.fillRect(0, 0, w, h);

                    const t = frame * 0.012;
                    const a1 = bgCtx.createRadialGradient(w * (0.3 + Math.sin(t) * 0.2), h * 0.22, 10, w * 0.35, h * 0.25, w * 0.78);
                    a1.addColorStop(0, pal.aurora1);
                    a1.addColorStop(1, 'transparent');
                    bgCtx.fillStyle = a1;
                    bgCtx.fillRect(0, 0, w, h);

                    const a2 = bgCtx.createRadialGradient(w * (0.7 + Math.cos(t * 0.8) * 0.2), h * 0.42, 10, w * 0.65, h * 0.42, w * 0.72);
                    a2.addColorStop(0, pal.aurora2);
                    a2.addColorStop(1, 'transparent');
                    bgCtx.fillStyle = a2;
                    bgCtx.fillRect(0, 0, w, h);

                    stars.forEach(s => {
                        s.phase += s.spd;
                        const alpha = 0.22 + (Math.sin(s.phase) * 0.5 + 0.5) * 0.72;
                        bgCtx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
                        bgCtx.fillRect(s.x * w, s.y * h, s.r * 1.4, s.r * 1.4);
                    });

                    if (!shootingStar && (mood === 'home' || mood === 'explore' || mood === 'safe') && Math.random() < 0.015) {
                        shootingStar = { x: w * (0.25 + Math.random() * 0.7), y: h * (0.05 + Math.random() * 0.25), vx: -9.5, vy: 4.5, life: 18 };
                    }
                    if (shootingStar) {
                        const st = shootingStar;
                        bgCtx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
                        bgCtx.lineWidth = 1.6;
                        bgCtx.beginPath();
                        bgCtx.moveTo(st.x, st.y);
                        bgCtx.lineTo(st.x - st.vx * 5, st.y - st.vy * 5);
                        bgCtx.stroke();
                        st.x += st.vx; st.y += st.vy; st.life -= 1;
                        if (st.life <= 0) shootingStar = null;
                    }

                    if (mood === 'home' || mood === 'explore' || mood === 'safe') {
                        bgCtx.fillStyle = 'rgba(9, 13, 28, 0.45)';
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, h);
                        bgCtx.lineTo(0, h * 0.78);
                        bgCtx.quadraticCurveTo(w * 0.22, h * 0.66, w * 0.48, h * 0.76);
                        bgCtx.quadraticCurveTo(w * 0.76, h * 0.64, w, h * 0.75);
                        bgCtx.lineTo(w, h);
                        bgCtx.closePath();
                        bgCtx.fill();
                    }

                    const speedBoost = (mood === 'boss' || mood === 'hero') ? 2.2 : (mood === 'battle' ? 1.4 : 1.0);
                    bgCtx.fillStyle = pal.floater;
                    floaters.forEach(fl => {
                        fl.y += fl.vy * speedBoost;
                        fl.x += fl.vx;
                        if (fl.y < -0.05) { fl.y = 1.05; fl.x = Math.random(); }
                        if (fl.x < -0.05) fl.x = 1.05;
                        if (fl.x > 1.05) fl.x = -0.05;
                        bgCtx.globalAlpha = fl.alpha;
                        bgCtx.beginPath();
                        bgCtx.arc(fl.x * w, fl.y * h, fl.r, 0, Math.PI * 2);
                        bgCtx.fill();
                    });
                    bgCtx.globalAlpha = 1;
                }

                // --- 2. 顶层物理火花与剑弧（去掉极度耗电的 shadowBlur，改用纯 GPU 叠加发光） ---
                if (vfxParticles.length > 0 || vfxArcs.length > 0) {
                    fxWasActive = true;
                    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
                    fxCtx.save();
                    fxCtx.globalCompositeOperation = 'lighter';

                    for (let i = vfxArcs.length - 1; i >= 0; i--) {
                        const a = vfxArcs[i];
                        a.age += 1;
                        const p = a.age / a.life;
                        if (p >= 1) { vfxArcs.splice(i, 1); continue; }
                        const alpha = Math.sin((1 - p) * Math.PI * 0.85);
                        fxCtx.save();
                        fxCtx.translate(a.cx, a.cy);
                        fxCtx.rotate(a.rot);
                        fxCtx.lineCap = 'round';
                        // 外层光晕（用低透明度宽弧替代高耗能 shadowBlur）
                        fxCtx.strokeStyle = a.color;
                        fxCtx.globalAlpha = Math.max(0, alpha * 0.35);
                        fxCtx.lineWidth = a.width * 2.2 * (1 - p * 0.6);
                        fxCtx.beginPath();
                        fxCtx.arc(0, 0, a.radius * (0.85 + p * 0.35), -a.span * 0.5, a.span * 0.5);
                        fxCtx.stroke();
                        // 内层高亮剑心
                        fxCtx.strokeStyle = '#ffffff';
                        fxCtx.globalAlpha = Math.max(0, alpha * 0.92);
                        fxCtx.lineWidth = Math.max(1.5, a.width * 0.6 * (1 - p * 0.65));
                        fxCtx.stroke();
                        fxCtx.restore();
                    }

                    for (let i = vfxParticles.length - 1; i >= 0; i--) {
                        const pt = vfxParticles[i];
                        pt.age += 1;
                        if (pt.age >= pt.life) { vfxParticles.splice(i, 1); continue; }
                        pt.px = pt.x; pt.py = pt.y;
                        pt.x += pt.vx; pt.y += pt.vy;
                        pt.vx *= 0.93; pt.vy = pt.vy * 0.93 + pt.grav;
                        const alpha = 1 - pt.age / pt.life;

                        fxCtx.strokeStyle = pt.color;
                        fxCtx.globalAlpha = alpha;
                        fxCtx.lineWidth = Math.max(1, pt.size * alpha);
                        fxCtx.lineCap = 'round';
                        fxCtx.beginPath();
                        fxCtx.moveTo(pt.px, pt.py);
                        fxCtx.lineTo(pt.x, pt.y);
                        fxCtx.stroke();
                    }
                    fxCtx.restore();
                } else if (fxWasActive) {
                    fxWasActive = false;
                    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
                }
            }
            requestAnimationFrame(renderFrame);
        }

        // 电影级【首领 / 英雄降临】全屏横幅演出
        function triggerBossIntroBanner(monsters) {
            if (!Array.isArray(monsters) || monsters.length === 0) return;
            const disaster = monsters.find(m => m.tier === '天灾');
            const calamity = monsters.find(m => m.tier === '人祸');
            const hero = disaster || calamity || monsters.find(m => m.tier === '英雄');
            const boss = hero || monsters.find(m => m.tier === '首领' || m.tier === '终极首领');
            if (!boss || boss.id === 'damage_dummy' || boss.id === 'survival_dummy') return;

            const box = document.getElementById('boss-banner-overlay');
            if (!box) return;
            playSignatureSfx('boss_warning');
            const isHero = boss.tier === '英雄';
            box.innerHTML = `
                <div class="boss-intro-banner w-full max-w-md px-5 py-3.5 rounded-2xl border-2 text-center shadow-2xl ${
                    isHero
                        ? 'bg-gradient-to-r from-purple-950/95 via-rose-950/95 to-purple-950/95 border-rose-400 shadow-rose-500/40'
                        : 'bg-gradient-to-r from-slate-950/95 via-amber-950/95 to-slate-950/95 border-amber-400 shadow-amber-500/35'
                }">
                    <div class="text-[10px] font-black tracking-[0.28em] uppercase ${isHero ? 'text-rose-300' : 'text-amber-300'}">
                        ${isHero ? '⚠️ HEROIC ENTITY DETECTED · 英雄降临 ⚠️' : '👑 BOSS ENCOUNTER · 首领决战 👑'}
                    </div>
                    <div class="text-lg font-black mt-1 ${isHero ? 'ach-rainbow' : 'text-amber-300'}">
                        ${boss.name} Lv.${boss.level}
                    </div>
                </div>
            `;
            box.classList.remove('hidden');
            setTimeout(() => {
                box.classList.add('hidden');
                box.innerHTML = '';
            }, 1800);
        }

        // ================= 坐标与特效桥接函数（无缝驱动 Canvas 物理火花 + DOM 飘字） =================
        function getElementCenterRect(elId) {
            const el = document.getElementById(elId);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) return null;
            return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top };
        }

        function getPlayerHudRect() {
            return getElementCenterRect('hud-hp-card') || { cx: window.innerWidth / 2, cy: window.innerHeight - 130, w: 180, h: 52 };
        }

        function spawnVfxElement(cls, styles, innerHTML = '', lifeMs = 600) {
            const layer = document.getElementById('vfx-layer');
            if (!layer) return;
            const el = document.createElement('div');
            el.className = cls;
            Object.entries(styles).forEach(([k, v]) => {
                if (k.startsWith('--')) el.style.setProperty(k, v);
                else el.style[k] = v;
            });
            if (innerHTML) el.innerHTML = innerHTML;
            layer.appendChild(el);
            setTimeout(() => { if (el.parentNode) el.remove(); }, lifeMs);
        }

        // 升级为 60fps Canvas 物理拖尾火花喷射
        function spawnParticlesBurst(cx, cy, color, count = 14, spread = 75) {
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (spread / 14) * (0.4 + Math.random() * 0.95);
                vfxParticles.push({
                    x: cx, y: cy, px: cx, py: cy,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 1.2,
                    grav: 0.18,
                    size: 2.2 + Math.random() * 3.4,
                    color,
                    age: 0,
                    life: 18 + Math.floor(Math.random() * 16)
                });
            }
        }

        function spawnCanvasSlashArc(cx, cy, color = '#38bdf8', radius = 64, width = 7) {
            vfxArcs.push({
                cx, cy, color, radius, width,
                rot: Math.random() * Math.PI * 2,
                span: Math.PI * (0.65 + Math.random() * 0.55),
                age: 0,
                life: 16
            });
        }

        function spawnFloatingNumber(cx, cy, text, c1 = '#fde047', c2 = '#ef4444', fs = 15) {
            const ox = Math.round((Math.random() - 0.5) * 54);
            const oy = Math.round((Math.random() - 0.5) * 24);
            spawnVfxElement('vfx-dmg-float', {
                left: `${cx + ox}px`, top: `${cy + oy}px`,
                '--c1': c1, '--c2': c2, '--fs': `${fs}px`, '--dur': '0.62s'
            }, text, 660);
        }

        function spawnScreenFlash(bg, op = 0.32, dur = 0.32) {
            spawnVfxElement('vfx-screen-flash', { '--bg': bg, '--op': `${op}`, '--dur': `${dur}s` }, '', Math.round(dur * 1000) + 60);
        }

        function playSingleImpactVfx(rect, style = 'slash', dmgLabel = '') {
            if (!rect) return;
            const cx = Number.isFinite(rect.cx) ? rect.cx : ((rect.left || 0) + (rect.width || rect.w || 0) / 2);
            const cy = Number.isFinite(rect.cy) ? rect.cy : ((rect.top || 0) + (rect.height || rect.h || 0) / 2);
            const ox = Math.round((Math.random() - 0.5) * 34);
            const oy = Math.round((Math.random() - 0.5) * 18);

            if (style === 'slash' || style === 'blade_combo' || style === 'heavy_slash') {
                const isHeavy = style === 'heavy_slash';
                spawnCanvasSlashArc(cx + ox, cy + oy, isHeavy ? '#fbbf24' : '#f43f5e', isHeavy ? 82 : 58, isHeavy ? 10 : 6);
                spawnParticlesBurst(cx + ox, cy + oy, isHeavy ? '#fbbf24' : '#fb7185', isHeavy ? 18 : 10, 75);
            } else if (style === 'sword_qi') {
                spawnCanvasSlashArc(cx + ox, cy + oy, '#38bdf8', 72, 7);
                spawnCanvasSlashArc(cx + ox, cy + oy, '#e0f2fe', 52, 4);
                spawnParticlesBurst(cx + ox, cy + oy, '#38bdf8', 10, 82);
            } else if (style === 'shadow_blade') {
                spawnCanvasSlashArc(cx + ox, cy + oy, '#a855f7', 68, 7);
                spawnParticlesBurst(cx + ox, cy + oy, '#c084fc', 12, 70);
            } else if (style === 'axe_cleave') {
                spawnCanvasSlashArc(cx, cy, '#ef4444', 90, 12);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '105px', '--c1': '#ef4444', '--c2': '#f59e0b', '--dur': '0.35s' }, '', 380);
                spawnParticlesBurst(cx, cy, '#f97316', 18, 88);
            } else if (style === 'fist_smash') {
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '145px', '--c1': '#fbbf24', '--c2': '#dc2626', '--dur': '0.38s' }, '', 420);
                spawnParticlesBurst(cx, cy, '#fbbf24', 22, 100);
                spawnScreenFlash('radial-gradient(circle, transparent 40%, rgba(245, 158, 11, 0.55) 100%)', 0.4, 0.22);
            } else if (style === 'arrow') {
                spawnCanvasSlashArc(cx + ox * 0.4, cy + oy * 0.4, '#fde047', 60, 5);
                spawnParticlesBurst(cx, cy, '#fde047', 10, 68);
            } else if (style === 'thin_beam') {
                spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '6px', '--h': '190px', '--rot': '-22deg', '--c1': '#fef08a', '--c2': '#f97316', '--dur': '0.26s' }, '', 290);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '58px', '--c1': '#fde047', '--c2': '#fb923c', '--dur': '0.28s' }, '', 310);
                spawnParticlesBurst(cx, cy, 8, ['#fef08a', '#fb923c', '#ffffff'], 4.2, 2.5);
            } else if (style === 'sniper_trace') {
                spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '2px', '--h': '220px', '--rot': '-26deg', '--c1': 'rgba(252,165,165,0.78)', '--c2': 'rgba(239,68,68,0.35)', '--dur': '0.22s' }, '', 250);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '30px', '--c1': 'rgba(248,113,113,0.65)', '--c2': 'rgba(220,38,38,0.2)', '--dur': '0.20s' }, '', 230);
                spawnParticlesBurst(cx, cy, 4, ['#fca5a5', '#f87171'], 3.2, 1.8);
            } else if (style === 'magic_explosion') {
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '135px', '--c1': '#f97316', '--c2': '#a855f7', '--dur': '0.44s' }, '', 480);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '82px', '--c1': '#fef08a', '--c2': '#ef4444', '--dur': '0.32s' }, '', 360);
                spawnVfxElement('vfx-magic-circle', { left: `${cx}px`, top: `${cy}px`, '--sz': '110px', '--c1': '#fb923c', '--c2': '#c084fc', '--dur': '0.38s' }, '', 420);
                spawnParticlesBurst(cx, cy, 22, ['#fef08a', '#fb923c', '#ef4444', '#c084fc', '#ffffff'], 7.2, 4.2);
            } else if (style === 'cannon_beam') {
                spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '60px', '--h': '230px', '--c1': '#f59e0b', '--c2': '#ef4444', '--dur': '0.42s' }, '', 460);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '155px', '--c1': '#fbbf24', '--c2': '#ef4444', '--dur': '0.45s' }, '', 480);
                spawnParticlesBurst(cx, cy, '#fbbf24', 24, 110);
                spawnScreenFlash('radial-gradient(circle, rgba(251,191,36,0.45), transparent 70%)', 0.45, 0.28);
            } else if (style === 'dimension_rift') {
                spawnVfxElement('vfx-rift', { left: `${cx}px`, top: `${cy}px` }, '', 580);
                spawnVfxElement('vfx-magic-circle', { left: `${cx}px`, top: `${cy}px`, '--sz': '145px', '--c1': '#a855f7', '--c2': '#38bdf8', '--dur': '0.55s' }, '', 580);
                spawnParticlesBurst(cx, cy, '#c084fc', 24, 115);
                spawnScreenFlash('linear-gradient(135deg, rgba(168,85,247,0.42), transparent 50%, rgba(56,189,248,0.42))', 0.5, 0.36);
            } else if (style === 'magic_bolt' || style === 'arcane_beam') {
                if (style === 'arcane_beam') {
                    spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '50px', '--h': '230px', '--c1': '#c084fc', '--c2': '#38bdf8', '--dur': '0.45s' }, '', 480);
                    spawnVfxElement('vfx-magic-circle', { left: `${cx}px`, top: `${cy}px`, '--sz': '140px', '--c1': '#c084fc', '--c2': '#38bdf8', '--dur': '0.52s' }, '', 560);
                } else {
                    spawnVfxElement('vfx-ring', { left: `${cx + ox}px`, top: `${cy + oy}px`, '--sz': '70px', '--c1': '#c084fc', '--c2': '#38bdf8', '--dur': '0.30s' }, '', 340);
                }
                spawnParticlesBurst(cx + ox, cy + oy, '#c084fc', 16, 85);
            } else if (style === 'qigong_wave') {
                spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '54px', '--h': '220px', '--c1': '#38bdf8', '--c2': '#2dd4bf', '--dur': '0.44s' }, '', 480);
                spawnParticlesBurst(cx, cy, '#2dd4bf', 20, 95);
            } else if (style === 'poison') {
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '118px', '--c1': '#10b981', '--c2': '#9333ea', '--dur': '0.46s' }, '', 500);
                spawnParticlesBurst(cx, cy, '#10b981', 16, 78);
                spawnParticlesBurst(cx, cy, '#a855f7', 10, 62);
            } else if (style === 'bite') {
                spawnCanvasSlashArc(cx, cy - 8, '#f43f5e', 56, 8);
                spawnCanvasSlashArc(cx, cy + 8, '#fb7185', 56, 8);
                spawnParticlesBurst(cx, cy, '#f43f5e', 16, 72);
            } else if (style === 'sonic') {
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '125px', '--c1': '#38bdf8', '--c2': '#a855f7', '--dur': '0.42s' }, '', 460);
                setTimeout(() => spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '170px', '--c1': '#c084fc', '--c2': '#38bdf8', '--dur': '0.48s' }, '', 520), 90);
                spawnParticlesBurst(cx, cy, '#38bdf8', 14, 85);
            } else if (style === 'doomsday') {
                spawnVfxElement('vfx-beam', { left: `${cx}px`, top: `${cy}px`, '--w': '78px', '--h': '360px', '--c1': '#e11d48', '--c2': '#7e22ce', '--dur': '0.58s' }, '', 620);
                spawnVfxElement('vfx-ring', { left: `${cx}px`, top: `${cy}px`, '--sz': '195px', '--c1': '#f43f5e', '--c2': '#a855f7', '--dur': '0.56s' }, '', 600);
                spawnParticlesBurst(cx, cy, '#f43f5e', 28, 125);
                spawnScreenFlash('radial-gradient(circle, rgba(225,29,72,0.55), rgba(88,28,135,0.45))', 0.6, 0.45);
            } else if (style === 'cosmic_all') {
                ['#f43f5e', '#f59e0b', '#10b981', '#38bdf8', '#a855f7'].forEach((col, i) => {
                    setTimeout(() => {
                        spawnVfxElement('vfx-magic-circle', { left: `${cx}px`, top: `${cy}px`, '--sz': `${115 + i * 24}px`, '--c1': col, '--c2': '#fff', '--dur': '0.55s' }, '', 580);
                        spawnParticlesBurst(cx, cy, col, 14, 105);
                    }, i * 55);
                });
                spawnScreenFlash('linear-gradient(135deg, rgba(244,63,94,0.35), rgba(56,189,248,0.35), rgba(168,85,247,0.35))', 0.55, 0.48);
            } else if (style === 'shield' || style === 'heal' || style === 'buff' || style === 'summon') {
                const colMap = { shield: ['#38bdf8', '#0284c7'], heal: ['#34d399', '#fbbf24'], buff: ['#fbbf24', '#f97316'], summon: ['#c084fc', '#fbbf24'] };
                const [c1, c2] = colMap[style];
                spawnVfxElement('vfx-magic-circle', { left: `${cx}px`, top: `${cy}px`, '--sz': '140px', '--c1': c1, '--c2': c2, '--dur': '0.58s' }, '', 620);
                spawnParticlesBurst(cx, cy, c1, 16, 82);
            } else if (style === 'coins') {
                spawnParticlesBurst(cx, cy, '#fbbf24', 18, 85);
                spawnFloatingNumber(cx, cy - 10, '🪙 -铜币!', '#fde047', '#b45309', 13);
            }

            if (dmgLabel) {
                const isZero = dmgLabel.includes('0') && !/[1-9]/.test(dmgLabel);
                spawnFloatingNumber(cx, cy - 14, dmgLabel, isZero ? '#cbd5e1' : '#fde047', isZero ? '#334155' : '#dc2626', style === 'fist_smash' || style === 'cannon_beam' || style === 'doomsday' ? 18 : 14);
            }
        }

        function playCrescentSweepArc(durMs = 820, ordered = null, rectMap = null) {
            const container = document.getElementById('monster-list') || document.getElementById('view-run');
            const cRect = container ? container.getBoundingClientRect() : null;
            let cx = cRect ? (cRect.left + cRect.width / 2) : (window.innerWidth / 2);
            let startY = cRect ? (cRect.bottom - 10) : (window.innerHeight * 0.62);
            let endY = cRect ? (cRect.top - 30) : (window.innerHeight * 0.22);
            if (Array.isArray(ordered) && ordered.length > 0) {
                const firstR = resolveMonsterVfxRect(ordered[0].uid, rectMap);
                const lastR = resolveMonsterVfxRect(ordered[ordered.length - 1].uid, rectMap);
                if (firstR) {
                    cx = firstR.cx;
                    startY = firstR.cy + 45;
                }
                if (lastR) {
                    endY = lastR.cy - 65;
                }
            }
            const dist = Math.min(-190, endY - startY);
            const finalDur = Math.max(580, Math.round(durMs));
            const el = document.createElement('div');
            el.className = 'vfx-crescent-sweep';
            el.style.left = `${cx}px`;
            el.style.top = `${startY}px`;
            el.style.setProperty('--sweep-dist', `${Math.round(dist)}px`);
            el.style.setProperty('--dur', `${(finalDur / 1000).toFixed(2)}s`);
            document.body.appendChild(el);
            setTimeout(() => el.remove(), finalDur + 120);
        }

        function resolveMonsterVfxRect(uid, rectMap) {
            if (uid && typeof getElementCenterRect === 'function') {
                const live = getElementCenterRect(`monster-card-${uid}`);
                if (live) return live;
            }
            if (uid && rectMap && rectMap[uid]) return rectMap[uid];
            const _curB = state.run && state.run.battle;
            if (uid && _curB && _curB._capturedMonsterRectMap && _curB._capturedMonsterRectMap[uid]) {
                return _curB._capturedMonsterRectMap[uid];
            }
            return null;
        }

        function calcFollowUpQueueDurationMs(queue) {
            if (!Array.isArray(queue) || queue.length === 0) return 0;
            const spdMult = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : 1;
            const baseGap = Math.max(85, Math.round(210 / spdMult));
            const killPause = Math.max(220, Math.round(500 / spdMult));
            const visualCount = Math.min(10, queue.length);
            let total = 0;
            for (let i = 0; i < visualCount; i++) {
                total += queue[i].killed ? killPause : baseGap;
            }
            return total + 140;
        }

        function playGreatSwordSweepVfx(cleaveQueue, rectMap = null) {
            if (!Array.isArray(cleaveQueue) || cleaveQueue.length === 0) return 0;
            const spdMult = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : 1;
            const gap = Math.max(95, Math.round(240 / spdMult));
            // 从最底部怪物开始往上扫，刀光时长与逐怪受击完全同步
            const ordered = cleaveQueue.slice().reverse();
            const sweepDurMs = Math.max(Math.round(760 / Math.max(1, spdMult * 0.75)), ordered.length * gap + 240);
            playCrescentSweepArc(sweepDurMs, ordered, rectMap);
            ordered.forEach((item, idx) => {
                setTimeout(() => {
                    const card = document.getElementById(`monster-card-${item.uid}`);
                    if (ordered.length > 3 && card && card.scrollIntoView) {
                        try { card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
                    }
                    const rect = resolveMonsterVfxRect(item.uid, rectMap);
                    playSignatureSfx('slash_single');
                    if (rect) playSingleImpactVfx(rect, 'slash', item.dmg > 0 ? `-${item.dmg}` : '🛡️0');
                    if (typeof triggerMonsterCardVisual === 'function') triggerMonsterCardVisual(item.uid, 'monster-hit-anim', '');
                }, idx * gap + 80);
            });
            return sweepDurMs;
        }

        function playFollowUpQueueVfx(queue, rectMap = null) {
            if (!Array.isArray(queue) || queue.length === 0) return;
            const spdMult = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : 1;
            const baseGap = Math.max(85, Math.round(210 / spdMult));
            const killPause = Math.max(220, Math.round(500 / spdMult));
            const totalCount = queue.length;
            const visualCount = Math.min(10, totalCount);
            const avgDmg = Math.round(queue.reduce((acc, it) => acc + (it.dmg || 0), 0) / Math.max(1, totalCount));

            let accDelay = 0;
            for (let i = 0; i < visualCount; i++) {
                const item = queue[i];
                const isLast = i === visualCount - 1;
                const curDelay = accDelay;
                setTimeout(() => {
                    const rect = resolveMonsterVfxRect(item.uid, rectMap);
                    playSignatureSfx('fist_barrage');
                    if (rect) {
                        const ox = Math.round((Math.random() - 0.5) * 32);
                        const oy = Math.round((Math.random() - 0.5) * 18);
                        const fist = document.createElement('div');
                        fist.className = 'vfx-fist-strike';
                        fist.textContent = '👊';
                        fist.style.left = `${rect.cx + ox}px`;
                        fist.style.top = `${rect.cy + oy}px`;
                        fist.style.setProperty('--fc', item.color || '#f43f5e');
                        fist.style.setProperty('--glow', item.glow || '#dc2626');
                        document.body.appendChild(fist);
                        setTimeout(() => fist.remove(), 340);

                        spawnParticlesBurst(rect.cx + ox, rect.cy + oy, item.color || '#f43f5e', 10, 68);
                        if (totalCount <= 10) {
                            const lbl = item.dmg > 0 ? `-${item.dmg}` : '🛡️0';
                            spawnFloatingNumber(rect.cx + ox, rect.cy - 14 + oy, lbl, item.color || '#f43f5e', item.glow || '#dc2626', 15);
                        } else if (isLast) {
                            const fs = Math.min(28, 16 + Math.floor((totalCount - 10) / 3));
                            spawnFloatingNumber(rect.cx, rect.cy - 18, `👊 -${avgDmg}×${totalCount}`, item.color || '#f43f5e', item.glow || '#dc2626', fs);
                        }
                    }
                    if (typeof triggerMonsterCardVisual === 'function') {
                        triggerMonsterCardVisual(item.uid, 'monster-hit-anim', '');
                    }
                }, curDelay);
                accDelay += item.killed ? killPause : baseGap;
            }
        }

        function applyKillSlowMoCamera(active) {
            if (typeof document === 'undefined') return;
            const viewRun = document.getElementById('view-run');
            if (!viewRun || !viewRun.style) return;
            if (active) {
                viewRun.style.transition = 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), filter 0.45s ease';
                viewRun.style.transform = 'scale(1.045)';
                viewRun.style.filter = 'contrast(1.16) brightness(1.06)';
            } else {
                viewRun.style.transition = 'transform 0.25s ease, filter 0.25s ease';
                viewRun.style.transform = '';
                viewRun.style.filter = '';
            }
        }

        function playPlayerSkillVfxAndSfx(skillId, targetRects, hitCount = 1, dispName = '', isSlowMo = false) {
            const playerRect = getPlayerHudRect();
            const rects = (targetRects && targetRects.length > 0) ? targetRects : [playerRect];
            const rawSpdMult = typeof getBattleSpeedMult === 'function' ? getBattleSpeedMult() : (state.battleSpeed === 2 ? 2 : 1);
            const spdMult = isSlowMo ? Math.max(0.42, rawSpdMult * 0.45) : rawSpdMult;

            // 【五行】专属：按实际触发顺序逐道错位展示，节奏清晰不堆叠！
            if (skillId === 'five_elements') {
                const gap = spdMult === 2 ? 185 : 320;
                const wxMap = {
                    fire:  { vfx: 'cannon_beam', sfx: 'arcane_beam', lbl: '🔥火行·灼烧' },
                    water: { vfx: 'qigong_wave', sfx: 'sonic_wave',  lbl: '💧水行·连击' },
                    earth: { vfx: 'fist_smash',  sfx: 'punch_heavy', lbl: '🪨土行·震击' },
                    metal: { vfx: 'sword_qi',    sfx: 'sword_chime', lbl: '⚔️金行·破甲' },
                    wood:  { vfx: 'heal',        sfx: 'heal_chime',  lbl: '🌿木行·回春' }
                };
                const _curB = state.run && state.run.battle;
                const seq = (_curB && Array.isArray(_curB._lastWxVisualQueue) && _curB._lastWxVisualQueue.length > 0)
                    ? _curB._lastWxVisualQueue.slice(0, 6)
                    : [{ el: 'fire' }, { el: 'water' }, { el: 'earth' }, { el: 'metal' }, { el: 'wood' }];
                const offsets = [
                    { dx: -34, dy: -22 },
                    { dx:  34, dy: -18 },
                    { dx: -28, dy:  16 },
                    { dx:  28, dy:  18 },
                    { dx:   0, dy:  -4 },
                    { dx:   0, dy:  24 }
                ];
                const baseRect = rects[0] || playerRect;
                seq.forEach((item, i) => {
                    const st = wxMap[item.el] || wxMap.fire;
                    const off = offsets[i % offsets.length];
                    const shiftedRect = {
                        cx: baseRect.cx + off.dx,
                        cy: baseRect.cy + off.dy,
                        w: baseRect.w || baseRect.width || 120,
                        h: baseRect.h || baseRect.height || 80,
                        left: (baseRect.left || 0) + off.dx,
                        top: (baseRect.top || 0) + off.dy
                    };
                    const stkText = item.stacks ? `(${item.stacks}层)` : '';
                    setTimeout(() => {
                        playSignatureSfx(st.sfx);
                        playSingleImpactVfx(shiftedRect, st.vfx, `${st.lbl}${stkText}`);
                        if (item.el === 'wood') {
                            playSingleImpactVfx(playerRect, 'heal', '🌿木行回春');
                        }
                    }, i * gap);
                });
                return;
            }
            // 【暗杀】专属：高速连斩/连射演出
            if (skillId === 'assassinate') {
                const totalHits = Math.min(12, Math.max(2, hitCount || 3));
                const gap = Math.max(32, Math.round(70 / spdMult));
                for (let i = 0; i < totalHits; i++) {
                    setTimeout(() => {
                        playSignatureSfx('shadow_slice');
                        playSingleImpactVfx(rects[0], i % 2 === 0 ? 'shadow_blade' : 'heavy_slash', i === 0 ? '🗡️ 暗杀!' : '');
                    }, i * gap);
                }
                return;
            }
            // 【霸体】专属：鎏金护体金钟罩 + 屏闪
            if (skillId === 'super_armor') {
                playSignatureSfx('shield_up');
                triggerPlayerBuffVisual();
                playSingleImpactVfx(playerRect, 'buff', '🛡️ 霸体金身!');
                playSingleImpactVfx(playerRect, 'shield', '');
                spawnScreenFlash('radial-gradient(circle, rgba(251,191,36,0.38), transparent 70%)', 0.42, 0.30);
                return;
            }
            if (skillId === 'boundless_sword_qi') {
                const totalHits = Math.max(10, hitCount || 20);
                const gap = Math.max(22, Math.round(48 / spdMult));
                for (let i = 0; i < totalHits; i++) {
                    setTimeout(() => {
                        playSignatureSfx('sword_chime');
                        playSingleImpactVfx(rects[0], 'sword_qi', i % 4 === 0 ? ('⚔️ 剑气#' + (i + 1)) : '');
                    }, i * gap);
                }
                return;
            }
            if (skillId === 'shadow_flurry') {
                const totalHits = Math.max(8, hitCount || 10);
                const gap = Math.max(28, Math.round(62 / spdMult));
                for (let i = 0; i < totalHits; i++) {
                    setTimeout(() => {
                        playSignatureSfx('shadow_slice');
                        playSingleImpactVfx(rects[0], 'shadow_blade', i % 3 === 0 ? ('🌑 影斩#' + (i + 1)) : '');
                    }, i * gap);
                }
                return;
            }
            if (skillId === 'wild_chop') {
                const _curB = state.run && state.run.battle;
                const _rectSnap = (_curB && _curB._capturedMonsterRectMap) ? Object.assign({}, _curB._capturedMonsterRectMap) : null;
                const q = (_curB && Array.isArray(_curB._lastWildChopQueue) && _curB._lastWildChopQueue.length > 0)
                    ? _curB._lastWildChopQueue.slice()
                    : Array.from({ length: Math.max(5, hitCount || 5) }, (_, idx) => ({ uid: null, dmg: 0, idx }));
                const gap = Math.max(42, Math.round(95 / spdMult));
                const totalCount = q.length;
                const visualCount = Math.min(10, totalCount);
                const avgDmg = Math.round(q.reduce((acc, it) => acc + (it.dmg || 0), 0) / Math.max(1, totalCount));
                for (let i = 0; i < visualCount; i++) {
                    const item = q[i];
                    const isLast = i === visualCount - 1;
                    setTimeout(() => {
                        const r = resolveMonsterVfxRect(item.uid, _rectSnap) || rects[i % rects.length];
                        playSignatureSfx(isLast ? 'limb_sever' : 'axe_chop');
                        let lbl = '';
                        if (totalCount <= 10) {
                            lbl = item.dmg > 0 ? `-${item.dmg}` : '🛡️0';
                        } else if (isLast) {
                            lbl = `🪓 -${avgDmg}×${totalCount}`;
                        }
                        playSingleImpactVfx(r, 'axe_cleave', totalCount <= 10 ? lbl : '');
                        if (totalCount > 10 && isLast && r) {
                            const fs = Math.min(28, 16 + Math.floor((totalCount - 10) / 3));
                            spawnFloatingNumber(r.cx, r.cy - 18, lbl, '#fde047', '#dc2626', fs);
                        }
                        if (item.uid && typeof triggerMonsterCardVisual === 'function') {
                            triggerMonsterCardVisual(item.uid, isLast ? 'monster-heavy-anim' : 'monster-hit-anim', '');
                        }
                    }, i * gap);
                }
                return visualCount * gap;
            }
            if (skillId === 'raging_strike') {
                const _curB = state.run && state.run.battle;
                const _rsDmg = _curB ? _curB._lastSkillSingleDmg : null;
                const _rsLbl = typeof _rsDmg === 'number' ? (_rsDmg > 0 ? `💢 -${_rsDmg}` : '🛡️0') : '💢 怒击!';
                playSignatureSfx('warrior_roar');
                const footer = document.getElementById('run-footer-panel');
                if (footer) {
                    footer.classList.add('warrior-footer-red-1');
                    setTimeout(() => { if (typeof renderRunView === 'function') renderRunView(); }, 520);
                }
                const hitDelay = Math.max(90, Math.round(180 / spdMult));
                setTimeout(() => {
                    playSignatureSfx('slash_single');
                    playSingleImpactVfx(rects[0], 'slash', _rsLbl);
                }, hitDelay);
                return hitDelay + 140;
            }
            if (skillId === 'heavy_strike') {
                const _curB = state.run && state.run.battle;
                const isExec = !!(_curB && _curB._lastHeavyStrikeExec);
                const _hsDmg = _curB ? _curB._lastSkillSingleDmg : null;
                const _hsLbl = isExec ? '💀 断骨斩杀!' : (typeof _hsDmg === 'number' ? (_hsDmg > 0 ? `💥 -${_hsDmg}` : '🛡️0') : '💥 重击!');
                playSignatureSfx(isExec ? 'bone_snap' : 'limb_sever');
                playSingleImpactVfx(rects[0], 'slash', _hsLbl);
                if (typeof spawnScreenFlash === 'function') {
                    spawnScreenFlash('radial-gradient(circle, transparent 48%, rgba(239,68,68,0.38) 100%)', 0.35, 0.22);
                }
                return 200;
            }
            if (skillId === 'cleave_sweep') {
                const _curB = state.run && state.run.battle;
                const _rectSnap = (_curB && _curB._capturedMonsterRectMap) ? Object.assign({}, _curB._capturedMonsterRectMap) : null;
                const _csQueue = (_curB && Array.isArray(_curB._lastCleaveSweepQueue) && _curB._lastCleaveSweepQueue.length > 0)
                    ? _curB._lastCleaveSweepQueue.slice()
                    : [];
                if (_csQueue.length > 0 && typeof playGreatSwordSweepVfx === 'function') {
                    return playGreatSwordSweepVfx(_csQueue, _rectSnap);
                }
                playSignatureSfx('slash_single');
                playSingleImpactVfx(rects[0], 'slash', '🌪️ 横扫!');
                return 160;
            }
            if (skillId === 'battle_fervor') {
                playSignatureSfx('flame_ignite');
                playSingleImpactVfx(playerRect, 'buff', '🔥 战意沸腾!');
                if (typeof spawnVfxElement === 'function') {
                    spawnVfxElement('vfx-ring', { left: `${playerRect.cx}px`, top: `${playerRect.cy}px`, '--sz': '150px', '--c1': '#f59e0b', '--c2': '#ef4444', '--dur': '0.45s' }, '', 480);
                }
                if (typeof spawnParticlesBurst === 'function') {
                    spawnParticlesBurst(playerRect.cx, playerRect.cy, '#f59e0b', 22, 95);
                }
                return 220;
            }
            if (skillId === 'war_god') {
                playSignatureSfx('war_god_awaken');
                playSingleImpactVfx(playerRect, 'doomsday', '🔱 战神降临!');
                if (typeof spawnScreenFlash === 'function') {
                    spawnScreenFlash('radial-gradient(circle, rgba(220,38,38,0.52), rgba(127,29,29,0.45) 75%, transparent)', 0.65, 0.45);
                }
                return 320;
            }
            if (skillId === 'ten_thousand_swords') {
                const totalHits = Math.max(3, hitCount || 3);
                const gap = Math.max(45, Math.round(95 / spdMult));
                for (let i = 0; i < totalHits; i++) {
                    setTimeout(() => {
                        playSignatureSfx('sword_chime');
                        playSingleImpactVfx(rects[0], 'sword_qi', '⚔️ 万剑#' + (i + 1));
                    }, i * gap);
                }
                return;
            }

            // 【箭雨】专属：5回合强化Buff，释放时播放自身增益演出（普攻溅射时再射向其他敌人）
            if (skillId === 'arrow_rain') {
                playSignatureSfx('buff_power');
                const pRect = getPlayerHudRect();
                playSingleImpactVfx(pRect, 'buff', '🌧️ 箭雨开启!');
                return;
            }
            // 【连狙】专属：按实际攻击次数连续点射消音淡红残影弹道（手机限帧防卡顿）
            if (skillId === 'rapid_snipe') {
                const visualShots = Math.min(12, Math.max(1, hitCount || 3));
                const gap = Math.max(42, Math.round(85 / spdMult));
                for (let i = 0; i < visualShots; i++) {
                    setTimeout(() => {
                        playSignatureSfx('sniper_suppressed');
                        playSingleImpactVfx(rects[i % rects.length], 'sniper_trace', i === 0 ? '🎯 连狙!' : '');
                    }, i * gap);
                }
                return;
            }
            // 【万箭齐发 / 机关枪 / 命中注定】轻量化限帧多段演出（手机不卡顿）
            if (skillId === 'arrow_barrage' || skillId === 'machine_gun' || skillId === 'destined_hit') {
                const visualCaps = Math.min(8, Math.max(3, hitCount || 5));
                const gap = Math.max(36, Math.round(70 / spdMult));
                const sfxKey = skillId === 'machine_gun' ? 'rifle_burst' : (skillId === 'destined_hit' ? 'destiny_orbit' : 'arrow_shot');
                const vfxKey = skillId === 'arrow_barrage' ? 'arrow' : (skillId === 'machine_gun' ? 'cannon_beam' : 'cosmic_all');
                const lbl = skillId === 'arrow_barrage' ? '🏹 万箭齐发!' : (skillId === 'machine_gun' ? '🔫 机关枪扫射!' : '🌌 命中注定!');
                for (let i = 0; i < visualCaps; i++) {
                    setTimeout(() => {
                        if (i % 2 === 0) playSignatureSfx(sfxKey);
                        playSingleImpactVfx(rects[i % rects.length], vfxKey, i === 0 ? lbl : '');
                    }, i * gap);
                }
                return;
            }
            const profileMap = {
                all_methods:          { sfx: 'all_methods_cosmic', vfx: 'cosmic_all',     target: 'enemy' },
                contemplate_all:      { sfx: 'heal_chime',         vfx: 'heal',           target: 'player' },
                dimension_slash:      { sfx: 'dimension_slash',    vfx: 'dimension_rift', target: 'enemy' },
                mana_impact:          { sfx: 'doomsday_laser',     vfx: 'doomsday',       target: 'enemy' },
                charged_shot:         { sfx: 'cannon_shot',        vfx: 'cannon_beam',    target: 'enemy' },
                heavy_strike:         { sfx: 'punch_heavy',        vfx: 'fist_smash',     target: 'enemy' },
                raging_strike:        { sfx: 'axe_chop',           vfx: 'axe_cleave',     target: 'enemy' },
                cleave_sweep:         { sfx: 'axe_chop',           vfx: 'axe_cleave',     target: 'enemy' },
                assault:              { sfx: 'dimension_slash',    vfx: 'shadow_blade',   target: 'enemy' },
                mana_bomb:            { sfx: 'magic_explosion',    vfx: 'magic_explosion',target: 'enemy' },
                mind_blast:           { sfx: 'sonic_wave',         vfx: 'sonic',          target: 'enemy' },
                mind_trauma:          { sfx: 'ghost_wail',         vfx: 'arcane_beam',    target: 'enemy' },
                chaos_field:          { sfx: 'sonic_wave',         vfx: 'sonic',          target: 'enemy' },
                chain_link:           { sfx: 'chain_rattle',       vfx: 'arcane_beam',    target: 'enemy' },
                ghost_spike:          { sfx: 'ghost_wail',         vfx: 'shadow_blade',   target: 'enemy' },
                ghost_miasma:         { sfx: 'ghost_wail',         vfx: 'poison',         target: 'enemy' },
                qigong_wave:          { sfx: 'qigong_blast',       vfx: 'qigong_wave',    target: 'enemy' },
                micro_control:        { sfx: 'qigong_blast',       vfx: 'qigong_wave',    target: 'enemy' },
                compressed_qi:        { sfx: 'qigong_blast',       vfx: 'sonic',          target: 'player' },
                poison_arrow:         { sfx: 'poison_splash',      vfx: 'poison',         target: 'enemy' },
                mana_erosion:         { sfx: 'poison_splash',      vfx: 'poison',         target: 'enemy' },
                wolf_bite:            { sfx: 'bite_chomp',         vfx: 'bite',           target: 'enemy' },
                despair_devour:       { sfx: 'ghost_wail',         vfx: 'shadow_blade',   target: 'enemy' },
                purify_soundwave:     { sfx: 'sonic_wave',         vfx: 'sonic',          target: 'both' },
                shadow_erase:         { sfx: 'stealth_vanish',     vfx: 'shadow_blade',   target: 'enemy' },
                thorns:               { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                mana_shield:          { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                group_shield:         { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                blood_shield:         { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                burn_origin:          { sfx: 'qigong_blast',       vfx: 'shield',         target: 'player' },
                man_sword_unity:      { sfx: 'sword_chime',        vfx: 'shield',         target: 'player' },
                skillful_force:       { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                shadow_blessing:      { sfx: 'stealth_vanish',     vfx: 'shield',         target: 'player' },
                holy_heal:            { sfx: 'heal_chime',         vfx: 'heal',           target: 'player' },
                group_heal:           { sfx: 'heal_chime',         vfx: 'heal',           target: 'player' },
                taunt:                { sfx: 'taunt_roar',         vfx: 'sonic',          target: 'enemy' },
                stealth:              { sfx: 'stealth_vanish',     vfx: 'shadow_blade',   target: 'player' },
                swift_motion:         { sfx: 'arrow_shot',         vfx: 'sword_qi',       target: 'player' },
                battle_sense:         { sfx: 'warrior_hmph',       vfx: 'sonic',          target: 'player' },
                condense:             { sfx: 'qigong_blast',       vfx: 'arcane_beam',    target: 'player' },
                frenzy:               { sfx: 'warrior_roar',       vfx: 'buff',           target: 'player' },
                khorne_rage:          { sfx: 'heartbeat_thump',    vfx: 'doomsday',       target: 'player' },
                blood_aura:           { sfx: 'doomsday_laser',     vfx: 'poison',         target: 'player' },
                infinite_vitality:    { sfx: 'heal_chime',         vfx: 'buff',           target: 'player' },
                slippery_foot:        { sfx: 'stealth_vanish',     vfx: 'sonic',          target: 'player' },
                rapid_reload:         { sfx: 'arrow_shot',         vfx: 'buff',           target: 'player' },
                piercing_arrow:       { sfx: 'arrow_shot',         vfx: 'arrow',          target: 'player' },
                arrow_rain:           { sfx: 'arrow_shot',         vfx: 'arrow',          target: 'player' },
                sword_heart:          { sfx: 'sword_chime',        vfx: 'sword_qi',       target: 'player' },
                meditation:           { sfx: 'arcane_beam',        vfx: 'arcane_beam',    target: 'player' },
                clear_conscience:     { sfx: 'all_methods_cosmic', vfx: 'cosmic_all',     target: 'both' },
                empower:              { sfx: 'heal_chime',         vfx: 'buff',           target: 'player' },
                strength_boost:       { sfx: 'buff_power',         vfx: 'buff',           target: 'player' },
                wolf_king_call:       { sfx: 'summon_portal',      vfx: 'summon',         target: 'player' },
                wolf_king_call_mutant:{ sfx: 'summon_portal',      vfx: 'summon',         target: 'player' },
                summon_fire_spirit:   { sfx: 'summon_portal',      vfx: 'arcane_beam',    target: 'both' },
                summon_stone_spirit:  { sfx: 'summon_portal',      vfx: 'shield',         target: 'player' },
                enhance_summons:      { sfx: 'buff_power',         vfx: 'summon',         target: 'player' },
                stress_response:      { sfx: 'shield_clang',       vfx: 'shield',         target: 'player' },
                synergy_strike:       { sfx: 'combo_horn',         vfx: 'buff',           target: 'player' },
                rapid_burst:          { sfx: 'combo_horn',         vfx: 'arrow',          target: 'player' },
                phantom_threat:       { sfx: 'phantom_whoosh',     vfx: 'shadow_blade',   target: 'enemy' },
                phantom_mirage:       { sfx: 'stealth_vanish',     vfx: 'buff',           target: 'player' },
                despair_shield:       { sfx: 'shield_clang',       vfx: 'shield',         target: 'player' },
                courting_death:       { sfx: 'taunt_roar',         vfx: 'doomsday',       target: 'player' },
                sword_awe:            { sfx: 'sword_awe',          vfx: 'sword_qi',       target: 'enemy' },
                enlightened:          { sfx: 'enlighten_bell',     vfx: 'heal',           target: 'player' },
                qi_pressure:          { sfx: 'qi_pressure',        vfx: 'qigong_wave',    target: 'enemy' },
                slow_heal:            { sfx: 'toxic_heal',         vfx: 'heal',           target: 'both' },
                holy_rain:            { sfx: 'toxic_heal',         vfx: 'heal',           target: 'both' },
                quick_reload:         { sfx: 'gun_reload',         vfx: 'buff',           target: 'player' },
                rapid_snipe:          { sfx: 'sniper_suppressed',  vfx: 'sniper_trace',   target: 'enemy' },
                one_shot_snipe:       { sfx: 'doomsday_laser',     vfx: 'cannon_beam',    target: 'enemy' },
                hit_intercept:        { sfx: 'shield_clang',       vfx: 'shield',         target: 'player' },
                precision_hit:        { sfx: 'gun_reload',         vfx: 'buff',           target: 'player' },
                roll_dice:            { sfx: 'dice_roll',          vfx: 'cosmic_all',     target: 'enemy' },
                hold_shield:          { sfx: 'shield_up',          vfx: 'shield',         target: 'player' },
                pursuit_link:         { sfx: 'combo_horn',         vfx: 'buff',           target: 'player' },
                finishing_blow:       { sfx: 'stealth_vanish',     vfx: 'shadow_blade',   target: 'player' },
                myriad_swords_one:    { sfx: 'sword_awe',          vfx: 'cosmic_all',     target: 'enemy' },
                immortal_cultivation: { sfx: 'enlighten_bell',     vfx: 'buff',           target: 'player' },
                palm_qi:              { sfx: 'qigong_blast',       vfx: 'buff',           target: 'player' },
                occasional_miss:      { sfx: 'gun_reload',         vfx: 'buff',           target: 'player' },
                battle_fervor:        { sfx: 'combo_horn',         vfx: 'buff',           target: 'player' },
                war_god:              { sfx: 'taunt_roar',         vfx: 'doomsday',       target: 'player' },
                arrow_god:            { sfx: 'combo_horn',         vfx: 'buff',           target: 'player' },
                arrow_swift_motion:   { sfx: 'arrow_shot',         vfx: 'buff',           target: 'player' },
                summon_pursuer:       { sfx: 'summon_portal',      vfx: 'summon',         target: 'player' },
                shield_bash:          { sfx: 'punch_heavy',        vfx: 'fist_smash',     target: 'enemy' },
                bright_future:        { sfx: 'heal_chime',         vfx: 'heal',           target: 'player' },
                shadow_devour_buff:   { sfx: 'stealth_vanish',     vfx: 'shadow_blade',   target: 'player' },
                shadow_reap:          { sfx: 'shadow_flurry',      vfx: 'shadow_blade',   target: 'enemy' },
                dharma_body:          { sfx: 'enlighten_bell',     vfx: 'cosmic_all',     target: 'player' },
                demon_realm_domain:   { sfx: 'magic_explosion',    vfx: 'doomsday',       target: 'enemy' },
                qi_level_mountains:   { sfx: 'qigong_blast',       vfx: 'qigong_wave',    target: 'enemy' },
                qi_magnanimity:       { sfx: 'qi_pressure',        vfx: 'cannon_beam',    target: 'enemy' },
                pure_sword:           { sfx: 'sword_chime',        vfx: 'sword_qi',       target: 'player' },
                pure_dao:             { sfx: 'enlighten_bell',     vfx: 'shield',         target: 'player' }
            };

            const prof = profileMap[skillId] || { sfx: 'buff_power', vfx: 'buff', target: 'player' };
            const cappedHits = Math.min(10, Math.max(1, hitCount || 1));
            const baseHitGap = isSlowMo ? 175 : 85;
            const hitGap = Math.max(isSlowMo ? 65 : 18, Math.round(baseHitGap / spdMult));
            let totalDurationMs = 0;

            if (prof.target === 'player' || prof.target === 'both') {
                playSignatureSfx(prof.sfx);
                triggerPlayerBuffVisual();
                playSingleImpactVfx(playerRect, prof.vfx, dispName ? ('✨ ' + dispName) : '');
            }
            if (prof.target === 'enemy' || prof.target === 'both') {
                if (cappedHits > 1) {
                    for (let h = 0; h < cappedHits; h++) {
                        const delay = h * hitGap;
                        totalDurationMs = Math.max(totalDurationMs, delay + hitGap);
                        setTimeout(() => {
                            playSignatureSfx(prof.sfx);
                            if (typeof playImpactThudSfx === 'function') playImpactThudSfx(isSlowMo || h === cappedHits - 1);
                            const r = rects[h % rects.length];
                            const lbl = (h === 0 && dispName) ? `💥 ${dispName}` : (isSlowMo && h === cappedHits - 1 ? '💥 终结!' : `#${h + 1}`);
                            playSingleImpactVfx(r, prof.vfx, lbl);
                        }, delay);
                    }
                } else {
                    playSignatureSfx(prof.sfx);
                    if (typeof playImpactThudSfx === 'function') playImpactThudSfx(isSlowMo);
                    const tgtGap = Math.max(16, Math.round((isSlowMo ? 90 : 45) / spdMult));
                    rects.forEach((r, idx) => {
                        const d = idx * tgtGap;
                        totalDurationMs = Math.max(totalDurationMs, d + (isSlowMo ? 180 : 80));
                        setTimeout(() => playSingleImpactVfx(r, prof.vfx, idx === 0 && dispName ? (isSlowMo ? '💥 终结·' + dispName : '💥 ' + dispName) : ''), d);
                    });
                }
            }
            // 若身上带有【连发】或【连携】Buff，在原技能青色攻击后追加一道轻量化金色追击光效
            const _curBat = state.run && state.run.battle;
            if (_curBat && ((_curBat.rapidBurstStacks || 0) > 0 || (_curBat.synergyStacks || 0) > 0) && prof && prof.target !== 'player') {
                const extraDelay = Math.max(totalDurationMs, Math.max(60, Math.round(110 / spdMult)));
                setTimeout(() => {
                    playSingleImpactVfx(rects[0], (_curBat.rapidBurstStacks || 0) > 0 ? 'arrow' : 'sword_qi', '✨ 金色追加!');
                }, extraDelay);
            }
            return totalDurationMs;
        }

        async function playMonsterComboVisual(monster, hitCount, style, segDmgs = [], titleText = '') {
            const pRect = getPlayerHudRect();
            const hits = Math.max(1, hitCount || 1);
            const gapMs = hits >= 10 ? 85 : (hits >= 5 ? 115 : (hits === 3 ? 190 : 150));

            if (titleText) {
                triggerMonsterCardVisual(monster.uid, 'monster-lunge-anim', `<span class="bg-rose-950 text-amber-300 border-amber-400">${titleText}</span>`);
            }

            for (let i = 0; i < hits; i++) {
                if (!state.run || state.run.phase !== 'battle' || !state.run.battle) return;

                if (style === 'blade_combo') {
                    const pitch = 520 + i * 75;
                    try {
                        ensureAudio();
                        if (state.settings.sfx) {
                            playTone(pitch, pitch * 0.25, 'sawtooth', 0.08, 0.34, 0, 0.25);
                            playNoise(0.06, 0.22, 2000 + i * 180, 'bandpass', 0);
                        }
                    } catch (e) {}
                } else if (style === 'fist_smash') {
                    playSignatureSfx('punch_heavy');
                } else if (style === 'magic_bolt') {
                    playSignatureSfx('magic_bolt');
                } else if (style === 'heavy_slash') {
                    playSignatureSfx('axe_chop');
                } else {
                    playSignatureSfx('slash_single');
                }

                if (i > 0 && (hits <= 4 || i % 2 === 0)) {
                    triggerMonsterCardVisual(monster.uid, 'monster-lunge-anim', `<span class="bg-rose-950 text-amber-300 border-rose-400">⚔️ 连击 ${i + 1}/${hits}</span>`);
                }

                const segDmg = segDmgs[i];
                const label = typeof segDmg === 'number'
                    ? (segDmg > 0 ? `-${segDmg}` : '🛡️0')
                    : `#${i + 1}`;
                playSingleImpactVfx(pRect, style, label);
                if (segDmg > 0) {
                    spawnScreenFlash('radial-gradient(circle, transparent 42%, rgba(239, 68, 68, 0.65) 100%)', hits >= 8 ? 0.24 : 0.34, 0.16);
                    triggerHurtShake();
                }

                await combatSleep(gapMs);
            }
        }

        async function focusActingMonster(monsterUid) {
            if (!monsterUid) return;
            const upper = document.getElementById('run-upper-stage');
            const cardEl = document.getElementById(`monster-card-${monsterUid}`);
            if (upper && cardEl) {
                const upperRect = upper.getBoundingClientRect();
                const cardRect = cardEl.getBoundingClientRect();
                const targetTop = Math.max(0, upper.scrollTop + (cardRect.top - upperRect.top) - 6);
                upper.scrollTo({ top: targetTop, behavior: 'smooth' });
                cardEl.classList.add('monster-acting-spotlight');
                await combatSleep(190);
            }
        }

        function scrollMonsterIntoView(monsterUid) {
            if (!monsterUid) return;
            const upper = document.getElementById('run-upper-stage');
            const cardEl = document.getElementById(`monster-card-${monsterUid}`);
            if (!upper || !cardEl) return;
            const uRect = upper.getBoundingClientRect();
            const cRect = cardEl.getBoundingClientRect();
            if (cRect.top < uRect.top || cRect.bottom > uRect.bottom) {
                const targetTop = Math.max(0, upper.scrollTop + (cRect.top - uRect.top) - 6);
                upper.scrollTo({ top: targetTop, behavior: 'smooth' });
            }
        }

        function triggerMonsterCardVisual(monsterUid, animClass, badgeHtml = '') {
            if (!monsterUid) return;
            const cardEl = document.getElementById(`monster-card-${monsterUid}`);
            if (!cardEl) return;
            cardEl.classList.remove(
                'monster-lunge-anim',
                'monster-hit-anim',
                'monster-multihit-anim',
                'monster-heavy-anim',
                'monster-magic-anim',
                'monster-debuff-anim',
                'counter-hit-anim'
            );
            void cardEl.offsetWidth;
            if (animClass) {
                cardEl.classList.add(animClass);
                const isHeavyHit = (animClass === 'monster-heavy-anim' || animClass === 'monster-multihit-anim' || animClass === 'counter-hit-anim');
                if (animClass === 'monster-hit-anim' || isHeavyHit) {
                    if (typeof playImpactThudSfx === 'function') playImpactThudSfx(isHeavyHit);
                    if (isHeavyHit && typeof triggerBattleMicroShake === 'function') triggerBattleMicroShake(animClass === 'monster-heavy-anim');
                }
            }

            if (badgeHtml) {
                const oldBadge = cardEl.querySelector('.action-pop-badge');
                if (oldBadge) oldBadge.remove();
                const badge = document.createElement('div');
                badge.className = 'action-pop-badge px-2.5 py-0.5 rounded-full text-xs font-black shadow-lg border';
                badge.innerHTML = badgeHtml;
                cardEl.appendChild(badge);
                setTimeout(() => {
                    if (badge.parentNode) badge.remove();
                }, 680);
            }
        }

        function triggerPlayerBuffVisual() {
            const hpCard = document.getElementById('hud-hp-card');
            if (!hpCard) return;
            hpCard.classList.remove('player-buff-anim');
            void hpCard.offsetWidth;
            hpCard.classList.add('player-buff-anim');
        }

        function triggerHurtShake() {
            if (!state.settings.shake) return;
            const root = document.getElementById('app-root');
            root.classList.remove('shake-anim');
            void root.offsetWidth;
            root.classList.add('shake-anim');
        }
        let toastTimer = null;
        function showToast(msg) {
            const toast = document.getElementById('message-toast');
            const text = document.getElementById('message-toast-text');
            text.textContent = msg;
            toast.classList.remove('hidden');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toast.classList.add('hidden');
            }, 2600);
        }

        function switchView(viewId) {
            ['view-home', 'view-prep', 'view-run'].forEach(id => {
                const el = document.getElementById(id);
                if (id === viewId) {
                    el.classList.remove('hidden');
                    el.classList.add('flex');
                } else {
                    el.classList.add('hidden');
                    el.classList.remove('flex');
                }
            });
        }



        // =========================================================================
        // 战斗打击感改良：超过10次同伤连击合并显示（伤害×次数，字体随次数放大，特效最多10次）
        // + 格挡/反击/最后一击慢动作演出
        // =========================================================================
        function playCondensedMultiHitVfx(targetRect, vfxType, perHitDmg, hitCount, labelPrefix = '') {
            if (!targetRect || hitCount <= 0) return;
            const cappedVfx = Math.min(10, hitCount);
            const gap = (state && state.battleSpeed === 99) ? 10 : ((state && state.battleSpeed === 4) ? 24 : ((state && state.battleSpeed === 2) ? 45 : 75));
            for (let i = 0; i < cappedVfx; i++) {
                setTimeout(() => {
                    if (typeof playSingleImpactVfx === 'function') {
                        const showLbl = (hitCount <= 10) ? `${labelPrefix}-${perHitDmg}` : '';
                        playSingleImpactVfx(targetRect, vfxType || 'slash', showLbl);
                    }
                }, i * gap);
            }
            if (hitCount > 10 && typeof spawnFloatingNumber === 'function') {
                const scaleFont = Math.min(34, 18 + Math.floor(Math.log2(hitCount) * 3));
                setTimeout(() => {
                    spawnFloatingNumber(
                        targetRect.cx,
                        targetRect.cy - 14,
                        `${labelPrefix}${perHitDmg} × ${hitCount}`,
                        '#fde047',
                        '#b45309',
                        scaleFont
                    );
                }, cappedVfx * gap);
            }
        }
        function playSlowMoActionVfx(targetRect, vfxType, label, isFinishBlow = false) {
            if (!targetRect) return;
            const delay = isFinishBlow ? 220 : 150;
            setTimeout(() => {
                if (typeof playSingleImpactVfx === 'function') {
                    playSingleImpactVfx(targetRect, vfxType || (isFinishBlow ? 'heavy_slash' : 'shield'), label);
                }
                if (isFinishBlow && typeof spawnFloatingNumber === 'function') {
                    spawnFloatingNumber(targetRect.cx, targetRect.cy - 18, label || '💥 终结一击!', '#facc15', '#991b1b', 24);
                }
            }, delay);
        }

        function playFinishingBlowSlowMo(targetRect, isPlayerDeath, titleText, detailText, onDone) {
            if (typeof document === 'undefined' || !document.body) {
                if (typeof onDone === 'function') onDone();
                return;
            }
            const viewRun = document.getElementById('view-run');
            const prevTransition = viewRun && viewRun.style ? viewRun.style.transition : '';
            const prevTransform = viewRun && viewRun.style ? viewRun.style.transform : '';
            const prevFilter = viewRun && viewRun.style ? viewRun.style.filter : '';

            if (viewRun && viewRun.style) {
                viewRun.style.transition = 'transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), filter 0.85s ease';
                viewRun.style.transform = 'scale(1.045)';
                viewRun.style.filter = isPlayerDeath ? 'saturate(0.45) contrast(1.18)' : 'contrast(1.15) brightness(1.05)';
            }

            if (targetRect && typeof playSingleImpactVfx === 'function') {
                playSingleImpactVfx(targetRect, isPlayerDeath ? 'dark_claw' : 'heavy_slash', isPlayerDeath ? '💀 致命一击!' : '💥 终结一击!');
            }
            if (targetRect && typeof spawnFloatingNumber === 'function') {
                spawnFloatingNumber(
                    targetRect.cx,
                    targetRect.cy - 22,
                    isPlayerDeath ? '💀 致命一击' : '💥 终结一击',
                    isPlayerDeath ? '#fda4af' : '#fde047',
                    isPlayerDeath ? '#881337' : '#92400e',
                    26
                );
            }

            const oldOv = document.getElementById('slowmo-finish-overlay');
            if (oldOv && oldOv.remove) oldOv.remove();
            const ov = document.createElement('div');
            ov.id = 'slowmo-finish-overlay';
            ov.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.68) 100%);opacity:0;transition:opacity 0.35s ease;';
            ov.innerHTML = `
                <div style="padding:12px 22px;border-radius:16px;border:1.5px solid ${isPlayerDeath ? 'rgba(244,63,94,0.85)' : 'rgba(250,204,21,0.85)'};background:rgba(15,23,42,0.86);box-shadow:0 0 36px ${isPlayerDeath ? 'rgba(244,63,94,0.45)' : 'rgba(250,204,21,0.45)'};text-align:center;transform:scale(0.92);transition:transform 0.85s cubic-bezier(0.22,1,0.36,1);" id="slowmo-finish-card">
                    <div style="font-size:18px;font-weight:900;letter-spacing:2px;color:${isPlayerDeath ? '#fda4af' : '#fde047'};">${titleText || (isPlayerDeath ? '💀 致命一击 · 慢动作结算' : '💥 终结一击 · 慢动作结算')}</div>
                    ${detailText ? `<div style="font-size:12px;color:#e2e8f0;margin-top:4px;max-width:280px;line-height:1.45;">${detailText}</div>` : ''}
                </div>
            `;
            document.body.appendChild(ov);
            setTimeout(() => {
                if (ov.style) ov.style.opacity = '1';
                const card = document.getElementById('slowmo-finish-card');
                if (card && card.style) card.style.transform = 'scale(1.03)';
            }, 30);

            setTimeout(() => {
                if (viewRun && viewRun.style) {
                    viewRun.style.transition = prevTransition || 'transform 0.25s ease, filter 0.25s ease';
                    viewRun.style.transform = prevTransform || '';
                    viewRun.style.filter = prevFilter || '';
                }
                if (ov && ov.remove) ov.remove();
                if (typeof onDone === 'function') onDone();
            }, 1150);
        }
