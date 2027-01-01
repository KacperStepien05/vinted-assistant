import type { Language } from "./LanguageContext";

export function formatPrice(grosze: number, language: Language): string {
	const locale = language === "pl" ? "pl-PL" : "en-GB";
	return new Intl.NumberFormat(locale, { style: "currency", currency: "PLN" }).format(grosze / 100);
}

export function formatDate(date: string, language: Language): string {
	const locale = language === "pl" ? "pl-PL" : "en-GB";
	return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(date));
}
