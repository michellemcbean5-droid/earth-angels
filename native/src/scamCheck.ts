// Billionaire Earth Angels — on-device scam word-check.
//
// This is a plain rules engine that runs on the phone. It reads the words
// in a message, letter, post, or link and looks for warning signs that
// scammers use again and again. It is NOT artificial intelligence, it
// never sends anything anywhere, and it cannot see photos or know who
// really sent a message. It only reads the words you give it.

export type ScamLevel = 'safe' | 'caution' | 'likely';

export interface ScamVerdict {
  level: ScamLevel;
  /** Big plain headline: LOOKS SAFE / BE CAREFUL / LIKELY A SCAM */
  headline: string;
  /** How many warning points the words earned. */
  score: number;
  /** Plain-language reasons, one per warning sign found. */
  reasons: string[];
  /** Links found in the words, exactly as written. */
  links: string[];
}

interface Rule {
  pattern: RegExp;
  points: number;
  reason: string;
}

const TEXT_RULES: Rule[] = [
  {
    pattern: /\bgift cards?\b|\bitunes card\b|\bsteam card\b|\bgoogle play card\b|\bprepaid card\b/i,
    points: 3,
    reason:
      'It asks for gift cards or prepaid cards. Real banks, real police, and real helpers NEVER take gift cards.',
  },
  {
    pattern: /\bwestern union\b|\bmoneygram\b|\bwire (the )?money\b|\bwire transfer\b|\bbitcoin (atm|machine)\b/i,
    points: 3,
    reason:
      'It asks you to wire money or use a Bitcoin machine. Sent money like that is almost impossible to get back.',
  },
  {
    pattern: /\b(processing|release|handling|delivery|clearance|customs) fee\b|\bpay (a|the|this) fee (first|before|upfront)\b|\bupfront fee\b/i,
    points: 3,
    reason:
      'It asks you to pay a fee before you get money or a prize. Real prizes and real help never charge a fee first.',
  },
  {
    pattern: /\barrest warrant\b|\bwarrant for your arrest\b|\byou will be arrested\b/i,
    points: 3,
    reason:
      'It threatens you with arrest. Real police do not call or write to demand money to stop an arrest.',
  },
  {
    pattern: /\bsocial security\b[^.]{0,40}\b(suspend|suspended|block|blocked|freeze|frozen|verify|arrest)\b/i,
    points: 3,
    reason:
      'It says your Social Security is suspended or blocked. That is never true — Social Security numbers are never suspended.',
  },
  {
    pattern: /\bsend me the code\b|\bshare (your|the) code\b|\b(verification|security|one[- ]time) code\b[^.]{0,40}\b(send|share|tell|give|enter)\b|\bcode we sent\b[^.]{0,40}\b(send|share|tell|give)\b/i,
    points: 3,
    reason:
      'It asks for a code that was sent to your phone. Those codes are only for you — nobody real ever needs yours.',
  },
  {
    pattern: /\byour (password|pin)\b|\bshare your (password|pin)\b|\b(password|pin) (is|number)\b/i,
    points: 2,
    reason:
      'It asks about your password or PIN. Real banks and helpers never ask for them — ever.',
  },
  {
    pattern: /\b(irs|internal revenue service)\b/i,
    points: 2,
    reason:
      'It claims to be the IRS. The IRS does not call, text, or email to demand payment right away.',
  },
  {
    pattern: /\b(bank|microsoft|apple|amazon|paypal|netflix|chase) (security|fraud|support|refund) (team|department|dept)\b/i,
    points: 2,
    reason:
      'It claims to be a company security or support team. Scammers copy company names to sound real.',
  },
  {
    pattern: /\byou (have )?won\b|\blottery\b|\bsweepstakes\b|\bclaim your (prize|reward|winnings)\b|\bchosen winner\b|\bselected to receive\b/i,
    points: 2,
    reason:
      'It says you won a prize or lottery. You cannot win a contest you never entered.',
  },
  {
    pattern: /\binheritance\b|\bnext of kin\b|\bdeceased (customer|client|relative)\b|\bmillions? of (dollars|usd)\b|\bbarrister\b/i,
    points: 2,
    reason:
      'It talks about an inheritance or millions of dollars from a stranger. That story is a very old scam.',
  },
  {
    pattern: /\bdo not tell (anyone|your|the|him|her)\b|\bkeep (this|it) (a )?secret\b|\bdon'?t tell (anyone|your family)\b/i,
    points: 2,
    reason:
      'It tells you to keep it secret. Scammers say that so nobody who loves you can warn you.',
  },
  {
    pattern: /\bguaranteed (income|money|returns?|profit)\b|\bdouble your money\b|\bno risk\b[^.]{0,20}\binvest/i,
    points: 2,
    reason: 'It promises guaranteed or doubled money. Real earnings are never guaranteed.',
  },
  {
    pattern: /\bact now\b|\bwithin (12|24|48) hours\b|\baccount will be (closed|frozen|suspended|terminated|deleted)\b|\bfinal (warning|notice)\b|\bimmediately or\b/i,
    points: 1,
    reason:
      'It rushes you — "act now or else." Rushing is a trick. Real helpers give you time to think.',
  },
  {
    pattern: /\bsend (me|us) (the )?money\b|\bwire me\b|\bsend \$\s?\d/i,
    points: 1,
    reason: 'It asks you to send money. Always check who is really asking before any money moves.',
  },
];

