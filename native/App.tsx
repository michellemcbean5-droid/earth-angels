import React, { useEffect, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHECK_LIMITS, checkText, type ScamVerdict } from './src/scamCheck';
import {
  isValidZip,
  loadMyZip,
  loadPosts,
  loadReceipts,
  newId,
  receiptText,
  saveMyZip,
  savePosts,
  saveReceipts,
  sortByZipArea,
  tierLabel,
  zipTier,
  type HelpPost,
  type PostKind,
  type ThankYouReceipt,
} from './src/community';

const FOOTER_TEXT = 'I am the hope and the dream of the slave, and still I rise';
const USER_KEY = '@earthangels_user';
const CHECKIN_KEY = '@earthangels_checkin';

type Screen =
  | 'signin'
  | 'home'
  | 'talk'
  | 'ask'
  | 'scam'
  | 'board'
  | 'post'
  | 'near'
  | 'receiptForm'
  | 'receipts'
  | 'receiptView'
  | 'lessons'
  | 'lessonDetail'
  | 'help'
  | 'checkin'
  | 'about';

const LESSON_TOPICS = [
  'You Are a Star',
  'Know Your Rights',
  'Spotting a Scam',
  'Your Money Stays Yours',
  'Talking to Family',
  'Staying Safe at Home',
  'Your Papers and Your Home',
  'Asking for Help Is Strength',
  'Your Health, Your Choices',
  'You Are Not Alone',
];

const LESSONS = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  title: LESSON_TOPICS[i % LESSON_TOPICS.length],
}));

function ListenButton() {
  const [note, setNote] = useState(false);
  return (
    <View>
      <TouchableOpacity
        style={styles.listenButton}
        onPress={() => setNote(true)}
        accessibilityLabel="Listen. Hear this screen read out loud."
      >
        <Text style={styles.listenText}>🔊 LISTEN</Text>
      </TouchableOpacity>
      {note && (
        <Text style={styles.listenNote}>
          In the full version, this button reads the whole screen out loud.
        </Text>
      )}
    </View>
  );
}

function Footer() {
  return (
    <View style={styles.footer}>
      <Text style={styles.footerText}>⭐ {FOOTER_TEXT} ⭐</Text>
    </View>
  );
}

interface BigButtonProps {
  emoji: string;
  label: string;
  onPress: () => void;
  danger?: boolean;
}

