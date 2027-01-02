import React, { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "../components/LanguageSwitch";
import ThemeToggle from "../components/ThemeToggle";

export default function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [sent, setSent] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sending, setSending] = useState(false);
	const { t } = useTranslation();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);
		setSent(false);
		setSending(true);
		try {
			const response = await fetch("/auth/forgot-password", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email }),
			});
			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error ?? "common.somethingWrong");
				return;
			}
			setSent(true);
		} catch {
			setError("common.serverUnreachable");
		} finally {
			setSending(false);
		}
	}

	return (
		<div className="relative min-h-screen flex items-center justify-center p-6">
			<div className="absolute top-4 right-4 flex items-center gap-2">
				<ThemeToggle />
				<LanguageSwitch />
			</div>
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">{t("common.appName")}</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">{t("forgot.title")}</h1>
					<p className="text-sm text-muted">
						{t("forgot.intro")}
					</p>

					{error && <p className="text-sm text-danger">{t(error)}</p>}
					{sent && (
						<p className="text-sm text-success">
							{t("forgot.sent")} {t("forgot.spam")}
						</p>
					)}

					<div>
						<label className="label">{t("common.email")}</label>
						<input
							className="input"
							type="email"
							value={email}
							placeholder={t("common.emailPlaceholder")}
							onChange={(e) => setEmail(e.target.value)}
							required
						/>
					</div>

					<button type="submit" className="btn-primary w-full" disabled={sending}>
						{sending ? t("forgot.sending") : t("forgot.submit")}
					</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					<Link to="/login" className="text-brand hover:underline">{t("forgot.back")}</Link>
				</p>
			</div>
		</div>
	);
}