const SHORTENER_HOSTS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'ow.ly',
  'buff.ly',
  's.id',
  'rebrand.ly',
];

// Brand names scammers copy, with the real addresses they truly use.
const BRANDS: { name: string; realHosts: string[] }[] = [
  { name: 'PayPal', realHosts: ['paypal.com'] },
  { name: 'Amazon', realHosts: ['amazon.com', 'amazon.co.uk'] },
  { name: 'Apple', realHosts: ['apple.com', 'icloud.com'] },
  { name: 'Microsoft', realHosts: ['microsoft.com', 'live.com', 'outlook.com'] },
  { name: 'Netflix', realHosts: ['netflix.com'] },
  { name: 'Chase Bank', realHosts: ['chase.com'] },
  { name: 'Wells Fargo', realHosts: ['wellsfargo.com'] },
  { name: 'Bank of America', realHosts: ['bankofamerica.com'] },
  { name: 'Social Security', realHosts: ['ssa.gov'] },
  { name: 'the IRS', realHosts: ['irs.gov'] },
];

function hostOf(url: string): string {
  const noScheme = url.replace(/^https?:\/\//i, '');
  const host = noScheme.split(/[/?#@]/)[0].split(':')[0].toLowerCase();
  return host;
}

function checkLink(url: string): { points: number; reasons: string[] } {
  const reasons: string[] = [];
  let points = 0;
  const host = hostOf(url);
  const lower = url.toLowerCase();

  if (SHORTENER_HOSTS.some((h) => host === h || host.endsWith('.' + h))) {
    points += 2;
    reasons.push(
      `The link "${url}" is a shortened link. Shortened links hide where they really go.`,
    );
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    points += 3;
    reasons.push(
      `The link "${url}" goes to a bare number address, not a company name. Real companies do not do that.`,
    );
  }

  if (host.includes('xn--')) {
    points += 2;
    reasons.push(
      `The link "${url}" uses trick letters that can look like a real company name but are not.`,
    );
  }

  if (url.includes('@') && url.indexOf('@') > url.indexOf('://') + 2) {
    points += 2;
    reasons.push(
      `The link "${url}" has an @ sign in it, which can hide the real address behind a fake one.`,
    );
  }

  for (const brand of BRANDS) {
    const key = brand.name.toLowerCase().replace(/^(the )/, '').replace(/ /g, '');
    const squashed = host.replace(/[^a-z0-9]/g, '');
    if (squashed.includes(key) && !brand.realHosts.some((h) => host === h || host.endsWith('.' + h))) {
      points += 3;
      reasons.push(
        `The link "${url}" pretends to be ${brand.name}, but its address is not ${brand.name}'s real address (${brand.realHosts.join(', ')}).`,
      );
    }
  }

  if (/\b(verify|secure|login|signin|sign-in|update|confirm|account)[-.]/.test(host) && points === 0) {
    points += 1;
    reasons.push(
      `The link "${url}" uses pushy words like "verify" or "login" in its address. Be careful with it.`,
    );
  }

  if (host.split('.').length >= 5) {
    points += 1;
    reasons.push(
      `The link "${url}" has an unusually long, tangled address. Real company addresses are short and simple.`,
    );
  }

  if (/^http:\/\//i.test(url) && /(login|pay|bank|account|verify)/i.test(url)) {
    points += 1;
    reasons.push(
      `The link "${url}" asks for private things but is not using a secure (https) address.`,
    );
  }

  return { points, reasons };
}

const LINK_PATTERN = /(https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+|\b(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|cutt\.ly|is\.gd|ow\.ly)\/[^\s<>"')\]]+)/gi;

export function checkText(raw: string): ScamVerdict {
  const text = (raw || '').trim();
  const reasons: string[] = [];
  let score = 0;

  for (const rule of TEXT_RULES) {
    if (rule.pattern.test(text)) {
      score += rule.points;
      reasons.push(rule.reason);
    }
  }

  const links = text.match(LINK_PATTERN) ?? [];
  for (const link of links) {
    const found = checkLink(link);
    score += found.points;
    reasons.push(...found.reasons);
  }

  let level: ScamLevel;
  let headline: string;
  if (score >= 5) {
    level = 'likely';
    headline = 'LIKELY A SCAM';
  } else if (score >= 2) {
    level = 'caution';
    headline = 'BE CAREFUL';
  } else {
    level = 'safe';
    headline = 'LOOKS SAFE';
  }

  return { level, headline, score, reasons, links };
}

/** One plain sentence that always travels with a verdict. */
export const CHECK_LIMITS =
  'This check reads only the words, right here on your phone. Nothing is sent anywhere. ' +
  'It cannot see photos, and it cannot know who really sent a message. When in doubt, ' +
  'call the real number on your bank card or ask someone you trust before you act.';
