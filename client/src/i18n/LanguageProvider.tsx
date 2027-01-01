import { useState } from "react";
import type { ReactNode } from "react";
import { LanguageContext } from "./LanguageContext";
import type { Language } from "./LanguageContext";
import { en } from "./en";
import { pl } from "./pl";

const translations = { en, pl };

function getInitialLanguage(): Language {
	try {
		const lang: string | null = localStorage.getItem("language")

		if (lang === "pl" || lang === "en") {
			return lang
		}
	} catch {
		console.error("Could not get language")
	}
	if (navigator.language.startsWith("pl")) {
		return "pl"
	}
	return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
	const [language, setLanguageState] = useState<Language>(getInitialLanguage);

	const setLanguage = (newLanguage: Language) => {
		setLanguageState(newLanguage);
		try {
			localStorage.setItem("language", newLanguage)
		} catch {
			console.error("Could not set language");
		}
		document.documentElement.lang = newLanguage
	};

	const t = (key: string): string => {
		const parts = key.split(".")
		let current: unknown = translations[language]

		for(const part of parts) {
			if (typeof current !== "object" || current === null) {
				return key
			}
			current = (current as Record<string, unknown>)[part]
		}

		if(typeof current === "string") {
			return current
		}

		return key;
	};

	return (
		<LanguageContext.Provider value={{ language, setLanguage, t }}>
			{children}
		</LanguageContext.Provider>
	);
}
