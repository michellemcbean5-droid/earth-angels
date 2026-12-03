/* Earth Angels — static wiring test: every ID referenced, every onclick exported, every asset present */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}

console.log('\n✦ Earth Angels wiring tests\n');

const idsInHtml = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));

t('every getElementById target exists in index.html or is created by app.js', () => {
  const idsInJs = [...new Set([...appJs.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]))];
  const missing = idsInJs.filter((id) => !idsInHtml.has(id) && !new RegExp('id="' + id + '"').test(appJs));
  if (missing.length) throw new Error('missing ids: ' + missing.join(', '));
});

t('every onclick App.* method is exported by app.js', () => {
  const calls = [...html.matchAll(/App\.(\w+)/g)].map((m) => m[1]);
  const exported = appJs.match(/return \{([\s\S]*?)\};/)[1];
  const missing = [...new Set(calls)].filter((c) => !new RegExp('\\b' + c + '\\b').test(exported));
  if (missing.length) throw new Error('not exported: ' + missing.join(', '));
});

t('all views referenced by go() exist in html', () => {
  ['home','ask','michelle','friends','video','scam','lessons','lesson','help','abuse','school','todo','case','plans','pay','settings','about','signin'].forEach((v) => {
    if (!idsInHtml.has('view-' + v)) throw new Error('missing view-' + v);
  });
});

t('all stylesheet and script assets exist', () => {
  [...html.matchAll(/href="([^"]+\.css)"|src="([^"]+\.js)"/g)].forEach((m) => {
    const f = m[1] || m[2];
    if (!fs.existsSync(path.join(root, f))) throw new Error('missing asset: ' + f);
  });
});

t('manifest, icons and sw exist', () => {
  ['manifest.webmanifest', 'icons/icon.svg', 'sw.js'].forEach((f) => {
    if (!fs.existsSync(path.join(root, f))) throw new Error('missing: ' + f);
  });
});

t('footer quote present on every screen', () => {
  if (!html.includes('I am the hope and the dream of the slave, and still I rise.')) throw new Error('quote missing');
});

t('all ten home buttons present, senior-simple words', () => {
  ['Talk', 'Ask Michelle', 'Golden Friends', 'Lie Check', 'My Lessons', 'Internet School', 'Help Me Now', 'Stop the Hurt', 'Do It For Me', 'My Plan'].forEach((b) => {
    if (!html.includes(b)) throw new Error('missing home button: ' + b);
  });
});

t('fancy gold: word of the day and mood check-in wired on home', () => {
  if (!html.includes('word-of-day')) throw new Error('word of the day card missing');
  if (!html.includes('mood-area')) throw new Error('mood area missing');
  if (!appJs.includes('pickMood')) throw new Error('mood picker missing');
  if (!appJs.includes('confetti')) throw new Error('confetti missing');
  if (!appJs.includes('goldenWordToday')) throw new Error('word of the day logic missing');
});

t('archangel michelle: AI brain, memory, friends AI wired', () => {
  if (!appJs.includes('Archangel Michelle')) throw new Error('archangel persona missing');
  if (!appJs.includes('api.mistral.ai')) throw new Error('AI brain endpoint missing');
  if (!appJs.includes('buildArchangelPrompt')) throw new Error('archangel prompt missing');
  if (!appJs.includes('buildFriendPrompt')) throw new Error('friend AI prompt missing');
  if (!appJs.includes('rememberFact')) throw new Error('memory missing');
  if (!appJs.includes('hiddenTrapVerdict')) throw new Error('hidden crime check missing');
});

t('life guard: 988 crisis line present in help, chats and moods', () => {
  if (!html.includes('tel:988')) throw new Error('988 button missing');
  if (!appJs.includes('crisisReply')) throw new Error('crisis reply missing');
  if (!appJs.includes('isCrisis')) throw new Error('crisis detection missing');
  if (!appJs.includes("id === 'heavy'")) throw new Error('heavy mood 988 path missing');
});

t('medicaid path: caseworker letter sendable and copyable', () => {
  if (!appJs.includes('caseworkerLetter')) throw new Error('letter missing');
  if (!appJs.includes('copyCaseworker')) throw new Error('copy letter missing');
  if (!html.includes('caseworker-mail')) throw new Error('send letter missing');
  if (!html.includes('On Medicaid')) throw new Error('medicaid card missing');
});

t('video, proof paper, pay helper, plans and subscription wired', () => {
  if (!appJs.includes('videoRoomUrl')) throw new Error('video room missing');
  if (!appJs.includes('caseNotesAsText')) throw new Error('proof paper export missing');
  if (!appJs.includes('renderPay')) throw new Error('pay helper missing');
  if (!appJs.includes('subscribe')) throw new Error('subscription missing');
});

t('senior-simple language: short sentences on key screens', () => {
  ['Only you will know your numbers', 'Press a button and help will come', 'Press the big gold button'].forEach((s) => {
    if (!html.includes(s)) throw new Error('missing simple phrase: ' + s);
  });
});

t('abuse and fraud hotlines present and tappable', () => {
  ['tel:911', 'tel:988', 'tel:18006771116', 'tel:18333728311', 'tel:18007997233'].forEach((h) => {
    if (!html.includes(h) && !appJs.includes(h)) throw new Error('missing hotline link: ' + h);
  });
});

t('about page carries the business facts', () => {
  ['Michelle McBean', 'Parapsychology of Jesus Christ', '$500', 'The first elders are free'].forEach((s) => {
    if (!html.includes(s)) throw new Error('missing: ' + s);
  });
});

t('css defines the signature animations, big sizing and fancy components', () => {
  ['shimmer', 'riseIn', 'sheen', 'twinkle', 'breathe', 'pulse', 'hover', 'confettiFall', 'ripple', 'goldPulse'].forEach((a) => {
    if (!css.includes('@keyframes ' + a)) throw new Error('missing animation: ' + a);
  });
  if (!css.includes('var(--text-scale, 23px)')) throw new Error('base font not 23px');
  if (!css.includes('.word-card')) throw new Error('word card style missing');
  if (!css.includes('.mood-row')) throw new Error('mood style missing');
});

console.log(`\n✦ ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
