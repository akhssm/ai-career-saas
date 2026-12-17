import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { Download, Eye, FileText, Loader2, Printer } from "lucide-react";
import { server } from "../main";
import type { ResumeData, ResumeTemplate } from "../types";
import { generateResumePDF } from "../utils";

const PublicResumePage = () => {
  const { shareId = "" } = useParams();
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [template, setTemplate] = useState<ResumeTemplate>("classic");
  const [views, setViews] = useState(0);
  const [paperView, setPaperView] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    axios
      .get(`${server}/api/share/${shareId}`)
      .then(({ data }) => {
        setResume(data.resumeData);
        setTemplate(data.template || "classic");
        setViews(data.views || 1);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [shareId]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center pt-24">
        <Loader2 size={28} className="animate-spin text-indigo-400" />
      </div>
    );
  }

  if (notFound || !resume) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 pt-24 pb-12">
        <div className="glass-card max-w-md w-full p-8 text-center flex flex-col gap-4">
          <h1 className="text-xl font-bold">Shared resume not found</h1>
          <p className="text-sm text-white/50">
            This link may have been removed or expired.
          </p>
          <Link to="/" className="btn-primary py-2.5 px-5 rounded-xl text-sm mx-auto">
            Go to CareerAI
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <div className="glass-card p-3.5 flex items-center justify-between flex-wrap gap-2 print:hidden">
          <span className="feature-pill gap-1.5">
            <Eye size={12} className="text-indigo-400" /> {views} view
            {views === 1 ? "" : "s"} • {template} template
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPaperView((v) => !v)}
              className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
            >
              <FileText size={12} /> {paperView ? "Dark View" : "Paper View"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
            >
              <Printer size={12} /> Print
            </button>
            <button
              type="button"
              onClick={() => generateResumePDF(resume, template)}
              className="btn-primary px-4 py-1.5 rounded-full text-xs flex items-center gap-1.5"
            >
              <Download size={12} /> Download PDF
            </button>
          </div>
        </div>

        <div
          className={`${
            paperView ? "paper-resume" : "glass-card"
          } p-8 flex flex-col gap-5 text-sm ${
            template === "executive" ? "font-serif" : "font-mono"
          }`}
        >
          <div
            className={`border-b border-white/8 pb-5 ${
              template === "modern"
                ? `${
                    paperView ? "bg-slate-900" : "bg-slate-900/70"
                  } -m-8 mb-2 p-8 rounded-t-2xl border-emerald-400/20`
                : template === "executive"
                ? "text-center border-white/20"
                : ""
            }`}
          >
            <h1
              className={`text-2xl font-bold ${
                template === "modern" && paperView ? "!text-white" : "text-white"
              }`}
            >
              {resume.name}
            </h1>
            <div
              className={`flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs ${
                template === "modern" ? "!text-emerald-300" : "text-white/40"
              } ${template === "executive" ? "justify-center" : ""}`}
            >
              {[resume.email, resume.phone, resume.location, resume.linkedin]
                .filter(Boolean)
                .map((v, i) => (
                  <span key={i}>{v}</span>
                ))}
            </div>
          </div>

          {resume.summary && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                Summary
              </p>
              <p className="text-white/65 leading-relaxed">{resume.summary}</p>
            </div>
          )}

          {resume.experience?.length > 0 && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
                Experience
              </p>
              {resume.experience.map((e, i) => (
                <div className="mb-4" key={i}>
                  <div className="flex justify-between flex-wrap gap-1">
                    <span className="font-semibold text-white/85">
                      {e.title} • {e.company}
                    </span>
                    <span className="text-white/35 text-xs">
                      {e.startDate} – {e.endDate}
                    </span>
                  </div>
                  <ul className="mt-1.5 flex flex-col gap-1 pl-3">
                    {e.bullets?.filter(Boolean).map((b, j) => (
                      <li
                        key={j}
                        className="text-white/55 text-xs before:content-['•'] before:mr-2 before:text-white/30"
                      >
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {resume.education?.length > 0 && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
                Education
              </p>
              {resume.education.map((e, i) => (
                <div key={i} className="flex justify-between flex-wrap gap-1 mb-2">
                  <span className="text-white/75 font-medium">
                    {e.degree} • {e.school}
                  </span>
                  <span className="text-white/35 text-xs">
                    {e.year} {e.gpa ? `• GPA ${e.gpa}` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}

          {(resume.skills?.technical?.length > 0 ||
            resume.skills?.soft?.length > 0) && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
                Skills
              </p>
              {resume.skills.technical?.length > 0 && (
                <p className="text-white/60 text-xs mb-1">
                  <span className="text-white/40 font-semibold">
                    Technical:{" "}
                  </span>
                  {resume.skills.technical.join(", ")}
                </p>
              )}
              {resume.skills.soft?.length > 0 && (
                <p className="text-white/60 text-xs">
                  <span className="text-white/40 font-semibold">Soft: </span>
                  {resume.skills.soft.join(", ")}
                </p>
              )}
            </div>
          )}

          {resume.projects?.length > 0 && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
                Projects
              </p>
              {resume.projects.map((p, i) => (
                <div key={i} className="mb-3">
                  <p className="text-white/80 font-semibold">
                    {p.name}
                    {p.link && (
                      <span className="text-indigo-400 ml-2 text-xs font-normal">
                        {p.link}
                      </span>
                    )}
                  </p>
                  <p className="text-white/50 text-xs mt-1">{p.description}</p>
                </div>
              ))}
            </div>
          )}

          {resume.certifications?.length > 0 && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-3">
                Certifications
              </p>
              <div className="flex flex-wrap gap-2">
                {resume.certifications.map((c, i) => (
                  <span key={i} className="feature-pill">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PublicResumePage;
