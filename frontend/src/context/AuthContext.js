import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,  setUser]  = useState(null);
  const [token, setToken] = useState(localStorage.getItem("agritech_token"));
  const [lang,  setLang]  = useState(localStorage.getItem("agritech_lang") || "en");

  useEffect(() => {
    if (token) {
      const saved = localStorage.getItem("agritech_user");
      if (saved) setUser(JSON.parse(saved));
    }
  }, [token]);

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem("agritech_token", userToken);
    localStorage.setItem("agritech_user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("agritech_token");
    localStorage.removeItem("agritech_user");
  };

  const switchLang = (l) => {
    setLang(l);
    localStorage.setItem("agritech_lang", l);
  };

  return (
    <AuthContext.Provider value={{ user, token, lang, login, logout, switchLang }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);