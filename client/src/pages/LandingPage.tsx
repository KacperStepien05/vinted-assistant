import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "../components/LanguageSwitch";
import { loginAsDemo } from "../lib/demo";
import ThemeToggle from "../components/ThemeToggle";

// MAKE A GIF 
const PREVIEW_SRC = "/landing-preview.gif";

const FEATURES = [
	{ icon: "camera", title: "landing.feature1Title", text: "landing.feature1Text" },
	{ icon: "box", title: "landing.feature2Title", text: "landing.feature2Text" },
	{ icon: "chart", title: "landing.feature3Title", text: "landing.feature3Text" },
	{ icon: "globe", title: "landing.feature4Title", text: "landing.feature4Text" },
];

const STEPS = [
	{ title: "landing.step1Title", text: "landing.step1Text" },
	{ title: "landing.step2Title", text: "landing.step2Text" },
	{ title: "landing.step3Title", text: "landing.step3Text" },
];

function FeatureIcon({ name }: { name: string }) {
	const paths: Record<string, string> = {
		camera: "M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
		box: "M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10",
		chart: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
		globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
	};
	return (
		<svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d={paths[name]} />
		</svg>
	);
}

export default function LandingPage() {
	const [demoLoading, setDemoLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [previewFailed, setPreviewFailed] = useState(false);
	const navigate = useNavigate();
	const { t } = useTranslation();

	useEffect(() => {
		let ignore = false
		const backgroundCheck = async () => {
			 try {
				const response = await fetch("/auth/me")

				if (ignore) {
					return
				}

				if (response.ok) {
					navigate("/dashboard", { replace: true })
				}
			 } catch {
				setError("common.serverUnreachable")
			 } finally {
				setDemoLoading(false)
			 }
		}
		backgroundCheck()
		return () => { 
			ignore = true; 
		}
	}, [navigate]);

	const handleDemo = async () => {
		setError(null)
		setDemoLoading(true)
		try {
			const ok = await loginAsDemo()
			if (ok) {
				navigate("/dashboard")
			} 
			else {
				setError("login.demoUnavailable")
			}
		} catch {
			setError("common.serverUnreachable")
		} finally {
			setDemoLoading(false)
		}
	};

	const demoButton = (
		<button type="button" onClick={handleDemo} disabled={demoLoading} className="btn-primary px-6 py-3 text-base">
			{demoLoading ? t("landing.startingDemo") : t("landing.tryDemo")}
		</button>
	);

	return (
		<div className="min-h-screen flex flex-col">
			<header className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
				<span className="font-semibold text-brand text-lg">{t("common.appName")}</span>
				<div className="ml-auto flex items-center gap-3">
					<ThemeToggle />
					<LanguageSwitch />
					<Link to="/login" className="text-sm text-muted hover:text-ink">
						{t("landing.login")}
					</Link>
				</div>
			</header>

			<main className="flex-1">
				<section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-12 grid gap-10 md:grid-cols-2 md:items-center">
					<div className="text-center md:text-left">
						<h1 className="text-3xl sm:text-5xl font-bold leading-tight tracking-tight">{t("landing.headline")}</h1>
						<p className="mt-4 text-lg text-muted">{t("landing.subtitle")}</p>
						<div className="mt-8 flex flex-col sm:flex-row gap-3">
							{demoButton}
							<Link to="/register" className="btn px-6 py-3 text-base text-center">
								{t("landing.createAccount")}
							</Link>
						</div>
						<p className="mt-3 text-sm text-muted">{t("landing.noSignup")}</p>
						{error && <p className="mt-3 text-sm text-danger">{t(error)}</p>}
					</div>

					<div className="rounded-xl border border-line bg-surface shadow-sm overflow-hidden">
						{previewFailed ? (
							<div className="aspect-[4/3] flex items-center justify-center bg-brand-light text-brand text-sm">
								{t("landing.previewSoon")}
							</div>
						) : (
							<img
								src={PREVIEW_SRC}
								alt={t("landing.previewAlt")}
								onError={() => setPreviewFailed(true)}
								className="w-full aspect-[4/3] object-cover object-top"
							/>
						)}
					</div>
				</section>

				<section className="bg-surface border-y border-line">
					<div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
						<h2 className="text-2xl font-semibold text-center">{t("landing.featuresTitle")}</h2>
						<div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
							{FEATURES.map((feature) => (
								<div key={feature.title} className="rounded-md border border-line p-5 text-center sm:text-left">
									<div className="w-11 h-11 rounded-md bg-brand-light text-brand flex items-center justify-center mx-auto sm:mx-0">
										<FeatureIcon name={feature.icon} />
									</div>
									<h3 className="mt-4 font-semibold">{t(feature.title)}</h3>
									<p className="mt-1 text-sm text-muted">{t(feature.text)}</p>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
					<h2 className="text-2xl font-semibold text-center">{t("landing.howTitle")}</h2>
					<ol className="mt-8 grid gap-6 sm:grid-cols-3">
						{STEPS.map((step, index) => (
							<li key={step.title} className="text-center">
								<span className="mx-auto w-10 h-10 rounded-full bg-brand text-on-brand font-semibold flex items-center justify-center">
									{index + 1}
								</span>
								<h3 className="mt-3 font-semibold">{t(step.title)}</h3>
								<p className="mt-1 text-sm text-muted">{t(step.text)}</p>
							</li>
						))}
					</ol>
				</section>

				<section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
					<div className="rounded-xl bg-brand-light px-6 py-10 text-center">
						<h2 className="text-2xl font-semibold">{t("landing.ctaTitle")}</h2>
						<p className="mt-2 text-muted">{t("landing.ctaText")}</p>
						<div className="mt-6">{demoButton}</div>
					</div>
				</section>
			</main>

			<footer className="py-6 text-center text-xs text-muted">{t("landing.copyright")}</footer>
		</div>
	);
}
