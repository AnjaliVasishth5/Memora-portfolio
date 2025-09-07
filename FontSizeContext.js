// FontSizeContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getUID } from './UserSession';

const FontSizeContext = createContext();

export function FontSizeProvider({ children }) {
  const [fontSize, setFontSize] = useState('medium');

  const loadFontSize = async () => {
    const uid = await getUID();
    if (!uid) return;

    try {
      const ref = doc(db, 'users', uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        setFontSize(data.fontSize || 'medium');
      }
    } catch (error) {
      console.error('Error loading font size:', error);
    }
  };

  const getFontSize = () => {
    switch (fontSize) {
      case 'small':
        return 14;
      case 'large':
        return 20;
      case 'xlarge':
        return 24;
      default:
        return 16; // medium
    }
  };

  useEffect(() => {
    loadFontSize();
  }, []);

  return (
    <FontSizeContext.Provider
      value={{ fontSize, setFontSize, refreshFontSize: loadFontSize, getFontSize }}
    >
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  return useContext(FontSizeContext);
}
