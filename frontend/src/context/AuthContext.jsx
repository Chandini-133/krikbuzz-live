import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('kb_token');
    const storedUser = localStorage.getItem('kb_user');
    if (stored && storedUser) {
      setToken(stored);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  function login(tok, usr) {
    setToken(tok);
    setUser(usr);
    localStorage.setItem('kb_token', tok);
    localStorage.setItem('kb_user', JSON.stringify(usr));
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem('kb_token');
    localStorage.removeItem('kb_user');
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
