export interface User {
  _id: string;
  name: string;
  email: string;
  image: string;
  authProvider?: "google" | "local" | "both";
  targetRole?: string;
  defaultResumeName?: string;
  hasMasterResume?: boolean;
  subscription: Date | null;
  freeRequestsUsed: number;
}

export interface SharedResumeSummary {
  shareId: string;
  template: ResumeTemplate;
  name: string;
  views: number;
  createdAt: string;
}

export interface AppContextType {
  user: User | null;
  loading: boolean;
  isAuth: boolean;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setIsAuth: React.Dispatch<React.SetStateAction<boolean>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  refreshUser: () => Promise<void>;
  LogoutUser: () => void;
}

export interface Job {
  title: string;
  company: string;
  matchScore: number;
  location: string;
  type: string;
  skills: string[];
  whyMatch: string;
  applyTip: string;
}

export interface LiveJob {
  id: number | string;
  title: string;
  company: string;
  location: string;
  type: string;
  salary?: string;
  url: string;
  publishedAt?: string;
}

export interface Question {
  id: number;
  question: string;
  hint: string;
  category: string;
}

export interface InterviewData {
  role: string;
  round: string;
  questions: Question[];
}

export interface AnswerFeedback {
  score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
}

export interface Experience {
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface Education {
  degree: string;
  school: string;
  location: string;
  year: string;
  gpa: string;
}

export interface Project {
  name: string;
  description: string;
  link: string;
}

export type ResumeTemplate = "classic" | "modern" | "executive";

export interface ResumeData {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: { technical: string[]; soft: string[] };
  projects: Project[];
  certifications: string[];
}

export interface ScoreBlock {
  score: number;
  feedback: string;
}

export interface Suggestion {
  category: string;
  issue: string;
  recommendation: string;
  priority: "high" | "medium" | "low";
}

export interface JDMatch {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  tailoredTips: string[];
}

export interface AtsParserEngineCheck {
  name: string;
  status: "PASS" | "WARN" | "FAIL";
  score: number;
  note: string;
}

export interface AtsBulletAudit {
  originalBullet: string;
  impactScore: number;
  hasMetric: boolean;
  issue: string;
}

export interface AtsParserXray {
  detectedFields?: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    experienceCount?: number;
    skillsCount?: number;
  };
  engines?: AtsParserEngineCheck[];
  rawExtractedText?: string;
  bulletAudit?: AtsBulletAudit[];
}

export interface MlFeatureContribution {
  feature: string;
  label: string;
  rawValue: number;
  contributionPts: number;
  impact: "positive" | "negative";
}

export interface MlInsights {
  mlAtsScore: number;
  semanticSimilarity: number;
  bm25Score: number;
  hybridRetrievalScore: number;
  modelName: string;
  latencyMs: number;
  featureContributions: MlFeatureContribution[];
  nlpEntities: {
    skillsFound: string[];
    matchedJdSkills: string[];
    missingJdSkills: string[];
    detectedSections: string[];
    metricsDetected: string[];
    wordCount: number;
    bulletsAnalyzed: number;
    weakPhraseCount: number;
  };
  topMatchedRoles: {
    title: string;
    domain: string;
    hybridScore: number;
    semanticSimilarity: number;
    bm25Score: number;
  }[];
  extractedTextPreview?: string;
}

export interface Analysis {
  atsScore: number;
  scoreBreakdown: {
    formatting: ScoreBlock;
    keywords: ScoreBlock;
    structure: ScoreBlock;
    readability: ScoreBlock;
  };
  suggestions: Suggestion[];
  strengths: string[];
  summary: string;
  jdMatch?: JDMatch;
  atsParserXray?: AtsParserXray;
  mlInsights?: MlInsights;
}

export interface XyzBulletCoachResult {
  xyzBullet: string;
  impactScore: number;
  breakdown: { x: string; y: string; z: string };
  whyStronger: string;
  groundingAudit?: {
    is_grounded: boolean;
    output_numbers: string[];
    ungrounded_numbers: string[];
    grounded_ratio: number;
  };
  mlBulletScore?: {
    impactScore: number;
    tier: string;
  };
}

export interface TailorDiffItem {
  id: string;
  targetType: "summary" | "bullet" | "skills";
  expIndex: number;
  bulletIndex: number;
  sectionLabel: string;
  before: string;
  after: string;
  matchGain: number;
  reason: string;
}

export interface TailorDiffResult {
  estimatedMatchBefore: number;
  estimatedMatchAfter: number;
  addedKeywords: string[];
  diffs: TailorDiffItem[];
}

export interface OfferNegotiationPack {
  marketLabel: string;
  anchorTarget: string;
  breakdown: { label: string; value: string }[];
  leveragePoints: string[];
  counterEmail: string;
  callTalkingPoints: string[];
}

export interface CoverLetterData {
  candidateName: string;
  subject: string;
  greeting: string;
  opening: string;
  bodyParagraphs: string[];
  closing: string;
  signOff: string;
}

export type HistoryType =
  | "analyse"
  | "job-matcher"
  | "interview"
  | "resume-build"
  | "cover-letter"
  | "linkedin"
  | "roadmap";

export interface LinkedinData {
  headlines: string[];
  about: string;
  keywords: string[];
  experienceTips: string[];
  outreachMessages: {
    referralDM: string;
    recruiterColdEmail: string;
    thankYouNote: string;
  };
}

export interface RoadmapDay {
  day: number;
  topic: string;
  tasks: string[];
  practiceTask: string;
}

export interface SkillRoadmapData {
  skill: string;
  targetRole: string;
  estimatedHoursPerDay: string;
  overview: string;
  days: RoadmapDay[];
  miniProject: {
    title: string;
    description: string;
    bulletForResume: string;
  };
  interviewQuestions: string[];
}

export type HistoryResult =
  | Analysis
  | ResumeData
  | InterviewData
  | CoverLetterData
  | LinkedinData
  | SkillRoadmapData
  | { jobs: Job[]; summary: string };

export interface HistoryItem {
  _id: string;
  type: HistoryType;
  title: string;
  meta?: Record<string, unknown>;
  result: HistoryResult;
  createdAt: string;
}

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "interview"
  | "offer"
  | "rejected";

export interface JobApplication {
  _id: string;
  role: string;
  company: string;
  location: string;
  salary: string;
  jobUrl: string;
  status: ApplicationStatus;
  notes: string;
  resumeVariant?: string;
  followUpDate?: string | null;
  appliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  _id: string;
  orderId: string;
  paymentId?: string;
  amount: number;
  currency: string;
  durationMonths: number;
  status: "created" | "paid" | "failed";
  createdAt: string;
}
