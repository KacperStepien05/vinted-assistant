import React, { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "../components/LanguageSwitch";
import ThemeToggle from "../components/ThemeToggle";

export default function RegisterPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { t } = useTranslation();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		try {
			const response = await fetch("/auth/register", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email, password }),
			});
			const data = await response.json().catch(() => null);
			if (response.ok) {
				navigate("/login");
				return;
			}
			setError(data?.error ?? "register.failed");
		} catch {
			setError("common.serverUnreachable");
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
					<h1 className="text-lg font-semibold">{t("register.title")}</h1>

					{error && <p className="text-sm text-danger">{t(error)}</p>}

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

					<div>
						<label className="label">{t("common.password")}</label>
						<input
							className="input"
							type="password"
							value={password}
							minLength={8}
							placeholder={t("common.passwordMin")}
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
					</div>

					<button type="submit" className="btn-primary w-full">{t("register.submit")}</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					{t("register.haveAccount")}{" "}
					<Link to="/login" className="text-brand hover:underline">{t("register.login")}</Link>
				</p>
			</div>
		</div>
	);
}