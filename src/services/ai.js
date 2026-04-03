// src/services/ai.js
// All AI calls go through Groq API

const GROQ_API_KEY = process.env.REACT_APP_GROQ_API_KEY;
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const callGroq = async (prompt, systemPrompt, maxTokens = 1500) => {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ];
  return callGroqWithHistory(messages, systemPrompt, maxTokens);
};

const callGroqWithHistory = async (messages, systemPrompt, maxTokens = 1500) => {
  // Ensure system prompt is the first message
  const hasSystem = messages.some((m) => m.role === 'system');
  const finalMessages = hasSystem
    ? messages
    : [{ role: 'system', content: systemPrompt }, ...messages];

  const res = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: finalMessages,
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Groq request failed (${res.status}): ${errBody}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
};

/**
 * Strips markdown fences and parses JSON.
 * If parsing fails due to a truncated response (common with AI APIs),
 * attempts to repair the JSON by closing any open structures.
 */
const parseJSON = (text) => {
  const clean = text.replace(/```json\n?|\n?```/g, '').replace(/^```\n?|\n?```$/g, '').trim();

  // First try: direct parse
  try {
    return JSON.parse(clean);
  } catch (_) {}

  // Second try: extract complete question objects
  try {
    const questions = [];
    
    // More robust regex to match complete question objects
    const singleQuoteRegex = /\{\s*"q"\s*:\s*"([^"]*?)"\s*,\s*"options"\s*:\s*\[([\s\S]*?)\]\s*,\s*"answer"\s*:\s*(\d+)\s*,\s*"explanation"\s*:\s*"([^"]*?)"\s*\}/g;
    
    let match;
    while ((match = singleQuoteRegex.exec(clean)) !== null) {
      try {
        // Reconstruct the complete question object
        const q = match[1];
        const optionsStr = match[2];
        const answer = parseInt(match[3]);
        const explanation = match[4];
        
        // Parse options array
        const optionsRegex = /"([^"]*)"/g;
        const options = [];
        let optMatch;
        while ((optMatch = optionsRegex.exec(optionsStr)) !== null) {
          options.push(optMatch[1]);
        }
        
        if (options.length === 4 && answer >= 0 && answer < 4) {
          questions.push({ q, options, answer, explanation });
        }
      } catch (e) {
        // Skip malformed questions
      }
    }
    
    if (questions.length > 0) {
      return { questions };
    }
    
    // Third try: close open structures
    let fixed = clean;
    fixed = fixed.replace(/,\s*[\]\}]\s*$/, ''); // strip trailing comma before bracket
    fixed = fixed.replace(/,\s*$/, ''); // strip trailing comma
    
    // Count open brackets and braces
    const opens = (fixed.match(/\[/g) || []).length;
    const closes = (fixed.match(/\]/g) || []).length;
    const openBraces = (fixed.match(/\{/g) || []).length;
    const closeBraces = (fixed.match(/\}/g) || []).length;
    
    // Close open strings (unterminated strings at end)
    if (fixed.endsWith(',')) {
      fixed = fixed.slice(0, -1);
    }
    const quoteCount = (fixed.match(/"/g) || []).length;
    if (quoteCount % 2 === 1) {
      fixed = fixed + '"';
    }
    
    // Close braces and brackets
    for (let i = 0; i < openBraces - closeBraces; i++) fixed += '}';
    for (let i = 0; i < opens - closes; i++) fixed += ']';
    
    return JSON.parse(fixed);
  } catch (repairErr) {
    throw new Error('Failed to parse AI response. Please try again. Error: ' + repairErr.message);
  }
};

// ── CHATBOT ──────────────────────────────────
export const chatWithAI = async (messages) => {
  return callGroqWithHistory(
    messages,
    `You are StudyBot, an expert academic assistant for students. 
You help with:
- Explaining concepts clearly at different levels
- Solving academic doubts in Physics, Chemistry, Math, Biology, History, etc.
- Providing exam tips and study strategies
- Giving worked examples step by step
Always be encouraging, clear, and student-friendly. 
Format your answers with clear structure using bullet points or numbered steps when helpful.`,
    2000
  );
};

