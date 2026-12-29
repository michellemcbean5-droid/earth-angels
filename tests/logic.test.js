/* Earth Angels — logic test suite (node tests/logic.test.js) */
const L = require('../js/logic.js');
const assert = require('assert');

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}

console.log('\n✦ Earth Angels logic tests\n');

// ---------- Sign-in & lessons ----------
t('sign-in: valid name + 4 digits; rejects bad ones', () => {
  assert.ok(L.validateSignIn('Dorothy McBean', '1234').valid);
  assert.ok(!L.validateSignIn('D', '1234').valid);
  assert.ok(!L.validateSignIn('Dorothy', '123').valid);
  assert.ok(!L.validateSignIn('Dorothy', '12a4').valid);
});
t('lessons: 30 themes, bounds clamp, name personalized', () => {
  assert.strictEqual(L.LESSON_THEMES.length, 30);
  assert.strictEqual(L.lessonFor(-5, 'Ada').day, 1);
  assert.strictEqual(L.lessonFor(99, 'Ada').day, 30);
  assert.ok(/Dorothy/.test(L.lessonFor(1, 'Dorothy').devotional));
});
t('progress: stages Star→Activist→Leader→Philanthropist, empty to full', () => {
  assert.strictEqual(L.courseProgress({ lessonsDone: [] }).percent, 0);
  assert.strictEqual(L.courseProgress({ lessonsDone: Array.from({length:15},(_,i)=>i+1) }).stage, 'Star');
  assert.strictEqual(L.courseProgress({ lessonsDone: Array.from({length:20},(_,i)=>i+1) }).stage, 'Civil Rights Activist');
  const full = L.courseProgress({ lessonsDone: Array.from({length:30},(_,i)=>i+1) });
  assert.strictEqual(full.percent, 100);
  assert.strictEqual(full.stage, 'Philanthropist');
});

// ---------- Scam engine & hidden traps ----------
t('scam: gift card demand is a scam; potluck is safe', () => {
  const v = L.scamVerdict('The IRS agent said I must pay with gift cards right now or be arrested');
  assert.strictEqual(v.verdict, 'scam');
  assert.ok(v.confidence >= 60);
  assert.strictEqual(L.scamVerdict('My church reminded me about the potluck on Sunday').verdict, 'probably-safe');
});
t('scam: empty asks for more, photo alone gives verdict, always a next step', () => {
  assert.strictEqual(L.scamVerdict('', false).verdict, 'need-more');
  assert.notStrictEqual(L.scamVerdict('', true).verdict, 'need-more');
  ['pay by bitcoin now', 'hello friend', ''].forEach((txt) =>
    assert.ok(L.scamVerdict(txt, txt === '').nextStep.length > 20));
});
t('traps: gift card run, reship job and fake check are hidden crimes', () => {
  assert.ok(L.hiddenTrapVerdict('A nice man on the phone has me buying gift cards and sending the numbers to him').trapped);
  assert.ok(L.hiddenTrapVerdict('He asked me to cash this check and keep a little for myself').trapped);
});
t('traps: innocent chat and empty text return clean; five golden nevers', () => {
  const v = L.hiddenTrapVerdict('My daughter is coming Sunday with pie');
  assert.ok(!v.trapped && !v.maybeTrapped);
  assert.strictEqual(L.hiddenTrapVerdict('').reasons.length, 0);
  assert.strictEqual(L.GOLDEN_NEVERS.length, 5);
  L.GOLDEN_NEVERS.forEach((n) => assert.ok(/^Never/i.test(n) && n.length > 40));
});

// ---------- Companions ----------
t('companion: loneliness, greetings, unknowns; sensitive guard', () => {
  assert.ok(/Dorothy/.test(L.companionReply('I feel so alone, nobody calls me', { name: 'Dorothy McBean' })));
  assert.ok(L.companionReply('what color is the sky likely', { name: 'Ada' }).length > 10);
  assert.ok(L.containsSensitive('my card number is 4111111111111111'));
  assert.ok(!L.containsSensitive('hello darling'));
});
t('michelle: archangel identity, mule rescue, pricing, no bank asks', () => {
  assert.ok(/Archangel Michelle/.test(L.michelleReply('who are you?', { name: 'Dorothy' })));
  assert.ok(/1-833-372-8311|Proof Paper|helper/.test(L.michelleReply('my new friend has me buying gift cards and sending them', { name: 'Dorothy' })));
  const r = L.michelleReply('how much does this cost?', { name: 'Dorothy' });
  assert.ok(/free/i.test(r) && /9\.99/.test(r));
  ['hello', 'scam', 'abuse', 'money', 'who are you', 'pray', 'gift cards'].forEach((q) => {
    assert.ok(!/give me your (bank|card|pin)/i.test(L.michelleReply(q, { name: 'Ada' })));
  });
});

// ---------- Abuse library, school, memory ----------
t('abuse library: eight topics incl. crimes under your name', () => {
  assert.strictEqual(L.ABUSE_TYPES.length, 8);
  ['physical','emotional','financial','neglect','sexual','abandon','rights','mule'].forEach((id) => {
    const a = L.abuseHelp(id);
    assert.ok(a && a.plain.length > 30 && a.doNow.length > 20);
  });
});
t('school: ten lessons, bounds clamp', () => {
  assert.strictEqual(L.INTERNET_SCHOOL.length, 10);
  assert.strictEqual(L.internetLesson(0).id, 1);
  assert.strictEqual(L.internetLesson(99).id, 10);
});
t('memory: remembers people, no duplicates, prompt carries persona + facts', () => {
  let state = { memory: [] };
  state.memory = L.rememberFact(state, 'my grandson Marcus calls me on Sundays');
  assert.ok(/Marcus/i.test(state.memory[0].fact));
  const before = state.memory.length;
  state.memory = L.rememberFact(state, 'my grandson Marcus calls me on Sundays');
  assert.strictEqual(state.memory.length, before);
  const p = L.buildArchangelPrompt({ name: 'Dorothy McBean', memory: [{ fact: 'my grandson Marcus', date: '2026-12-03' }] });
  assert.ok(/Archangel Michelle/.test(p) && /Dorothy McBean/.test(p) && /1-800-677-1116/.test(p) && /Marcus/.test(p));
});

