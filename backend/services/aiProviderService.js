/**
 * Shared AI Provider Service for AlgoForce Backend
 * Used by:
 *   - AlgoForce Intelligence grounded article summarization & Q&A assistant
 *   - AlgoForce Workforce WorkMate assistant
 *
 * Uses native fetch with strict timeouts and never exposes API keys.
 */

export function isAiConfigured() {
  return Boolean(
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim()
  )
}

export async function generateStructuredCompletion({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  maxTokens = 700,
  jsonMode = false,
}) {
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim()
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim()

  if (openaiKey) {
    try {
      const body = {
        model: process.env.ALGOFORCE_AI_MODEL || 'gpt-4o-mini',
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }
      if (jsonMode) body.response_format = { type: 'json_object' }

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(18000),
      })
      if (res.ok) {
        const data = await res.json()
        const text = data.choices?.[0]?.message?.content?.trim()
        if (text) return { text, provider: 'openai' }
      }
    } catch (_) {
      // Fall through to next provider
    }
  }

  if (openrouterKey) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openrouterKey}`,
          'HTTP-Referer': 'https://www.algoforceaii.com',
          'X-Title': 'AlgoForce Platform',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          temperature,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(18000),
      })
      if (res.ok) {
        const data = await res.json()
        const text = data.choices?.[0]?.message?.content?.trim()
        if (text) return { text, provider: 'openrouter' }
      }
    } catch (_) {
      // Fall through
    }
  }

  if (anthropicKey) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: maxTokens,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
        signal: AbortSignal.timeout(18000),
      })
      if (res.ok) {
        const data = await res.json()
        const text = data.content?.[0]?.text?.trim()
        if (text) return { text, provider: 'anthropic' }
      }
    } catch (_) {
      // Fall through
    }
  }

  return { text: null, provider: 'fallback' }
}
