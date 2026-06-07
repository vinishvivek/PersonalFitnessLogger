// netlify/functions/identify-food.js
export default async (req) => {
  let body
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400 })
  }

  const { provider = 'anthropic', apiKey: clientKey, type, imageBase64, mimeType, description } = body

  const apiKey = clientKey
    || (provider === 'openai' ? process.env.OPENAI_API_KEY : process.env.ANTHROPIC_API_KEY)

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: `No API key found for "${provider}". Add one in Settings.` }),
      { status: 400 }
    )
  }

  const systemPrompt = `You are a precise nutrition assistant.
Return ONLY valid JSON with no markdown, no explanation, exactly this structure:
{"name":string,"servingGrams":number,"caloriesPer100g":number,"proteinPer100g":number,"carbsPer100g":number,"fatPer100g":number,"confidence":number}
All macros are per 100g. servingGrams is a typical single serving size.`

  try {
    let raw
    if (provider === 'openai') {
      raw = await callOpenAI(apiKey, systemPrompt, type, imageBase64, mimeType, description)
    } else {
      raw = await callAnthropic(apiKey, systemPrompt, type, imageBase64, mimeType, description)
    }

    const clean  = raw.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)
    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
}

async function callAnthropic(apiKey, system, type, imageBase64, mimeType, description) {
  const content = type === 'image'
    ? [
        { type: 'image', source: { type: 'base64', media_type: mimeType, data: imageBase64 } },
        { type: 'text', text: 'Identify this food and estimate its macros per 100g.' },
      ]
    : [{ type: 'text', text: description }]

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      system,
      messages: [{ role: 'user', content }],
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || `Anthropic error ${res.status}`)
  return data.content?.find(b => b.type === 'text')?.text || '{}'
}

async function callOpenAI(apiKey, system, type, imageBase64, mimeType, description) {
  const userContent = type === 'image'
    ? [
        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: 'low' } },
        { type: 'text', text: 'Identify this food and estimate its macros per 100g.' },
      ]
    : [{ type: 'text', text: description }]

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: 512,
      messages: [
        { role: 'system', content: system },
        { role: 'user',   content: userContent },
      ],
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || `OpenAI error ${res.status}`)
  return data.choices?.[0]?.message?.content || '{}'
}

export const config = { path: '/api/identify-food' }