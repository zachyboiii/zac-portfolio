import { buildSystemPrompt } from './systemPrompt'

const API_URL = 'https://openrouter.ai/api/v1/chat/completions'

// Free-tier model IDs change often (a dead one returns 404); refresh from https://openrouter.ai/api/v1/models.
// Reasoning-only models are left out: they spend the 300-token budget thinking and return no text.
const FREE_MODELS = [
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'z-ai/glm-5.3:free',
  'nvidia/nemotron-3.5-lightning:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'prime-intellect/intellect-4:free',
  'recursive/flint-v1.1:free',
  'liquid/lfm-3-1.7b:free',
]

// Parses an SSE stream and calls onChunk for each content delta.
async function readStream(res, onChunk) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data: ')) continue
      const data = trimmed.slice(6)
      if (data === '[DONE]') return
      try {
        const json = JSON.parse(data)
        const chunk = json.choices?.[0]?.delta?.content
        if (chunk) onChunk(chunk)
      } catch {
        // ignore malformed SSE chunks
      }
    }
  }
}

export async function sendToOpenRouter(conversationHistory, context, onChunk) {
  const key = import.meta.env.VITE_OPENROUTER_API_KEY
  if (!key) throw new Error('Missing VITE_OPENROUTER_API_KEY')

  const systemPrompt = buildSystemPrompt(context)

  const models = import.meta.env.VITE_OPENROUTER_MODEL
    ? [import.meta.env.VITE_OPENROUTER_MODEL]
    : FREE_MODELS

  for (const model of models) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://zachyboiii.github.io/zac-portfolio',
        'X-Title': 'zac.ai',
      },
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...conversationHistory,
        ],
        max_tokens: 300,
        temperature: 0.7,
      }),
    })

    // Free models are often removed (404), rate-limited (429) or briefly down (5xx): try the next one.
    if (res.status === 404 || res.status === 429 || res.status >= 500) continue

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`OpenRouter error ${res.status}: ${err}`)
    }

    await readStream(res, onChunk)
    return
  }

  throw new Error('No available models found. Please try again later.')
}
