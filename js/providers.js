/* ============================================================
   EARTH ANGELS — AI Provider Registry (10 brains, one door)

   Michelle can think with any of ten AI providers. A helper
   pastes ONE key in Settings, on the elder's own phone. Keys
   live only in that phone's local storage, inside the app
   state (aiKeys / aiKey). NOTHING is baked into this file:
   no keys, no secrets, ever.

   If no key is set, or a provider is asleep, or the phone is
   offline, every call returns null and Michelle answers with
   her built-in golden wisdom instead. She never goes silent.
   ============================================================ */

// style key:
//   'openai'    — OpenAI chat-completions shape (also Mistral, Groq, DeepSeek, Hugging Face)
//   'anthropic' — Anthropic Messages API
//   'gemini'    — Google Gemini generateContent
//   'cohere'    — Cohere Chat API (v2)
//   'replicate' — Replicate model predictions
//   'image'     — picture maker, not a chat brain (Stability AI)
const AI_PROVIDERS = [
  {
    id: 'openai', name: 'OpenAI', style: 'openai', kind: 'chat',
    url: 'https://api.openai.com/v1/chat/completions',
    keyHint: 'Starts with sk-',
    models: [
      { id: 'gpt-4o-mini', label: 'Kind and quick (recommended)' },
      { id: 'gpt-4o', label: 'Deepest wisdom' },
    ],
  },
  {
    id: 'anthropic', name: 'Anthropic Claude', style: 'anthropic', kind: 'chat',
    url: 'https://api.anthropic.com/v1/messages',
    keyHint: 'Starts with sk-ant-',
    models: [
      { id: 'claude-sonnet-4-5', label: 'Warm and wise (recommended)' },
      { id: 'claude-haiku-4-5', label: 'Fast and gentle' },
    ],
  },
  {
    id: 'google', name: 'Google Gemini', style: 'gemini', kind: 'chat',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/',
    keyHint: 'From Google AI Studio',
    models: [
      { id: 'gemini-2.0-flash', label: 'Bright and quick (recommended)' },
      { id: 'gemini-2.5-flash', label: 'Deepest wisdom' },
    ],
  },
  {
    id: 'mistral', name: 'Mistral AI', style: 'openai', kind: 'chat',
    url: 'https://api.mistral.ai/v1/chat/completions',
    keyHint: 'From the Mistral console',
    models: [
      { id: 'mistral-small-latest', label: 'Fast and smart (recommended)' },
      { id: 'mistral-large-latest', label: 'Deepest wisdom' },
    ],
  },
  {
    id: 'groq', name: 'Groq', style: 'openai', kind: 'chat',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keyHint: 'Starts with gsk_',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Strong and swift (recommended)' },
      { id: 'llama-3.1-8b-instant', label: 'Fastest answers' },
    ],
  },
  {
    id: 'deepseek', name: 'DeepSeek', style: 'openai', kind: 'chat',
    url: 'https://api.deepseek.com/v1/chat/completions',
    keyHint: 'Starts with sk-',
    models: [
      { id: 'deepseek-chat', label: 'Steady and smart (recommended)' },
      { id: 'deepseek-reasoner', label: 'Thinks things through' },
    ],
  },
  {
    id: 'cohere', name: 'Cohere', style: 'cohere', kind: 'chat',
    url: 'https://api.cohere.com/v2/chat',
    keyHint: 'From the Cohere dashboard',
    models: [
      { id: 'command-a-03-2025', label: 'Clear and kind (recommended)' },
      { id: 'command-r7b-12-2024', label: 'Small and quick' },
    ],
  },
  {
    id: 'huggingface', name: 'Hugging Face', style: 'openai', kind: 'chat',
    url: 'https://router.huggingface.co/v1/chat/completions',
    keyHint: 'Starts with hf_',
    models: [
      { id: 'meta-llama/Llama-3.3-70B-Instruct', label: 'Open and wise (recommended)' },
      { id: 'Qwen/Qwen2.5-72B-Instruct', label: 'Calm and careful' },
    ],
  },
  {
    id: 'stability', name: 'Stability AI', style: 'image', kind: 'image',
    url: 'https://api.stability.ai/v2beta/stable-image/generate/core',
    keyHint: 'Starts with sk-',
    models: [
      { id: 'stable-image-core', label: 'Makes golden pictures (not chat)' },
    ],
  },
  {
    id: 'replicate', name: 'Replicate', style: 'replicate', kind: 'chat',
    url: 'https://api.replicate.com/v1/models/',
    keyHint: 'Starts with r8_',
    models: [
      { id: 'meta/meta-llama-3-70b-instruct', label: 'Open and wise (recommended)' },
      { id: 'meta/meta-llama-3-8b-instruct', label: 'Small and quick' },
    ],
  },
];

