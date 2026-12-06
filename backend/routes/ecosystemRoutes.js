import crypto from 'crypto'
import express from 'express'
import rateLimit from 'express-rate-limit'
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js'
import { getSupabase } from '../config/database.js'
import { generateStructuredCompletion, isAiConfigured } from '../services/aiProviderService.js'
import { sendWebPushCampaign } from '../services/pushService.js'

const router = express.Router()

const ecoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
})

// ============================================================================
// 1. ALGOFORCE LAUNCHPAD — AI IDEA STRUCTURING (WITH HONEST DISCLAIMERS)
// ============================================================================

router.post('/launchpad/generate', ecoLimiter, requireAuth, async (req, res) => {
  try {
    const { title, problem, targetCustomers, proposedSolution } = req.body || {}
    if (!title || !problem || !targetCustomers || !proposedSolution) {
      return res.status(400).json({ error: 'All four idea fields are required.' })
    }

    const fallback = {
      ai_brief: {
        executive_summary: `${title}: Addressing "${problem}" for ${targetCustomers} via ${proposedSolution}.`,
        business_model: 'Start with a focused B2B/B2C pilot subscription or milestone-based implementation before scaling tiers.',
        disclaimer: 'AI-generated business models, roadmaps, and market assumptions are directional estimates—not verified financial or market facts.',
      },
      mvp_checklist: [
        'Core user authentication & onboarding flow',
        'Primary workflow solving the stated customer pain point',
        'Analytics & customer feedback capture',
        'Deployment, security rules, and landing page',
      ],
      roadmap: [
        'Phase 1 (Weeks 1-2): Problem validation interviews & clickable architecture',
        'Phase 2 (Weeks 3-5): Core MVP build & closed pilot with early adopters',
        'Phase 3 (Weeks 6+): Iterate on usage data & production scale',
      ],
      market_questions: [
        `How are ${targetCustomers} currently solving "${problem}" and what does it cost them?`,
        'What is the single trigger that would make a pilot customer switch this month?',
        'Which compliance, integration, or trust requirement is mandatory before purchase?',
      ],
    }

    let generated = fallback
    let provider = 'fallback'

    if (isAiConfigured()) {
      const { text, provider: usedProvider } = await generateStructuredCompletion({
        systemPrompt:
          'You are an AlgoForce Startup Architect. Return valid JSON ONLY with keys: executive_summary (2 sentences), business_model (2 sentences), mvp_checklist (array of 5 concrete items), roadmap (array of 3 phased milestones), market_questions (array of 4 customer discovery questions). Never fabricate market sizes, TAM numbers, or guaranteed revenue.',
        userPrompt: `Idea: ${title}\nProblem: ${problem}\nTarget Customers: ${targetCustomers}\nProposed Solution: ${proposedSolution}`,
        temperature: 0.25,
        maxTokens: 650,
        jsonMode: true,
      })
      if (text) {
        try {
          const parsed = JSON.parse(text)
          generated = {
            ai_brief: {
              executive_summary: parsed.executive_summary || fallback.ai_brief.executive_summary,
              business_model: parsed.business_model || fallback.ai_brief.business_model,
              disclaimer: fallback.ai_brief.disclaimer,
            },
            mvp_checklist: Array.isArray(parsed.mvp_checklist) ? parsed.mvp_checklist : fallback.mvp_checklist,
            roadmap: Array.isArray(parsed.roadmap) ? parsed.roadmap : fallback.roadmap,
            market_questions: Array.isArray(parsed.market_questions) ? parsed.market_questions : fallback.market_questions,
          }
          provider = usedProvider
        } catch (_) {
          // Keep structured fallback
        }
      }
    }

    return res.json({
      success: true,
      provider,
      aiConfigured: isAiConfigured(),
      ...generated,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// 2. ALGOFORCE BUILD STUDIO — ENQUIRY & PARTNER ATTRIBUTION
// ============================================================================

router.post('/build-studio/submit', ecoLimiter, optionalAuth, async (req, res) => {
  try {
    const {
      title,
      projectType,
      description,
      intendedAudience,
      requirements,
      expectedTimeline,
      budgetRange,
      contactEmail,
      contactName,
      referralCode,
      briefId,
    } = req.body || {}

    if (!title || !projectType || !description || !contactEmail) {
      return res.status(400).json({ error: 'Title, project type, description, and contact email are required.' })
    }

    const supabase = getSupabase() || req.supabase
    if (!supabase) return res.status(503).json({ error: 'Database unavailable.' })

    // Create CRM enquiry in existing service_enquiries table
    const { data: enquiry, error: enqErr } = await supabase
      .from('service_enquiries')
      .insert({
        name: contactName || contactEmail.split('@')[0],
        email: String(contactEmail).trim().toLowerCase(),
        service_name: `Build Studio: ${projectType}`,
        description: `${title}\n\n${description}\n\nAudience: ${intendedAudience || 'N/A'}\nTimeline: ${expectedTimeline || 'TBD'}\nBudget: ${budgetRange || 'TBD'}`,
        budget_range: budgetRange || null,
        timeline: expectedTimeline || null,
        status: 'new',
      })
      .select('id')
      .single()

    if (enqErr) {
      return res.status(400).json({ error: enqErr.message })
    }

    const briefPayload = {
      user_id: req.userId || null,
      contact_email: String(contactEmail).trim().toLowerCase(),
      contact_name: contactName || null,
      project_type: projectType,
      title,
      description,
      intended_audience: intendedAudience || null,
      requirements: requirements || null,
      expected_timeline: expectedTimeline || null,
      budget_range: budgetRange || null,
      status: 'submitted',
      referral_code: referralCode ? String(referralCode).trim().toUpperCase() : null,
      service_enquiry_id: enquiry?.id || null,
      updated_at: new Date().toISOString(),
    }

    let briefRow = null
    if (briefId && req.userId) {
      const { data } = await supabase
        .from('project_briefs')
        .update(briefPayload)
        .eq('id', briefId)
        .eq('user_id', req.userId)
        .select('*')
        .single()
      briefRow = data
    } else {
      const { data } = await supabase.from('project_briefs').insert(briefPayload).select('*').single()
      briefRow = data
    }

    // Transparent partner referral attribution (prevent self-referral)
    if (referralCode && briefRow?.id) {
      const cleanCode = String(referralCode).trim().toUpperCase()
      const { data: partner } = await supabase
        .from('partner_applications')
        .select('user_id')
        .eq('referral_code', cleanCode)
        .eq('status', 'approved')
        .maybeSingle()

      if (partner?.user_id && partner.user_id !== req.userId) {
        await supabase.from('partner_referrals').upsert(
          {
            partner_user_id: partner.user_id,
            referral_code: cleanCode,
            lead_name: contactName || contactEmail,
            lead_email: String(contactEmail).trim().toLowerCase(),
            project_brief_id: briefRow.id,
            status: 'submitted',
          },
          { onConflict: 'partner_user_id,lead_email', ignoreDuplicates: true }
        )
      }
    }

    return res.status(201).json({
      success: true,
      enquiryId: enquiry?.id,
      brief: briefRow,
      note: 'Submitted for human engineering & architecture review. No pricing or delivery timeline is binding until an official AlgoForce proposal is approved.',
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// 3. ALGOFORCE AI WORKSPACE — COST-AWARE USAGE-LIMITED TOOLS
// ============================================================================

const DAILY_AI_LIMIT = 25

const TOOL_SYSTEM_PROMPTS = {
  summarize_article: 'Summarize the provided article or technical text into a 3-sentence executive brief followed by 3 crisp takeaways. Stay strictly faithful to the input.',
  research_assistant: 'Act as a rigorous technical research assistant. Structure your answer into Core Concepts, Practical Tradeoffs, and Verification Steps.',
  idea_analyzer: 'Evaluate the business or product idea honestly: list Strengths, Key Risks, and 3 MVP Validation Experiments. State clearly that estimates are directional, not guaranteed.',
  prompt_helper: 'Refine the user prompt into a clean, structured, reusable production prompt with Role, Context, Constraints, and Output Format.',
  doc_summarizer: 'Extract key decisions, action items, owners (if stated), and open questions from the pasted document text.',
  tech_explainer: 'Explain the requested technology clearly for builders and executives: What It Is, When To Use It, and Limitations.',
}

router.post('/ai-tools/run', ecoLimiter, requireAuth, async (req, res) => {
  try {
    const { toolName, promptInput } = req.body || {}
    if (!TOOL_SYSTEM_PROMPTS[toolName]) {
      return res.status(400).json({ error: 'Unsupported AI Workspace tool.' })
    }
    const cleanInput = String(promptInput || '').trim()
    if (cleanInput.length < 10 || cleanInput.length > 6000) {
      return res.status(400).json({ error: 'Input must be between 10 and 6,000 characters.' })
    }

    const supabase = getSupabase() || req.supabase
    const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count } = await supabase
      .from('ai_workspace_outputs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.userId)
      .gte('created_at', sinceIso)

    if ((count || 0) >= DAILY_AI_LIMIT) {
      return res.status(429).json({
        error: `Daily AI Workspace usage limit (${DAILY_AI_LIMIT} runs / 24h) reached.`,
      })
    }

    if (!isAiConfigured()) {
      return res.status(503).json({
        error: 'AI provider API keys are not configured on the backend server.',
        aiConfigured: false,
      })
    }

    const { text, provider } = await generateStructuredCompletion({
      systemPrompt: TOOL_SYSTEM_PROMPTS[toolName],
      userPrompt: cleanInput,
      temperature: 0.25,
      maxTokens: 700,
    })

    if (!text) {
      return res.status(502).json({ error: 'AI provider did not return a response.' })
    }

    const { data: saved } = await supabase
      .from('ai_workspace_outputs')
      .insert({
        user_id: req.userId,
        tool_name: toolName,
        prompt_input: cleanInput.slice(0, 1500),
        output_text: text,
        provider,
      })
      .select('*')
      .single()

    return res.json({
      success: true,
      output: text,
      provider,
      remainingToday: Math.max(0, DAILY_AI_LIMIT - ((count || 0) + 1)),
      savedRecord: saved,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// 4. ADMIN PARTNER APPROVAL & PUSH TRIGGER
// ============================================================================

router.post('/admin/partner-decision/:id', ecoLimiter, requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body || {}
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved or rejected.' })
    }

    const supabase = getSupabase() || req.supabase
    const referralCode = status === 'approved' ? `AF-PART-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : null

    const { data: appRow, error } = await supabase
      .from('partner_applications')
      .update({
        status,
        referral_code: referralCode,
        reviewed_by: req.userId,
      })
      .eq('id', req.params.id)
      .select('*')
      .single()

    if (error || !appRow) return res.status(404).json({ error: error?.message || 'Application not found.' })

    if (status === 'approved') {
      await supabase.from('user_roles').upsert(
        {
          user_id: appRow.user_id,
          role: 'partner',
          approval_status: 'approved',
          assigned_by: req.userId,
          assigned_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,role' }
      )
    }

    await supabase.from('notifications').insert({
      user_id: appRow.user_id,
      title: `Partner Application ${status === 'approved' ? 'Approved' : 'Updated'}`,
      body:
        status === 'approved'
          ? `Your AlgoForce Partner Network application was approved. Referral code: ${referralCode}`
          : 'Your partner application status was updated by an administrator.',
      type: 'partner',
    }).catch(() => {})

    // Best-effort Pulse notification if configured
    sendWebPushCampaign({
      title: 'AlgoForce Partner Network Update',
      body: `Partner application status: ${status}.`,
      url: '/partners',
      category: 'product_updates',
      dedupKey: `partner-${appRow.id}-${status}`,
    }).catch(() => {})

    return res.json({ success: true, application: appRow })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
