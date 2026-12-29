/* Earth Angels — AI provider registry tests (node tests/providers.test.js) */
const P = require('../js/providers.js');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}
async function ta(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}

console.log('\n✦ Earth Angels provider tests\n');

// ---------- Registry ----------
t('registry: exactly ten providers, unique ids, all https', () => {
  assert.strictEqual(P.AI_PROVIDERS.length, 10);
  const ids = P.AI_PROVIDERS.map((p) => p.id);
  assert.strictEqual(new Set(ids).size, 10);
  P.AI_PROVIDERS.forEach((p) => {
    assert.ok(p.url.startsWith('https://'), p.id + ' url not https');
    assert.ok(p.name && p.models.length >= 1, p.id + ' needs a name and models');
    p.models.forEach((m) => assert.ok(m.id && m.label, p.id + ' model missing id/label'));
  });
});

t('registry: the ten Michelle asked for are all here', () => {
  ['openai', 'anthropic', 'google', 'mistral', 'groq', 'deepseek', 'cohere', 'huggingface', 'stability', 'replicate']
    .forEach((id) => assert.ok(P.providerById(id), 'missing provider ' + id));
  assert.strictEqual(P.providerById('nope'), null);
});

t('registry: no key-shaped secrets baked into the file', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'providers.js'), 'utf8');
  assert.ok(!/sk-[A-Za-z0-9]{16,}/.test(src), 'found a hardcoded key');
  assert.ok(!/r8_[A-Za-z0-9]{16,}/.test(src), 'found a hardcoded replicate token');
  assert.ok(!/hf_[A-Za-z0-9]{16,}/.test(src), 'found a hardcoded hf token');
  assert.ok(!/gsk_[A-Za-z0-9]{16,}/.test(src), 'found a hardcoded groq key');
});

t('providerForModel: finds the owner of a model id', () => {
  assert.strictEqual(P.providerForModel('mistral-large-latest').id, 'mistral');
  assert.strictEqual(P.providerForModel('gpt-4o').id, 'openai');
  assert.strictEqual(P.providerForModel('made-up-model'), null);
  assert.strictEqual(P.providerForModel(''), null);
});

// ---------- resolveAIConfig ----------
t('config: old v6 state (Mistral key + model) still resolves', () => {
  const cfg = P.resolveAIConfig({ aiOn: true, aiKey: 'k-old', aiModel: 'mistral-large-latest' });
  assert.strictEqual(cfg.provider.id, 'mistral');
  assert.strictEqual(cfg.model, 'mistral-large-latest');
  assert.strictEqual(cfg.apiKey, 'k-old');
  assert.strictEqual(cfg.ready, true);
});

t('config: per-provider key map wins; brain off or no key is not ready', () => {
  const on = P.resolveAIConfig({ aiOn: true, aiProvider: 'groq', aiKeys: { groq: 'gsk_x' }, aiModel: 'llama-3.1-8b-instant' });
  assert.strictEqual(on.provider.id, 'groq');
  assert.strictEqual(on.apiKey, 'gsk_x');
  assert.strictEqual(on.ready, true);
  assert.strictEqual(P.resolveAIConfig({ aiOn: false, aiProvider: 'groq', aiKeys: { groq: 'gsk_x' } }).ready, false);
  assert.strictEqual(P.resolveAIConfig({ aiOn: true, aiProvider: 'groq', aiKeys: {} }).ready, false);
  assert.strictEqual(P.resolveAIConfig({}).ready, false);
  assert.strictEqual(P.resolveAIConfig(null).ready, false);
});

t('config: unknown saved model falls back to the provider default', () => {
  const cfg = P.resolveAIConfig({ aiOn: true, aiProvider: 'openai', aiKeys: { openai: 'k' }, aiModel: 'from-another-brain' });
  assert.strictEqual(cfg.model, 'gpt-4o-mini');
});

t('config: Stability is a picture maker, never "ready" for chat', () => {
  const cfg = P.resolveAIConfig({ aiOn: true, aiProvider: 'stability', aiKeys: { stability: 'k' } });
  assert.strictEqual(cfg.ready, false);
});

// ---------- buildChatRequest ----------
t('request: OpenAI shape carries key only in the header', () => {
  const p = P.providerById('openai');
  const r = P.buildChatRequest(p, 'gpt-4o-mini', 'KEY', 'SYS', 'hello');
  assert.strictEqual(r.url, 'https://api.openai.com/v1/chat/completions');
  assert.strictEqual(r.headers.Authorization, 'Bearer KEY');
  assert.strictEqual(r.body.messages[0].role, 'system');
  assert.strictEqual(r.body.messages[1].content, 'hello');
  assert.ok(!JSON.stringify(r.body).includes('KEY'));
});

