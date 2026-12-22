/**
 * データ・スタリオン 〜配合モデル化と出馬表予測レース〜 (main.js)
 */
const sound = new LegoSoundEngine();
let fund = 500, wins = 0, hasOutlier = false, selectedHorse = 0, racing = false;
let racePos = [20, 20, 20, 20];
const s2Ok = { 1: false, 2: false };
const clearedStages = { 1: false, 2: false, 3: false, 4: false };
const HORSES = [
    { name: '拒否柴ダービー', sprite: 'shiba', speed: 1.0 },
    { name: 'チルペンギン号', sprite: 'penguin', speed: 0.90 },
    { name: 'たこ焼きスプリント', sprite: 'tako', speed: 0.84 },
    { name: '虚無ちくわオー', sprite: 'chikuwa', speed: 0.78 },
];

function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id)?.classList.add('active'); }
function toggleAudio() { const btn = document.getElementById('btn-audio'); if (btn) sound.toggleMute(btn, 'main'); }
function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    if (num === 1) drawScatter();
    if (num === 3) drawRace();
}

function updateHud() {
    document.getElementById('hud-fund') && (document.getElementById('hud-fund').textContent = `${fund}万`);
    document.getElementById('hud-r') && (document.getElementById('hud-r').textContent = hasOutlier ? '-0.31' : '-0.92');
    document.getElementById('hud-wins') && (document.getElementById('hud-wins').textContent = `${wins}/1`);
    document.getElementById('clear-fund') && (document.getElementById('clear-fund').textContent = `${fund}万`);
    document.getElementById('clear-wins') && (document.getElementById('clear-wins').textContent = `${wins}/1`);
    for (let i = 1; i <= 4; i++) document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
}

function toggleOutlier() {
    hasOutlier = !hasOutlier; sound.playClick();
    const btn = document.getElementById('btn-toggle-ol');
    if (btn) btn.textContent = hasOutlier ? '↩ 外れ値（転倒馬）を除外する' : '⚠️ 外れ値データ（転倒馬）を含める';
    drawScatter(); updateHud();
}

function drawScatter() {
    const cv = document.getElementById('scatter-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#022C22'; ctx.fillRect(0, 0, cv.width, cv.height);
    // 軸
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(50, 18); ctx.lineTo(50, 190); ctx.lineTo(510, 190); ctx.stroke();
    ctx.fillStyle = '#CBD5E1'; ctx.font = 'bold 10px Consolas';
    ctx.fillText('走破タイム(秒)', 58, 28); ctx.fillText('調教時間 x (h)', 420, 208);

    const pts = [[12, 72], [18, 70.4], [24, 69], [30, 67.5], [36, 65.8], [40, 65]];
    const sx = x => 50 + (x / 46) * 440;
    const sy = y => 190 - ((y - 62) / 18) * 165;

    // 回帰直線
    ctx.strokeStyle = hasOutlier ? '#FB7185' : '#FACC15'; ctx.lineWidth = 3;
    ctx.beginPath();
    if (hasOutlier) { ctx.moveTo(sx(10), sy(70.5)); ctx.lineTo(sx(42), sy(68.2)); }
    else { ctx.moveTo(sx(10), sy(72.5)); ctx.lineTo(sx(42), sy(64.5)); }
    ctx.stroke();

    pts.forEach(([x, y]) => {
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(sx(x), sy(y), 6, 0, Math.PI * 2); ctx.fill();
    });
    if (hasOutlier) {
        ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(sx(38), sy(78.5), 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FCA5A5'; ctx.fillText('外れ値(転倒)', sx(38) - 40, sy(78.5) - 10);
    }
    const strip = document.getElementById('eq-strip');
    if (strip) {
        strip.textContent = hasOutlier
            ? '回帰直線：y = -0.07x + 71.2 / 相関係数 r = -0.31（外れ値で傾きが歪んだ！）'
            : '回帰直線：y = -0.25x + 75.0 / 相関係数 r = -0.92（強い負の相関）';
    }
}

function renderS1Check() {
    const w = document.getElementById('s1-check'); if (!w) return;
    w.innerHTML = `<strong>チェック問題：</strong>回帰直線が右下がり（傾きが負）のとき、相関係数 <code>r</code> の符号は？
        <div class="opts-row">
            <button type="button" class="opt-btn" onclick="chkS1(true,this)">負（−）で必ず一致する</button>
            <button type="button" class="opt-btn" onclick="chkS1(false,this)">常に正（＋）になる</button>
        </div>`;
}
function chkS1(ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); clearedStages[1] = true; const b = document.getElementById('badge-s1'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } updateHud(); }
    else sound.playAlert();
}

