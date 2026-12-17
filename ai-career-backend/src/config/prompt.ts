export const ResumeAnalyserPrompt = (jobDescription?: string) => `
You are an expert ATS (Applicant Tracking System) analyzer. Analyze the following resume
and provide:
1. An ATS compatibility score (0-100)
2. Detailed suggestions to improve the resume for better ATS performance
${
  jobDescription?.trim()
    ? `3. Compare the resume against this target Job Description and provide keyword-gap matching:\n"""\n${jobDescription.trim()}\n"""`
    : ""
}

Your entire response must be in valid JSON format. Do not include any text or markdown
formatting outside of the JSON structure.

The JSON object should have the following structure:
{
  "atsScore": 85,
  "scoreBreakdown": {
    "formatting":  { "score": 90, "feedback": "Brief feedback on formatting" },
    "keywords":    { "score": 80, "feedback": "Brief feedback on keyword usage" },
    "structure":   { "score": 85, "feedback": "Brief feedback on resume structure" },
    "readability": { "score": 88, "feedback": "Brief feedback on readability" }
  },
  "suggestions": [
    {
      "category":       "Category name (e.g., Formatting, Content, Keywords, Structure)",
      "issue":          "Description of the issue found",
      "recommendation": "Specific actionable recommendation to fix it",
      "priority":       "high/medium/low"
    }
  ],
  "strengths": ["List of things the resume does well for ATS"],
  "summary":   "A brief 2-3 sentence summary of the overall ATS performance",
  "atsParserXray": {
    "detectedFields": {
      "name": "Candidate Name or Missing",
      "email": "Detected or Missing",
      "phone": "Detected or Missing",
      "location": "Detected or Missing",
      "experienceCount": 2,
      "skillsCount": 10
    },
    "engines": [
      { "name": "Workday / Taleo", "status": "PASS", "score": 92, "note": "Single-column reading order & standard headings parsed cleanly." },
      { "name": "Greenhouse / Lever", "status": "PASS", "score": 95, "note": "Tech stack entities and dates extracted accurately." }
    ],
    "rawExtractedText": "Concise 8-12 line linear plain-text preview of how an enterprise ATS parser extracts the top of this PDF.",
    "bulletAudit": [
      {
        "originalBullet": "Exact weak bullet copied from the resume that lacks measurable impact (max 3)",
        "impactScore": 45,
        "hasMetric": false,
        "issue": "Missing quantifiable metric or scale [Y]"
      }
    ]
  }${
    jobDescription?.trim()
      ? `,
  "jdMatch": {
    "score": 80,
    "matchedKeywords": ["keyword1", "keyword2"],
    "missingKeywords": ["missing1", "missing2"],
    "tailoredTips": ["Specific tip 1 to tailor this resume for the JD", "Specific tip 2"]
  }`
      : ""
  }
}

Focus on: file format and structure compatibility, proper use of standard section headings,
keyword optimization, formatting issues (tables, columns, graphics, special characters),
contact information placement, date formatting, use of action verbs and quantifiable
achievements, section organization and flow.
`;

export const JobMatcherPrompt = (
  mode: string,
  skills?: string[],
  experience?: string
) => `
You are an expert career counselor and job market analyst.
${
  mode === "manual"
    ? `The candidate has these skills: ${skills?.join(
        ", "
      )}\nExperience: ${experience}`
    : "Analyze the attached resume to extract skills and experience."
}
 
Based on this profile, suggest the 5 best matching job roles.
 
Respond ONLY in valid JSON with this exact structure:
{
  "summary": "2-3 sentence overview of the candidate profile and job market fit",
  "jobs": [
    {
      "title": "Job title",
      "company": "Type of company that typically hires this (e.g. 'Startups', 'MNCs', 'Product companies')",
      "matchScore": 85,
      "location": "Remote / Hybrid / On-site",
      "type": "Full-time / Freelance / Contract",
      "skills": ["skill1", "skill2", "skill3"],
      "whyMatch": "Why this role suits the candidate based on their profile",
      "applyTip": "One specific actionable tip to improve their chances of getting this role"
    }
  ]
}
`;

