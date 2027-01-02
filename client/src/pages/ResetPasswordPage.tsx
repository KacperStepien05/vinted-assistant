import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "../components/LanguageSwitch";
import ThemeToggle from "../components/ThemeToggle";

export default function ResetPasswordPage() {
	const [searchParams] = useSearchParams();
	const token = searchParams.get("token");
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const navigate = useNavigate();
	const { t } = useTranslation();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		if (password !== confirm) {
			setError("reset.mismatch");
			return;
		}

		setSaving(true);
		try {
			const response = await fetch("/auth/reset-password", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ token, password }),
			});
			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error ?? "common.somethingWrong");
				return;
			}
			navigate("/login?reset=success");
		} catch {
			setError("common.serverUnreachable");
		} finally {
			setSaving(false);
		}
	}

	if (!token) {
		return (
			<div className="min-h-screen flex items-center justify-center p-6">
				<div className="card text-center p-6 max-w-sm">
					<p className="text-muted mb-4">{t("reset.invalid")}</p>
					<Link to="/forgot-password" className="btn-primary">{t("reset.requestNew")}</Link>
				</div>
			</div>
		);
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
					<h1 className="text-lg font-semibold">{t("reset.title")}</h1>

					{error && <p className="text-sm text-danger">{t(error)}</p>}

					<div>
						<label className="label">{t("reset.newPassword")}</label>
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

					<div>
						<label className="label">{t("reset.repeat")}</label>
						<input
							className="input"
							type="password"
							value={confirm}
							onChange={(e) => setConfirm(e.target.value)}
							required
						/>
					</div>

					<button type="submit" className="btn-primary w-full" disabled={saving}>
						{saving ? t("reset.saving") : t("reset.submit")}
					</button>
				</form>
			</div>
		</div>
	);
}