function updatePred() {
    const x = Number(document.getElementById('x-slider')?.value || 20);
    const y = (-0.25 * x + 75.0).toFixed(1);
    document.getElementById('x-val') && (document.getElementById('x-val').textContent = String(x));
    document.getElementById('y-pred') && (document.getElementById('y-pred').textContent = String(y));
    const w = document.getElementById('extrap-warn');
    if (w) w.style.display = x > 40 ? 'block' : 'none';
}

function renderS2Checks() {
    const w = document.getElementById('s2-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s2Ok[1] ? 'ok' : ''}"><strong>問1：</strong><code>y = -0.25x + 75.0</code> に <code>x = 40</code> を代入すると予測タイムは？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(1,true,this)">65.0秒</button><button type="button" class="opt-btn" onclick="chkS2(1,false,this)">70.0秒</button><button type="button" class="opt-btn" onclick="chkS2(1,false,this)">85.0秒</button></div></div>
        <div class="chk-card ${s2Ok[2] ? 'ok' : ''}"><strong>問2：</strong>実測値が63秒、予測値が65秒のとき「残差＝実測−予測」は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(2,true,this)">-2.0秒</button><button type="button" class="opt-btn" onclick="chkS2(2,false,this)">+2.0秒</button></div></div>`;
}
function chkS2(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s2Ok[id] = true; if (s2Ok[1] && s2Ok[2]) { clearedStages[2] = true; const b = document.getElementById('badge-s2'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

function pickHorse(i) {
    selectedHorse = i; sound.playClick();
    document.getElementById('race-msg') && (document.getElementById('race-msg').textContent = `本命：${HORSES[i].name} を選択中！発走しようワン！`);
}

function drawRace() {
    const cv = document.getElementById('race-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#065F46'; ctx.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 4; i++) {
        const y = i * 40;
        ctx.fillStyle = i % 2 === 0 ? '#047857' : '#059669';
        ctx.fillRect(0, y, cv.width, 38);
        if (window.LegoPixelWorld) {
            window.LegoPixelWorld.drawSprite(ctx, HORSES[i].sprite, racePos[i], y + 3, 1.8, 0, { mood: 'doya' });
        }
        ctx.fillStyle = '#FEF08A'; ctx.font = 'bold 9px Consolas';
        ctx.fillText(HORSES[i].name, 8, y + 12);
    }
    // ゴール線
    ctx.fillStyle = '#FFF';
    for (let gy = 0; gy < cv.height; gy += 16) ctx.fillRect(508, gy, 8, 8);
    ctx.fillStyle = '#0F172A';
    for (let gy = 8; gy < cv.height; gy += 16) ctx.fillRect(508, gy, 8, 8);
}

function startRace() {
    if (racing) return;
    racing = true; racePos = [20, 20, 20, 20];
    sound.playLightOn();
    const timer = setInterval(() => {
        let winner = -1;
        for (let i = 0; i < 4; i++) {
            racePos[i] += 8 + Math.random() * 10 * HORSES[i].speed;
            if (racePos[i] >= 478 && winner < 0) winner = i;
        }
        drawRace();
        if (winner >= 0) {
            clearInterval(timer); racing = false;
            if (winner === selectedHorse) { fund += 300; wins = Math.max(1, wins); sound.playFanfare(); }
            else sound.playSuccess();
            document.getElementById('race-msg') && (document.getElementById('race-msg').textContent = `🏆 1着：${HORSES[winner].name}！${winner === selectedHorse ? '予想的中！+300万！' : '惜しい！データ予測と偶然差を体感！'}`);
            clearedStages[3] = true;
            const b3 = document.getElementById('badge-s3');
            if (b3) { b3.textContent = '出走済 ✓'; b3.classList.add('ok'); }
            updateHud();
        }
    }, 60);
}

function renderS3Check() {
    const w = document.getElementById('s3-check'); if (!w) return;
    w.innerHTML = `<strong>相関と因果チェック：</strong>「アイスの売上」と「水難事故件数」に強い正の相関があるとき、正しい解釈は？
        <div class="opts-row">
            <button type="button" class="opt-btn" onclick="chkS3(true,this)">気温など第三の要因の影響を疑う</button>
            <button type="button" class="opt-btn" onclick="chkS3(false,this)">アイスを禁止すれば事故はゼロ</button>
        </div>`;
}
function chkS3(ok, btn) { btn.classList.add(ok ? 'correct' : 'wrong'); if (ok) sound.playSuccess(); else sound.playAlert(); }

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：回帰直線・相関係数・外挿', soundEngine: sound,
    tabs: [
        { label: '1. 最小二乗法', html: '<p>各点から直線までの縦距離（<strong>残差</strong>＝実測値−予測値）の<strong>二乗の総和を最小</strong>にする直線が回帰直線！</p>' },
        { label: '2. 相関係数', html: '<p>標準偏差は常に正なので、<strong>相関係数 r の符号</strong>と<strong>回帰直線の傾きの符号</strong>は必ず一致します！</p>' },
        { label: '3. 3大トラップ', html: '<p>① <strong>外れ値</strong>で傾きが大きく歪む<br>② <strong>外挿</strong>（データ範囲外予測）は危険<br>③ <strong>相関≠因果</strong>（第三の要因を疑え！）</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 最小二乗法の定義（2025第2回共テ模試型）',
        text: '図のように散布図に引く「回帰直線」を最小二乗法で求める正しい基準はどれか。',
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><line x1="40" y1="44" x2="340" y2="14" stroke="#FACC15" stroke-width="2"/><circle cx="100" cy="24" r="4" fill="#38BDF8"/><line x1="100" y1="24" x2="100" y2="38" stroke="#FB7185" stroke-width="2" stroke-dasharray="3 2"/><circle cx="240" cy="36" r="4" fill="#38BDF8"/><line x1="240" y1="36" x2="240" y2="24" stroke="#FB7185" stroke-width="2" stroke-dasharray="3 2"/><text x="190" y="52" fill="#FDA4AF" font-size="9" text-anchor="middle">各点の縦の差（残差 d）</text></svg>',
        opts: ['全点の縦の残差を最大化する', '各点の残差の二乗和を最小に', '最大値と最小値のみを結ぶ線', '点が一列に並ぶよう点を削除'],
        ans: 1, exp: '最小二乗法は、各点と直線の縦の差（残差）の二乗の総和が最小になる直線を求める方法です。',
        elimReasons: {
            '全点の縦の残差を最大化する': '誤差は小さくする必要があり最大化しません。',
            '最大値と最小値のみを結ぶ線': '全データの傾向ではなく2点だけになってしまいます。',
            '点が一列に並ぶよう点を削除': '根拠なくデータを削除してはいけません。'
        }
    },
    {
        title: 'Q2. 相関係数と回帰直線の傾き（2025第2回共テ模試型）',
        text: '図のように右下がりの回帰直線が得られたとき、相関係数 <code>r</code> について正しいものはどれか。',
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><line x1="40" y1="12" x2="340" y2="44" stroke="#38BDF8" stroke-width="2.5"/><text x="190" y="20" fill="#FEF08A" font-size="10" text-anchor="middle">回帰直線 y = ax + b (傾き a &lt; 0)</text></svg>',
        opts: ['必ず正の値（r &gt; 0）になる', '傾きと同じ負（r &lt; 0）です', '必ずゼロ（r = 0）と等しい', '因果関係が100%確定できる'],
        ans: 1, exp: '標準偏差は常に正のため、相関係数 r の符号と回帰直線の傾き a の符号は必ず一致します。',
        elimReasons: {
            '必ず正の値（r > 0）になる': '右下がり（負の傾き）では相関係数も負です。',
            '必ずゼロ（r = 0）と等しい': '傾きがゼロでない限りrはゼロになりません。',
            '因果関係が100%確定できる': '相関係数だけでは因果関係は断定できません。'
        }
    },
    {
        title: 'Q3. 回帰式への代入予測（2025プレ模試型）',
        text: '図の回帰式 <code>y = 2x + 150</code> において、予想気温 <code>x = 30</code> のときの予測値 <code>y</code> はいくつか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#FEF08A" font-size="12" font-family="Consolas" text-anchor="middle">y = 2 × 30 + 150 = [ ? ]</text></svg>',
        opts: ['180', '200', '210', '240'],
        ans: 2, exp: '2 × 30 + 150 = 60 + 150 = 210 です。右下の電卓でも即検算できます。',
        elimReasons: {
            '180': '2×30 を 30 として足し間違えた値です。',
            '200': '60 + 150 の計算結果と一致しません。',
            '240': '係数 2 を 3 として掛けてしまった値です。'
        }
    },
    {
        title: 'Q4. 外れ値の影響（2025プレ模試型）',
        text: '図のように1点だけ極端に離れた外れ値が混入した場合の注意点として正しいものはどれか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><circle cx="80" cy="36" r="4" fill="#38BDF8"/><circle cx="110" cy="32" r="4" fill="#38BDF8"/><circle cx="140" cy="28" r="4" fill="#38BDF8"/><circle cx="320" cy="14" r="7" fill="#EF4444"/><text x="320" y="32" fill="#FCA5A5" font-size="9" text-anchor="middle">外れ値</text></svg>',
        opts: ['回帰直線の傾きが逆転しうる', '相関係数は絶対に変化しない', '平均値は外れ値の影響ゼロ！', '全データは必ず直線上に乗る'],
        ans: 0, exp: '外れ値を放置すると回帰直線の傾きの大きさや正負が歪むため、適切な根拠で外れ値を確認します。',
        elimReasons: {
            '相関係数は絶対に変化しない': '相関係数は外れ値の影響を強く受けて変動します。',
            '平均値は外れ値の影響ゼロ！': '影響を受けにくいのは中央値であり平均値は歪みます。',
            '全データは必ず直線上に乗る': '実測データはばらつくため全点が直線上に乗ることは稀です。'
        }
    },
    {
        title: 'Q5. 外挿の限界（2025プレ模試型）',
        text: '図の作成範囲（<code>10〜40</code>）から大きく離れた <code>x = 120</code> を回帰式で予測する際の問題点はどれか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><rect x="30" y="14" width="140" height="24" fill="#065F46" stroke="#34D399"/><text x="100" y="30" fill="#A7F3D0" font-size="9" text-anchor="middle">作成範囲 10〜40</text><text x="275" y="30" fill="#FCA5A5" font-size="10" text-anchor="middle">x = 120 (範囲外・外挿)</text></svg>',
        opts: ['必ず実測値と完全に一致する', '予想外の値で精度が落ちやすい', '残差の二乗和が必ずゼロになる', '中央値も自動的に計算不可になる'],
        ans: 1, exp: 'データの作成範囲を大きく離れた領域での予測（外挿）は、同じ直線傾向が続かず大きく外れる危険があります。',
        elimReasons: {
            '必ず実測値と完全に一致する': '範囲外では前提条件が崩れやすいため一致は保証されません。',
            '残差の二乗和が必ずゼロになる': '外挿しても残差がゼロになることはありません。',
            '中央値も自動的に計算不可になる': '中央値の計算可否と外挿の精度問題は別です。'
        }
    },
    {
        title: 'Q6. 相関関係と因果関係（2026年6月進研模試型）',
        text: '図のように「AとBの相関係数が -0.52」と分かっただけで断定できないものはどれか。',
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><rect x="24" y="12" width="100" height="30" rx="5" fill="#1E293B" stroke="#38BDF8"/><text x="74" y="31" fill="#93C5FD" font-size="10" text-anchor="middle">変数 A</text><text x="190" y="31" fill="#FACC15" font-size="11" text-anchor="middle">r = -0.52 (?)</text><rect x="256" y="12" width="100" height="30" rx="5" fill="#1E293B" stroke="#38BDF8"/><text x="306" y="31" fill="#93C5FD" font-size="10" text-anchor="middle">変数 B</text></svg>',
        opts: ['負の相関関係が存在すること', 'Aを減らせばBが上がる因果性', '散布図が右下がりの傾向な事', 'AとBの間に関係がある可能性'],
        ans: 1, exp: '相関関係から「一方が原因で他方が結果」という因果関係は断定できません（第三の要因や逆因果を検証する必要があります）。',
        elimReasons: {
            '負の相関関係が存在すること': 'r = -0.52 から負の相関があること自体は読み取れます。',
            '散布図が右下がりの傾向な事': '負の相関であれば右下がり傾向になります。',
            'AとBの間に関係がある可能性': '相関がある以上、関連性の可能性は言えます。'
        }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() {
    quizData = quizDataRaw.map(q => {
        const ord = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        return { ...q, opts: ord.map(i => q.opts[i]), ans: ord.indexOf(q.ans) };
    });
}
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="q-head"><span>${q.title}</span><span>未解答</span></div>
        <div class="q-text">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <button type="button" class="guide-cut-btn" onclick="applyGuideCut(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
        <div class="guide-cut-box" id="qguide-${qi}"></div>
        <div class="quiz-opts">${q.opts.map((o, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${o}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function applyGuideCut(qi) {
    const q = quizData[qi]; if (!q) return;
    const cuts = [];
    q.opts.forEach((o, oi) => { if (oi !== q.ans && cuts.length < 2) cuts.push({ o, oi }); });
    cuts.forEach(c => document.getElementById(`qrow-${qi}-${c.oi}`)?.classList.add('elim'));
    const box = document.getElementById(`qguide-${qi}`);
    if (box) { box.innerHTML = cuts.map(c => `<div>✂️ 「${c.o}」→ ${(q.elimReasons && q.elimReasons[c.o]) || '条件と不一致のため除外！'}</div>`).join(''); box.classList.add('show'); }
    sound.playClick();
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    if (oi === q.ans) sound.playSuccess(); else sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解ワン！</strong>' : '❌ <strong>不正解ワン！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    document.getElementById('clear-fund') && (document.getElementById('clear-fund').textContent = `${fund}万`);
    document.getElementById('clear-wins') && (document.getElementById('clear-wins').textContent = `${wins}/1`);
    LegoUI.mountPasscodeBox('passcode-slot', '最小二乗法の回帰直線は外れ値と外挿と相関非因果に注意だワン', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: '配合モデル完全制覇', earned: qCnt === 6 }]
    });
}

drawScatter();
renderS1Check();
updatePred();
renderS2Checks();
drawRace();
renderS3Check();
prepareQuiz();
renderQuiz();
updateHud();
