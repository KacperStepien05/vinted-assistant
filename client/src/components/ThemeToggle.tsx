import { useTheme } from "../theme/useTheme";
import { useTranslation } from "../i18n/useTranslation";

export default function ThemeToggle() {
	const { theme, toggleTheme } = useTheme();
	const { t } = useTranslation();
	const label = theme === "dark" ? t("theme.toLight") : t("theme.toDark");

	return (
		<button
			type="button"
			onClick={toggleTheme}
			aria-label={label}
			title={label}
			className="w-8 h-8 rounded-md border border-line bg-surface text-muted hover:text-ink flex items-center justify-center cursor-pointer"
		>
			{theme === "dark" ? (
				<svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
					<circle cx="12" cy="12" r="4" />
					<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
				</svg>
			) : (
				<svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
					<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
				</svg>
			)}
		</button>
	);
}
