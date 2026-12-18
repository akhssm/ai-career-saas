import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import toast, { Toaster } from "react-hot-toast";
import type { AppContextType, User } from "../types";
import { server } from "../main";

const AppContext = createContext<AppContextType | undefined>(undefined);

interface AppProps {
  children: ReactNode;
}

let inFlightProfilePromise: Promise<User> | null = null;

async function fetchProfileWithRetry(token: string): Promise<User> {
  if (inFlightProfilePromise) return inFlightProfilePromise;

  inFlightProfilePromise = (async () => {
    try {
      const { data } = await axios.get<User>(`${server}/api/user/me`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 6000,
      });
      return data;
    } catch (error: unknown) {
      // Retry once after short backoff if backend was briefly restarting
      if (axios.isAxiosError(error) && !error.response) {
        await new Promise((r) => setTimeout(r, 1200));
        const { data } = await axios.get<User>(`${server}/api/user/me`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 6000,
        });
        return data;
      }
      throw error;
    } finally {
      inFlightProfilePromise = null;
    }
  })();

  return inFlightProfilePromise;
}

export const AppProvider = ({ children }: AppProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      // Silently pre-warm sleeping Render backend while visitor browses Home/Login
      fetch(`${server}/health`, { mode: "cors" }).catch(() => {});
      setLoading(false);
      return;
    }

    try {
      const data = await fetchProfileWithRetry(token);
      setUser(data);
      setIsAuth(true);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem("token");
      }
      setUser(null);
      setIsAuth(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const LogoutUser = () => {
    localStorage.removeItem("token");
    setUser(null);
    setIsAuth(false);
    toast.success("Logged Out");
  };

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <AppContext.Provider
      value={{
        isAuth,
        loading,
        setIsAuth,
        setLoading,
        setUser,
        user,
        refreshUser: fetchUser,
        LogoutUser,
      }}
    >
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0f172a",
            color: "#f8fafc",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            fontSize: "13px",
          },
        }}
      />
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAppData = (): AppContextType => {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useAppData must be used within AppProvider");
  }

  return context;
};
