import { useTranslation } from "../i18n/useTranslation";
import type { Language } from "../i18n/LanguageContext";

const LANGUAGES: Language[] = ["pl", "en"];

export default function LanguageSwitch() {
	const { language, setLanguage, t } = useTranslation();

	return (
		<div className="flex rounded-md border border-line overflow-hidden text-xs" role="group" aria-label={t("nav.language")}>
			{LANGUAGES.map((lang) => (
				<button
					key={lang}
					type="button"
					onClick={() => setLanguage(lang)}
					aria-pressed={language === lang}
					className={`px-2 py-1 cursor-pointer uppercase ${
						language === lang ? "bg-brand text-on-brand" : "bg-surface text-muted hover:text-ink"
					}`}
				>
					{lang}
				</button>
			))}
		</div>
	);
}
