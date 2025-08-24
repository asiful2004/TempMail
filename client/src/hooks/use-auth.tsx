import { useState, useEffect, createContext, useContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: string;
  username: string;
  email: string;
  isPremium: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  // Get auth token from localStorage
  const getToken = () => localStorage.getItem("auth-token");

  // Query to get current user
  const { data: authData, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    enabled: !!getToken(),
    retry: false,
  });

  useEffect(() => {
    if (authData?.user) {
      setUser(authData.user);
    }
  }, [authData]);

  const login = (userData: User, token: string) => {
    localStorage.setItem("auth-token", token);
    setUser(userData);
    queryClient.invalidateQueries();
  };

  const logout = () => {
    localStorage.removeItem("auth-token");
    setUser(null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