export const buildResumePrompt = (
  mode: string,
  formData?: any,
  feedbackNotes?: string
) => `
You are an expert resume writer and ATS optimization specialist.
${
  mode === "manual"
    ? `Build a professional, ATS-optimized resume using this information:
${JSON.stringify(formData, null, 2)}`
    : "Extract all information from the attached resume and rewrite it to be highly ATS-optimized, professional, and impactful."
}
${
  feedbackNotes?.trim()
    ? `\nSpecifically address these ATS/JD optimization goals while staying truthful to the candidate's real background:\n${feedbackNotes.trim()}`
    : ""
}
 
Return ONLY valid JSON with this exact structure:
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "phone number",
  "location": "City, Country",
  "linkedin": "linkedin url or empty string",
  "summary": "3-4 sentence powerful professional summary optimized for ATS",
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "location": "City, Country",
      "startDate": "Month Year",
      "endDate": "Month Year or Present",
      "bullets": [
        "Achievement-focused bullet with action verb and quantifiable result",
        "Another strong bullet point"
      ]
    }
  ],
  "education": [
    {
      "degree": "Degree Name",
      "school": "Institution Name",
      "location": "City, Country",
      "year": "Graduation Year",
      "gpa": "GPA if provided or empty string"
    }
  ],
  "skills": {
    "technical": ["skill1", "skill2"],
    "soft": ["skill1", "skill2"]
  },
  "projects": [
    {
      "name": "Project Name",
      "description": "2-3 sentence ATS-optimized description with technologies used and impact",
      "link": "project link or empty string"
    }
  ],
  "certifications": ["Certification 1", "Certification 2"]
}
 
ATS Rules to follow:
- Use standard section headings
- Include relevant keywords naturally
- Start each bullet with a strong action verb
- Quantify achievements wherever possible
- Keep language clean, no tables or special characters
- If any field has no data, use empty array or empty string
`;

export const generateInterviewPrompt = (
  round: string,
  mode: string,
  skills?: string,
  experience?: string
) => `
You are an expert ${
  round === "hr" ? "HR interviewer" : "Senior Technical Interviewer"
}.
${
  mode === "manual"
    ? `The candidate has these skills: ${skills}\nBackground: ${experience}`
    : "Analyze the attached resume to understand the candidate's profile."
}
 
Generate a realistic ${
  round === "hr" ? "HR behavioral" : "technical"
} interview question set.
 
Return ONLY valid JSON:
{
  "role": "Inferred or likely job role",
  "round": "${round}",
  "questions": [
    {
      "id": 1,
      "question": "The interview question",
      "hint": "What a good answer should cover (1 sentence)",
      "category": "${
        round === "hr"
          ? "Behavioral/Situational/Cultural Fit"
          : "DSA/System Design/Language/Framework/Concepts"
      }"
    }
  ]
}
 
Rules:
- Generate exactly 10 questions
- ${
  round === "hr"
    ? "Focus on teamwork, conflict, leadership, goals, strengths/weaknesses, culture fit"
    : "Focus on the candidate's specific tech stack, DSA, system design relevant to their level"
}
- Questions should progressively get harder
- Keep questions realistic and commonly asked in actual interviews
`;

export const coverLetterPrompt = (params: {
  mode: "resume" | "manual";
  targetRole: string;
  company: string;
  tone: string;
  jobDescription?: string;
  background?: string;
}) => `
You are an expert executive career coach and cover letter writer.
${
  params.mode === "resume"
    ? "Analyze the attached resume to extract the candidate's name, relevant achievements, skills, and background."
    : `Candidate background & key achievements:\n${params.background}`
}

Target Role: ${params.targetRole}
Target Company: ${params.company}
Tone: ${params.tone}
${
  params.jobDescription?.trim()
    ? `Job Description:\n"""\n${params.jobDescription.trim()}\n"""`
    : ""
}

