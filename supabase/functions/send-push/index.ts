import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const OWNER_ADMIN_EMAIL = 'dnsuman.12@gmail.com'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const vapidPub = Deno.env.get('VAPID_PUBLIC_KEY')!
    const vapidPriv = Deno.env.get('VAPID_PRIVATE_KEY')!
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@algoforceaii.com'

    if (!vapidPub || !vapidPriv) {
      return new Response(JSON.stringify({ error: 'VAPID secrets not configured.' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    webpush.setVapidDetails(vapidSubject, vapidPub, vapidPriv)

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const body = await req.json()
    const action = body?.action || 'admin_send'

    const authHeader = req.headers.get('authorization') || ''
    let caller = null
    if (authHeader.startsWith('Bearer ')) {
      const { data } = await supabase.auth.getUser(authHeader.slice(7).trim())
      caller = data?.user || null
    }

    let targets: any[] = []
    let audience = body?.audience || 'all'
    const title = String(body?.title || 'AlgoForce Pulse').trim()
    const msgBody = String(body?.body || 'New update from AlgoForce.').trim()
    const url = String(body?.url || '/intelligence').trim() || '/intelligence'
    const category = String(body?.category || 'ai_news').trim()

    if (action === 'test_self') {
      if (!body?.endpoint) {
        return new Response(JSON.stringify({ error: 'Subscription endpoint required.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const { data: sub } = await supabase
        .from('push_subscriptions')
        .select('*')
        .eq('endpoint', String(body.endpoint).trim())
        .maybeSingle()

      if (!sub) {
        return new Response(JSON.stringify({ error: 'Subscription not found.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const ownsUser = Boolean(caller?.id && sub.user_id === caller.id)
      const ownsVisitor = Boolean(body?.visitorToken && sub.visitor_token === body.visitorToken)
      if (!ownsUser && !ownsVisitor) {
        return new Response(JSON.stringify({ error: 'Ownership check failed.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      targets = [sub]
      audience = 'self_test'
    } else {
      // Strict Owner Admin authorization for broadcasts
      const callerEmail = String(caller?.email || '').toLowerCase()
      if (!caller || callerEmail !== OWNER_ADMIN_EMAIL) {
        return new Response(JSON.stringify({ error: 'Only primary AlgoForce owner admin can broadcast push notifications.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', caller.id)
        .eq('role', 'admin')
        .eq('approval_status', 'approved')
        .maybeSingle()

      if (!roleRow) {
        return new Response(JSON.stringify({ error: 'Admin role approval required.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      let q = supabase.from('push_subscriptions').select('*').eq('is_active', true)
      if (audience === 'staff') q = q.eq('is_workforce_enabled', true)
      const { data: subs } = await q
      targets = subs || []
    }

    const payload = JSON.stringify({
      title,
      body: msgBody,
      url,
      category,
      tag: `algoforce-${category}-${Date.now()}`,
      timestamp: Date.now(),
    })

    let sentCount = 0
    let failedCount = 0
    let expiredCleaned = 0

    for (const sub of targets) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
          { TTL: 86400 }
        )
        sentCount += 1
        await supabase
          .from('push_subscriptions')
          .update({ last_notified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', sub.id)
      } catch (err: any) {
        const status = err?.statusCode
        if (status === 404 || status === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', sub.id)
          expiredCleaned += 1
        } else {
          failedCount += 1
        }
      }
    }

    await supabase.from('push_delivery_logs').insert({
      title,
      body: msgBody,
      target_url: url,
      category,
      audience,
      sent_count: sentCount,
      failed_count: failedCount,
      expired_cleaned: expiredCleaned,
      sent_by: caller?.id || null,
    })

    return new Response(
      JSON.stringify({ success: true, sentCount, failedCount, expiredCleaned, totalTargeted: targets.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
