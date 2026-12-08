import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const emptyAuth = { customer: null, token: null, role: null };

export function AuthProvider({ children }) {
  // Read saved login once, so a page refresh keeps the user logged in
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem('auth');
    return saved ? JSON.parse(saved) : emptyAuth;
  });

  function login(customer, token) {
    const next = { customer, token, role: customer.role };
    setAuth(next);
    localStorage.setItem('auth', JSON.stringify(next));
  }

  function logout() {
    setAuth(emptyAuth);
    localStorage.removeItem('auth');
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
