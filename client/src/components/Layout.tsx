import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "./LanguageSwitch";
import ThemeToggle from "./ThemeToggle";

export default function Layout() { 
	const [menuOpen, setMenuOpen] = useState(false);
	const navigate = useNavigate();
	const { t } = useTranslation();

	const handleLogout = async () => {
		setMenuOpen(false);
		await fetch("/auth/logout", { method: "POST" });
		navigate("/login");
	};

	const closeMenu = () => setMenuOpen(false);

	return (
		<div className="min-h-screen">
			<nav className="bg-surface border-b border-line">
				<div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-6 text-sm">
					<Link to="/dashboard" className="font-semibold text-brand text-base">
						{t("common.appName")}
					</Link>

					<div className="hidden sm:flex items-center gap-6">
						<Link to="/dashboard" className="text-muted hover:text-ink">{t("nav.dashboard")}</Link>
						<Link to="/inventory" className="text-muted hover:text-ink">{t("nav.inventory")}</Link>
					</div>

					<div className="hidden sm:flex items-center gap-2 ml-auto">
						<ThemeToggle />
						<LanguageSwitch />
						<Link to="/inventory/new" className="btn-primary whitespace-nowrap">{t("nav.addItem")}</Link>
						<button onClick={handleLogout} className="btn">{t("nav.logout")}</button>
					</div>

					<button
						onClick={() => setMenuOpen(!menuOpen)}
						className="sm:hidden ml-auto p-2 text-ink cursor-pointer"
						aria-label={t("nav.menu")}
						aria-expanded={menuOpen}
					>
						{menuOpen ? (
							<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<path d="M6 6l12 12M18 6L6 18" />
							</svg>
						) : (
							<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<path d="M4 6h16M4 12h16M4 18h16" />
							</svg>
						)}
					</button>
				</div>

				{menuOpen && (
					<div className="sm:hidden border-t border-line px-4 py-3 flex flex-col gap-1 text-sm">
						<Link to="/dashboard" onClick={closeMenu} className="py-2 text-ink">{t("nav.dashboard")}</Link>
						<Link to="/inventory" onClick={closeMenu} className="py-2 text-ink">{t("nav.inventory")}</Link>

						<div className="flex items-center justify-between py-2">
							<span className="text-muted">{t("nav.language")}</span>
							<div className="flex items-center gap-2">
								<ThemeToggle />
								<LanguageSwitch />
							</div>
						</div>

						<div className="flex flex-col gap-2 mt-2">
							<Link to="/inventory/new" onClick={closeMenu} className="btn-primary text-center">
								{t("nav.addItem")}
							</Link>
							<button onClick={handleLogout} className="btn w-full">{t("nav.logout")}</button>
						</div>
					</div>
				)}
			</nav>

			<main className="max-w-4xl mx-auto p-4 sm:p-6">
				<Outlet />
			</main>
		</div>
	);
}