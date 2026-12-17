import { useState } from "react";
import { useAppData } from "../context/AppContext";
import { Link, NavLink } from "react-router-dom";
import { History, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/analyse", label: "Analyse" },
  { to: "/jobmatcher", label: "JobMatcher" },
  { to: "/resumebuilder", label: "Resume" },
  { to: "/coverletter", label: "CoverLetter" },
  { to: "/interviewprep", label: "Interview" },
  { to: "/linkedin", label: "LinkedIn" },
  { to: "/tracker", label: "Tracker" },
];

const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
    isActive
      ? "text-white bg-white/8 after:content-[''] after:absolute after:left-2.5 after:right-2.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-linear-to-r after:from-indigo-400 after:to-emerald-400"
      : "text-white/60 hover:text-white hover:bg-white/4"
  }`;

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition-all border-l-2 ${
    isActive
      ? "text-white bg-white/8 border-indigo-400"
      : "text-white/60 border-transparent hover:text-white hover:bg-white/4"
  }`;

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { isAuth, user } = useAppData();

  return (
    <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between gap-4 px-6 md:px-10 py-4 border-b border-white/6 bg-[#080b14]/85 backdrop-blur-xl print:hidden">
      <Link to={"/"} className="flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-linear-to-br from-indigo-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-xl">
          📚
        </div>
        <span
          className="font-bold text-xl tracking-tight"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          Career<span className="text-gradient">AI</span>
        </span>
      </Link>

      <div className="hidden lg:flex flex-1 items-center justify-evenly max-w-4xl mx-auto">
        {NAV_LINKS.map((item) => (
          <NavLink key={item.to} to={item.to} className={desktopLinkClass}>
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="hidden lg:flex items-center gap-2 shrink-0">
        {isAuth ? (
          <>
            <NavLink
              to={"/history"}
              title="Saved History"
              aria-label="Saved History"
              className={({ isActive }) =>
                `p-2 rounded-xl transition-all ${
                  isActive
                    ? "bg-white/10 text-white ring-1 ring-indigo-400/50"
                    : "text-white/55 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <History size={18} />
            </NavLink>
            <NavLink
              to={"/account"}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-1 rounded-xl transition-all ${
                  isActive
                    ? "bg-white/10 ring-1 ring-indigo-400/50"
                    : "hover:bg-white/5"
                }`
              }
            >
              <img
                src={user?.image || "/user.png"}
                alt=""
                className="w-9 h-9 rounded-full object-cover ring-2 ring-white/10"
              />
              <span className="text-sm font-medium text-white/80">
                {user?.name?.split(" ")[0]}
              </span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to={"/login"} className={desktopLinkClass}>
              Sign in
            </NavLink>
            <NavLink
              to={"/signup"}
              className={({ isActive }) =>
                `btn-primary text-sm px-4 py-2 rounded-lg transition-all ${
                  isActive ? "ring-2 ring-emerald-300/60" : ""
                }`
              }
            >
              Sign up
            </NavLink>
          </>
        )}
      </div>

      {/* mobile view */}
      <button
        className="lg:hidden text-white/60 hover:text-white cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {open && (
        <div className="absolute top-full inset-x-0 bg-[#080b14]/95 backdrop-blur-xl border-b border-white/6 flex flex-col gap-2 px-6 py-5 lg:hidden">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={mobileLinkClass}
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/history"
            onClick={() => setOpen(false)}
            className={mobileLinkClass}
          >
            History
          </NavLink>
          <NavLink
            to="/roadmap"
            onClick={() => setOpen(false)}
            className={mobileLinkClass}
          >
            Skill Roadmap
          </NavLink>

          <div className="divider-subtle my-1" />

          {isAuth ? (
            <NavLink
              to={"/account"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all ${
                  isActive ? "bg-white/8 text-white" : "hover:bg-white/4"
                }`
              }
            >
              <img
                src={user?.image || "/user.png"}
                alt=""
                className="w-8 h-8 rounded-full object-cover ring-2 ring-white/10"
              />
              <span className="text-sm text-white/80">
                {user?.name?.split(" ")[0]}
              </span>
            </NavLink>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              <NavLink
                to={"/login"}
                onClick={() => setOpen(false)}
                className={mobileLinkClass}
              >
                Sign in
              </NavLink>
              <NavLink
                to={"/signup"}
                onClick={() => setOpen(false)}
                className="btn-primary text-sm px-5 py-2.5 rounded-lg text-center"
              >
                Sign up
              </NavLink>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
