// Billionaire Earth Angels — community help board data.
//
// Asks ("I NEED HELP") and offers ("I CAN HELP") live on this phone only,
// saved with AsyncStorage. Every post carries a ZIP code so neighbors can
// be matched by ZIP area. This is NOT GPS: nobody's exact place is known
// or shared, and ZIP codes never leave the phone.

import AsyncStorage from '@react-native-async-storage/async-storage';

export const POSTS_KEY = '@earthangels_posts';
export const RECEIPTS_KEY = '@earthangels_receipts';
export const MYZIP_KEY = '@earthangels_myzip';

export type PostKind = 'ask' | 'offer';

export interface HelpPost {
  id: string;
  kind: PostKind;
  /** Short line: what is needed or offered. */
  title: string;
  /** More words about it. */
  details: string;
  /** 5-digit ZIP of the poster. */
  zip: string;
  /** First name of the poster. */
  name: string;
  /** ISO date string. */
  createdAt: string;
  /** For asks: the help arrived and a receipt was made. */
  received?: boolean;
  /** Gentle word-check warnings saved with the post, if any. */
  caution?: string[];
  /** True for the clearly-labeled example posts seeded on first run. */
  example?: boolean;
}

export interface ThankYouReceipt {
  id: string;
  /** Title of the post this receipt answers. */
  postTitle: string;
  /** What was actually given or done. */
  whatWasGiven: string;
  /** First name of the person who helped. */
  giverName: string;
  /** First name of the person who received the help. */
  receiverName: string;
  /** The thank-you words, in the receiver's own words. */
  note: string;
  /** ISO date string. */
  date: string;
}

export function isValidZip(zip: string): boolean {
  return /^\d{5}$/.test(zip.trim());
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

const EXAMPLE_POSTS: HelpPost[] = [
  {
    id: 'example-1',
    kind: 'ask',
    title: 'Ride to the doctor on Tuesday',
    details: 'EXAMPLE POST. A neighbor needs a ride to a morning doctor visit and a ride back home.',
    zip: '86403',
    name: 'Example',
    createdAt: '2026-01-01T09:00:00.000Z',
    example: true,
  },
  {
    id: 'example-2',
    kind: 'offer',
    title: 'I can fix a leaky faucet',
    details: 'EXAMPLE POST. A neighbor offers simple home repairs, free, for elders nearby.',
    zip: '86404',
    name: 'Example',
    createdAt: '2026-01-01T09:00:00.000Z',
    example: true,
  },
  {
    id: 'example-3',
    kind: 'offer',
    title: 'Extra groceries to share',
    details: 'EXAMPLE POST. A neighbor has extra canned food and bread to share this week.',
    zip: '85003',
    name: 'Example',
    createdAt: '2026-01-01T09:00:00.000Z',
    example: true,
  },
];

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The screen still shows the change for this visit even if saving fails.
  }
}

/** Load posts. First run ever: seed the labeled examples once. */
export async function loadPosts(): Promise<HelpPost[]> {
  const saved = await readJson<HelpPost[]>(POSTS_KEY);
  if (saved) return saved;
  await writeJson(POSTS_KEY, EXAMPLE_POSTS);
  return EXAMPLE_POSTS;
}

export async function savePosts(posts: HelpPost[]): Promise<void> {
  await writeJson(POSTS_KEY, posts);
}

export async function loadReceipts(): Promise<ThankYouReceipt[]> {
  return (await readJson<ThankYouReceipt[]>(RECEIPTS_KEY)) ?? [];
}

export async function saveReceipts(receipts: ThankYouReceipt[]): Promise<void> {
  await writeJson(RECEIPTS_KEY, receipts);
}

export async function loadMyZip(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(MYZIP_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveMyZip(zip: string): Promise<void> {
  try {
    await AsyncStorage.setItem(MYZIP_KEY, zip);
  } catch {
    // The Near Me list still sorts for this visit.
  }
}

/**
 * How close two ZIP codes are, by their numbers only:
 * 0 = same ZIP, 1 = same first 3 numbers (same ZIP area),
 * 2 = same first number (same wide region), 3 = farther away.
 */
export function zipTier(mine: string, theirs: string): number {
  const a = mine.trim();
  const b = theirs.trim();
  if (a === b) return 0;
  if (a.slice(0, 3) === b.slice(0, 3)) return 1;
  if (a.slice(0, 1) === b.slice(0, 1)) return 2;
  return 3;
}

export function tierLabel(tier: number, theirs: string): string {
  switch (tier) {
    case 0:
      return 'Same ZIP as you';
    case 1:
      return `Same ZIP area — ZIP starts ${theirs.slice(0, 3)}, like yours`;
    case 2:
      return 'Same wide region — first ZIP number matches';
    default:
      return 'Farther away — different ZIP area';
  }
}

/** Sort posts nearest-first by ZIP area, newest first inside each area. */
export function sortByZipArea(posts: HelpPost[], myZip: string): HelpPost[] {
  return [...posts].sort((x, y) => {
    const byTier = zipTier(myZip, x.zip) - zipTier(myZip, y.zip);
    if (byTier !== 0) return byTier;
    return y.createdAt.localeCompare(x.createdAt);
  });
}

/** The receipt as plain words, ready to share or copy. */
export function receiptText(r: ThankYouReceipt): string {
  const day = new Date(r.date).toLocaleDateString();
  return [
    '⭐ THANK YOU — Billionaire Earth Angels ⭐',
    `What was given: ${r.whatWasGiven}`,
    `For: ${r.postTitle}`,
    `Given by: ${r.giverName}`,
    `Received by: ${r.receiverName}`,
    `Date: ${day}`,
    `"${r.note}"`,
    'Help received, with thanks. 💛',
  ].join('\n');
}
