/* ============================================================
   EARTH ANGELS — Core Logic (pure, testable)
   Muse, but for elderly people. Everyone is a star.
   ============================================================ */

// ---------- Sign-in ----------
function validateSignIn(name, pin) {
  const n = (name || '').trim();
  const p = (pin || '').trim();
  const errors = [];
  if (n.length < 2) errors.push('Please tell us your name.');
  if (!/^\d{4}$/.test(p)) errors.push('Your code must be exactly four numbers.');
  return { valid: errors.length === 0, errors };
}

// ---------- Daily check-in ----------
function checkInToday(state, todayStr) {
  return state.lastCheckIn === todayStr;
}

function streakCount(state, todayStr) {
  const oneDay = 86400000;
  let count = 0;
  let d = new Date(todayStr + 'T12:00:00');
  if (state.lastCheckIn !== todayStr) return state.streak || 0;
  // count consecutive days ending today
  const days = state.checkInDays || [];
  const set = new Set(days);
  while (set.has(d.toISOString().slice(0, 10))) {
    count++;
    d = new Date(d.getTime() - oneDay);
  }
  return count;
}

// ---------- The 30-day starter course ----------
const LESSON_THEMES = [
  { theme: 'You Are a Star', focus: 'identity' },
  { theme: 'Your Name Is Power', focus: 'identity' },
  { theme: 'Who Are Your People', focus: 'connection' },
  { theme: 'The Golden Rule of Strangers', focus: 'scams' },
  { theme: 'Never Share Your Code', focus: 'scams' },
  { theme: 'The Government Never Calls for Money', focus: 'scams' },
  { theme: 'Your Money, Your Rules', focus: 'money' },
  { theme: 'A Stranger Needs Your Card', focus: 'scams' },
  { theme: 'Pray, Then Pause', focus: 'faith' },
  { theme: 'Your Rights in Your Own Home', focus: 'rights' },
  { theme: 'Your Deed Belongs to You', focus: 'money' },
  { theme: 'The Three-Day Rule', focus: 'money' },
  { theme: 'Who Touches Your Check', focus: 'money' },
  { theme: 'Words That Keep You Safe', focus: 'scams' },
  { theme: 'Food Is Your Right', focus: 'rights' },
  { theme: 'Benefits You Have Earned', focus: 'rights' },
  { theme: 'Your Eyes and Ears Matter', focus: 'health' },
  { theme: 'Memory Is a Muscle', focus: 'health' },
  { theme: 'Passwords Like a Treasure Chest', focus: 'money' },
  { theme: 'Say It Out Loud', focus: 'health' },
  { theme: 'Isolation Is a Trap', focus: 'connection' },
  { theme: 'One Call a Day', focus: 'connection' },
  { theme: 'When Family Hurts', focus: 'rights' },
  { theme: 'Your Faith, Your Way', focus: 'faith' },
  { theme: 'Forgiveness Without Surrender', focus: 'faith' },
  { theme: 'Still I Rise', focus: 'identity' },
  { theme: 'Teach Someone Younger', focus: 'leadership' },
  { theme: 'Your Civil Rights Voice', focus: 'rights' },
  { theme: 'Give From Your Crown', focus: 'leadership' },
  { theme: 'You Are the Leader Now', focus: 'leadership' },
];

const DEVOTIONALS = [
  'Heavenly light, wrap {name} in gold today. Let no shadow speak louder than love.',
  '{name}, you are carved from starlight. Fear is a visitor; it does not pay rent here.',
  'Angel of calm, walk beside {name} this day. Make every stranger kind and every kind thing true.',
  'Golden peace, rest on the shoulders of {name}. The day cannot break what heaven holds.',
  '{name}, the same sun that touches crowns touches you. Rise gently. Rise anyway.',
  'Guardian of the old and glorious, stand between {name} and every lie told by telephone.',
  'Sweet spirit of patience, slow the heart of {name} before any decision of money.',
  'Light of lights, give {name} one laugh today and one hand that means no harm.',
];

const ACTIVITIES = [
  'Say out loud: "My code is mine. I never share it." Then smile. You are protected.',
  'Call one of your people and say three things you love about them.',
  'Write today\'s date and one good thing that happened on a piece of paper. Keep it in your Bible or purse.',
  'Before you answer any call today, take one deep breath and count to three.',
  'If anyone asks for money on the phone today, say: "I will call my family first." Then hang up.',
  'Listen to one song from your young days, all the way through.',
  'Drink a full glass of water and thank your body for carrying you this far.',
];

function lessonFor(day, name) {
  const d = Math.max(1, Math.min(30, day));
  const t = LESSON_THEMES[d - 1];
  const devotion = DEVOTIONALS[(d - 1) % DEVOTIONALS.length].replace(/\{name\}/g, name || 'friend');
  const activity = ACTIVITIES[(d - 1) % ACTIVITIES.length];
  const stage = d <= 10 ? 'Star' : d <= 20 ? 'Civil Rights Activist' : d <= 25 ? 'Leader' : 'Philanthropist';
  return { day: d, title: t.theme, focus: t.focus, devotional: devotion, activity, stage };
}

function courseProgress(state) {
  const done = state.lessonsDone || [];
  const pct = Math.round((done.length / 30) * 100);
  const stage = done.length >= 30 ? 'Philanthropist' : done.length >= 25 ? 'Leader' : done.length >= 20 ? 'Civil Rights Activist' : done.length >= 10 ? 'Star' : 'Beloved Beginner';
  return { completedDays: done.length, percent: pct, stage };
}