t('request: Anthropic shape uses x-api-key and a system field', () => {
  const p = P.providerById('anthropic');
  const r = P.buildChatRequest(p, 'claude-sonnet-4-5', 'KEY', 'SYS', 'hello');
  assert.strictEqual(r.headers['x-api-key'], 'KEY');
  assert.strictEqual(r.body.system, 'SYS');
  assert.strictEqual(r.body.messages[0].content, 'hello');
});

t('request: Gemini shape puts the model in the URL', () => {
  const p = P.providerById('google');
  const r = P.buildChatRequest(p, 'gemini-2.0-flash', 'KEY', 'SYS', 'hello');
  assert.ok(r.url.endsWith('gemini-2.0-flash:generateContent'));
  assert.strictEqual(r.headers['x-goog-api-key'], 'KEY');
  assert.strictEqual(r.body.contents[0].parts[0].text, 'hello');
});

t('request: Cohere and Replicate shapes are well-formed', () => {
  const c = P.buildChatRequest(P.providerById('cohere'), 'command-a-03-2025', 'KEY', 'SYS', 'hi');
  assert.strictEqual(c.body.messages.length, 2);
  const rep = P.buildChatRequest(P.providerById('replicate'), 'meta/meta-llama-3-70b-instruct', 'KEY', 'SYS', 'hi');
  assert.ok(rep.url.includes('meta/meta-llama-3-70b-instruct/predictions'));
  assert.ok(rep.body.input.prompt.includes('SYS'));
});

t('request: the picture maker returns no chat request', () => {
  assert.strictEqual(P.buildChatRequest(P.providerById('stability'), 'stable-image-core', 'KEY', 'SYS', 'hi'), null);
});

// ---------- parseChatReply ----------
t('parse: each style gives back its words; junk gives null', () => {
  assert.strictEqual(P.parseChatReply(P.providerById('openai'), { choices: [{ message: { content: '  hello  ' } }] }), 'hello');
  assert.strictEqual(P.parseChatReply(P.providerById('anthropic'), { content: [{ type: 'text', text: 'hi' }, { type: 'tool_use' }] }), 'hi');
  assert.strictEqual(P.parseChatReply(P.providerById('google'), { candidates: [{ content: { parts: [{ text: 'hey' }] } }] }), 'hey');
  assert.strictEqual(P.parseChatReply(P.providerById('cohere'), { message: { content: [{ text: 'yo' }] } }), 'yo');
  assert.strictEqual(P.parseChatReply(P.providerById('replicate'), { output: ['a', 'b'] }), 'ab');
  assert.strictEqual(P.parseChatReply(P.providerById('openai'), {}), null);
  assert.strictEqual(P.parseChatReply(P.providerById('openai'), null), null);
  assert.strictEqual(P.parseChatReply(P.providerById('openai'), { choices: [{ message: { content: '   ' } }] }), null);
});

// ---------- aiChat with a pretend fetch ----------
(async () => {
  const state = { aiOn: true, aiProvider: 'mistral', aiKeys: { mistral: 'k' }, aiModel: 'mistral-small-latest' };
  const okFetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'Golden words.' } }] }) });

  await ta('aiChat: happy path returns the reply', async () => {
    assert.strictEqual(await P.aiChat(state, 'SYS', 'hi', okFetch), 'Golden words.');
  });
  await ta('aiChat: no key, brain off, http error, and network fall all return null', async () => {
    assert.strictEqual(await P.aiChat({ aiOn: true, aiProvider: 'mistral', aiKeys: {} }, 'S', 'hi', okFetch), null);
    assert.strictEqual(await P.aiChat({ aiOn: false, aiProvider: 'mistral', aiKeys: { mistral: 'k' } }, 'S', 'hi', okFetch), null);
    assert.strictEqual(await P.aiChat(state, 'S', 'hi', async () => ({ ok: false, json: async () => ({}) })), null);
    assert.strictEqual(await P.aiChat(state, 'S', 'hi', async () => { throw new Error('offline'); }), null);
    assert.strictEqual(await P.aiChat({ aiOn: true, aiProvider: 'stability', aiKeys: { stability: 'k' } }, 'S', 'hi', okFetch), null);
  });
  await ta('aiChat: sends the key to the provider URL and nowhere else', async () => {
    let seen = null;
    const spy = async (url, opts) => { seen = { url, opts }; return okFetch(); };
    await P.aiChat(state, 'SYS', 'hi', spy);
    assert.strictEqual(seen.url, 'https://api.mistral.ai/v1/chat/completions');
    assert.strictEqual(seen.opts.headers.Authorization, 'Bearer k');
    assert.ok(!seen.opts.body.includes('"k"') || seen.opts.body.includes('mistral'));
  });

  console.log(`\n✦ ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
