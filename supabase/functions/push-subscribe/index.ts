import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

    const body = await req.json()
    const action = body?.action || 'subscribe'

    if (action === 'unsubscribe') {
      if (!body?.endpoint) {
        return new Response(JSON.stringify({ error: 'endpoint required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
      await supabase.from('push_subscriptions').delete().eq('endpoint', String(body.endpoint).trim())
      return new Response(JSON.stringify({ unsubscribed: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    if (action === 'preferences') {
      if (!body?.endpoint) {
        return new Response(JSON.stringify({ error: 'endpoint required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
      if (Array.isArray(body.topics)) updates.topics = body.topics
      if (['realtime', 'standard', 'daily_digest'].includes(body.frequencyLimit)) updates.frequency_limit = body.frequencyLimit
      await supabase.from('push_subscriptions').update(updates).eq('endpoint', String(body.endpoint).trim())
      return new Response(JSON.stringify({ updated: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const sub = body?.subscription
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return new Response(JSON.stringify({ error: 'Valid PushSubscription required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    let userId: string | null = null
    const authHeader = req.headers.get('authorization') || ''
    if (authHeader.startsWith('Bearer ')) {
      const { data: userData } = await supabase.auth.getUser(authHeader.slice(7).trim())
      userId = userData?.user?.id || null
    }

    const { data, error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          endpoint: String(sub.endpoint).trim(),
          p256dh: String(sub.keys.p256dh),
          auth: String(sub.keys.auth),
          user_id: userId,
          visitor_token: body.visitorToken ? String(body.visitorToken).slice(0, 80) : null,
          topics: Array.isArray(body.topics) ? body.topics : ['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates'],
          frequency_limit: ['realtime', 'standard', 'daily_digest'].includes(body.frequencyLimit) ? body.frequencyLimit : 'standard',
          user_agent: (req.headers.get('user-agent') || '').slice(0, 240),
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' }
      )
      .select('id, topics, frequency_limit, is_active')
      .single()

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify({ subscribed: true, subscription: data }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
