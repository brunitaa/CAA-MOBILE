import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "preferences";

const defaults = {
  speakOnTap: true, // leer la frase cada vez que se añade un pictograma
  largePictograms: false,
  voiceId: null, // null = la mejor voz en español del dispositivo
};

const PreferencesContext = createContext();

export const usePreferences = () => useContext(PreferencesContext);

export const PreferencesProvider = ({ children }) => {
  const [preferences, setPreferences] = useState(defaults);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored) setPreferences({ ...defaults, ...JSON.parse(stored) });
      })
      .catch((err) => console.warn("No se pudieron leer las preferencias:", err));
  }, []);

  const updatePreferences = (changes) => {
    const next = { ...preferences, ...changes };
    setPreferences(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((err) =>
      console.warn("No se pudieron guardar las preferencias:", err)
    );
  };

  return (
    <PreferencesContext.Provider value={{ ...preferences, updatePreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
};
