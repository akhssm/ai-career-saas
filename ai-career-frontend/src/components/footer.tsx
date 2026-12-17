import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="border-t border-white/6 px-6 md:px-12 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-white/25 text-xs print:hidden">
      <span
        style={{ fontFamily: "'Syne', sans-serif" }}
        className="font-bold text-white/40 text-sm"
      >
        CareerAI
      </span>
      <span>©️ {new Date().getFullYear()} CareerAI. All rights reserved.</span>
      <div className="flex gap-5">
        <Link to="/privacy" className="hover:text-white/60 transition-colors">
          Privacy
        </Link>
        <Link to="/terms" className="hover:text-white/60 transition-colors">
          Terms
        </Link>
        <Link to="/contact" className="hover:text-white/60 transition-colors">
          Contact
        </Link>
      </div>
    </footer>
  );
}

export default Footer;