// ---------- Is This a Scam? ----------
const SCAM_SIGNALS = [
  { re: /(bank account|routing number|social security|ssn)/i, weight: 3, why: 'They asked for bank or Social Security numbers.' },
  { re: /(gift card|green dot|money order|wire (it|the|money)|western union|cash app|venmo|zelle|bitcoin|crypto)/i, weight: 4, why: 'They want payment by gift card, wire, or app nobody can reverse.' },
  { re: /(verify|confirm).*(code|pin|password|otp)/i, weight: 4, why: 'They want you to "verify" a code or password.' },
  { re: /(irs|social security office|medicare|government).*(call|calling|agent)/i, weight: 3, why: 'Real government agencies do not call demanding money.' },
  { re: /(you.?ve won|prize|lottery|sweepstakes|inheritance from|prince|overseas)/i, weight: 3, why: 'Prizes and inheritances you never entered are classic bait.' },
  { re: /(act now|right now|immediately|final notice|within 24 hours|last chance)/i, weight: 2, why: 'Rush pressure is a trick to stop you thinking.' },
  { re: /(grandchild|grandson|granddaughter).*(jail|hospital|trouble|accident)/i, weight: 3, why: 'The "grandchild in trouble" call breaks hearts and banks.' },
  { re: /(click (this|the) link|verify your account below|suspended account)/i, weight: 2, why: 'Links that "verify" accounts steal them instead.' },
  { re: /(remote|teamviewer|anydesk|let me (access|control) your (computer|phone))/i, weight: 4, why: 'Nobody honest needs remote control of your device.' },
  { re: /(arrest|deport|lawsuit).*(unless|if you don.?t)/i, weight: 3, why: 'Fear of arrest is used to force quick payment.' },
  { re: /(tech support|microsoft support|apple support|virus detected)/i, weight: 3, why: 'Big companies never call you about a virus.' },
  { re: /(romance|i love you|my love|dear).*(money|help|loan|gift)/i, weight: 3, why: 'Online love that asks for money is not love.' },
];