function BigButton({ emoji, label, onPress, danger }: BigButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.bigButton, danger ? styles.bigButtonDanger : null]}
      onPress={onPress}
      accessibilityLabel={label}
    >
      <Text style={styles.bigButtonEmoji}>{emoji}</Text>
      <Text style={[styles.bigButtonText, danger ? styles.bigButtonTextDanger : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function VerdictBox({ verdict }: { verdict: ScamVerdict }) {
  const boxStyle =
    verdict.level === 'likely'
      ? styles.verdictLikely
      : verdict.level === 'caution'
        ? styles.verdictCaution
        : styles.verdictSafe;
  const icon = verdict.level === 'likely' ? '🛑' : verdict.level === 'caution' ? '⚠️' : '✅';
  return (
    <View style={[styles.verdictBox, boxStyle]}>
      <Text style={styles.verdictHeadline}>
        {icon} {verdict.headline}
      </Text>
      {verdict.reasons.length === 0 ? (
        <Text style={styles.verdictReason}>
          No warning signs were found in these words. Still, only trust people you can check.
        </Text>
      ) : (
        verdict.reasons.map((reason, i) => (
          <Text key={i} style={styles.verdictReason}>
            • {reason}
          </Text>
        ))
      )}
      <Text style={styles.verdictLimits}>{CHECK_LIMITS}</Text>
    </View>
  );
}

interface PostCardProps {
  post: HelpPost;
  myZip?: string;
  onReceived?: (post: HelpPost) => void;
}

function PostCard({ post, myZip, onReceived }: PostCardProps) {
  const tier = myZip && isValidZip(myZip) ? zipTier(myZip, post.zip) : null;
  return (
    <View style={styles.postCard}>
      <Text style={styles.postKind}>
        {post.kind === 'ask' ? '🙏 NEEDS HELP' : '💛 CAN HELP'}
        {post.example ? '  •  EXAMPLE' : ''}
      </Text>
      <Text style={styles.postTitle}>{post.title}</Text>
      {!!post.details && <Text style={styles.postDetails}>{post.details}</Text>}
      <Text style={styles.postMeta}>
        {post.name} • ZIP {post.zip} • {new Date(post.createdAt).toLocaleDateString()}
      </Text>
      {tier !== null && <Text style={styles.postTier}>{tierLabel(tier, post.zip)}</Text>}
      {!!post.caution && post.caution.length > 0 && (
        <Text style={styles.postCaution}>
          ⚠️ Word-check note: read this post with care. Our checker found warning words in it.
        </Text>
      )}
      {post.kind === 'ask' &&
        (post.received ? (
          <Text style={styles.postReceived}>✅ Help received — thank-you receipt made 💛</Text>
        ) : (
          onReceived && (
            <BigButton
              emoji="✅"
              label="THE HELP ARRIVED"
              onPress={() => onReceived(post)}
            />
          )
        ))}
    </View>
  );
}

interface ScreenShellProps {
  title: string;
  onBack?: () => void;
  children: React.ReactNode;
}

function ScreenShell({ title, onBack, children }: ScreenShellProps) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#AEE7FF" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.appName}>⭐ Billionaire Earth Angels ⭐</Text>
        {onBack && (
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backText}>⬅ BACK</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.screenTitle}>{title}</Text>
        <ListenButton />
        {children}
        <Footer />
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('signin');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [userName, setUserName] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [lessonDay, setLessonDay] = useState(1);
  const [checkedIn, setCheckedIn] = useState(false);
  // Scam word-check
  const [scamText, setScamText] = useState('');
  const [scamVerdict, setScamVerdict] = useState<ScamVerdict | null>(null);
  // Community board
  const [posts, setPosts] = useState<HelpPost[]>([]);
  const [myZip, setMyZip] = useState('');
  const [zipDraft, setZipDraft] = useState('');
  const [postKind, setPostKind] = useState<PostKind>('ask');
  const [postTitle, setPostTitle] = useState('');
  const [postDetails, setPostDetails] = useState('');
  const [postZip, setPostZip] = useState('');
  const [postVerdict, setPostVerdict] = useState<ScamVerdict | null>(null);
  // Thank-you receipts
  const [receipts, setReceipts] = useState<ThankYouReceipt[]>([]);
  const [receiptPost, setReceiptPost] = useState<HelpPost | null>(null);
  const [givenWhat, setGivenWhat] = useState('');
  const [giverName, setGiverName] = useState('');
  const [thanksNote, setThanksNote] = useState('');
  const [currentReceipt, setCurrentReceipt] = useState<ThankYouReceipt | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(USER_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { name: string; pin: string };
          if (parsed.name) {
            setUserName(parsed.name);
            setScreen('home');
          }
        }
        const today = new Date().toDateString();
        const last = await AsyncStorage.getItem(CHECKIN_KEY);
        if (last === today) setCheckedIn(true);
      } catch {
        // If storage fails, the senior can still sign in fresh.
      }
      setPosts(await loadPosts());
      setReceipts(await loadReceipts());
      const zip = await loadMyZip();
      setMyZip(zip);
      setZipDraft(zip);
    })();
  }, []);

  const signIn = async () => {
    if (name.trim().length === 0) {
      Alert.alert('Your name', 'Please type your name first.');
      return;
    }
    if (pin.length !== 4) {
      Alert.alert('Your 4 numbers', 'Please type your 4 secret numbers.');
      return;
    }
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify({ name: name.trim(), pin }));
    } catch {
      // Continue anyway so the senior is never locked out.
    }
    setUserName(name.trim());
    setScreen('home');
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem(USER_KEY);
    } catch {
      // Nothing to undo.
    }
    setUserName('');
    setName('');
    setPin('');
    setScreen('signin');
  };

  const doCheckIn = async () => {
    try {
      await AsyncStorage.setItem(CHECKIN_KEY, new Date().toDateString());
    } catch {
      // The confirmation still shows.
    }
    setCheckedIn(true);
  };

  const askCompanion = () => {
    if (question.trim().length === 0) {
      setAnswer('Type or say your question first, then tap ASK.');
      return;
    }
    setAnswer(
      'I am your Earth Angels companion. In the full version I answer out loud, in short, clear sentences. ' +
        'Always remember: never share bank details, passwords, or codes with anyone — not even someone who says they are family or the bank.',
    );
  };

  const runScamCheck = () => {
    if (scamText.trim().length === 0) {
      Alert.alert('Nothing to check yet', 'Paste or type the words first, then tap CHECK THESE WORDS.');
      return;
    }
    setScamVerdict(checkText(scamText));
  };

  const openPostForm = (kind: PostKind) => {
    setPostKind(kind);
    setPostTitle('');
    setPostDetails('');
    setPostZip(myZip);
    setPostVerdict(null);
    setScreen('post');
  };

  const saveNewPost = async (verdict: ScamVerdict) => {
    const post: HelpPost = {
      id: newId(),
      kind: postKind,
      title: postTitle.trim(),
      details: postDetails.trim(),
      zip: postZip.trim(),
      name: userName || 'Angel',
      createdAt: new Date().toISOString(),
      caution: verdict.level === 'caution' ? verdict.reasons : undefined,
    };
    const next = [post, ...posts];
    setPosts(next);
    await savePosts(next);
    if (!myZip && isValidZip(postZip)) {
      setMyZip(postZip.trim());
      setZipDraft(postZip.trim());
      await saveMyZip(postZip.trim());
    }
    setPostVerdict(null);
    setScreen('board');
    Alert.alert(
      'Posted 💛',
      'Your post is on the Community Help board on this phone, with its ZIP area so neighbors can find it.',
    );
  };

  const submitPost = async (postAnyway: boolean) => {
    if (postTitle.trim().length === 0) {
      Alert.alert('One more thing', 'Please write what you need, or what you can give, in a few words.');
      return;
    }
    if (!isValidZip(postZip)) {
      Alert.alert('Your ZIP code', 'Please type your 5-number ZIP code, so neighbors near you can be matched.');
      return;
    }
    const verdict = checkText(`${postTitle}\n${postDetails}`);
    if (verdict.level === 'likely') {
      // Never posted. The words carry strong scam warning signs.
      setPostVerdict(verdict);
      return;
    }
    if (verdict.level === 'caution' && !postAnyway) {
      setPostVerdict(verdict);
      return;
    }
    await saveNewPost(verdict);
  };

  const startReceipt = (post: HelpPost) => {
    setReceiptPost(post);
    setGivenWhat('');
    setGiverName('');
    setThanksNote('');
    setScreen('receiptForm');
  };

  const makeReceipt = async () => {
    if (!receiptPost) return;
    if (givenWhat.trim().length === 0) {
      Alert.alert('One more thing', 'Please write what you received — a ride, groceries, a repair, anything.');
      return;
    }
    if (thanksNote.trim().length === 0) {
      Alert.alert('One more thing', 'Please write your thank-you words. They are the heart of the receipt.');
      return;
    }
    const receipt: ThankYouReceipt = {
      id: newId(),
      postTitle: receiptPost.title,
      whatWasGiven: givenWhat.trim(),
      giverName: giverName.trim() || 'A kind Angel',
      receiverName: userName || 'Me',
      note: thanksNote.trim(),
      date: new Date().toISOString(),
    };
    const nextReceipts = [receipt, ...receipts];
    setReceipts(nextReceipts);
    await saveReceipts(nextReceipts);
    const nextPosts = posts.map((p) => (p.id === receiptPost.id ? { ...p, received: true } : p));
    setPosts(nextPosts);
    await savePosts(nextPosts);
    setCurrentReceipt(receipt);
    setScreen('receiptView');
  };

  const shareReceipt = async (receipt: ThankYouReceipt) => {
    try {
      await Share.share({ message: receiptText(receipt) });
    } catch {
      // Sharing was closed; the receipt stays saved in the app.
    }
  };

  const saveZip = async () => {
    if (!isValidZip(zipDraft)) {
      Alert.alert('Your ZIP code', 'Please type your 5-number ZIP code.');
      return;
    }
    setMyZip(zipDraft.trim());
    await saveMyZip(zipDraft.trim());
    Alert.alert('Saved 💛', 'Near Me will now sort help by your ZIP area.');
  };

  if (screen === 'signin') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#AEE7FF" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.appName}>⭐ Billionaire Earth Angels ⭐</Text>
          <Text style={styles.screenTitle}>Welcome, Angel</Text>
          <ListenButton />
          <Text style={styles.body}>
            Type your name and your 4 secret numbers. That is all you need.
          </Text>
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Type your name"
            placeholderTextColor="#5A7A99"
            autoCapitalize="words"
          />
          <Text style={styles.label}>Your 4 secret numbers</Text>
          <TextInput
            style={styles.input}
            value={pin}
            onChangeText={(t) => setPin(t.replace(/[^0-9]/g, '').slice(0, 4))}
            placeholder="1234"
            placeholderTextColor="#5A7A99"
            keyboardType="number-pad"
            maxLength={4}
          />
          <TouchableOpacity style={styles.startButton} onPress={signIn}>
            <Text style={styles.startButtonText}>START ➜</Text>
          </TouchableOpacity>
          <Footer />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (screen === 'talk') {
    return (
      <ScreenShell title="Talk" onBack={() => setScreen('home')}>
        <Text style={styles.mic}>🎙️</Text>
        <Text style={styles.body}>
          Tap the big button and just talk. Your companion listens and answers out loud.
        </Text>
        <View style={styles.placeholderBox}>
          <Text style={styles.placeholderText}>
            Your conversation will appear here, in big words.
          </Text>
        </View>
        <BigButton emoji="🎙️" label="TALK NOW" onPress={() => {}} />
      </ScreenShell>
    );
  }

  if (screen === 'ask') {
    return (
      <ScreenShell title="Ask" onBack={() => setScreen('home')}>
        <Text style={styles.body}>Ask anything. Short, clear answers. No question is silly.</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={question}
          onChangeText={setQuestion}
          placeholder="Type your question here"
          placeholderTextColor="#5A7A99"
          multiline
        />
        <BigButton emoji="❓" label="ASK" onPress={askCompanion} />
        <View style={styles.placeholderBox}>
          <Text style={styles.placeholderText}>
            {answer || 'Your answer will appear here, in big words, and be read out loud.'}
          </Text>
        </View>
      </ScreenShell>
    );
  }

  if (screen === 'scam') {
    return (
      <ScreenShell title="Is This a Scam?" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          Got a strange letter, text, or message? Paste its words here — or type what the
          caller said — before you do anything. This check reads the words right here on your
          phone. Nothing is sent anywhere, and it cannot see photos, so paste the words.
        </Text>
        <TextInput
          style={[styles.input, styles.inputMultiline, { minHeight: 170 }]}
          value={scamText}
          onChangeText={(t) => {
            setScamText(t);
            setScamVerdict(null);
          }}
          placeholder="Paste the words here"
          placeholderTextColor="#5A7A99"
          multiline
        />
        <BigButton emoji="🛡️" label="CHECK THESE WORDS" onPress={runScamCheck} />
        {scamVerdict && <VerdictBox verdict={scamVerdict} />}
        <Text style={styles.ruleText}>
          Golden rule: hang up. Never share codes, gift cards, or bank details. Real banks and
          real police never ask for them.
        </Text>
      </ScreenShell>
    );
  }

  if (screen === 'lessons') {
    return (
      <ScreenShell title="My Lessons" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          One small lesson a day. Thirty days to begin your year as a Star.
        </Text>
        {LESSONS.map((lesson) => (
          <TouchableOpacity
            key={lesson.day}
            style={styles.lessonRow}
            onPress={() => {
              setLessonDay(lesson.day);
              setScreen('lessonDetail');
            }}
          >
            <Text style={styles.lessonRowText}>
              Day {lesson.day} — {lesson.title}
            </Text>
          </TouchableOpacity>
        ))}
      </ScreenShell>
    );
  }

  if (screen === 'lessonDetail') {
    const lesson = LESSONS[lessonDay - 1];
    return (
      <ScreenShell title={`Day ${lesson.day}`} onBack={() => setScreen('lessons')}>
        <Text style={styles.screenSubtitle}>{lesson.title}</Text>
        <View style={styles.placeholderBox}>
          <Text style={styles.placeholderText}>
            Today's spoken devotional prayer will play here.
          </Text>
        </View>
        <Text style={styles.body}>
          Today's tiny activity: say your name out loud and one thing you are proud of. That is
          all. You did it.
        </Text>
        <BigButton
          emoji="✅"
          label="I DID THIS LESSON"
          onPress={() => setScreen('lessons')}
        />
      </ScreenShell>
    );
  }

  if (screen === 'board') {
    return (
      <ScreenShell title="Community Help" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          Neighbors helping neighbors — rides, food, repairs, and kind words. Every post is
          word-checked for scam warning signs before it goes up, to protect both sides.
        </Text>
        <BigButton emoji="🙏" label="I NEED HELP" onPress={() => openPostForm('ask')} />
        <BigButton emoji="💛" label="I CAN HELP" onPress={() => openPostForm('offer')} />
        <BigButton
          emoji="💌"
          label="MY THANK-YOU RECEIPTS"
          onPress={() => setScreen('receipts')}
        />
        {posts.length === 0 ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>
              No posts yet. Tap I NEED HELP or I CAN HELP to make the first one.
            </Text>
          </View>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} onReceived={startReceipt} />)
        )}
        <Text style={styles.body}>
          Posts live on this phone. When help truly arrives, tap THE HELP ARRIVED on the post
          to make a thank-you receipt for the giver.
        </Text>
      </ScreenShell>
    );
  }

  if (screen === 'post') {
    return (
      <ScreenShell
        title={postKind === 'ask' ? 'I Need Help' : 'I Can Help'}
        onBack={() => setScreen('board')}
      >
        <Text style={styles.body}>
          {postKind === 'ask'
            ? 'Say what you need in plain words. A neighbor near your ZIP area can answer.'
            : 'Say what you can give — time, a ride, food, a repair, a kind visit.'}
        </Text>
        <Text style={styles.label}>In a few words</Text>
        <TextInput
          style={styles.input}
          value={postTitle}
          onChangeText={setPostTitle}
          placeholder={postKind === 'ask' ? 'Like: Ride to the store' : 'Like: I can rake a yard'}
          placeholderTextColor="#5A7A99"
        />
        <Text style={styles.label}>More words, if you want</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={postDetails}
          onChangeText={setPostDetails}
          placeholder="Anything a helper should know"
          placeholderTextColor="#5A7A99"
          multiline
        />
        <Text style={styles.label}>Your ZIP code (5 numbers)</Text>
        <TextInput
          style={styles.input}
          value={postZip}
          onChangeText={(t) => setPostZip(t.replace(/[^0-9]/g, '').slice(0, 5))}
          placeholder="86403"
          placeholderTextColor="#5A7A99"
          keyboardType="number-pad"
          maxLength={5}
        />
        <Text style={styles.body}>
          Your ZIP is used only to match neighbors by area. Your exact address is never asked
          and never shown.
        </Text>
        {postVerdict && postVerdict.level === 'likely' && (
          <>
            <VerdictBox verdict={postVerdict} />
            <Text style={styles.ruleText}>
              This post was NOT posted. Its words carry strong scam warning signs. If this is
              truly your need, please rewrite it without those words — or ask a person you
              trust to help you word it.
            </Text>
          </>
        )}
        {postVerdict && postVerdict.level === 'caution' && (
          <>
            <VerdictBox verdict={postVerdict} />
            <BigButton
              emoji="✅"
              label="POST IT ANYWAY"
              onPress={() => submitPost(true)}
            />
            <Text style={styles.body}>
              Or go back and change the words first — tap BACK above.
            </Text>
          </>
        )}
        {(!postVerdict || postVerdict.level === 'safe') && (
          <BigButton
            emoji="📣"
            label="POST IT"
            onPress={() => submitPost(false)}
          />
        )}
      </ScreenShell>
    );
  }

  if (screen === 'near') {
    const sorted = isValidZip(myZip) ? sortByZipArea(posts, myZip) : posts;
    return (
      <ScreenShell title="Help Near Me" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          Near Me sorts help by ZIP code areas — the numbers on an address. It is NOT GPS. It
          does not know exact miles, and your ZIP never leaves this phone.
        </Text>
        <Text style={styles.label}>Your ZIP code (5 numbers)</Text>
        <TextInput
          style={styles.input}
          value={zipDraft}
          onChangeText={(t) => setZipDraft(t.replace(/[^0-9]/g, '').slice(0, 5))}
          placeholder="86403"
          placeholderTextColor="#5A7A99"
          keyboardType="number-pad"
          maxLength={5}
        />
        <BigButton emoji="💾" label="SAVE MY ZIP" onPress={saveZip} />
        {!isValidZip(myZip) ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>
              Type and save your ZIP above, and help will be sorted nearest-area first.
            </Text>
          </View>
        ) : sorted.length === 0 ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>
              No posts yet. Be the first — tap COMMUNITY HELP on the home screen.
            </Text>
          </View>
        ) : (
          sorted.map((post) => (
            <PostCard key={post.id} post={post} myZip={myZip} onReceived={startReceipt} />
          ))
        )}
      </ScreenShell>
    );
  }

  if (screen === 'receiptForm') {
    return (
      <ScreenShell title="Make a Thank-You Receipt" onBack={() => setScreen('board')}>
        <Text style={styles.body}>
          The help arrived for: “{receiptPost?.title}”. Tell what you received, and your
          thank-you words. The giver gets a receipt they can keep and share — proof that
          their kindness landed.
        </Text>
        <Text style={styles.label}>What did you receive?</Text>
        <TextInput
          style={styles.input}
          value={givenWhat}
          onChangeText={setGivenWhat}
          placeholder="Like: A ride to the doctor and back"
          placeholderTextColor="#5A7A99"
        />
        <Text style={styles.label}>Who helped you? (first name)</Text>
        <TextInput
          style={styles.input}
          value={giverName}
          onChangeText={setGiverName}
          placeholder="Like: Maria"
          placeholderTextColor="#5A7A99"
          autoCapitalize="words"
        />
        <Text style={styles.label}>Your thank-you words</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={thanksNote}
          onChangeText={setThanksNote}
          placeholder="Like: Thank you for showing up when I needed you."
          placeholderTextColor="#5A7A99"
          multiline
        />
        <BigButton emoji="💌" label="MAKE MY RECEIPT" onPress={makeReceipt} />
      </ScreenShell>
    );
  }

  if (screen === 'receipts') {
    return (
      <ScreenShell title="Thank-You Receipts" onBack={() => setScreen('board')}>
        <Text style={styles.body}>
          Every time help lands, a receipt is made here — what was given, when, and your
          thank-you words. Tap one to see it big and share it.
        </Text>
        {receipts.length === 0 ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>
              No receipts yet. When help arrives for a post, tap THE HELP ARRIVED on it.
            </Text>
          </View>
        ) : (
          receipts.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={styles.lessonRow}
              onPress={() => {
                setCurrentReceipt(r);
                setScreen('receiptView');
              }}
            >
              <Text style={styles.lessonRowText}>
                💌 {r.whatWasGiven} — from {r.giverName} •{' '}
                {new Date(r.date).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </ScreenShell>
    );
  }

  if (screen === 'receiptView' && currentReceipt) {
    const r = currentReceipt;
    return (
      <ScreenShell title="Thank-You Receipt" onBack={() => setScreen('receipts')}>
        <View style={styles.receiptCard}>
          <Text style={styles.receiptStar}>⭐ THANK YOU ⭐</Text>
          <Text style={styles.receiptLine}>What was given:</Text>
          <Text style={styles.receiptValue}>{r.whatWasGiven}</Text>
          <Text style={styles.receiptLine}>For:</Text>
          <Text style={styles.receiptValue}>{r.postTitle}</Text>
          <Text style={styles.receiptLine}>Given by:</Text>
          <Text style={styles.receiptValue}>{r.giverName}</Text>
          <Text style={styles.receiptLine}>Received by:</Text>
          <Text style={styles.receiptValue}>{r.receiverName}</Text>
          <Text style={styles.receiptLine}>Date:</Text>
          <Text style={styles.receiptValue}>{new Date(r.date).toLocaleDateString()}</Text>
          <Text style={styles.receiptNote}>“{r.note}”</Text>
          <Text style={styles.receiptFoot}>Help received, with thanks. 💛</Text>
        </View>
        <BigButton
          emoji="📤"
          label="SHARE THIS RECEIPT"
          onPress={() => shareReceipt(r)}
        />
        <Text style={styles.body}>
          Sharing sends this receipt as words, so the giver can save it or show it anywhere.
        </Text>
      </ScreenShell>
    );
  }

  if (screen === 'help') {
    return (
      <ScreenShell title="Help Me Now" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          If someone is hurting you, or you feel unsafe right now, call 911.
        </Text>
        <View style={styles.helpBox}>
          <Text style={styles.helpText}>Say this to 911:</Text>
          <Text style={styles.helpText}>
            "My name is {userName || '___'}. I need help. Please come to my home."
          </Text>
        </View>
        <BigButton emoji="🚨" label="GET HELP NOW" danger onPress={() => {}} />
        <Text style={styles.body}>
          In the full version, this button also alerts your trusted contact right away.
        </Text>
      </ScreenShell>
    );
  }

  if (screen === 'checkin') {
    return (
      <ScreenShell title="Daily Check-In" onBack={() => setScreen('home')}>
        {checkedIn ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>
              ✅ You checked in today. Your people can see that you are okay.
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.body}>One tap lets your people know you are okay today.</Text>
            <BigButton emoji="💛" label="I AM OKAY TODAY" onPress={doCheckIn} />
          </>
        )}
      </ScreenShell>
    );
  }

  if (screen === 'about') {
    return (
      <ScreenShell title="About Earth Angels" onBack={() => setScreen('home')}>
        <Text style={styles.body}>
          By Michelle McBean, Parapsychology of Jesus Christ — preserving Native American and
          Egyptian principles while preserving Jewish heritage.
        </Text>
        <Text style={styles.body}>
          Justice for trafficking victims, for children, and for the elderly who cannot speak
          for themselves.
        </Text>
        <Text style={styles.body}>
          A $500 session builds your personal analysis and your own space in this app. The
          first elders are free.
        </Text>
      </ScreenShell>
    );
  }

  // Home
  return (
    <ScreenShell title={userName ? `Hello, ${userName}` : 'Hello, Angel'}>
      <BigButton emoji="🎙️" label="TALK" onPress={() => setScreen('talk')} />
      <BigButton emoji="❓" label="ASK" onPress={() => setScreen('ask')} />
      <BigButton emoji="🛡️" label="IS THIS A SCAM?" onPress={() => setScreen('scam')} />
      <BigButton emoji="🤝" label="COMMUNITY HELP" onPress={() => setScreen('board')} />
      <BigButton emoji="📍" label="HELP NEAR ME" onPress={() => setScreen('near')} />
      <BigButton emoji="📖" label="MY LESSONS" onPress={() => setScreen('lessons')} />
      <BigButton emoji="💛" label="I AM OKAY TODAY" onPress={() => setScreen('checkin')} />
      <BigButton emoji="ℹ️" label="ABOUT" onPress={() => setScreen('about')} />
      <BigButton emoji="🚨" label="HELP ME NOW" danger onPress={() => setScreen('help')} />
      <TouchableOpacity style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out / start over</Text>
      </TouchableOpacity>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#AEE7FF' },
  scroll: { padding: 20, paddingBottom: 32 },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#12355B',
    textAlign: 'center',
    marginBottom: 10,
  },
  screenTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: '#12355B',
    textAlign: 'center',
    marginVertical: 12,
  },
  screenSubtitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#12355B',
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontSize: 23,
    lineHeight: 32,
    color: '#12355B',
    textAlign: 'center',
    marginVertical: 12,
  },
  label: {
    fontSize: 24,
    fontWeight: '700',
    color: '#12355B',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#12355B',
    borderWidth: 3,
    borderRadius: 16,
    fontSize: 27,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: '#12355B',
  },
  inputMultiline: { minHeight: 120, textAlignVertical: 'top' },
  startButton: {
    backgroundColor: '#FFC93C',
    borderRadius: 20,
    paddingVertical: 22,
    marginTop: 26,
    borderColor: '#12355B',
    borderWidth: 3,
  },
  startButtonText: {
    fontSize: 30,
    fontWeight: '900',
    color: '#12355B',
    textAlign: 'center',
  },
  listenButton: {
    backgroundColor: '#FFD93B',
    borderRadius: 16,
    paddingVertical: 16,
    marginVertical: 10,
    borderColor: '#12355B',
    borderWidth: 3,
  },
  listenText: {
    fontSize: 27,
    fontWeight: '900',
    color: '#12355B',
    textAlign: 'center',
  },
  listenNote: {
    fontSize: 20,
    color: '#12355B',
    textAlign: 'center',
    marginBottom: 8,
  },
  backButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
    borderColor: '#12355B',
    borderWidth: 3,
  },
  backText: { fontSize: 24, fontWeight: '800', color: '#12355B' },
  bigButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFC93C',
    borderRadius: 22,
    minHeight: 92,
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginVertical: 9,
    borderColor: '#12355B',
    borderWidth: 3,
  },
  bigButtonDanger: { backgroundColor: '#FF5A5A' },
  bigButtonEmoji: { fontSize: 36, marginRight: 14 },
  bigButtonText: { fontSize: 29, fontWeight: '900', color: '#12355B' },
  bigButtonTextDanger: { color: '#FFFFFF' },
  mic: { fontSize: 84, textAlign: 'center', marginVertical: 10 },
  placeholderBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderColor: '#12355B',
    borderWidth: 3,
    padding: 20,
    marginVertical: 14,
    minHeight: 130,
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 24,
    lineHeight: 33,
    color: '#12355B',
    textAlign: 'center',
  },
  ruleText: {
    fontSize: 23,
    lineHeight: 32,
    fontWeight: '700',
    color: '#7A1F1F',
    textAlign: 'center',
    marginVertical: 12,
  },
  lessonRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderColor: '#12355B',
    borderWidth: 3,
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginVertical: 7,
  },
  lessonRowText: { fontSize: 25, fontWeight: '700', color: '#12355B' },
  helpBox: {
    backgroundColor: '#FFF3CD',
    borderRadius: 18,
    borderColor: '#7A1F1F',
    borderWidth: 3,
    padding: 20,
    marginVertical: 14,
  },
  helpText: {
    fontSize: 25,
    lineHeight: 35,
    fontWeight: '700',
    color: '#7A1F1F',
    textAlign: 'center',
    marginVertical: 4,
  },
  signOut: { paddingVertical: 18, marginTop: 10 },
  signOutText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#12355B',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  footer: {
    marginTop: 28,
    backgroundColor: '#12355B',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 14,
  },
  footerText: {
    fontSize: 19,
    fontStyle: 'italic',
    fontWeight: '700',
    color: '#FFE9A8',
    textAlign: 'center',
    lineHeight: 27,
  },
  verdictBox: {
    borderRadius: 18,
    borderWidth: 3,
    padding: 20,
    marginVertical: 14,
  },
  verdictSafe: { backgroundColor: '#DFF5D8', borderColor: '#1F7A1F' },
  verdictCaution: { backgroundColor: '#FFF3CD', borderColor: '#8A6D00' },
  verdictLikely: { backgroundColor: '#FFD6D6', borderColor: '#7A1F1F' },
  verdictHeadline: {
    fontSize: 30,
    fontWeight: '900',
    color: '#12355B',
    textAlign: 'center',
    marginBottom: 10,
  },
  verdictReason: {
    fontSize: 22,
    lineHeight: 31,
    color: '#12355B',
    marginVertical: 5,
  },
  verdictLimits: {
    fontSize: 19,
    lineHeight: 27,
    color: '#12355B',
    marginTop: 12,
    fontStyle: 'italic',
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderColor: '#12355B',
    borderWidth: 3,
    padding: 18,
    marginVertical: 9,
  },
  postKind: { fontSize: 21, fontWeight: '900', color: '#7A4A00', marginBottom: 6 },
  postTitle: { fontSize: 27, fontWeight: '800', color: '#12355B', lineHeight: 34 },
  postDetails: { fontSize: 22, lineHeight: 30, color: '#12355B', marginTop: 6 },
  postMeta: { fontSize: 20, color: '#3D5A76', marginTop: 8 },
  postTier: { fontSize: 21, fontWeight: '700', color: '#1F7A1F', marginTop: 4 },
  postCaution: {
    fontSize: 21,
    lineHeight: 29,
    fontWeight: '700',
    color: '#8A6D00',
    marginTop: 8,
  },
  postReceived: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F7A1F',
    marginTop: 10,
    textAlign: 'center',
  },
  receiptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderColor: '#B8860B',
    borderWidth: 3,
    padding: 22,
    marginVertical: 14,
  },
  receiptStar: {
    fontSize: 30,
    fontWeight: '900',
    color: '#B8860B',
    textAlign: 'center',
    marginBottom: 12,
  },
  receiptLine: { fontSize: 20, fontWeight: '700', color: '#5A7A99', marginTop: 10 },
  receiptValue: { fontSize: 25, fontWeight: '800', color: '#12355B', lineHeight: 33 },
  receiptNote: {
    fontSize: 24,
    lineHeight: 33,
    fontStyle: 'italic',
    color: '#12355B',
    textAlign: 'center',
    marginTop: 18,
  },
  receiptFoot: {
    fontSize: 21,
    fontWeight: '800',
    color: '#B8860B',
    textAlign: 'center',
    marginTop: 14,
  },
});
