import React, { useEffect, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FOOTER_TEXT = 'I am the hope and the dream of the slave, and still I rise';
const USER_KEY = '@earthangels_user';
const CHECKIN_KEY = '@earthangels_checkin';

type Screen =
  | 'signin'
  | 'home'
  | 'talk'
  | 'ask'
  | 'scam'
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
          Got a strange letter, text, or call? Show it here before you do anything.
        </Text>
        <BigButton emoji="📷" label="ADD A PHOTO" onPress={() => {}} />
        <View style={styles.placeholderBox}>
          <Text style={styles.placeholderText}>
            The verdict will appear here in plain words, with the next safe step.
          </Text>
        </View>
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
});