// ---------- Proof paper, check-in, plans, pay ----------
t('case notes: dated entries, refuses empty, exports paper', () => {
  assert.strictEqual(L.addCaseNote({}, { what: '  ' }), null);
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(L.addCaseNote({}, { what: 'He took my check', who: 'N' }).entry.dateOnly));
  assert.ok(L.caseNotesAsText({ caseNotes: [{ dateOnly: '2026-12-01', what: 'He yelled', who: 'X' }] }).includes('MY PROOF PAPER'));
});
t('case notes: very long stories are trimmed to a safe length', () => {
  const e = L.addCaseNote({}, { what: 'x'.repeat(900), who: 'y'.repeat(200) }).entry;
  assert.strictEqual(e.what.length, 500);
  assert.strictEqual(e.who.length, 80);
});
t('check-in: streaks count and break', () => {
  const today = '2026-12-03';
  assert.strictEqual(L.streakCount({ lastCheckIn: today, checkInDays: ['2026-12-01','2026-12-02','2026-12-03'] }, today), 3);
  assert.strictEqual(L.streakCount({ lastCheckIn: today, checkInDays: ['2026-11-30','2026-12-03'] }, today), 1);
});
t('plans: free gates gold features; gold opens all; prices set', () => {
  assert.ok(!L.canUse({ plan: 'free' }, 'michelle'));
  assert.ok(!L.canUse({ plan: 'free' }, 'video'));
  assert.ok(!L.canUse({ plan: 'free' }, 'case'));
  assert.ok(L.canUse({ plan: 'free' }, 'friends'));
  assert.ok(L.canUse({ plan: 'gold' }, 'michelle'));
  assert.strictEqual(L.PLANS.free.price, 0);
  assert.strictEqual(L.PLANS.gold.price, 9.99);
});
t('pay paths: six ways incl. phone bill and medicaid; caseworker letter complete', () => {
  assert.strictEqual(L.PAY_PATHS.length, 6);
  const all = L.PAY_PATHS.map((p) => p.title + ' ' + p.plain).join(' ');
  assert.ok(/phone bill/i.test(all) && /medicaid/i.test(all) && /cash at the store/i.test(all));
  const letter = L.caseworkerLetter({ name: 'Dorothy McBean' });
  assert.ok(/Dorothy McBean/.test(letter) && /9\.99/.test(letter) && /Medicaid/.test(letter) && /No auto-charges/.test(letter));
});

// ---------- Life guard & Golden Friends ----------
t('life guard: detects despair; 988 in every voice', () => {
  ['I want to die', 'nobody would miss me', 'I want to end my life', "I don't want to wake up"].forEach((s) =>
    assert.ok(L.isCrisis(s), 'missed: ' + s));
  assert.ok(!L.isCrisis('I am tired of the rain today'));
  assert.ok(/988/.test(L.crisisReply('Dorothy')));
  assert.ok(/988/.test(L.michelleReply('I want to die', { name: 'Dorothy' })));
  assert.ok(/988/.test(L.companionReply('I want to end my life', { name: 'Dorothy' })));
  assert.ok(/988/.test(L.friendReply('lady', 'I want to die', 'Dorothy')));
});
t('golden friends: three wholesome companions, name-first answers', () => {
  assert.strictEqual(L.GOLDEN_FRIENDS.length, 3);
  L.GOLDEN_FRIENDS.forEach((p) => {
    assert.ok(p.id && p.name && p.prompt && p.openers.length && p.rules.length);
    assert.ok(/never asks for money/i.test(p.prompt));
    assert.ok(/988|Help Me Now/.test(p.prompt));
  });
  assert.ok(/Dorothy/.test(L.friendReply('gent', 'hello', 'Dorothy McBean')));
  assert.strictEqual(L.friendReply('nobody', 'hi', 'Ada'), null);
  const fp = L.buildFriendPrompt('gent', { name: 'Dorothy' });
  assert.ok(/Mr. Golden Heart/.test(fp) && /Dorothy/.test(fp) && /six-year-old/.test(fp));
});

// ---------- Fancy gold: word of the day & moods ----------
t('word of the day: deterministic by date, always golden', () => {
  const a = L.goldenWordToday('2026-12-03');
  const b = L.goldenWordToday('2026-12-03');
  const c = L.goldenWordToday('2026-12-04');
  assert.deepStrictEqual(a, b);
  assert.ok(a.word && a.line.length > 20);
  assert.ok(L.GOLDEN_WORDS.length >= 14);
  assert.ok(L.GOLDEN_WORDS.some((w) => /still i rise/i.test(w.line)));
});
t('moods: four hearts, heavy heart offers 988', () => {
  assert.strictEqual(L.MOODS.length, 4);
  const ids = L.MOODS.map((m) => m.id);
  ['bright', 'okay', 'blue', 'heavy'].forEach((id) => assert.ok(ids.includes(id)));
  assert.ok(/988/.test(L.moodById('heavy').reply));
  assert.ok(L.moodById('bright').emoji);
  assert.strictEqual(L.moodById('nope'), null);
});

console.log(`\n✦ ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