function providerById(id) {
  return AI_PROVIDERS.find((p) => p.id === id) || null;
}

// Which provider owns a model id? (Used to read old settings,
// where only a Mistral model name was saved.)
function providerForModel(modelId) {
  if (!modelId) return null;
  return AI_PROVIDERS.find((p) => p.models.some((m) => m.id === modelId)) || null;
}

// Read the elder's saved brain choice out of app state.
// Old state (v6): aiKey + aiModel only -> that key belongs to Mistral.
// New state: aiProvider + aiKeys{providerId: key}. Both are honored.
function resolveAIConfig(state) {
  const s = state || {};
  let provider = providerById(s.aiProvider) || providerForModel(s.aiModel) || providerById('mistral');
  const keys = s.aiKeys || {};
  let apiKey = (keys[provider.id] || '').trim();
  if (!apiKey && provider.id === 'mistral') apiKey = (s.aiKey || '').trim();
  if (!apiKey && s.aiKey && providerForModel(s.aiModel) === provider) apiKey = (s.aiKey || '').trim();
  const modelIds = provider.models.map((m) => m.id);
  const model = modelIds.includes(s.aiModel) ? s.aiModel : provider.models[0].id;
  return {
    provider,
    model,
    apiKey,
    on: !!s.aiOn,
    ready: !!s.aiOn && !!apiKey && provider.kind === 'chat',
  };
}

// Build the HTTP request for a provider. Pure — no key ever leaves
// except in the Authorization header of the provider's own URL.
function buildChatRequest(provider, model, apiKey, systemPrompt, text) {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: text },
  ];
  switch (provider.style) {
    case 'openai':
      return {
        url: provider.url, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: { model, messages, temperature: 0.8, max_tokens: 350 },
      };
    case 'anthropic':
      return {
        url: provider.url, method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: { model, max_tokens: 350, system: systemPrompt, messages: [{ role: 'user', content: text }] },
      };
    case 'gemini':
      return {
        url: provider.url + model + ':generateContent', method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 350 },
        },
      };
    case 'cohere':
      return {
        url: provider.url, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: { model, messages, temperature: 0.8 },
      };
    case 'replicate':
      return {
        url: provider.url + model + '/predictions', method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + apiKey,
          'Prefer': 'wait',
        },
        body: { input: { prompt: systemPrompt + '\n\n' + text, max_tokens: 350, temperature: 0.8 } },
      };
    default:
      return null;
  }
}

// Pull the reply text out of a provider's answer. Null if absent.
function parseChatReply(provider, data) {
  if (!data) return null;
  try {
    switch (provider.style) {
      case 'openai': {
        const c = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        return c ? String(c).trim() || null : null;
      }
      case 'anthropic': {
        const parts = Array.isArray(data.content) ? data.content : [];
        const text = parts.filter((b) => b && b.type === 'text').map((b) => b.text).join(' ');
        return text.trim() || null;
      }
      case 'gemini': {
        const cand = data.candidates && data.candidates[0];
        const parts = (cand && cand.content && cand.content.parts) || [];
        const text = parts.map((p) => p.text || '').join(' ');
        return text.trim() || null;
      }
      case 'cohere': {
        const content = (data.message && data.message.content) || [];
        const text = content.map((b) => (b && b.text) || '').join(' ');
        return text.trim() || null;
      }
      case 'replicate': {
        const out = data.output;
        const text = Array.isArray(out) ? out.join('') : (typeof out === 'string' ? out : '');
        return text.trim() || null;
      }
      default:
        return null;
    }
  } catch (e) {
    return null;
  }
}

// The one door. Ask the chosen brain; on ANY trouble — no key,
// brain off, picture-only provider, no signal, bad answer —
// return null so the caller uses the built-in golden wisdom.
async function aiChat(state, systemPrompt, text, fetchFn) {
  const cfg = resolveAIConfig(state);
  if (!cfg.ready) return null;
  const req = buildChatRequest(cfg.provider, cfg.model, cfg.apiKey, systemPrompt, text);
  if (!req) return null;
  const doFetch = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
  if (!doFetch) return null;
  try {
    let timer = null;
    let signal = undefined;
    if (typeof AbortController !== 'undefined') {
      const ctl = new AbortController();
      signal = ctl.signal;
      timer = setTimeout(() => ctl.abort(), 20000);
    }
    const res = await doFetch(req.url, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal,
    });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return null;
    const data = await res.json();
    return parseChatReply(cfg.provider, data);
  } catch (e) {
    return null;
  }
}

if (typeof module !== 'undefined') module.exports = {
  AI_PROVIDERS, providerById, providerForModel, resolveAIConfig,
  buildChatRequest, parseChatReply, aiChat,
};
