/**
 * MetaShift – Gemini advisor (optional). Proposes resolutions for conflicts.
 * If GEMINI_API_KEY is missing, uses deterministic rule-based suggestions.
 * @returns { action, target_system, parameters, confidence, explanation }
 */

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

function ruleBasedProposal(conflict, _state) {
  const { conflict_type, severity, context } = conflict;
  const base = {
    action: '',
    target_system: '',
    parameters: {},
    confidence: 0.7,
    explanation: '',
  };
  if (conflict_type === 'priority_mismatch') {
    return {
      ...base,
      action: 'align_priority',
      target_system: 'hypershift',
      parameters: { use_priority_from: 'omni', omni_priority: context?.omni_priority },
      confidence: 0.75,
      explanation: 'Align hypershift priority with omni to resolve mismatch.',
    };
  }
  if (conflict_type === 'resource_contention') {
    return {
      ...base,
      action: 'throttle_sprints',
      target_system: 'hypershift',
      parameters: {
        max_active_sprints: 3,
        current_sprints: context?.hypershift_active_sprints,
      },
      confidence: 0.8,
      explanation: 'Reduce hypershift active sprints or workshift load to relieve contention.',
    };
  }
  if (conflict_type === 'stale_context') {
    return {
      ...base,
      action: 'refresh_context',
      target_system: 'omni',
      parameters: {},
      confidence: 0.9,
      explanation: 'Refresh omni context to clear stale state.',
    };
  }
  return {
    ...base,
    action: 'review',
    target_system: 'omni',
    parameters: {},
    confidence: 0.5,
    explanation: `Manual review recommended for ${conflict_type} (${severity}).`,
  };
}

async function askGemini(conflict, state) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || typeof key !== 'string' || !key.trim()) return null;
  const url = `${GEMINI_URL}?key=${encodeURIComponent(key.trim())}`;
  const prompt = `You are a system advisor. Given this conflict and system state, respond with exactly one JSON object (no markdown, no code fence) with keys: action (string), target_system (string, one of omni, hypershift, workshift), parameters (object), confidence (number 0-1), explanation (string).

Conflict: ${JSON.stringify(conflict)}
State: ${JSON.stringify(state)}

Reply with only the JSON object.`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 512,
        },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;
    const cleaned = text.replace(/^```\w*\n?|\n?```$/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      action: String(parsed.action ?? 'review'),
      target_system: String(parsed.target_system ?? 'omni'),
      parameters: parsed.parameters && typeof parsed.parameters === 'object' ? parsed.parameters : {},
      confidence: Number(parsed.confidence) >= 0 && Number(parsed.confidence) <= 1 ? Number(parsed.confidence) : 0.6,
      explanation: String(parsed.explanation ?? ''),
    };
  } catch (e) {
    console.error('[geminiAdvisor] Gemini request failed:', e.message);
    return null;
  }
}

/**
 * Propose a resolution for a conflict. Uses Gemini if GEMINI_API_KEY is set; otherwise rule-based.
 * @param {object} conflict - { id?, conflict_type, severity, context }
 * @param {object} state - { omni, hypershift, workshift } last-known metrics per system
 * @returns {Promise<{ action, target_system, parameters, confidence, explanation }>}
 */
export async function proposeResolution(conflict, state) {
  const fallback = ruleBasedProposal(conflict, state);
  const fromGemini = await askGemini(conflict, state ?? {});
  if (fromGemini) return fromGemini;
  return fallback;
}