Write a compelling, tailored, ATS-friendly cover letter (concise, concrete impact, no clichés).
Respond ONLY in valid JSON with this exact structure:
{
  "candidateName": "Candidate Name",
  "subject": "Application for ${params.targetRole} at ${params.company}",
  "greeting": "Dear Hiring Manager,",
  "opening": "Strong opening paragraph connecting candidate's core strengths to the role",
  "bodyParagraphs": [
    "Paragraph highlighting most relevant achievements and measurable impact",
    "Paragraph connecting technical/domain fit and enthusiasm for ${params.company}"
  ],
  "closing": "Confident closing call to action",
  "signOff": "Sincerely,\nCandidate Name"
}
`;

export const evaluateInterviewAnswerPrompt = (params: {
  question: string;
  hint?: string;
  answer: string;
  role?: string;
}) => `
You are an experienced interviewer evaluating a candidate's practice answer${
  params.role ? ` for a ${params.role} role` : ""
}.

Question: ${params.question}
${params.hint ? `Expected focus: ${params.hint}` : ""}
Candidate's Answer:
"""
${params.answer}
"""

Provide constructive, actionable feedback. Respond ONLY in valid JSON with this exact structure:
{
  "score": 78,
  "verdict": "Brief 1-sentence overall verdict",
  "strengths": ["What was good in the answer"],
  "improvements": ["Specific concrete way to improve the answer"],
  "sampleAnswer": "A concise, strong model answer (3-5 sentences) the candidate can learn from"
}
`;

export const linkedinOptimizerPrompt = (params: {
  mode: "resume" | "manual";
  targetRole: string;
  headline?: string;
  about?: string;
  company?: string;
}) => `
You are a LinkedIn personal branding expert and executive tech recruiter.
${
  params.mode === "resume"
    ? "Analyze the attached resume to understand the candidate's background, skills, and achievements."
    : `Candidate current LinkedIn Headline: ${params.headline || "(none)"}\nCurrent About section:\n${params.about || "(none)"}`
}

Target Role: ${params.targetRole}
${params.company?.trim() ? `Target Company for Outreach: ${params.company.trim()}` : ""}

Respond ONLY in valid JSON with this exact structure:
{
  "headlines": [
    "SEO-optimized LinkedIn headline option 1 (under 220 chars)",
    "SEO-optimized LinkedIn headline option 2",
    "SEO-optimized LinkedIn headline option 3"
  ],
  "about": "Compelling 2-3 paragraph first-person LinkedIn About section with measurable impact and recruiter keywords",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "experienceTips": [
    "Actionable tip 1 to improve LinkedIn profile visibility",
    "Actionable tip 2",
    "Actionable tip 3"
  ],
  "outreachMessages": {
    "referralDM": "Short polite LinkedIn message (<300 chars) asking for a referral",
    "recruiterColdEmail": "Concise cold outreach email/message to a hiring manager or recruiter",
    "thankYouNote": "Post-interview thank-you follow-up message"
  }
}
`;

export const skillRoadmapPrompt = (skill: string, targetRole?: string) => `
You are a senior engineering mentor and career coach.
Create a focused, practical 7-day crash preparation roadmap for learning "${skill}"${
  targetRole?.trim() ? ` for a ${targetRole.trim()} role` : ""
}.

Respond ONLY in valid JSON with this exact structure:
{
  "skill": "${skill}",
  "targetRole": "${targetRole?.trim() || "Software / Tech Role"}",
  "estimatedHoursPerDay": "1.5 - 2 hours",
  "overview": "2-sentence overview of why this skill matters and what the candidate will achieve in 7 days",
  "days": [
    {
      "day": 1,
      "topic": "Day 1 topic title",
      "tasks": ["Concrete learning task 1", "Concrete task 2"],
      "practiceTask": "Small hands-on exercise for Day 1"
    }
  ],
  "miniProject": {
    "title": "Portfolio Mini-Project Name",
    "description": "2-sentence description of a buildable mini-project demonstrating ${skill}",
    "bulletForResume": "Strong ATS resume bullet point the candidate can add after building this project"
  },
  "interviewQuestions": [
    "Common interview question 1 about ${skill}",
    "Common interview question 2 about ${skill}",
    "Common interview question 3 about ${skill}"
  ]
}

Rules:
- Include exactly 7 day entries (day 1 through day 7)
- Keep tasks practical and interview-focused
`;

export const xyzBulletPrompt = (params: {
  originalBullet: string;
  metricOutcome: string;
  engineeringAction: string;
  targetRole?: string;
}) => `
You are an anti-hallucination executive resume coach specializing in Google's XYZ formula:
"Accomplished [X] as measured by [Y], by doing [Z]."

