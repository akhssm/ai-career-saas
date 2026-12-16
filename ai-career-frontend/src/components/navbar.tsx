import { useState } from "react";
import { useAppData } from "../context/AppContext";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { to: "/analyse", label: "Analyse" },
  { to: "/jobmatcher", label: "JobMatcher" },
  { to: "/resumebuilder", label: "ResumeBuilder" },
  { to: "/coverletter", label: "CoverLetter" },
  { to: "/interviewprep", label: "InterviewPrep" },
  { to: "/history", label: "History" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { isAuth, user } = useAppData();

  return (
    <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 border-b border-white/6 bg-[#080b14]/80 backdrop-blur-xl">
      <Link to={"/"} className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-linear-to-br from-indigo-500 to-emerald-400 flex caret-indigo-50 justify-center shadow-lg shadow-indigo-500/30 text-2xl">
          📚
        </div>
        <span
          className="font-bold text-lg tracking-tight"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          Career<span className="text-gradient">AI</span>
        </span>
      </Link>

      <div className="hidden lg:flex items-center gap-7 text-sm text-white/50">
        {NAV_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="hover:text-white transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="hidden lg:flex items-center gap-3">
        {isAuth ? (
          <Link
            to={"/account"}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <img
              src="/user.png"
              alt=""
              className="w-8 h-8 rounded-full object-cover ring-2 ring-white/10"
            />
            <span className="text-sm text-white/70">
              {user?.name?.split(" ")[0]}
            </span>
          </Link>
        ) : (
          <>
            <Link
              to={"/login"}
              className="text-sm text-white/50 hover:text-white transition-colors px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              to={"/login"}
              className="btn-primary text-sm px-5 py-2 rounded-lg"
            >
              Get Started Free
            </Link>
          </>
        )}
      </div>

      {/* mobile view */}
      <button
        className="lg:hidden text-white/60 hover:text-white"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div className="absolute top-full inset-x-0 bg-[#080b14]/95 backdrop-blur-xl border-b border-white/6 flex flex-col gap-4 px-6 py-6 lg:hidden">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="hover:text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}

          {isAuth ? (
            <Link
              to={"/account"}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <img
                src="/user.png"
                alt=""
                className="w-8 h-8 rounded-full object-cover ring-2 ring-white/10"
              />
              <span className="text-sm text-white/70">
                {user?.name?.split(" ")[0]}
              </span>
            </Link>
          ) : (
            <>
              <Link
                to={"/login"}
                onClick={() => setOpen(false)}
                className="text-sm text-white/50 hover:text-white transition-colors px-4 py-2"
              >
                Sign in
              </Link>
              <Link
                to={"/login"}
                onClick={() => setOpen(false)}
                className="btn-primary text-sm px-5 py-2 rounded-lg"
              >
                Get Started Free
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
