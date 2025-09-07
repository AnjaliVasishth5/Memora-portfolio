// ThemeContext.js
import React, { createContext, useContext, useState } from 'react';
import { themes } from './Colors';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [themeKey, setThemeKey] = useState('deepSea'); // default
  const theme = themes[themeKey];

  return (
    <ThemeContext.Provider value={{ theme, themeKey, setThemeKey }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
