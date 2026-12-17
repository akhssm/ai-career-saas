import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const NotFoundPage = () => {
  return (
    <div className="flex-1 flex items-center justify-center px-4 pt-24 pb-12">
      <div className="glass-card max-w-md w-full p-8 text-center flex flex-col items-center gap-4">
        <span className="text-4xl font-black text-gradient">404</span>
        <h1 className="text-xl font-bold">Page not found</h1>
        <p className="text-sm text-white/50">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          to="/"
          className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 mt-1"
        >
          <ArrowLeft size={15} /> Return Home
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
