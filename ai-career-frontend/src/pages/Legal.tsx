export function PrivacyPage() {
  return (
    <div className="bg-page min-h-screen pt-28 px-4 md:px-8 pb-16">
      <div className="max-w-3xl mx-auto glass-card p-8 flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-white/60 leading-relaxed">
          CareerAI uses Google OAuth solely to authenticate your account (name,
          email, and profile avatar). Uploaded PDF resumes and job descriptions
          are processed via the Gemini API to generate ATS analysis, resumes,
          cover letters, and interview practice feedback.
        </p>
        <p className="text-sm text-white/60 leading-relaxed">
          Generated outputs saved to your account history can be deleted by you
          at any time from the History page. Payment transactions are handled
          securely through Razorpay; CareerAI never stores card or bank details.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="bg-page min-h-screen pt-28 px-4 md:px-8 pb-16">
      <div className="max-w-3xl mx-auto glass-card p-8 flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Terms of Service</h1>
        <p className="text-sm text-white/60 leading-relaxed">
          CareerAI provides AI-assisted resume optimization, job matching,
          cover letter drafting, and interview preparation. Outputs are advisory
          and should be reviewed by you before submitting to employers.
        </p>
        <p className="text-sm text-white/60 leading-relaxed">
          Free-tier accounts include 3 AI generation requests. Pro subscriptions
          grant unlimited access for the selected billing period (1 month or 6
          months).
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="bg-page min-h-screen pt-28 px-4 md:px-8 pb-16">
      <div className="max-w-3xl mx-auto glass-card p-8 flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Contact & Support</h1>
        <p className="text-sm text-white/60 leading-relaxed">
          Need help with your account, Pro subscription, or AI feedback? Reach
          out to our support team and include your account email for faster
          assistance.
        </p>
        <div className="p-4 rounded-xl bg-white/4 border border-white/8 text-sm text-white/75">
          Support Email: <span className="text-indigo-300">support@careerai.app</span>
        </div>
      </div>
    </div>
  );
}
