import { createContext } from "react";

export type Language = "pl" | "en";

export type LanguageContextValue = {
	language: Language;
	setLanguage: (language: Language) => void;
	t: (key: string) => string;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);
