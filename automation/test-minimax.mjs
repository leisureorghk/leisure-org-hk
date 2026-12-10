/**
 * 輕量測試 MiniMax 連線與模型回應。
 * 執行：node automation/test-minimax.mjs
 */
import {
  minimaxChat,
  resolveMinimaxModel,
  resolveReasoningEffort,
  resolveMinimaxChatCompletionsUrl,
  minimaxApiKeySanityHint,
  normalizeMinimaxApiKey,
} from './minimax-chat.mjs';

const apiKey = normalizeMinimaxApiKey(process.env.MINIMAX_API_KEY);
const base = process.env.MINIMAX_API_BASE || 'https://api.minimax.io';
const model = resolveMinimaxModel();
const effort = resolveReasoningEffort();

if (!apiKey) {
  console.error('FAIL: MINIMAX_API_KEY 未設定');
  process.exit(1);
}

const hint = minimaxApiKeySanityHint(apiKey);
if (hint) console.error('提示：', hint);

console.error('model =', model);
console.error('reasoning_effort =', effort);
console.error('endpoint =', resolveMinimaxChatCompletionsUrl(base));

const t0 = Date.now();
try {
  const out = await minimaxChat({
    apiKey,
    base,
    model,
    system: '你是簡短測試助理。只回一句繁體中文，不要解釋。',
    user: '請回覆：MiniMax 連線成功',
    temperature: 0.1,
    max_completion_tokens: 64,
  });
  const ms = Date.now() - t0;
  console.error('latency_ms =', ms);
  console.error('reply =', out.slice(0, 200));
  if (!String(out || '').trim()) {
    console.error('FAIL: 空回應');
    process.exit(1);
  }
  console.error('OK: MiniMax 測試通過');
} catch (e) {
  console.error('FAIL:', e.message || e);
  process.exit(1);
}
