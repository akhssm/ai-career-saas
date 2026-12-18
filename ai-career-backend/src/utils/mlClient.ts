import axios from "axios";

const rawMlUrl = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8001")
  .trim()
  .replace(/\/+$/, "");
const ML_SERVICE_URL = /^https?:\/\//i.test(rawMlUrl)
  ? rawMlUrl
  : rawMlUrl.includes(":")
  ? `http://${rawMlUrl}`
  : `https://${rawMlUrl}`;

async function postMl<T>(path: string, payload: unknown): Promise<T | null> {
  try {
    const { data } = await axios.post<T>(`${ML_SERVICE_URL}${path}`, payload, {
      timeout: 6000,
    });
    return data;
  } catch {
    return null;
  }
}

export async function callMlScoreResume(
  pdfBase64: string,
  jobDescription?: string
) {
  return postMl<Record<string, any>>("/ml/score-resume", {
    pdfBase64,
    jobDescription: jobDescription || "",
  });
}

export async function callMlScoreBullet(bullet: string) {
  return postMl<{
    impactScore: number;
    tier: string;
    probabilities: { weak: number; moderate: number; strongXyz: number };
    latencyMs: number;
  }>("/ml/score-bullet", { bullet });
}

export async function callMlVerifyGrounding(
  rewrite: string,
  sources: string[]
) {
  return postMl<{
    is_grounded: boolean;
    output_numbers: string[];
    ungrounded_numbers: string[];
    grounded_ratio: number;
  }>("/ml/verify-grounding", { rewrite, sources });
}

export async function callMlBenchmarks() {
  try {
    const { data } = await axios.get<Record<string, any>>(
      `${ML_SERVICE_URL}/ml/benchmarks`,
      { timeout: 6000 }
    );
    return data;
  } catch {
    return null;
  }
}