// ── STUDY PLANNER ────────────────────────────
export const generateStudyPlan = async ({ subjects, examDate, dailyHours, difficulty }) => {
  const daysLeft = examDate
    ? Math.max(1, Math.ceil((new Date(examDate) - new Date()) / 86400000))
    : 7;

  const text = await callGroq(
    `Create a ${Math.min(daysLeft, 14)}-day study plan.
Subjects: ${subjects.map(s => `${s.name} (difficulty: ${s.difficulty || difficulty})`).join(', ')}
Daily available hours: ${dailyHours}
Days until exam: ${daysLeft}
Overall difficulty: ${difficulty}

Rules:
- Balance subjects by difficulty (harder = more time)
- Include revision days every 3rd day
- Last 2 days = full revision only
- Tasks per day must fit within daily hours

Return ONLY this JSON structure, no other text:
{
  "plan": [
    {
      "day": "Day 1 – Monday",
      "tasks": [
        { "subject": "Mathematics", "topic": "Quadratic Equations", "duration": "1 hour", "type": "study", "completed": false }
      ]
    }
  ]
}
type values: study, revision, practice`,
    'You are an expert study planner. Return ONLY valid JSON. No markdown, no explanation outside JSON.',
    2000
  );
  return parseJSON(text);
};

// ── NOTES GENERATOR ──────────────────────────
export const generateNotes = async ({ topic, type, subject }) => {
  const prompts = {
    short: `Create SHORT NOTES on "${topic}"${subject ? ` (${subject})` : ''}.
Structure:
📌 DEFINITION
[2-3 clear sentences]

🔑 KEY CONCEPTS  
[4-6 concepts with brief explanations]

⚡ IMPORTANT FACTS
[Key formulas, dates, or must-know facts]

💡 QUICK SUMMARY
[2-3 sentence wrap-up]

Keep under 250 words. Be precise and exam-focused.`,

    bullet: `Create a BULLET POINT SUMMARY on "${topic}"${subject ? ` (${subject})` : ''}.
Format exactly like this:
• Main concept 1
  → Supporting detail
  → Supporting detail
• Main concept 2
  → Supporting detail

Cover ALL major aspects. 15-20 bullets total. Every bullet must add value.`,

    revision: `Create RAPID REVISION NOTES on "${topic}"${subject ? ` (${subject})` : ''} for last-minute exam prep.

🎯 MUST KNOW IN 60 SECONDS
[3-4 absolute must-know points]

🔑 KEY TERMS
[Term: definition — 5-6 terms]

📊 FORMULAS / DATES / NUMBERS  
[Only items that must be memorised]

❓ LIKELY EXAM QUESTIONS
[3-4 questions with one-line answers]

🚨 COMMON MISTAKES TO AVOID
[2-3 frequent student errors]`,
  };

  return callGroq(
    prompts[type] || prompts.short,
    'You are an expert educator. Create well-structured, exam-focused student notes. Use emojis and formatting to make them scannable.',
    1200
  );
};

// ── QUIZ GENERATOR ───────────────────────────
export const generateQuiz = async ({ topic, difficulty, count }) => {
  const difficultyGuide = {
    easy:   'Basic recall and simple understanding.',
    medium: 'Application and analysis. Requires thinking.',
    hard:   'Higher-order thinking, edge cases, multi-step reasoning.',
  };

  // Use higher token limit for more questions, and instruct for concise explanations
  const maxTokens = count <= 3 ? 1500 : count <= 5 ? 2500 : 4000;

  const text = await callGroq(
    `Create exactly ${count} MCQ questions on "${topic}" at ${difficulty} difficulty.
Difficulty guide: ${difficultyGuide[difficulty] || difficultyGuide.medium}

Return ONLY this JSON, absolutely no other text:
{
  "questions": [
    {
      "q": "Complete question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "explanation": "Why the answer is correct (max 20 words)."
    }
  ]
}

Rules:
- "answer" = 0-based index of correct option (integer)
- All 4 options must be plausible
- Questions must cover different aspects of the topic
- Keep explanations under 20 words to avoid truncation
- Output COMPLETE JSON — do not cut off mid-response`,
    'You are a quiz master. Return ONLY valid, complete JSON. No markdown, no text outside the JSON. Keep all strings concise.',
    maxTokens
  );
  return parseJSON(text);
};

// ── WEAK AREA ADVICE ─────────────────────────
export const getWeakAreaAdvice = async (weakAreas) => {
  if (!weakAreas?.length) return 'Take some quizzes first to identify your weak areas! 📝';

  return callGroq(
    `A student has these weak areas based on quiz performance:
${weakAreas.map(w => `- ${w.topic}: ${w.avg_score}% average score (${w.attempts} attempts)`).join('\n')}

Provide personalised improvement advice:
1. Top 3 priority topics to focus on (with specific reasoning)
2. Study strategy for each weak area (specific techniques)
3. Recommended 15-minute daily micro-practice routine
4. An encouraging motivational message

Be practical, specific, and encouraging. Use bullet points.`,
    'You are an academic performance coach. Be encouraging, practical, and specific.',
    800
  );
};
