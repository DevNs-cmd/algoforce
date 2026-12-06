import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  Bookmark,
  Check,
  Clock,
  Sparkles,
  Trash2,
  UserCheck,
  Newspaper,
  Mail,
  Bell,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import {
  PULSE_TOPICS,
  enableWebPushNotifications,
  getCurrentPushSubscription,
  sendSelfTestPush,
  unsubscribeWebPush,
  updatePushPreferences,
} from '../utils/webPush'

const API_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com')

export default function UserIntelligenceDashboard() {
  const { user, session, isStaff, isAdmin } = useAuth()
  const [categories, setCategories] = useState([])
  const [preferences, setPreferences] = useState(null)
  const [savedArticles, setSavedArticles] = useState([])
  const [readingHistory, setReadingHistory] = useState([])
  const [personalizedArticles, setPersonalizedArticles] = useState([])
  const [selectedTopics, setSelectedTopics] = useState([])
  const [digestFrequency, setDigestFrequency] = useState('daily')
  const [statusMsg, setStatusMsg] = useState('')
  const [loading, setLoading] = useState(true)

  // AlgoForce Pulse browser notification preferences
  const [pushActive, setPushActive] = useState(false)
  const [pushTopics, setPushTopics] = useState(['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates'])
  const [pushFreq, setPushFreq] = useState('standard')
  const [pushMsg, setPushMsg] = useState('')

  const headers = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token || ''}`,
    }),
    [session?.access_token]
  )

  const loadAccountData = async () => {
    if (!session?.access_token) return
    setLoading(true)
    try {
      const [catRes, prefRes, feedRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/intelligence/categories`).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/intelligence/me/preferences`, { headers }).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/intelligence/feed?limit=12`).then((r) => r.json()),
      ])
      setCategories(catRes.categories || [])
      setPreferences(prefRes.preferences)
      setSelectedTopics(prefRes.preferences?.preferred_categories || [])
      setDigestFrequency(prefRes.preferences?.digest_frequency || 'daily')
      setSavedArticles(prefRes.savedArticles || [])
      setReadingHistory(prefRes.readingHistory || [])

      const allFeed = feedRes.articles || []
      const prefs = prefRes.preferences?.preferred_categories || []
      setPersonalizedArticles(
        prefs.length > 0 ? allFeed.filter((a) => prefs.includes(a.category_slug)) : allFeed
      )
      const sub = await getCurrentPushSubscription().catch(() => null)
      setPushActive(Boolean(sub))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAccountData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token])

  const toggleTopic = (slug) => {
    setSelectedTopics((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    )
  }

  const savePreferences = async (skipOnboarding = false) => {
    setStatusMsg('')
    const res = await fetch(`${API_BASE_URL}/api/intelligence/me/preferences`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        preferred_categories: selectedTopics,
        digest_frequency: digestFrequency,
        onboarding_completed: !skipOnboarding,
        onboarding_skipped: skipOnboarding,
      }),
    })
    if (res.ok) {
      setStatusMsg('Preferences saved.')
      loadAccountData()
    }
  }

  const clearHistory = async () => {
    const res = await fetch(`${API_BASE_URL}/api/intelligence/me/history`, {
      method: 'DELETE',
      headers,
    })
    if (res.ok) {
      setReadingHistory([])
      setStatusMsg('Reading history cleared.')
    }
  }

  const removeSaved = async (articleId) => {
    const res = await fetch(`${API_BASE_URL}/api/intelligence/me/saved/${articleId}`, {
      method: 'DELETE',
      headers,
    })
    if (res.ok) {
      setSavedArticles((prev) => prev.filter((item) => item.article_id !== articleId))
    }
  }

  const showOnboarding =
    preferences && !preferences.onboarding_completed && !preferences.onboarding_skipped

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>My Intelligence Account — AlgoForce</title>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Account Header */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
              <UserCheck className="w-4 h-4" />
              Signed in as {user?.email}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0A2A43]">My AlgoForce Hub</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Your personalized AI Intelligence, Opportunities, Knowledge, Launchpad, Build Studio, and Push preferences.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/intelligence"
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0A2A43]"
            >
              Browse All News
            </Link>
            <Link
              to="/ai-workspace"
              className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#2563EB]"
            >
              AI Workspace
            </Link>
            {isStaff && (
              <Link
                to="/workspace"
                className="px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold"
              >
                Open Workforce OS
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold"
              >
                Admin Console
              </Link>
            )}
          </div>
        </div>

        {/* Ecosystem Quick Launch */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Intelligence', to: '/intelligence', desc: 'Live AI & tech wire' },
            { label: 'Opportunities', to: '/opportunities', desc: 'Grants & programs' },
            { label: 'Knowledge Hub', to: '/knowledge', desc: 'Guides & progress' },
            { label: 'Community', to: '/community', desc: 'Builder threads' },
            { label: 'Launchpad', to: '/launchpad', desc: 'Idea to MVP brief' },
            { label: 'Build Studio', to: '/build-studio', desc: 'Scope a project' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#2563EB] transition shadow-2xs"
            >
              <div className="text-xs font-bold text-[#0A2A43]">{item.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
            </Link>
          ))}
        </section>

        {/* Topic Onboarding / Customization */}
        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0A2A43] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#2563EB]" />
                {showOnboarding ? 'Personalize Your Intelligence Feed (Optional)' : 'Followed Topics & Digest'}
              </h2>
              <p className="text-xs text-slate-500">
                Select categories to tailor your feed, or skip anytime.
              </p>
            </div>
            {showOnboarding && (
              <button
                onClick={() => savePreferences(true)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline self-start"
              >
                Skip for now
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedTopics.includes(cat.slug)
              return (
                <button
                  key={cat.slug}
                  onClick={() => toggleTopic(cat.slug)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {cat.name}
                </button>
              )
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">Digest Preference:</span>
              <select
                value={digestFrequency}
                onChange={(e) => setDigestFrequency(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="daily">Daily Briefing</option>
                <option value="weekly">Weekly Summary</option>
                <option value="none">Paused / Off</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              {statusMsg && <span className="text-xs text-emerald-700 font-semibold">{statusMsg}</span>}
              <button
                onClick={() => savePreferences(false)}
                className="px-5 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32]"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </section>

        {/* Browser Push Notifications (AlgoForce Pulse) */}
        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0A2A43] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#2563EB]" />
                AlgoForce Pulse — Chrome Browser Notifications
              </h2>
              <p className="text-xs text-slate-500">
                Receive real-time web push notifications directly in Chrome without installing an app.
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${pushActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
              {pushActive ? 'Active on This Browser' : 'Not Enabled'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PULSE_TOPICS.filter((t) => !t.staffOnly || isStaff).map((t) => {
              const on = pushTopics.includes(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setPushTopics((prev) => (prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]))
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    on ? 'bg-[#0A2A43] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">Frequency Limit:</span>
              <select
                value={pushFreq}
                onChange={(e) => setPushFreq(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="realtime">Realtime (max 1/min)</option>
                <option value="standard">Standard (max 1/hour)</option>
                <option value="daily_digest">Daily Digest (max 1/day)</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {!pushActive ? (
                <button
                  type="button"
                  onClick={async () => {
                    setPushMsg('')
                    try {
                      await enableWebPushNotifications({
                        accessToken: session?.access_token,
                        topics: pushTopics,
                        frequencyLimit: pushFreq,
                      })
                      setPushActive(true)
                      setPushMsg('Notifications enabled on this browser.')
                    } catch (err) {
                      setPushMsg(err.message)
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                >
                  Enable Notifications
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      setPushMsg('')
                      try {
                        await updatePushPreferences({
                          accessToken: session?.access_token,
                          topics: pushTopics,
                          frequencyLimit: pushFreq,
                        })
                        setPushMsg('Notification preferences saved.')
                      } catch (err) {
                        setPushMsg(err.message)
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold"
                  >
                    Save Push Settings
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setPushMsg('')
                      try {
                        await sendSelfTestPush({ accessToken: session?.access_token })
                        setPushMsg('Test notification dispatched from backend.')
                      } catch (err) {
                        setPushMsg(err.message)
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-[#0A2A43] text-xs font-semibold hover:bg-slate-200"
                  >
                    Send Test Push
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await unsubscribeWebPush({ accessToken: session?.access_token })
                      setPushActive(false)
                      setPushMsg('Unsubscribed from browser push notifications.')
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                  >
                    Unsubscribe
                  </button>
                </>
              )}
            </div>
          </div>

          {pushMsg && <p className="text-xs font-medium text-[#2563EB]">{pushMsg}</p>}
        </section>

        {/* Personalized Feed + Saved + History Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personalized Feed */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#0A2A43] flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-[#2563EB]" />
              Recommended For You
            </h2>
            {loading ? (
              <div className="h-40 bg-slate-50 rounded-2xl animate-pulse" />
            ) : personalizedArticles.length === 0 ? (
              <p className="text-sm text-slate-500">No matching stories yet—check the full Intelligence feed.</p>
            ) : (
              <div className="space-y-3">
                {personalizedArticles.slice(0, 6).map((art) => (
                  <Link
                    key={art.id}
                    to={`/intelligence/${art.category_slug}/${art.slug}`}
                    className="block p-4 rounded-2xl border border-slate-200 hover:border-[#2563EB] transition"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-bold text-[#2563EB] uppercase">{art.primary_source_name}</span>
                      <span>{new Date(art.published_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0A2A43]">{art.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">{art.ai_summary}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Saved & Reading History */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#0A2A43] flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#2563EB]" />
                Saved Articles ({savedArticles.length})
              </h2>
              {savedArticles.length === 0 ? (
                <p className="text-xs text-slate-500">Bookmark any story from AlgoForce Intelligence to read later.</p>
              ) : (
                <div className="space-y-3">
                  {savedArticles.map((s) => (
                    <div key={s.article_id} className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 pb-2.5">
                      <Link
                        to={`/intelligence/${s.news_articles?.category_slug}/${s.news_articles?.slug}`}
                        className="font-semibold text-[#0A2A43] hover:text-[#2563EB] line-clamp-2"
                      >
                        {s.news_articles?.title || 'Saved Brief'}
                      </Link>
                      <button
                        onClick={() => removeSaved(s.article_id)}
                        className="text-slate-400 hover:text-red-600 flex-shrink-0"
                        title="Remove saved article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0A2A43] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500" />
                  Reading History
                </h2>
                {readingHistory.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    Clear History
                  </button>
                )}
              </div>
              {readingHistory.length === 0 ? (
                <p className="text-xs text-slate-500">No recent reading history stored.</p>
              ) : (
                <div className="space-y-2.5">
                  {readingHistory.slice(0, 6).map((h) => (
                    <Link
                      key={h.article_id}
                      to={`/intelligence/${h.news_articles?.category_slug}/${h.news_articles?.slug}`}
                      className="block text-xs font-medium text-slate-700 hover:text-[#2563EB] line-clamp-1"
                    >
                      • {h.news_articles?.title || 'Article'}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
