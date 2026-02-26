import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('pix_admin_token')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      authApi
        .me()
        .then((res) => {
          setUser(res.data.data.user);
        })
        .catch(() => {
          setToken(null);
          setUser(null);
          localStorage.removeItem('pix_admin_token');
          localStorage.removeItem('pix_admin_user');
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const login = async (email: string, password: string) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await authApi.login(email, password);
      const { token: newToken, user: userData } = res.data.data;
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('pix_admin_token', newToken);
      localStorage.setItem('pix_admin_user', JSON.stringify(userData));
    } catch (err: unknown) {
      const rawMessage =
        (err as { response?: { data?: { error?: { message?: string } } } })
          ?.response?.data?.error?.message || '';
      // Traduzir mensagens comuns para português
      let message = rawMessage;
      if (rawMessage.toLowerCase().includes('too many') || rawMessage.toLowerCase().includes('muitas')) {
        message = 'Muitas tentativas de login. Aguarde 5 minutos e tente novamente.';
      } else if (rawMessage.toLowerCase().includes('invalid') || rawMessage.toLowerCase().includes('credentials')) {
        message = 'E-mail ou senha incorretos. Verifique e tente novamente.';
      } else if (!message) {
        message = 'Erro ao fazer login. Tente novamente.';  
      }
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('pix_admin_token');
    localStorage.removeItem('pix_admin_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
