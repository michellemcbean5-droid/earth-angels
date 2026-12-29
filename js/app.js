/* ============================================================
   EARTH ANGELS — App UI controller
   ============================================================ */

const App = (() => {
  const LS_KEY = 'earth-angels-state-v1';

  // ---------- State ----------
  const defaultState = {
    signedIn: false,
    name: '',
    pin: '',
    lessonsDone: [],
    lastCheckIn: null,
    checkInDays: [],
    streak: 0,
    contactName: '',
    contactPhone: '',
    textScale: 23,
    rate: 0.9,
    lang: 'en-US',
    currentLesson: 1,
    plan: 'free',
    michellePhone: '',
    caseNotes: [],
    memory: [],
    firstMet: null,
    aiKey: '',
    aiProvider: 'mistral',
    aiKeys: {},
    aiModel: 'mistral-small-latest',
    aiOn: false,
    schoolDone: [],
    mood: null,
    lastMood: null,
  };
  let state = load();
  let listeningBtn = null;
  let recognition = null;
  let micActive = false;
  let photoTaken = false;
  let lastScam = null;

  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? Object.assign({}, defaultState, JSON.parse(raw)) : Object.assign({}, defaultState);
    } catch (e) {
      return Object.assign({}, defaultState);
    }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  // ---------- Helpers ----------
  // Proof Paper notes and names are typed by people — never let
  // them become HTML when we show them back.
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ---------- Speech ----------
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text);
    u.rate = state.rate;
    u.lang = state.lang;
    u.pitch = 1;
    // Use a voice that speaks her chosen language, when the phone has one
    try {
      const voices = speechSynthesis.getVoices() || [];
      const v = voices.find((x) => x.lang === state.lang) || voices.find((x) => (x.lang || '').indexOf(state.lang.slice(0, 2)) === 0);
      if (v) u.voice = v;
    } catch (e) {}
    speechSynthesis.speak(u);
  }
  function stopSpeech() {
    try { speechSynthesis.cancel(); } catch (e) {}
  }

  function listenToScreen(btn) {
    const view = document.querySelector('.view.active');
    const lines = [];
    view.querySelectorAll('h1, .subtitle, .btn, h3, p, .chip, .muted').forEach((el) => {
      const t = (el.innerText || '').trim();
      if (t && !el.closest('.chat-log')) lines.push(t);
    });
    speak(lines.join('. '));
  }

  // ---------- Navigation ----------
  function go(view) {
    stopSpeech();
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const el = document.getElementById('view-' + view);
    if (el) el.classList.add('active');
    window.scrollTo(0, 0);
    // Screen readers start at the top of the new page, not mid-air
    if (el) {
      const h = el.querySelector('h1');
      if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
    }
    if (view === 'home') renderHome();
    if (view === 'lessons') renderLessons();
    if (view === 'help') renderHelp();
    if (view === 'settings') renderSettings();
    if (view === 'ask') renderChat();
    if (view === 'michelle') renderMichelle();
    if (view === 'video') renderVideo();
    if (view === 'abuse') renderAbuse();
    if (view === 'case') renderCase();
    if (view === 'plans') renderPlans();
    if (view === 'school') renderSchool();
    if (view === 'todo') renderTodo();
    if (view === 'pay') renderPay();
    if (view === 'friends') renderFriends();
    // Golden Angel features
    if (!canUse(state, view === 'michelle' ? 'michelle' : view === 'video' ? 'video' : view === 'case' ? 'case' : view)) {
      // free plan: send them to the plans page with love
      const el2 = document.getElementById('view-' + view);
      if (el2) el2.classList.remove('active');
      document.getElementById('view-plans').classList.add('active');
      renderPlans();
      speak('This is part of the Golden Angel plan. The good part is, my free plan still guards you well.');
      return;
    }
  }

  // ---------- Sign-in ----------
  function signIn() {
    const name = document.getElementById('in-name').value;
    const pin = ['pin-1', 'pin-2', 'pin-3', 'pin-4'].map((id) => document.getElementById(id).value).join('');
    const res = validateSignIn(name, pin);
    const err = document.getElementById('signin-error');
    if (!res.valid) {
      err.textContent = res.errors[0];
      speak(res.errors[0]);
      return;
    }
    state.signedIn = true;
    state.name = name.trim();
    state.pin = pin;
    save();
    // Do not leave her secret numbers sitting on the screen
    ['pin-1', 'pin-2', 'pin-3', 'pin-4'].forEach((id) => { document.getElementById(id).value = ''; });
    err.textContent = '';
    speak(`Welcome, ${state.name}. You are golden. Let us go in.`);
    go('home');
  }

  function renderCheckIn() {
    const area = document.getElementById('checkin-area');
    if (checkInToday(state, todayStr())) {
      area.innerHTML = `<div class="checkin-done">🌟 You said you are okay today. ${streakCount(state, todayStr())} golden day${streakCount(state, todayStr()) === 1 ? '' : 's'} in a row. Heaven is glad.</div>`;
    } else {
      area.innerHTML = `<button class="btn gold" onclick="App.checkIn()">💛 I am okay today</button>`;
    }
  }

  function checkIn() {
    const t = todayStr();
    if (!checkInToday(state, t)) {
      state.lastCheckIn = t;
      state.checkInDays = (state.checkInDays || []).concat([t]);
      state.streak = streakCount(state, t);
      save();
      confetti(35);
      speak('Thank you, beloved. Your people can see you are okay today.');
      renderHome();
    }
  }

  // ---------- Ask (voice chat) ----------
  function renderChat() {
    const log = document.getElementById('chat-log');
    if (!log.dataset.init) {
      log.dataset.init = '1';
      addBubble('angel', `Hello, ${(state.name || 'beloved').split(' ')[0]}. I am your angel. Press the big gold button and just talk. Or type. You can ask me anything. I know about liars, money, rights, and prayers.`);
    }
  }

  function addBubble(kind, text) {
    const log = document.getElementById('chat-log');
    const b = document.createElement('div');
    b.className = 'bubble ' + kind;
    b.textContent = text;
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
  }

  function addThinking(log, words) {
    const b = document.createElement('div');
    b.className = 'bubble angel thinking';
    b.setAttribute('aria-live', 'polite');
    b.textContent = words || '💭 One moment, beloved…';
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function sendChat() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    if (LogicGuard(text)) { input.value = ''; return; }
    addBubble('me', text);
    input.value = '';
    const log = document.getElementById('chat-log');
    const wait = addThinking(log);
    const reply = companionReply(text, state);
    setTimeout(() => { wait.remove(); addBubble('angel', reply); speak(reply); }, 350);
  }

  function LogicGuard(text) {
    if (containsSensitive(text)) {
      const msg = 'Sweet one, do not type your card numbers here. Not even to me. I keep you safe by never holding your secrets. Tell me what happened, but not the numbers.';
      addBubble('angel', msg);
      speak(msg);
      return true;
    }
    return false;
  }

  function toggleMic(btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const msg = 'Voice does not work on this phone yet. Type to me instead. I will always talk back to you.';
      addBubble('angel', msg);
      speak(msg);
      return;
    }
    if (micActive && recognition) { recognition.stop(); return; }
    recognition = new SR();
    recognition.lang = state.lang;
    recognition.interimResults = false;
    recognition.onstart = () => {
      micActive = true;
      btn.classList.add('listening');
      btn.textContent = '👂 Listening. Talk now.';
      speakSilent();
    };
    recognition.onresult = (e) => {
      const said = e.results[0][0].transcript;
      document.getElementById('chat-input').value = said;
      sendChat();
    };
    recognition.onend = () => {
      micActive = false;
      btn.classList.remove('listening');
      btn.textContent = '🎙️ Press to talk';
    };
    recognition.onerror = (e) => {
      micActive = false;
      btn.classList.remove('listening');
      btn.textContent = '🎙️ Press to talk';
      if (e.error === 'not-allowed') {
        const msg = 'Your microphone is asleep, beloved. Turn on the microphone in your phone settings, then try again.';
        addBubble('angel', msg); speak(msg);
      }
    };
    recognition.start();
  }
  function speakSilent() {}

  // ---------- Scam ----------
  let scamPhotoUrl = null;
  function scamPhoto(input) {
    photoTaken = !!(input.files && input.files[0]);
    const img = document.getElementById('scam-img');
    if (scamPhotoUrl) { try { URL.revokeObjectURL(scamPhotoUrl); } catch (e) {} scamPhotoUrl = null; }
    if (photoTaken) {
      scamPhotoUrl = URL.createObjectURL(input.files[0]);
      img.src = scamPhotoUrl;
      img.style.display = 'block';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
    }
  }

  function checkScam() {
    const text = document.getElementById('scam-text').value;
    if (!text.trim() && !photoTaken) {
      const res = document.getElementById('scam-result');
      res.innerHTML = '<p class="center" style="line-height:1.6">☀️ Show me a photo, or tell me what they said, beloved. Then I can check it for you.</p>';
      speak('Show me a photo, or tell me what they said, beloved. Then I can check it for you.');
      return;
    }
    const v = scamVerdict(text, photoTaken);
    lastScam = v;
    const res = document.getElementById('scam-result');
    // hidden crime check: is someone doing crimes under this elder's name?
    const trap = hiddenTrapVerdict(text);
    const trapHtml = trap.reasons.length ? (
      `<div class="card" style="border:2px solid #e79a89; background:#fff3ef">
        <h3>🚨 Careful: crimes under YOUR name</h3>
        ${trap.reasons.map((r) => `<p style="margin:0.3rem 0; line-height:1.5">• ${r}</p>`).join('')}
        <p style="margin:0.6rem 0 0.3rem"><strong>The five golden nevers:</strong></p>
        ${GOLDEN_NEVERS.map((n) => `<p style="margin:0.25rem 0; line-height:1.5">🚫 ${n}</p>`).join('')}
      </div>`) : '';
    const labels = {
      'scam': ['🚨 Yes. This is a lie.', 'verdict-scam'],
      'likely-scam': ['⚠️ Most likely a lie', 'verdict-likely'],
      'caution': ['💛 Be careful', 'verdict-caution'],
      'probably-safe': ['🕊️ I do not see a lie here', 'verdict-safe'],
      'need-more': ['☀️ Tell me more', 'verdict-caution'],
    };
    const [label, cls] = labels[v.verdict];
    let html = `<span class="verdict-badge ${cls}">${label}</span>`;
    if (v.reasons.length) html += `<p style="margin:0.4rem 0"><strong>Why:</strong></p>` + v.reasons.map((r) => `<p style="margin:0.3rem 0">• ${r}</p>`).join('');
    html += `<div class="card" style="background:#fffdf6"><h3>What to do now</h3><p style="margin:0.4rem 0;line-height:1.6">${v.nextStep}</p></div>`;
    html += trapHtml;
    res.innerHTML = html;
    const spoken = `${label}. ${v.reasons.length ? 'Why: ' + v.reasons.join('. ') + '. ' : ''}What to do now: ${v.nextStep}${trap.trapped ? ' And one more thing, beloved: they may be doing crimes under your name. Stop. Tell your helper today. You are not in trouble, but you must stop now.' : ''}`;
    speak(spoken);
  }

  // ---------- Lessons ----------
  function renderLessons() {
    const p = courseProgress(state);
    document.getElementById('lessons-stage').textContent = `Your path: Star, then Civil Rights Activist, then Leader, then Philanthropist. Right now you are a ${p.stage}.`;
    document.getElementById('lessons-progress').style.width = p.percent + '%';
    document.getElementById('lessons-count').textContent = `You finished ${p.completedDays} of 30 days (${p.percent}%)`;
    const grid = document.getElementById('lesson-grid');
    grid.innerHTML = '';
    const next = (state.lessonsDone || []).length + 1;
    for (let d = 1; d <= 30; d++) {
      const btn = document.createElement('button');
      const done = (state.lessonsDone || []).includes(d);
      btn.className = 'day-chip' + (done ? ' done' : '') + (d === next ? ' today' : '');
      btn.textContent = done ? '★' : d;
      btn.setAttribute('aria-label', 'Day ' + d + (done ? ', complete' : ''));
      btn.onclick = () => openLesson(d);
      grid.appendChild(btn);
    }
  }

  function openLesson(day) {
    if (state.plan !== 'gold' && day > 7) {
      go('plans');
      speak('Days one to seven are my free gift to you. The full thirty lessons live in the Golden Angel plan.');
      return;
    }
    state.currentLesson = day;
    save();
    const l = lessonFor(day, state.name);
    document.getElementById('lesson-title').textContent = `Day ${l.day} — ${l.title}`;
    document.getElementById('lesson-sub').textContent = `Your path to ${l.stage}.`;
    document.getElementById('lesson-stage').textContent = 'Path: ' + l.stage;
    document.getElementById('lesson-devotion').textContent = l.devotional;
    document.getElementById('lesson-activity').textContent = l.activity;
    const done = (state.lessonsDone || []).includes(day);
    document.getElementById('btn-done-lesson').textContent = done ? '🌟 This day is already gold' : '✅ I did it';
    go('lesson');
  }

  function speakLesson() {
    const l = lessonFor(state.currentLesson, state.name);
    speak(`Day ${l.day}. ${l.title}. A prayer for you today: ${l.devotional} One small thing to do: ${l.activity}`);
  }

  function completeLesson() {
    const d = state.currentLesson;
    if (!(state.lessonsDone || []).includes(d)) {
      state.lessonsDone = (state.lessonsDone || []).concat([d]).sort((a, b) => a - b);
      save();
    }
    const p = courseProgress(state);
    speak(`Good job. Day ${d} is gold now, ${(state.name || 'beloved').split(' ')[0]}. You finished ${p.completedDays} of 30. ${p.percent >= 100 ? 'You finished the whole course. You are a Philanthropist now. Still you rise.' : 'Keep going. You are a star.'}`);
    confetti(45);
    go('lessons');
  }

  // ---------- Help ----------
  function helpScriptText() {
    const t = (state.contactName || 'my family');
    return `My name is ${state.name}. I am a senior. I need help right now. My address is on my emergency card. Please send help. Please call ${t} at ${state.contactPhone || 'the number on my emergency card'}.`;
  }
  function renderHelp() {
    document.getElementById('help-script').textContent = helpScriptText();
    const has = state.contactPhone;
    document.getElementById('help-contact-btn').href = has ? 'tel:' + state.contactPhone : '#';
    document.getElementById('help-sms-btn').href = has
      ? 'sms:' + state.contactPhone + '?&body=' + encodeURIComponent(`This is ${state.name}'s Earth Angels app. I need help right now. Please call me.`)
      : '#';
    document.getElementById('help-contact-note').textContent = has
      ? `Your helper is ${state.contactName || 'saved'} at ${state.contactPhone}.`
      : 'No helper saved yet. Go to Settings to add one. Then this button calls them right away.';
    const mph = document.getElementById('help-michelle-btn');
    mph.href = state.michellePhone ? 'tel:' + state.michellePhone : '#';
    mph.textContent = state.michellePhone ? '👑 Call Michelle' : '👑 Call Michelle (add her number in Settings first)';
  }

  // ---------- Plan ----------
  function renderPlan() {
    renderPlans();
  }

  // ---------- Settings ----------
  function renderSettings() {
    document.getElementById('set-contact-name').value = state.contactName || '';
    document.getElementById('set-contact-phone').value = state.contactPhone || '';
    document.getElementById('set-michelle-phone').value = state.michellePhone || '';
    const provSel = document.getElementById('set-ai-provider');
    if (provSel) provSel.value = (typeof resolveAIConfig === 'function' ? resolveAIConfig(state).provider.id : (state.aiProvider || 'mistral'));
    renderAIModels();
    updateAIKeyHint();
    updateAIToggle();
    document.getElementById('set-lang').value = state.lang;
    updateNotes();
  }

  // Fill the "Which brain" list with the chosen provider's brains
  function renderAIModels() {
    const sel = document.getElementById('set-ai-model');
    if (!sel) return;
    const provSel = document.getElementById('set-ai-provider');
    const p = (typeof providerById === 'function' && provSel) ? providerById(provSel.value) : null;
    if (!p) { sel.value = state.aiModel || 'mistral-small-latest'; return; }
    sel.innerHTML = '';
    p.models.forEach((m) => {
      const o = document.createElement('option');
      o.value = m.id;
      o.textContent = m.label;
      sel.appendChild(o);
    });
    sel.value = p.models.some((m) => m.id === state.aiModel) ? state.aiModel : p.models[0].id;
  }

  function updateAIKeyHint() {
    const keyEl = document.getElementById('set-ai-key');
    const provSel = document.getElementById('set-ai-provider');
    if (!keyEl || !provSel || typeof providerById !== 'function') return;
    const p = providerById(provSel.value);
    if (!p) return;
    const saved = ((state.aiKeys || {})[p.id] || (p.id === 'mistral' ? state.aiKey : '') || '').trim();
    keyEl.placeholder = saved ? 'A key for ' + p.name + ' is saved ✓ — paste a new one only to change it' : 'Paste the ' + p.name + ' key here (' + p.keyHint + ')';
  }

  function onProviderChange() {
    renderAIModels();
    updateAIKeyHint();
    const keyEl = document.getElementById('set-ai-key');
    if (keyEl) keyEl.value = '';
  }
  function updateNotes() {
    document.getElementById('text-size-note').textContent = 'Text size: ' + state.textScale + 'px base';
    document.getElementById('rate-note').textContent = 'Speaking speed: ' + state.rate.toFixed(1);
    document.documentElement.style.setProperty('--text-scale', state.textScale + 'px');
  }
  function setTextSize(dir) {
    state.textScale = Math.max(18, Math.min(34, state.textScale + dir));
    save(); updateNotes();
    speak('Text is now ' + (dir > 0 ? 'bigger' : 'smaller') + '.');
  }
  function setRate(dir) {
    state.rate = Math.max(0.5, Math.min(1.4, +(state.rate + dir).toFixed(1)));
    save(); updateNotes();
    speak('This is my new speaking speed.');
  }
  function setLang(lang) { state.lang = lang; save(); speak('Language saved.'); }
  function saveSettings() {
    state.contactName = document.getElementById('set-contact-name').value.trim();
    state.contactPhone = document.getElementById('set-contact-phone').value.trim();
    state.michellePhone = document.getElementById('set-michelle-phone').value.trim();
    const provSel = document.getElementById('set-ai-provider');
    if (provSel) state.aiProvider = provSel.value;
    const keyEl = document.getElementById('set-ai-key');
    if (keyEl && keyEl.value.trim()) {
      const key = keyEl.value.trim();
      state.aiKeys = Object.assign({}, state.aiKeys || {}, { [state.aiProvider || 'mistral']: key });
      if ((state.aiProvider || 'mistral') === 'mistral') state.aiKey = key;
      state.aiModel = document.getElementById('set-ai-model').value;
      keyEl.value = '';
    } else {
      state.aiModel = document.getElementById('set-ai-model').value;
    }
    save();
    speak('Saved. Your helper is with you now.');
    go('home');
  }

  // ---------- Ask Archangel Michelle (24/7, AI) ----------
  function renderMichelle() {
    const mem = document.getElementById('michelle-memory');
    const memory = state.memory || [];
    const days = daysKnownYou(state);
    mem.innerHTML = memory.length
      ? `<span class="chip">🧠 I remember ${memory.length} thing${memory.length === 1 ? '' : 's'} about you</span><span class="chip">💛 ${days} day${days === 1 ? '' : 's'} by your side</span>`
      : '';
    const log = document.getElementById('michelle-log');
    if (!log.dataset.init) {
      log.dataset.init = '1';
      addMBubble('angel', `Hello, my ${(state.name || 'beloved').split(' ')[0]}, this is Archangel Michelle. I am here day and night, just for you. I remember what you tell me, and I get to know you better every day. Ask me anything. Nothing you say shocks me.`);
    }
  }

  // The AI brain: if a key is set, Michelle answers with real AI and her memory.
  // If it fails or no key, she falls back to her built-in golden wisdom.
  async function aiMichelleReply(text) {
    if (!state.aiOn) return null;
    return aiReplyFor(buildArchangelPrompt(state), text);
  }

  function addMBubble(kind, text) {
    const log = document.getElementById('michelle-log');
    const b = document.createElement('div');
    b.className = 'bubble ' + kind;
    b.textContent = text;
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
  }

  async function sendMichelle() {
    const input = document.getElementById('michelle-input');
    const text = input.value.trim();
    if (!text) return;
    if (LogicGuardM(text)) { input.value = ''; return; }
    addMBubble('me', text);
    input.value = '';
    // life guard: if they are in despair, put a human on the line first
    if (isCrisis(text)) {
      const n = (state.name || 'friend').split(' ')[0];
      const r = crisisReply(n);
      addMBubble('angel', r);
      const log = document.getElementById('michelle-log');
      if (!log.querySelector('.crisis-call')) {
        const a = document.createElement('a');
        a.className = 'btn rose crisis-call';
        a.href = 'tel:988';
        a.textContent = '💛 Call 988 now — a kind human, day and night';
        log.appendChild(a);
      }
      speak(r);
      return;
    }
    // learn and remember
    state.memory = rememberFact(state, text);
    if (!state.firstMet) state.firstMet = new Date().toISOString();
    save();
    renderMichelle();
    const wait = addThinking(document.getElementById('michelle-log'), '💭 Michelle is thinking, beloved…');
    const aiReply = await aiMichelleReply(text);
    const reply = aiReply || michelleReply(text, state);
    setTimeout(() => { wait.remove(); addMBubble('angel', reply); speak(reply); }, 250);
  }

  function LogicGuardM(text) {
    if (containsSensitive(text)) {
      const msg = 'Not your card numbers, sweet one, not even to me. I keep you safe by never holding your secrets. Tell me what happened without the numbers.';
      addMBubble('angel', msg); speak(msg);
      return true;
    }
    return false;
  }

  function toggleMMic(btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const msg = 'Voice does not work on this phone yet. Type to me instead. I will always talk back to you.';
      addMBubble('angel', msg); speak(msg);
      return;
    }
    if (micActive && recognition) { recognition.stop(); return; }
    recognition = new SR();
    recognition.lang = state.lang;
    recognition.interimResults = false;
    recognition.onstart = () => {
      micActive = true;
      btn.classList.add('listening');
      btn.textContent = '👂 Listening. Talk now.';
    };
    recognition.onresult = (e) => {
      document.getElementById('michelle-input').value = e.results[0][0].transcript;
      sendMichelle();
    };
    recognition.onend = () => {
      micActive = false;
      btn.classList.remove('listening');
      btn.textContent = '🎙️ Press to talk';
    };
    recognition.onerror = (e) => {
      micActive = false;
      btn.classList.remove('listening');
      btn.textContent = '🎙️ Press to talk';
    };
    recognition.start();
  }

  // ---------- Video Call Michelle ----------
  function videoRoomUrl() {
    return 'https://meet.jit.si/EarthAngels-Michelle-' + ((state.name || 'guest').replace(/\W+/g, ''));
  }
  function renderVideo() {
    const phone = state.michellePhone;
    document.getElementById('video-phone').href = phone ? 'tel:' + phone : '#';
    document.getElementById('video-phone').style.display = phone ? 'block' : 'none';
    document.getElementById('video-note').textContent = phone
      ? 'You can also call Michelle the old way:'
      : 'Tip: your helper can add Michelle\'s phone number in Settings.';
  }
  function startVideo() {
    const url = videoRoomUrl();
    const frame = document.getElementById('jitsi-frame');
    frame.src = url + '#config.startWithVideoMuted=false&config.prejoinPageEnabled=false';
    document.getElementById('video-room').style.display = 'block';
    const open = document.getElementById('video-open');
    open.href = url;
    open.style.display = 'block';
    document.getElementById('video-start').style.display = 'none';
    speak('Starting the video room. Michelle will see you soon. If the screen stays empty, press: Open the video room full screen.');
  }

  // ---------- Stop the Hurt ----------
  function renderAbuse() {
    document.getElementById('abuse-body').innerHTML = ABUSE_TYPES.map((a) =>
      `<div class="card">
        <h3>${a.emoji} ${a.title}</h3>
        <p style="margin:0.4rem 0; line-height:1.6"><strong>What it is:</strong> ${a.plain}</p>
        <p style="margin:0.4rem 0; line-height:1.6"><strong>How it looks:</strong> ${a.signs}</p>
        <p style="margin:0.4rem 0; line-height:1.6"><strong>What to do now:</strong> ${a.doNow}</p>
      </div>`).join('') +
      `<a class="btn rose" href="tel:911" style="text-decoration:none">📞 Call 911</a>
       <a class="btn gold" href="tel:18006771116" style="text-decoration:none">💛 Call Adult Protective Services</a>
       <a class="btn" href="tel:18333728311" style="text-decoration:none">🛡️ Call the Elder Fraud Hotline</a>
       <a class="btn sky" href="tel:18007997233" style="text-decoration:none">🕊️ Call the Domestic Violence Hotline</a>`;
  }

  // ---------- My Proof Paper ----------
  function saveCaseNote() {
    const what = document.getElementById('case-what').value;
    const who = document.getElementById('case-who').value;
    const res = addCaseNote(state, { what, who });
    if (!res) {
      speak('Tell me what happened first, then press save.');
      return;
    }
    state.caseNotes = res.caseNotes;
    save();
    document.getElementById('case-what').value = '';
    document.getElementById('case-who').value = '';
    renderCase();
    speak('Saved with today\'s date. Your paper is getting stronger, beloved.');
  }

  function renderCase() {
    const notes = state.caseNotes || [];
    document.getElementById('case-list').innerHTML = notes.length
      ? notes.slice().reverse().map((e) =>
          `<div class="card" style="background:#fffdf6"><strong>${escapeHtml(e.dateOnly)}</strong><p style="margin-top:0.3rem; line-height:1.5">${escapeHtml(e.what)}</p><p class="muted">Who: ${escapeHtml(e.who)}</p></div>`).join('')
      : '<p class="center muted">Your paper is empty so far. Write the first note above.</p>';
    document.getElementById('case-mail').href = state.contactPhone
      ? 'mailto:?subject=' + encodeURIComponent('My Proof Paper') + '&body=' + encodeURIComponent(caseNotesAsText(state))
      : '#';
  }

  function copyCase() {
    const txt = caseNotesAsText(state);
    const done = () => speak('Copied. Now you can paste it anywhere, or send it to your helper.');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(() => speak('Copying did not work here. Use the send button instead.'));
    } else {
      speak('Copying did not work here. Use the send button instead.');
    }
  }

  function logToCase() {
    const v = lastScam;
    if (!v) { speak('Check if it is a lie first, then I will save it to your paper.'); return; }
    const what = 'Possible lie reported to Lie Check: ' + (document.getElementById('scam-text').value || 'shown in a photo') + '. The app said: ' + v.verdict + '.';
    const res = addCaseNote(state, { what, who: 'I did not say' });
    if (res) { state.caseNotes = res.caseNotes; save(); speak('Saved to your Proof Paper with today\'s date.'); }
  }

  // ---------- Plans / Subscription ----------
  function renderPlans() {
    const note = document.getElementById('plans-note');
    note.textContent = state.plan === 'gold'
      ? 'You are a Golden Angel. Thank you. Everything is open for you.'
      : 'Free for now. You can change it any time.';
    document.getElementById('plan-steps').innerHTML = buildPlan({ worried: null }).sections.map((s) =>
      `<p style="margin:0.4rem 0; line-height:1.5"><strong>${s.title}:</strong> ${s.step}</p>`).join('');
  }
  function subscribe() {
    state.plan = 'gold';
    save();
    speak('Welcome, Golden Angel. Ask me anything, day and night, and press Video Call Michelle whenever you want my face.');
    go('plans');
  }

  // ---------- Internet School ----------
  function renderSchool() {
    const grid = document.getElementById('school-grid');
    grid.innerHTML = INTERNET_SCHOOL.map((l) => {
      const done = (state.schoolDone || []).includes(l.id);
      return `<button class="day-chip${done ? ' done' : ''}" onclick="App.openSchool(${l.id})" aria-label="${l.title}">${done ? '★' : l.id}</button>`;
    }).join('');
  }

  function openSchool(id) {
    const l = internetLesson(id);
    document.getElementById('school-detail').innerHTML =
      `<div class="card"><h3>${l.emoji} Lesson ${l.id}: ${l.title}</h3>
       <p style="margin:0.5rem 0; line-height:1.7">${l.plain}</p>
       <button class="btn gold" onclick="App.speakLessonSchool(${l.id})">🔊 Read this lesson to me</button>
       <button class="btn" onclick="App.doneSchool(${l.id})">✅ I did it</button></div>`;
    window.scrollTo(0, document.body.scrollHeight);
  }

  function speakLessonSchool(id) {
    const l = internetLesson(id);
    speak(`Lesson ${l.id}. ${l.title}. ${l.plain}`);
  }

  function doneSchool(id) {
    if (!(state.schoolDone || []).includes(id)) {
      state.schoolDone = (state.schoolDone || []).concat([id]);
      save();
    }
    speak('Beautiful. You are learning the internet, one golden step at a time.');
    renderSchool();
  }

  // ---------- Do It For Me ----------
  function renderTodo() {
    document.getElementById('todo-body').innerHTML =
      `<div class="card"><h3>📞 Call your helper without searching</h3>
        <p class="muted">Press it. The phone knows the number already.</p>
        <a class="btn gold" id="todo-helper" href="${state.contactPhone ? 'tel:' + state.contactPhone : '#'}" style="text-decoration:none">Call ${state.contactName || 'my helper'}</a>
      </div>
      <div class="card"><h3>🛡️ Report a lie to the government</h3>
        <p class="muted">Michelle writes it for you. You just press and read it out loud.</p>
        <a class="btn" href="tel:18333728311" style="text-decoration:none">📞 Call the Elder Fraud Hotline</a>
        <p class="muted" style="margin-top:0.4rem">Say this: "My name is ${state.name || '____'}. Someone tried to take my money. I need to report fraud. My phone number is on file."</p>
        <button class="btn" onclick="App.speak('My name is ' + (App.speakName()) + '. Someone tried to take my money. I need to report fraud.')">🔊 Read it to me first</button>
      </div>
      <div class="card"><h3>💛 Call the people who stop the hurt</h3>
        <p class="muted">Adult Protective Services. Their whole job is protecting you.</p>
        <a class="btn" href="tel:18006771116" style="text-decoration:none">📞 Call 1-800-677-1116</a>
        <p class="muted" style="margin-top:0.4rem">Say this: "My name is ${state.name || '____'}. I need help. Someone is hurting me or taking advantage of me."</p>
      </div>
      <div class="card"><h3>🏦 Check on your money</h3>
        <p class="muted">Call YOUR bank at the number on the back of your card. Not a number someone gave you. Michelle's rule: the number on the card, or nothing.</p>
        <a class="btn sky" href="tel:" id="todo-bank" style="text-decoration:none">The number is on your card, beloved</a>
      </div>`;
    if (!state.contactPhone) {
      const b = document.getElementById('todo-helper');
      b.onclick = () => { go('settings'); speak('Add your helper first, beloved. Then this button calls them right away.'); };
    }
  }

  function speakName() { return state.name || 'your name'; }

  // ---------- Pay Helper ----------
  function renderPay() {
    document.getElementById('pay-body').innerHTML = PAY_PATHS.map((p) =>
      `<div class="card"><h3>${p.emoji} ${p.title}</h3><p style="margin-top:0.4rem; line-height:1.7">${p.plain}</p></div>`).join('');
    document.getElementById('caseworker-mail').href = 'mailto:?subject=' +
      encodeURIComponent('Earth Angels for my client') + '&body=' + encodeURIComponent(caseworkerLetter(state));
  }

  // ---------- AI Brain toggle ----------
  function toggleAI() {
    const keyInput = document.getElementById('set-ai-key');
    const provSel = document.getElementById('set-ai-provider');
    const providerId = provSel ? provSel.value : (state.aiProvider || 'mistral');
    const model = document.getElementById('set-ai-model').value;
    if (!state.aiOn) {
      const typed = keyInput.value.trim();
      const saved = ((state.aiKeys || {})[providerId] || (providerId === 'mistral' ? state.aiKey : '') || '').trim();
      if (!typed && !saved) {
        document.getElementById('ai-note').textContent = 'Put the AI key in first, then press ON. Ask your helper.';
        speak('Your helper needs to put the brain key in first, beloved.');
        return;
      }
      if (typed) {
        state.aiKeys = Object.assign({}, state.aiKeys || {}, { [providerId]: typed });
        if (providerId === 'mistral') state.aiKey = typed;
        keyInput.value = '';
      }
      state.aiProvider = providerId;
      state.aiModel = model;
      state.aiOn = true;
      save();
      const p = typeof providerById === 'function' ? providerById(providerId) : null;
      document.getElementById('ai-note').textContent = 'The big brain is ON' + (p ? ' — thinking with ' + p.name : '') + '. Michelle can now answer anything.';
      speak('My big brain is on. Ask me anything at all, beloved.');
    } else {
      state.aiOn = false;
      keyInput.value = '';
      save();
      document.getElementById('ai-note').textContent = 'The big brain is off. My golden wisdom still answers you.';
      speak('The big brain is resting. My built-in wisdom still answers you, day and night.');
    }
    updateAIKeyHint();
    updateAIToggle();
  }

  function updateAIToggle() {
    const btn = document.getElementById('ai-toggle');
    if (btn) btn.textContent = state.aiOn ? '🌙 Turn the big brain OFF' : '🧠 Turn the big brain ON';
    const note = document.getElementById('ai-note');
    if (note && !note.textContent) {
      if (state.aiOn && typeof resolveAIConfig === 'function') {
        note.textContent = 'The big brain is ON — thinking with ' + resolveAIConfig(state).provider.name + '.';
      } else {
        note.textContent = state.aiOn ? 'The big brain is ON.' : 'The big brain is off for now.';
      }
    }
  }

  // ---------- Golden Friends (companion bots) ----------
  let currentFriend = null;

  function renderFriends() {
    const body = document.getElementById('friends-body');
    if (!currentFriend) {
      body.innerHTML = `<p class="center muted">Choose a friend. They are always home.</p>` + GOLDEN_FRIENDS.map((p) =>
        `<button class="btn" onclick="App.openFriend('${p.id}')"><span class="emoji">${p.emoji}</span><strong>${p.name}</strong><small>${p.kind} — ${p.blurb}</small></button>`).join('');
      document.getElementById('friends-chat').style.display = 'none';
    }
  }

  function openFriend(id) {
    currentFriend = id;
    const p = GOLDEN_FRIENDS.find((x) => x.id === id);
    document.getElementById('friends-body').innerHTML =
      `<div class="card" style="text-align:center"><div style="font-size:3.4rem">${p.emoji}</div><h2 style="margin:0.3rem 0">${p.name}</h2><p class="muted">${p.kind}</p></div>`;
    const chat = document.getElementById('friends-chat');
    chat.style.display = 'block';
    document.getElementById('friends-log').innerHTML = '';
    addFBubble('angel', p.openers[0]);
    speak(p.openers[0]);
  }

  function addFBubble(kind, text) {
    const log = document.getElementById('friends-log');
    const b = document.createElement('div');
    b.className = 'bubble ' + kind;
    b.textContent = text;
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
  }

  function addCrisisCall() {
    const log = document.getElementById('friends-log');
    if (!log.querySelector('.crisis-call')) {
      const a = document.createElement('a');
      a.className = 'btn rose crisis-call';
      a.href = 'tel:988';
      a.textContent = '💛 Call 988 now — a kind human, day and night';
      log.appendChild(a);
    }
  }

  async function sendFriend() {
    const input = document.getElementById('friends-input');
    const text = input.value.trim();
    if (!text || !currentFriend) return;
    addFBubble('me', text);
    input.value = '';
    if (isCrisis(text)) {
      const n = (state.name || 'friend').split(' ')[0];
      const r = crisisReply(n);
      addFBubble('angel', r);
      addCrisisCall();
      speak(r);
      return;
    }
    // AI brain for friends too, if on
    const wait = addThinking(document.getElementById('friends-log'), '💭 Your friend is thinking…');
    let aiReply = null;
    if (state.aiOn && (state.aiKey || Object.keys(state.aiKeys || {}).length)) {
      aiReply = await aiReplyFor(buildFriendPrompt(currentFriend, state), text);
    }
    const reply = aiReply || friendReply(currentFriend, text, state.name);
    setTimeout(() => { wait.remove(); addFBubble('angel', reply); speak(reply); }, 250);
  }

  // Generic AI call shared by Michelle and the Golden Friends.
  // One door for all ten brains (js/providers.js): the helper picks
  // a provider and pastes its key in Settings. Any trouble at all —
  // no key, no signal, provider asleep — returns null and the
  // built-in golden wisdom answers instead.
  async function aiReplyFor(systemPrompt, text) {
    if (!state.aiOn) return null;
    if (typeof aiChat === 'function') {
      return aiChat(state, systemPrompt, text);
    }
    // Safety net if providers.js ever fails to load: the original
    // Mistral path, exactly as v6 behaved.
    if (!state.aiKey) return null;
    try {
      const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + state.aiKey },
        body: JSON.stringify({
          model: state.aiModel || 'mistral-small-latest',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: text },
          ],
          temperature: 0.8,
          max_tokens: 350,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      return reply ? reply.trim() : null;
    } catch (e) {
      return null;
    }
  }

  // ---------- Caseworker letter ----------
  function copyCaseworker() {
    const txt = caseworkerLetter(state);
    const done = () => speak('Copied. Paste it in a message or an email to your caseworker, or let your helper print it.');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(() => speak('Copying did not work here. Use Send instead.'));
    } else {
      speak('Copying did not work here. Use Send instead.');
    }
  }

  // ---------- Fancy gold: confetti, word of the day, mood ----------
  function confetti(count) {
    // Respect a phone set to "reduce motion" — still hearts stay calm
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glyphs = ['✨', '⭐', '🌟', '💛', '👑', '💫'];
    const box = document.createElement('div');
    box.className = 'confetti';
    for (let i = 0; i < (count || 30); i++) {
      const s = document.createElement('span');
      s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      s.style.left = (Math.random() * 100) + 'vw';
      s.style.fontSize = (14 + Math.random() * 22) + 'px';
      s.style.animationDuration = (2 + Math.random() * 3) + 's';
      s.style.animationDelay = (Math.random() * 0.8) + 's';
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 6000);
  }

  function renderHome() {
    const first = (state.name || 'Beloved').split(' ')[0];
    document.getElementById('home-greeting').textContent = `Welcome, ${first}`;
    const streak = streakCount(state, todayStr());
    document.getElementById('home-streak').textContent =
      checkInToday(state, todayStr())
        ? `You said you are okay today. Good. ${streak} day${streak === 1 ? '' : 's'} in a row.`
        : 'Tap the gold button to say you are okay today.';
    const w = goldenWordToday(todayStr());
    document.getElementById('word-of-day').innerHTML =
      `<div class="the-word">${w.word}</div><div class="the-line">${w.line}</div>`;
    renderCheckIn();
    renderMood();
  }

  function renderMood() {
    const area = document.getElementById('mood-area');
    const picked = state.lastMood === todayStr() ? state.mood : null;
    area.innerHTML = `<div class="card gold-pulse"><h3 class="center">💛 How is your heart today?</h3>` +
      (picked
        ? `<p class="center" id="mood-reply" style="margin-top:0.5rem; line-height:1.6"></p>`
        : `<div class="mood-row">` + MOODS.map((m) =>
            `<button class="mood-btn" onclick="App.pickMood('${m.id}')" aria-label="${m.label}">${m.emoji}<small>${m.label}</small></button>`).join('') + `</div>`) +
      `</div>`;
    if (picked) {
      const m = moodById(state.mood);
      document.getElementById('mood-reply').textContent = m.reply;
    }
  }

  function pickMood(id) {
    const m = moodById(id);
    if (!m) return;
    state.mood = id;
    state.lastMood = todayStr();
    save();
    renderMood();
    speak(m.reply);
    if (id === 'bright') confetti(40);
    if (id === 'heavy') {
      setTimeout(() => {
        const area = document.getElementById('mood-area');
        const a = document.createElement('a');
        a.className = 'btn rose';
        a.href = 'tel:988';
        a.textContent = '💛 Call 988 — a kind human, day and night';
        area.appendChild(a);
      }, 200);
    }
  }

  // ---------- Sky ----------
  function seedSky() {
    const sky = document.getElementById('sky');
    const glyphs = ['✦', '✧', '⋆', '☾'];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = (Math.random() * 100) + '%';
      s.style.fontSize = (10 + Math.random() * 26) + 'px';
      s.style.animationDuration = (16 + Math.random() * 26) + 's, ' + (2 + Math.random() * 4) + 's';
      s.style.animationDelay = (-Math.random() * 30) + 's, ' + (-Math.random() * 4) + 's';
      sky.appendChild(s);
    }
  }

  // ---------- Init ----------
  function init() {
    seedSky();
    document.documentElement.style.setProperty('--text-scale', state.textScale + 'px');
    ['pin-1', 'pin-2', 'pin-3', 'pin-4'].forEach((id, i, arr) => {
      document.getElementById(id).addEventListener('input', (e) => {
        if (e.target.value && arr[i + 1]) document.getElementById(arr[i + 1]).focus();
      });
    });
    document.getElementById('chat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
    });
    document.getElementById('michelle-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendMichelle(); }
    });
    const friendsInput = document.getElementById('friends-input');
    if (friendsInput) friendsInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendFriend(); }
    });
    const scamInput = document.getElementById('scam-text');
    if (scamInput) scamInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); checkScam(); }
    });
    const caseWho = document.getElementById('case-who');
    if (caseWho) caseWho.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveCaseNote(); }
    });
    // Voices often arrive late; warm the list so her language is ready
    if ('speechSynthesis' in window && speechSynthesis.addEventListener) {
      speechSynthesis.addEventListener('voiceschanged', () => { try { speechSynthesis.getVoices(); } catch (e) {} });
    }
    // Offline is not an emergency here: everything golden lives on the phone.
    const offNote = document.getElementById('offline-note');
    const setOffline = () => { if (offNote) offNote.style.display = navigator.onLine ? 'none' : 'block'; };
    window.addEventListener('offline', setOffline);
    window.addEventListener('online', setOffline);
    setOffline();
    // If she switches away mid-sentence, do not keep talking to an empty room
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeech(); });
    if (state.signedIn) go('home');
    else if (window.location.hash === '#about') go('about');
      }
  document.addEventListener('DOMContentLoaded', init);

  return {
    signIn, go, checkIn, listenToScreen, sendChat, toggleMic,
    sendMichelle, toggleMMic, startVideo, saveCaseNote, copyCase, logToCase, subscribe,
    openSchool, speakLessonSchool, doneSchool, speakName, toggleAI,
    openFriend, sendFriend, copyCaseworker, pickMood, onProviderChange,
    scamPhoto, checkScam, openLesson, speakLesson, completeLesson,
    setTextSize, setRate, setLang, saveSettings,
    helpScriptText,
    speak,
  };
})();
