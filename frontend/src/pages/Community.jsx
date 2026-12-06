import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Flag, MessageSquare, Plus, Search, Send } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const CATEGORIES = [
  'All',
  'Founder Discussions',
  'AI Discussions',
  'Technology Questions',
  'Project Showcases',
  'Learning Discussions',
  'Collaboration Requests',
  'Event Discussions',
]

export default function Community() {
  const { user, userDisplayName, isAuthenticated } = useAuth()
  const [posts, setPosts] = useState([])
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [selectedPost, setSelectedPost] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [newPost, setNewPost] = useState({ category: 'AI Discussions', title: '', body: '' })
  const [showComposer, setShowComposer] = useState(false)
  const [feedback, setFeedback] = useState('')

  const PAGE_SIZE = 10

  const loadPosts = async () => {
    let query = supabase
      .from('community_posts')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)

    if (category !== 'All') query = query.eq('category', category)
    if (search.trim()) {
      const term = search.trim().replace(/[%_]/g, '')
      query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`)
    }
    const { data } = await query
    setPosts(data || [])
  }

  useEffect(() => {
    loadPosts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, search, page])

  const loadComments = async (post) => {
    setSelectedPost(post)
    const { data } = await supabase
      .from('community_comments')
      .select('*')
      .eq('post_id', post.id)
      .eq('status', 'published')
      .order('created_at', { ascending: true })
    setComments(data || [])
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!user?.id) return
    setFeedback('')
    const { error } = await supabase.from('community_posts').insert({
      user_id: user.id,
      author_name: userDisplayName || user.email?.split('@')[0] || 'Member',
      category: newPost.category,
      title: newPost.title.trim(),
      body: newPost.body.trim(),
    })
    if (error) setFeedback(error.message)
    else {
      setNewPost({ category: 'AI Discussions', title: '', body: '' })
      setShowComposer(false)
      loadPosts()
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!user?.id || !selectedPost || !commentText.trim()) return
    const { error } = await supabase.from('community_comments').insert({
      post_id: selectedPost.id,
      user_id: user.id,
      author_name: userDisplayName || user.email?.split('@')[0] || 'Member',
      body: commentText.trim(),
    })
    if (!error) {
      setCommentText('')
      loadComments(selectedPost)
    }
  }

  const handleReport = async (postId) => {
    if (!user?.id) return
    await supabase.from('community_reports').insert({
      post_id: postId,
      reporter_id: user.id,
      reason: 'Reported by community member for moderator review',
    })
    setFeedback('Post flagged for administrator moderation review.')
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Community — Founders, Engineers &amp; AI Builders</title>
        <meta name="description" content="Focused professional discussions for AI builders, founders, and technology leaders." />
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                AlgoForce Community
              </span>
              <h1 className="text-3xl font-bold text-[#0A2A43] mt-1">Builder &amp; Founder Discussions</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Moderated technical threads, project showcases, and collaboration requests.
              </p>
            </div>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setShowComposer(!showComposer)}
                className="px-4 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start"
              >
                <Plus className="w-4 h-4" />
                Start Discussion
              </button>
            ) : (
              <Link to="/login?next=/community" className="px-4 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold self-start">
                Sign in to Post
              </Link>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(0)
                  setSearch(e.target.value)
                }}
                placeholder="Search discussions..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setPage(0)
                    setCategory(c)
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                    category === c ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {feedback && <p className="text-xs font-medium text-[#2563EB] bg-white border border-blue-100 rounded-xl p-3">{feedback}</p>}

        {showComposer && isAuthenticated && (
          <form onSubmit={handleCreatePost} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-[#0A2A43]">New Community Discussion</h2>
            <select
              value={newPost.category}
              onChange={(e) => setNewPost({ ...newPost, category: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              type="text"
              required
              minLength={6}
              placeholder="Clear discussion title..."
              value={newPost.title}
              onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <textarea
              rows={3}
              required
              minLength={15}
              placeholder="Share technical context, architecture questions, or collaboration details..."
              value={newPost.body}
              onChange={(e) => setNewPost({ ...newPost, body: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
              Publish Thread
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {posts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                No discussions yet in this topic. Start the first thread!
              </div>
            ) : (
              posts.map((post) => (
                <article
                  key={post.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] font-bold">{post.category}</span>
                    <span className="text-slate-400">{new Date(post.created_at).toLocaleDateString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadComments(post)}
                    className="text-left text-base font-bold text-[#0A2A43] hover:text-[#2563EB] block"
                  >
                    {post.title}
                  </button>
                  <p className="text-xs text-slate-600 line-clamp-3">{post.body}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>By {post.author_name}</span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => loadComments(post)} className="font-semibold text-[#2563EB] inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Comments
                      </button>
                      {isAuthenticated && (
                        <button type="button" onClick={() => handleReport(post.id)} className="text-slate-400 hover:text-rose-600 inline-flex items-center gap-1">
                          <Flag className="w-3 h-3" />
                          Report
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={posts.length < PAGE_SIZE}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit space-y-4">
            {!selectedPost ? (
              <p className="text-xs text-slate-500">Select any discussion thread to view and post comments.</p>
            ) : (
              <>
                <div className="space-y-1 pb-3 border-b border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-[#2563EB]">{selectedPost.category}</span>
                  <h2 className="text-base font-bold text-[#0A2A43]">{selectedPost.title}</h2>
                  <p className="text-xs text-slate-600">{selectedPost.body}</p>
                </div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-xs text-slate-400">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <div className="font-bold text-[#0A2A43]">{c.author_name}</div>
                        <p className="text-slate-600 mt-0.5">{c.body}</p>
                      </div>
                    ))
                  )}
                </div>
                {isAuthenticated && (
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