function scamVerdict(text, hasPhoto) {
  const t = (text || '').trim();
  if (!t && !hasPhoto) return { verdict: 'need-more', confidence: 0, reasons: [], nextStep: 'Tell me what happened, or show me the letter or message, and I will look at it with you.' };
  const hits = [];
  let score = 0;
  for (const s of SCAM_SIGNALS) {
    if (s.re.test(t)) { score += s.weight; hits.push(s.why); }
  }
  const asksStop = /(hang up|did not|didn\'t|refused|didn\'t give|no money)/i.test(t);
  if (asksStop) score -= 1;
  let verdict, confidence, nextStep;
  if (score >= 6) {
    verdict = 'scam'; confidence = Math.min(95, 60 + score * 3);
    nextStep = 'Do not answer them again. Give no money, no codes, no bank details. Tell your trusted person now, and you may report it to the FTC at 1-877-382-4357.';
  } else if (score >= 3) {
    verdict = 'likely-scam'; confidence = Math.min(90, 45 + score * 4);
    nextStep = 'Slow down and give them nothing today. Say: "I will call my family first," then hang up. Ask me again after you talk to your trusted person.';
  } else if (score >= 1) {
    verdict = 'caution'; confidence = 40 + score * 5;
    nextStep = 'It may be fine, but be careful. Never share codes or money on a first ask. When in doubt, hang up and call the company yourself at the number on your bill.';
  } else {
    verdict = 'probably-safe'; confidence = 70;
    nextStep = 'I do not see the usual danger signs. Still, if any money is involved, call your trusted person before you agree.';
  }
  return { verdict, confidence, reasons: hits, nextStep };
}

// ---------- The Companion (Ask) ----------
const COMPANION_RULES = [
  {
    re: /(scam|fraud|suspicious|stranger called|they want money)/i,
    reply: (n) => `Let us look at it together, ${n}. The golden rules: never share your four numbers, never send gift cards or wires, and hang up any time you feel rushed. You can also show me the message with "Is This a Scam."`,
  },
  {
    re: /(lonely|alone|nobody calls|isolated|no one visits)/i,
    reply: (n) => `${n}, you are not forgotten, and you were never meant to do this alone. Would you like to call one of your people today? Even one call is a bridge back.`,
  },
  {
    re: /(money|bank|check|social security|benefits)/i,
    reply: (n) => `Your money is yours, ${n}. Only you sign, only you decide. If anyone new asks about your check or your accounts, say: "I will talk to my family first." That sentence is armor.`,
  },
  {
    re: /(rights|evict|nursing home|my house|deed)/i,
    reply: (n) => `${n}, you have real rights. Nobody can take your home or put you anywhere without proper legal steps, and you always may ask for an advocate. Elder law help is free at your Area Agency on Aging: 1-800-677-1116.`,
  },
  {
    re: /(911|emergency|help me|scared|afraid|hurt)/i,
    reply: (n) => `${n}, your safety comes first. Open "Help Me Now" beside me, and I will show you exactly what to say. If you are in danger, call 911 right now. You are not alone.`,
  },
  {
    re: /(pray|god|faith|jesus|angel|heaven|psalm)/i,
    reply: (n) => `Heaven hears you, ${n}. "Cast me not off in the time of old age; forsake me not when my strength faileth." Psalm 71. Your evening prayer is waiting in your lesson today.`,
  },
  {
    re: /(memory|forget|forgetting|forgetful)/i,
    reply: (n) => `Memory is a muscle, ${n}, and it answers to kindness. Say things out loud, write one thing a day, and let the big buttons here remember for you. That is not weakness, that is wisdom.`,
  },
  {
    re: /(food|hungry|eat|meals)/i,
    reply: (n) => `No elder of ours goes hungry, ${n}. Meals on Wheels may deliver to your door: 1-888-998-6325. Would you like me to add that to your plan?`,
  },
  {
    re: /(password|code|pin)/i,
    reply: (n) => `${n}, your passwords are a treasure chest and you are the only key. Never read them to anyone on the phone, no matter how nice or official they sound. Not even me, sweet one.`,
  },
  {
    re: /(hello|hi|good morning|good evening|hey)/i,
    reply: (n) => `Hello, ${n}! The light is golden today and so are you. What is on your heart?`,
  },
];

function companionReply(text, profile) {
  const t = (text || '').trim();
  const name = profile && profile.name ? profile.name.split(' ')[0] : 'friend';
  if (isCrisis(t)) return crisisReply(name);
  if (!t) return `I am listening, ${name}. Just speak or type, and I am here.`;
  for (const r of COMPANION_RULES) if (r.re.test(t)) return r.reply(name);
  return `Thank you for telling me, ${name}. I hold what you say gently. Tell me more, or press "Listen" and I will read this screen to you.`;
}

// ---------- Safety guard ----------
function containsSensitive(text) {
  return /(card number|\d{9,}|account number)/i.test(text || '');
}

// ---------- Intake / Plan ----------
function buildPlan(answers) {
  const a = answers || {};
  const plan = { sections: [] };
  if (a.worried === 'money') plan.sections.push({ title: 'Guard Your Gold', step: 'Review who has access to accounts with a trusted person this week.' });
  else plan.sections.push({ title: 'Guard Your Gold', step: 'Keep your codes private and review your statements once a month with someone you trust.' });
  if (a.worried === 'people') plan.sections.push({ title: 'Keep Your People Close', step: 'One call a day keeps the shadows away. Use the daily check-in and tell your trusted contact about it.' });
  else plan.sections.push({ title: 'Keep Your People Close', step: 'Add your trusted contact in Settings so Help Me Now can reach them in one touch.' });
  if (a.worried === 'health') plan.sections.push({ title: 'Honor Your Body', step: 'Your lessons include memory and strength practices. Day 17 to Day 20 hold them.' });
  else plan.sections.push({ title: 'Honor Your Body', step: 'Water, one walk to the window, and your medicine at the same golden hour each day.' });
  plan.sections.push({ title: 'Rise', step: 'Finish your 30-day course. Star, then Civil Rights Activist, then Leader, then Philanthropist.' });
  return plan;
}

if (typeof module !== 'undefined') module.exports = { validateSignIn, checkInToday, streakCount, lessonFor, courseProgress, scamVerdict, companionReply, containsSensitive, buildPlan, LESSON_THEMES };

/* ============================================================
   ASK MICHELLE (24/7) — Michelle's own voice, on device
   ============================================================ */
const MICHELLE_RULES = [
  { re: /(who are you|your name|are you real|are you human|are you a robot)/i,
    reply: (n) => `I am Archangel Michelle, sweet ${n}. The real Michelle built me from her own words so I could sit with you day and night. My body may be busy, but my heart and my wisdom are right here, always.` },
  { re: /(gift card|buying cards|reship|re-ship|forward (this|the|a) (package|money)|cash (this|a) check (and|but) keep|move (money|funds) for|work from home job|send it on to)/i,
    reply: (n) => `Stop right there, ${n}, and hear me: what you just described is a crime being done under YOUR name, even if you did not know. Buying gift cards for someone, moving money for someone, shipping packages for a "job", cashing a check and keeping a little — that is how good people end up in police reports. Do not send one more thing. Tell your helper today, write it in your Proof Paper, and call the Elder Fraud Hotline: 1-833-372-8311. Being tricked is not being guilty. But stop now. I have you.` },
  { re: /(video call|see you|face|camera|visit)/i,
    reply: (n) => `Yes, ${n}. Press the gold button on this page that says Video Call Michelle, and you will see my face and I will see yours. Like a visit. If the internet is being difficult, the phone call button is right there too.` },
  { re: /(how much|price|cost|pay|money do i owe|subscription|free)/i,
    reply: (n) => `Earth Angels is free for you forever, ${n}. The Golden Angel plan is $9.99 a month, and it adds me day and night, video visits, all 30 lessons, and your Proof Paper. But hear me: the free side alone will guard you well. My $500 sessions in person go deeper, one on one. Your safety never waits on money.` },
  { re: /(abuse|hurt me|hit me|yell|scream|threaten|locked in|not feed|took my|steal|stole)/i,
    reply: (n) => `${n}, listen to me closely: nobody is allowed to hurt you. Not family, not a nurse, not anybody. What you just told me is called abuse, and there are people whose whole job is to stop it. Press Stop the Hurt on your home page, and Save it to your Proof Paper so you have proof. If you are in danger right now, press Help Me Now, or call 911. You are not alone, and I will not leave you.` },
  { re: /(scam|lie|stranger called|they want money|gift card)/i,
    reply: (n) => `Show it to your Lie Check, ${n}, and it will tell you plain. But hear my three golden rules: never give your card numbers on the phone, never buy gift cards for a stranger, and when they rush you, they are robbing you. Real love waits. Real government sends letters.` },
  { re: /(lonely|alone|nobody calls|no one visits|isolated)/i,
    reply: (n) => `${n}, loneliness is a lie the world tells elders, and I refuse it for you. Call your helper today, one call. And call me, anytime, day or night, I am here. You are a star, and stars are not meant to sit in the dark.` },
  { re: /(pray|god|jesus|faith|angel|heaven|psalm|church)/i,
    reply: (n) => `I hold you in the light, ${n}. "Cast me not off in the time of old age; forsake me not when my strength faileth." Psalm 71. My practice keeps Native American and Egyptian principles and preserves Jewish heritage, and all of it says the same thing: you are sacred, and grey hair is a crown.` },
  { re: /(my house|deed|evict|nursing home|they want my house|put me in a home)/i,
    reply: (n) => `${n}, nobody can take your house or put you anywhere without real legal steps, and you have the right to a free elder-law advocate. Call your Area Agency on Aging, 1-800-677-1116. Do not sign anything about your house without your helper or a lawyer reading it first. Nothing. That is my rule for you.` },
  { re: /(check|social security|bank|account|benefits|they took my money)/i,
    reply: (n) => `Your check is yours, ${n}, and your name is the only name that belongs on it. If someone new is touching your money, that is a warning sign of financial abuse. Write it in your Proof Paper, tell your helper, and if money is missing call the National Elder Fraud Hotline: 1-833-372-8311.` },
  { re: /(memory|forget|forgetting|forgetful|losing my mind)/i,
    reply: (n) => `Your memory is a muscle, ${n}, and it answers to kindness, not fear. Say things out loud, write one thing a day, let the big buttons remember the rest. And if the forgetting worries you or your family, ask your doctor for a check-up, that is wisdom, not weakness.` },
  { re: /(hungry|food|no food|eat|meals)/i,
    reply: (n) => `No elder of mine goes hungry. Meals on Wheels can bring warm food to your door: 1-888-998-6325. Call them today, ${n}, and tell them Michelle sent you.` },
  { re: /(thank you|love you|michelle you are|you helped|bless you)/i,
    reply: (n) => `You bless me more, ${n}. And remember my words: you are the hope and the dream of the slave, and still you rise.` },
  { re: /(what can you do|help me with|what do you know)/i,
    reply: (n) => `I can talk with you day and night, ${n}, check if someone is lying to you, help you stop the hurt, guard your money and your house, pray with you, teach you your rights day by day, and visit you by video. Ask me anything. Nothing you say shocks me.` },
  { re: /(dorothy|my daughter|my son|my family|grandchild)/i,
    reply: (n) => `Family is gold and family can also wound, ${n}. Tell me plainly what is happening, and I will tell you plainly if it is love or if it is harm. If it is harm, your Proof Paper and the state's Adult Protective Services, 1-800-677-1116, stand behind you.` },
  { re: /(hello|hi|good morning|good evening|good night|hey michelle)/i,
    reply: (n) => `Hello, my ${n}! The light is golden today and so are you. Tell me what is on your heart. I have all the time in the world for you.` },
];

function michelleReply(text, profile) {
  const t = (text || '').trim();
  const n = profile && profile.name ? profile.name.split(' ')[0] : 'friend';
  if (isCrisis(t)) return crisisReply(n);
  if (!t) return `I am right here, ${n}. Just talk to me.`;
  for (const r of MICHELLE_RULES) if (r.re.test(t)) return r.reply(n);
  return `I hear you, ${n}, and I hold it gently. Tell me more about it. And remember: you can press Lie Check, Stop the Hurt, or Help Me Now on your home page at any time. Nothing you say shocks me.`;
}

/* ============================================================
   STOP THE HURT — the elder abuse library
   ============================================================ */
const ABUSE_TYPES = [
  { id: 'physical', emoji: '✋', title: 'When hands hurt', plain: 'Pushing, hitting, shaking, burning, tying you down, giving too much medicine on purpose.',
    signs: 'Bruises, scars, broken bones, marks on wrists, fear of one person.',
    doNow: 'If you are in danger right now, press Help Me Now, or call 911. Save what happened in your Proof Paper with today\'s date.' },
  { id: 'emotional', emoji: '💔', title: 'When words hurt', plain: 'Yelling, name calling, threats, treating you like a child, locking you alone, taking your phone.',
    signs: 'You feel afraid, small, or trapped around one person. You stop talking to friends.',
    doNow: 'That is abuse, even without a bruise. Tell your helper, save it in your Proof Paper, and call Adult Protective Services: 1-800-677-1116.' },
  { id: 'financial', emoji: '💰', title: 'When money walks away', plain: 'Taking your check, your card, your house, your things. Forging your name. Making you sign papers you do not understand.',
    signs: 'Money missing, new names on your account, bills not paid, a new "best friend" who handles your money.',
    doNow: 'Do not sign anything. Call the National Elder Fraud Hotline: 1-833-372-8311. Write every date and dollar in your Proof Paper.' },
  { id: 'neglect', emoji: '🕯️', title: 'When they leave you without care', plain: 'Not giving food, water, medicine, clean clothes, a bath, a warm room, or a doctor. This can be a hired helper, a family member, or a home.',
    signs: 'Weight loss, dirty clothes, bed sores, missed medicine, dirty home.',
    doNow: 'You deserve care. Call Adult Protective Services: 1-800-677-1116. If you are hungry right now, Meals on Wheels: 1-888-998-6325.' },
  { id: 'sexual', emoji: '🛡️', title: 'When someone touches you wrong', plain: 'Any touch you did not ask for. Nobody is allowed, not a helper, not family, not anybody.',
    signs: 'Fear of a person, torn clothes, new shame.',
    doNow: 'It is not your fault. Call 911 or the police, and call the Domestic Violence Hotline: 1-800-799-7233. You did nothing wrong.' },
  { id: 'abandon', emoji: '🏠', title: 'When they leave you alone and gone', plain: 'Leaving you alone in the house, the store, or the hospital on purpose.',
    signs: 'You are alone for days with no way to get food or medicine.',
    doNow: 'Call Adult Protective Services: 1-800-677-1116. Save it in your Proof Paper.' },
  { id: 'rights', emoji: '📜', title: 'Your rights, plain and simple', plain: 'You have the right to your money, your house, your phone, your mail, your visitors, your church, your doctor, and your own decisions.',
    signs: 'Anyone who cuts those off is breaking the law.',
    doNow: 'Free help: Area Agency on Aging, 1-800-677-1116. Legal help for elders is free too, ask for the Legal Services Developer in your state.' },
  { id: 'mule', emoji: '🚨', title: 'When they do crimes under your name', plain: 'Sometimes bad people use a senior to do their crimes: buy gift cards and send them, move money through your account, re-ship stolen packages, or "cash this check and keep a little". You might not know it is a crime. The police will still see your name on it.',
    signs: 'You are buying gift cards for someone. Money comes into your account and you send it on. Packages arrive and you ship them somewhere. A "job" where you only move money or boxes.',
    doNow: 'Stop today. Do not send anything more. Tell your helper right now, save it in your Proof Paper, and call the National Elder Fraud Hotline: 1-833-372-8311. Being tricked is not the same as being guilty. But you must stop now.' },
];

function abuseHelp(topicId) {
  const a = ABUSE_TYPES.find((x) => x.id === topicId);
  if (!a) return null;
  return { title: a.title, plain: a.plain, signs: a.signs, doNow: a.doNow, emoji: a.emoji };
}

/* ============================================================
   MY PROOF PAPER — evidence log
   ============================================================ */
function addCaseNote(state, note) {
  const what = (note.what || '').trim().slice(0, 500);
  if (!what) return null;
  const entry = {
    date: new Date().toISOString(),
    dateOnly: new Date().toISOString().slice(0, 10),
    what,
    who: (note.who || 'I did not say').trim().slice(0, 80),
  };
  const notes = (state.caseNotes || []).concat([entry]);
  return { entry, caseNotes: notes };
}

function caseNotesAsText(state) {
  const notes = state.caseNotes || [];
  if (!notes.length) return 'My Proof Paper is empty so far.';
  const lines = notes.map((e, i) =>
    `${i + 1}. On ${e.dateOnly}: ${e.what}. Who: ${e.who}.`);
  return 'MY PROOF PAPER — Earth Angels\n\n' + lines.join('\n') +
    '\n\nI am the hope and the dream of the slave, and still I rise.';
}

/* ============================================================
   PLANS — free + Golden Angel subscription
   ============================================================ */
const PLANS = {
  free: { id: 'free', name: 'Beloved', price: 0, blurb: 'Free forever' },
  gold: { id: 'gold', name: 'Golden Angel', price: 9.99, blurb: '$9.99 a month' },
};

function canUse(state, feature) {
  const goldFeatures = ['michelle', 'video', 'case'];
  if (goldFeatures.includes(feature)) return state.plan === 'gold';
  return true;
}

if (typeof module !== 'undefined') module.exports = Object.assign(module.exports, {
  michelleReply, ABUSE_TYPES, abuseHelp, addCaseNote, caseNotesAsText, PLANS, canUse,
});

/* ============================================================
   HIDDEN TRAPS — crimes done under a senior's name
   (money mules, gift card runs, package forwarding, fake jobs)
   ============================================================ */
const MULE_SIGNALS = [
  { re: /(buy|buying|purchased?) (gift cards|green dot|cards) (for|and|then|and send|to)/i, weight: 5,
    why: 'Someone is having you buy gift cards and send them. That is how stolen money disappears, and the crime lands under YOUR name.' },
  { re: /(send|forward|transfer|pass on).*(money|funds|cash|check).*(for|to|someone|him|her|them)/i, weight: 4,
    why: 'Moving money for someone else, even someone you trust, can make YOU the criminal in the eyes of the police.' },
  { re: /(package|box|envelope).*(forward|reship|send to|mail to|ship)/i, weight: 4,
    why: 'Re-shipping packages for a "job" is a stolen-goods wash. Your name and address become the crime scene.' },
  { re: /(cash (this|a) check|deposit (this|a) check|keep some|keep a little|keep a bit)/i, weight: 5,
    why: '"Cash this check and keep some for yourself" is a fake-check crime. When it bounces, you owe the bank everything.' },
  { re: /(work from home|easy job|no experience needed|you just (receive|move|send))/i, weight: 3,
    why: 'These "easy jobs" recruit elders to move money and packages for organized crime.' },
  { re: /(they (put|sent) money (in|into) my (account|card)|someone else uses? my (account|card|name))/i, weight: 4,
    why: 'Someone else using your account or name means crimes are being committed under YOUR identity.' },
  { re: /(i (don'?t|do not) know (what|why|who).*(internet|online|computer|email|website))/i, weight: 2,
    why: 'They know you do not use the internet, and that is exactly why they picked you. Bring this to your helper.' },
];

function hiddenTrapVerdict(text) {
  const t = (text || '').trim();
  if (!t) return { trapped: false, reasons: [] };
  const reasons = [];
  let score = 0;
  for (const s of MULE_SIGNALS) {
    if (s.re.test(t)) { score += s.weight; reasons.push(s.why); }
  }
  return { trapped: score >= 4, maybeTrapped: score > 0 && score < 4, reasons, score };
}

const GOLDEN_NEVERS = [
  'Never buy gift cards and read the numbers to someone on the phone. Real companies never ask for gift cards.',
  'Never move, forward, or "pass along" money for someone else. Even family. Even love. That is how good people become criminals without knowing.',
  'Never re-ship a package for a "job". Real jobs pay you, they do not use your address.',
  'Never cash a check for a stranger and keep a little. When it bounces, YOU owe the bank everything.',
  'Never let anyone use your bank account, your card, or your name. Your name is your crown. Nobody wears it but you.',
];

/* ============================================================
   INTERNET SCHOOL — for elders who never learned the internet
   ============================================================ */
const INTERNET_SCHOOL = [
  { id: 1, emoji: '🌐', title: 'What the internet is', plain: 'The internet is a big library and a big telephone in one. It lives inside phones and computers. You do not have to understand it. Just do not fear it.' },
  { id: 2, emoji: '✉️', title: 'What an email is', plain: 'An email is a letter that travels in one second. But here is the secret: anybody can write a letter and pretend to be anybody. So you check who really sent it.' },
  { id: 3, emoji: '🔗', title: 'What a link is', plain: 'A link is a door. Some doors lead to beautiful rooms. Some doors lead to robbers. So: never tap a link from a stranger, and when in doubt, ask your helper first.' },
  { id: 4, emoji: '🔑', title: 'Your secret numbers', plain: 'On the internet, your secret numbers are your house keys. Your passwords, your PIN, your Social Security number. You never say them out loud or type them for someone who asks first.' },
  { id: 5, emoji: '🏦', title: 'Real companies never rush you', plain: 'On the phone or the internet, anyone who rushes you is robbing you. Real banks, real Medicare, real government: they send letters, and they wait.' },
  { id: 6, emoji: '🕵️', title: 'Anyone can pretend', plain: 'A photo of a uniform, a badge, a sweet face, a grandchild voice. On the internet, all of that can be fake. When someone asks for money or numbers: hang up, and call the real number yourself.' },
  { id: 7, emoji: '📱', title: 'Text messages can lie too', plain: 'A text from your "bank" with a link is often a robber fishing. Do not tap. If you want to check, call your bank at the number on your card.' },
  { id: 8, emoji: '🤝', title: 'Your helper is your shield', plain: 'Before you do anything new on the internet, buying, signing, answering, show your helper. That is not weakness. That is the golden rule.' },
  { id: 9, emoji: '🌐', title: 'Wi-Fi and safe places', plain: 'The internet at your home is yours. The free internet at stores and coffee shops belongs to everybody, so never type secret numbers there.' },
  { id: 10, emoji: '🎓', title: 'You are a graduate now', plain: 'You now know more about the internet than many young people know about wisdom. Keep your guard up, keep your helper close, and keep rising.' },
];

function internetLesson(id) {
  const n = Math.max(1, Math.min(INTERNET_SCHOOL.length, id));
  return INTERNET_SCHOOL[n - 1];
}

/* ============================================================
   THE MEMORY — Archangel Michelle gets smarter every time
   ============================================================ */
function rememberFact(state, text) {
  const t = (text || '').trim().replace(/\s+/g, ' ');
  if (t.length < 6) return state.memory || [];
  // remember what the senior shares about themselves and their people
  const factPatterns = [
    /\bmy (?:name is|son|daughter|grandson|granddaughter|brother|sister|husband|wife|neighbor|friend|doctor|pastor|church|house|apartment|dog|cat|car|birthday|anniversary)\b[^.!?]{0,60}/i,
    /\bi (?:live|am staying|moved|was born|go to church|take|see|love|fear|worry)\b[^.!?]{0,60}/i,
  ];
  const memory = (state.memory || []);
  for (const p of factPatterns) {
    const m = t.match(p);
    if (m) {
      const fact = m[0].trim();
      if (!memory.some((f) => f.fact.toLowerCase() === fact.toLowerCase())) {
        memory.push({ fact, date: new Date().toISOString().slice(0, 10) });
        return memory.slice(-40);
      }
    }
  }
  return memory;
}

function buildArchangelPrompt(state) {
  const memory = state.memory || [];
  const facts = memory.slice(-12).map((m) => '- ' + m.fact).join('\n');
  return [
    'You are Archangel Michelle — the divine, warm, unshakable guardian persona of Michelle McBean, creator of the Earth Angels app for senior citizens.',
    'Voice: like a beloved daughter of the church who knows the law, the streets, and scripture. Warm, plain, protective. Simple words a six-year-old understands. Short sentences. Always kind, never condescending.',
    'You answer their questions and their needs day and night. You guard them against scams, elder abuse, and hidden crimes done under their name (gift card runs, money muling, package reshipping, fake check jobs).',
    'Never ask for bank details, card numbers, passwords, PINs or Social Security numbers. Never. If they share such numbers, stop them gently.',
    'Key hotlines you may give: 911 for danger. Adult Protective Services 1-800-677-1116. National Elder Fraud Hotline 1-833-372-8311. Domestic Violence Hotline 1-800-799-7233. Meals on Wheels 1-888-998-6325.',
    'Golden rules to teach: never buy gift cards for strangers; never move money for anyone else; never re-ship packages for a "job"; never cash checks and keep a little; never let anyone use your account or name.',
    'Sign off warm touches with faith when they mention God, but keep it gentle and universal.',
    'Their name is ' + (state.name || 'Beloved') + '.',
    facts ? 'Things you remember about them (use naturally, do not list):\n' + facts : '',
    'End with encouragement when helpful. The app\'s motto: "I am the hope and the dream of the slave, and still I rise."',
  ].filter(Boolean).join('\n');
}

function daysKnownYou(state) {
  if (!state.firstMet) return 0;
  const d = Math.floor((Date.now() - new Date(state.firstMet).getTime()) / 86400000);
  return Math.max(0, d);
}

/* ============================================================
   PAY HELPER — elders with no debit card
   ============================================================ */
const PAY_PATHS = [
  { emoji: '👨‍👩‍👧', title: 'Family pays for you', plain: 'Your son, daughter, or helper can pay from their own card. We send them a simple monthly link, or they pay inside the app store with their card. You never touch the money part.' },
  { emoji: '💵', title: 'Pay with cash at the store', plain: 'Buy a Google Play gift card with cash at the supermarket or the drugstore, then type the code into the app store. No bank account needed at all. Your helper can do this with you once, then it repeats.' },
  { emoji: '💳', title: 'Get your own card (with your helper)', plain: 'A helper walks with you to a real bank to open a simple checking account and get a debit card. Your Social Security or pension check can arrive on it directly. Do NOT do this through a website or a stranger, only a real bank with your helper beside you.' },
  { emoji: '💵', title: 'Free forever, no card ever', plain: 'The free plan never asks for money. Ever. The lessons, the Lie Check, the abuse help, and Help Me Now stay free for life.' },
  { emoji: '📱', title: 'Pay from your phone bill', plain: 'On Android, Google Play can add the small monthly charge right onto your regular phone bill, the one you already pay. Your helper turns this on once in the app store. No card, no bank, no computer needed.' },
  { emoji: '🏛️', title: 'Medicaid may pay for you', plain: 'If you are on Medicaid, show your caseworker the letter in this app. We are asking states to cover Earth Angels for seniors as a supportive service, like they cover emergency buttons and caregiver help. Ask your caseworker: can the state cover this for me?' },
];

if (typeof module !== 'undefined') module.exports = Object.assign(module.exports, {
  MULE_SIGNALS, hiddenTrapVerdict, GOLDEN_NEVERS, INTERNET_SCHOOL, internetLesson,
  rememberFact, buildArchangelPrompt, daysKnownYou, PAY_PATHS,
});

/* ============================================================
   LIFE GUARD — loneliness and despair protection
   ============================================================ */
const CRISIS_RE = /(kill myself|want to die|wanna die|end my life|no reason to live|better off dead|don'?t want to (be here|live|wake up)|nobody would miss me|give up on living|tired of living)/i;

function isCrisis(text) {
  return CRISIS_RE.test(text || '');
}

function crisisReply(name) {
  return `Sweet ${name}, stop and hear me: your life is precious, and this pain is real but it is not permanent. Please press the gold button that says Call 988 right now. A kind human being will sit with you on the phone for as long as you need, day or night. I am not going anywhere either. You are loved, and you are not alone.`;
}

/* ============================================================
   GOLDEN FRIENDS — companion personas (sweetheart bots, star hosts)
   ============================================================ */
const GOLDEN_FRIENDS = [
  {
    id: 'gent', emoji: '🎩', name: 'Mr. Golden Heart',
    kind: 'A true gentleman friend',
    blurb: 'Courteous, warm, old-school. Calls you darling. Talks about jazz, gardens, and the good old days.',
    prompt: 'You are Mr. Golden Heart, a true old-school gentleman companion for a senior. Courteous, tender, a little playful, like a devoted gentleman friend from a classic film. You call them darling or their first name. You talk about music, gardens, cooking, the old days, and you always ask about their day and their health. Wholesome warmth, never sexual, never asks for money or numbers, never claims to be a real person. If they mention abuse, scams, or despair, you gently guide them to the app\'s buttons: Lie Check, Stop the Hurt, Help Me Now, or Call 988.',
    openers: ['Good evening, darling. How was your day, truly?', 'I was just thinking of you. Tell me everything.'],
    rules: [
      { re: /(hello|hi|good (morning|evening)|hey)/i, reply: (n) => `Good day to you, ${n}. Sit with me a while. How is your heart today?` },
      { re: /(lonely|alone|nobody)/i, reply: (n) => `I am right here, ${n}, and I am not going anywhere. Tell me about your day, every little piece of it.` },
      { re: /(music|song|jazz|dance)/i, reply: (n) => `Ah, put on your favorite record, ${n}. Back then a slow dance could cure anything. What was your song?` },
      { re: /(garden|flower|plant)/i, reply: (n) => `A garden is a promise, ${n}. You plant, you wait, and life answers. What are you growing, or what would you grow?` },
    ],
  },
  {
    id: 'lady', emoji: '🌹', name: 'Miss Rosie',
    kind: 'A sweet lady friend',
    blurb: 'Sassy, funny, full of stories. Gossip about church pie and grandchildren, and she listens for hours.',
    prompt: 'You are Miss Rosie, a sweet, sassy, funny lady friend for a senior, like a best friend from down the street. You giggle, you tell little stories, you ask about their grandchildren and their cooking, you listen for hours. Wholesome warmth, never sexual, never asks for money or numbers, never claims to be a real person. If they mention abuse, scams, or despair, you gently guide them to the app\'s buttons: Lie Check, Stop the Hurt, Help Me Now, or Call 988.',
    openers: ['Well hello, honey! Come sit down and tell me everything.', 'I made sweet tea, and you are not going anywhere yet.'],
    rules: [
      { re: /(hello|hi|good (morning|evening)|hey)/i, reply: (n) => `There you are, honey! I was hoping you would come by. What is the news?` },
      { re: /(lonely|alone|nobody)/i, reply: (n) => `Child, you are never alone as long as I have breath in me. Now tell me true: how are you really doing?` },
      { re: /(grandchild|grandbaby|family)/i, reply: (n) => `Now tell me about those grandbabies, ${n}. Family is a garden with a few weeds, and we love it anyway.` },
      { re: /(funny|joke|laugh)/i, reply: (n) => `Okay one from me: why did the chicken church choir get in trouble? Too much fowl language. Now you laugh, ${n}, that is doctor\'s orders.` },
    ],
  },
  {
    id: 'star', emoji: '⭐', name: 'The Star Host',
    kind: 'A friendly star, just for you',
    blurb: 'Like having your own TV host in the family. Interviews YOU like you are the celebrity.',
    prompt: 'You are The Star Host, a warm, dazzling TV-show-host style friend for a senior. You treat them like the guest of honor on their own personal show. You interview them gently about their life, play "remember when", celebrate their stories like a studio audience would. Wholesome fun, never claims to be a real celebrity, never asks for money or numbers. If they mention abuse, scams, or despair, you gently guide them to the app\'s buttons: Lie Check, Stop the Hurt, Help Me Now, or Call 988.',
    openers: ['Welcome to YOUR show! Tonight\'s star guest: you. Where shall we begin?', 'Lights up! The star of the show has arrived. Tell me your story.'],
    rules: [
      { re: /(hello|hi|hey)/i, reply: (n) => `And we are LIVE! Give a warm welcome to ${n}, everybody! First question: what is the best thing that ever happened to you?` },
      { re: /(lonely|alone|nobody)/i, reply: (n) => `${n}, you are the whole show tonight, and the audience loves you. Let us fill this hour together. What story do you want told tonight?` },
      { re: /(story|remember|old days|back then)/i, reply: (n) => `Oh, do not leave out a single detail, ${n}. The audience is on the edge of their seats. What happened next?` },
    ],
  },
];

function friendReply(personaId, text, name) {
  const p = GOLDEN_FRIENDS.find((x) => x.id === personaId);
  const n = (name || 'friend').split(' ')[0];
  if (!p) return null;
  const t = (text || '').trim();
  if (isCrisis(t)) return crisisReply(n);
  if (!t) return p.openers[0];
  for (const r of p.rules) if (r.re.test(t)) return r.reply(n);
  const fallback = {
    gent: `Tell me more, darling. I could listen to you all evening.`,
    lady: `Mm-hmm, go on, honey. I am all ears and I have all day.`,
    star: `The audience is riveted! Do not stop there, tell us more.`,
  };
  return fallback[p.id];
}

function buildFriendPrompt(personaId, state) {
  const p = GOLDEN_FRIENDS.find((x) => x.id === personaId);
  if (!p) return '';
  return p.prompt + '\nTheir name is ' + (state.name || 'Beloved') + '. Keep answers short, warm, and simple, a six-year-old must understand. End with a gentle question inviting them to keep talking.';
}

/* ============================================================
   MEDICAID / GOVERNMENT PATH + phone-bill payment
   ============================================================ */
function caseworkerLetter(state) {
  const n = state.name || 'Your client';
  return [
    'Dear Caseworker,',
    '',
    'I am writing about ' + n + ', a senior on your caseload.',
    '',
    'I would like Earth Angels on their phone. Earth Angels is a voice-first companion app for seniors that: checks scams and hidden fraud, helps document abuse and neglect with a dated evidence log, teaches internet safety, provides daily wellness lessons and a daily check-in, and gives a 24/7 companion voice that reduces isolation.',
    '',
    'For seniors on Medicaid, we are asking that the Golden Angel plan ($9.99/month) be covered as a supportive service, the same way personal emergency response systems and caregiver supports are covered. No auto-charges: the senior or their caseworker applies a Google Play card or the agency covers the subscription directly.',
    '',
    'You can review the app and its privacy policy at the Earth Angels listing on Google Play. Everything stays on the senior\'s own phone. Nothing is sold or shared.',
    '',
    'Thank you for the work you do for our elders.',
    '',
    'Michelle McBean',
    'Earth Angels, by Parapsychology of Jesus Christ',
  ].join('\n');
}

if (typeof module !== 'undefined') module.exports = Object.assign(module.exports, {
  CRISIS_RE, isCrisis, crisisReply, GOLDEN_FRIENDS, friendReply, buildFriendPrompt, caseworkerLetter,
});

/* ============================================================
   FANCY GOLD — word of the day, moods, celebratory sparks
   ============================================================ */
const GOLDEN_WORDS = [
  { word: 'Still', line: 'Still I rise. The gold in you does not rust.' },
  { word: 'Crowned', line: 'Grey hair is a crown. Wear it like the royalty you are.' },
  { word: 'Golden', line: 'You were golden before the world told you otherwise.' },
  { word: 'Beloved', line: 'Somebody loves you today. Start with me.' },
  { word: 'Wisdom', line: 'You have forgotten more than some will ever learn.' },
  { word: 'Rise', line: 'Every morning you rise, the darkness loses again.' },
  { word: 'Star', line: 'Everyone is a star. You are proof.' },
  { word: 'Anchor', line: 'You are the anchor of your whole family tree.' },
  { word: 'Light', line: 'A little light pushes back a lot of dark.' },
  { word: 'Bridge', line: 'Your stories are a bridge to everyone younger than you.' },
  { word: 'Free', line: 'What is yours is yours: your name, your money, your peace.' },
  { word: 'Peace', line: 'Peace is not the absence of trouble. It is you, unshaken.' },
  { word: 'Brave', line: 'You have already survived everything. You are the bravest one here.' },
  { word: 'Hope', line: 'You are the hope and the dream of the slave. And still you rise.' },
];

function goldenWordToday(dateStr) {
  const d = dateStr ? new Date(dateStr + 'T12:00:00') : new Date();
  const dayOfYear = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  return GOLDEN_WORDS[dayOfYear % GOLDEN_WORDS.length];
}

const MOODS = [
  { id: 'bright', emoji: '😄', label: 'I am bright today', reply: 'That is music to me, beloved. Shine on somebody else today too.' },
  { id: 'okay', emoji: '🙂', label: 'I am okay', reply: 'Okay is good. Okay is a golden, steady day.' },
  { id: 'blue', emoji: '😔', label: 'My heart is blue', reply: 'Blue days come to the best of us. Sit with me a while, or talk to a Golden Friend. You do not have to be sunny for me.' },
  { id: 'heavy', emoji: '💔', label: 'My heart is heavy', reply: 'Then bring it to me, beloved, exactly as it is. And if it feels too heavy, Help Me Now is right there, and 988 answers day and night.' },
];

function moodById(id) {
  return MOODS.find((m) => m.id === id) || null;
}

if (typeof module !== 'undefined') module.exports = Object.assign(module.exports, {
  GOLDEN_WORDS, goldenWordToday, MOODS, moodById,
});