STRICT RULE: NEVER invent percentages, dollar/INR amounts, latency metrics, or user counts that the candidate did not explicitly provide below. Use ONLY the verified numbers and engineering facts given.

Original weak bullet: "${params.originalBullet}"
Candidate-supplied outcome / metric [Y]: "${params.metricOutcome}"
Candidate-supplied engineering action / scale [Z]: "${params.engineeringAction}"
${params.targetRole?.trim() ? `Target Role: ${params.targetRole.trim()}` : ""}

Respond ONLY in valid JSON with this exact structure:
{
  "xyzBullet": "Single high-impact resume bullet <= 26 words starting with a strong action verb",
  "impactScore": 92,
  "breakdown": {
    "x": "Core accomplishment [X]",
    "y": "Exact verified metric [Y]",
    "z": "Concrete action / stack [Z]"
  },
  "whyStronger": "1-sentence explanation of why recruiters prefer this version"
}
`;

export const tailorDiffPrompt = (params: {
  resumeData: any;
  jobDescription: string;
}) => `
You are an expert ATS tailoring specialist. Compare the candidate's current structured resume JSON with the target Job Description and propose targeted, TRUTHFUL bullet-level and summary/skill diffs without fabricating experience.

Current Resume JSON:
${JSON.stringify(params.resumeData, null, 2)}

Target Job Description:
"""
${params.jobDescription.trim()}
"""

Respond ONLY in valid JSON with this exact structure:
{
  "estimatedMatchBefore": 64,
  "estimatedMatchAfter": 88,
  "addedKeywords": ["keyword1", "keyword2", "keyword3"],
  "diffs": [
    {
      "id": "diff-1",
      "targetType": "summary",
      "expIndex": -1,
      "bulletIndex": -1,
      "sectionLabel": "Professional Summary",
      "before": "Exact original text from resume",
      "after": "Tailored text aligning accurately with JD keywords",
      "matchGain": 9,
      "reason": "Brief 1-sentence explanation of keyword/impact improvement"
    }
  ]
}

Rules:
- Generate 3 to 5 diffs covering summary, experience bullets ("targetType": "bullet" with 0-based "expIndex" and "bulletIndex"), and/or technical skills ("targetType": "skills", where "before" and "after" are comma-separated skill lists)
- Keep "before" IDENTICAL to the text currently in the resume JSON so the frontend diff UI can apply accepted changes cleanly
- Never invent employers, degrees, or fake metrics
`;

export const offerNegotiationPrompt = (params: {
  role: string;
  company: string;
  currentSalary?: string;
  market: "india" | "global";
  notes?: string;
}) => `
You are a senior compensation & offer negotiation advisor specializing in ${
  params.market === "india"
    ? "India tech compensation (INR LPA, Fixed vs Variable, Joining Bonus, ESOPs)"
    : "Global/US tech compensation (USD Base, Sign-On Bonus, Equity/RSU)"
}.

Role: ${params.role}
Company: ${params.company}
Current / Initial Offer Details: ${params.currentSalary?.trim() || "Not specified — estimate realistic market band"}
Extra Context / Leverage: ${params.notes?.trim() || "Strong interview performance and core stack alignment"}

Respond ONLY in valid JSON with this exact structure:
{
  "marketLabel": "${params.market === "india" ? "India CTC (INR)" : "Global Offer (USD)"}",
  "anchorTarget": "Recommended realistic counter-offer target figure",
  "breakdown": [
    { "label": "Current Offer / Baseline", "value": "Concise summary" },
    { "label": "Target Counter Anchor", "value": "Concise target breakdown" },
    { "label": "Fallback Non-Base Lever", "value": "Joining bonus / sign-on / early review cycle" }
  ],
  "leveragePoints": [
    "Concrete leverage point 1 tailored to this role",
    "Concrete leverage point 2"
  ],
  "counterEmail": "Polite, confident 4-6 sentence ready-to-send recruiter negotiation email",
  "callTalkingPoints": [
    "Short verbal framing line 1 for a live HR call",
    "Short verbal framing line 2"
  ]
}
`;
