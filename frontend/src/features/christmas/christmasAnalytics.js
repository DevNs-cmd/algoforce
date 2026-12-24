import { supabase } from '../../services/supabase'

export async function trackChristmasEvent(eventType, { templateId = null, format = null } = {}) {
  try {
    await supabase.from('christmas_analytics_events').insert({
      event_type: eventType,
      template_id: templateId,
      format,
    })
  } catch {
    // Non-blocking privacy-conscious analytics
  }
}
