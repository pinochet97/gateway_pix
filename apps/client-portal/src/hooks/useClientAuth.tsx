import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface ClientUser {
  id: string;
  name: string;
  email: string;
  type: string;
  kyc_status: string;
}

interface AuthContextType {
  user: ClientUser | null;
  token: string | null;
  login: (email: string, apiKey: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function ClientAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('client_token'));

  useEffect(() => {
    if (token) {
      fetch('/api/v1/client-auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.success) setUser(d.data);
          else { setToken(null); localStorage.removeItem('client_token'); }
        })
        .catch(() => { setToken(null); localStorage.removeItem('client_token'); });
    }
  }, [token]);

  const login = async (email: string, apiKey: string) => {
    const res = await fetch('/api/v1/client-auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, api_key: apiKey }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error?.message || 'Login falhou');
    setToken(data.data.token);
    setUser(data.data.client);
    localStorage.setItem('client_token', data.data.token);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('client_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token && !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useClientAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useClientAuth must be used within ClientAuthProvider');
  return ctx;
}
