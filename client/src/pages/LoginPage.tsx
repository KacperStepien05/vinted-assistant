import React, { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import LanguageSwitch from "../components/LanguageSwitch";

export default function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const { t } = useTranslation();
	
	const resetDone = searchParams.get("reset") === "success";

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		try {
			const response = await fetch("/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email, password }),
			});
			const data = await response.json().catch(() => null);
			if (response.ok) {
				navigate("/dashboard");
				return;
			}
			setError(data?.error ?? "login.failed");
		} catch {
			setError("common.serverUnreachable");
		}
	}

    async function handleDemo() {
        setError(null);
        try {
            const response = await fetch("/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: "demo@vinted-assistant.app", password: "demo1234" }),
            });
            if (response.ok) {
                navigate("/dashboard");
                return;
            }
            setError("login.demoUnavailable");
        } catch {
            setError("common.serverUnreachable");
        }
    }

	return (
		<div className="relative min-h-screen flex items-center justify-center p-6">
			<div className="absolute top-4 right-4">
				<LanguageSwitch />
			</div>
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">{t("common.appName")}</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">{t("login.title")}</h1>
                    <button type="button" onClick={handleDemo} className="btn w-full">
                        {t("login.demo")}
                    </button>
					{resetDone && <p className="text-sm text-green-700">{t("login.resetDone")}</p>}
					{error && <p className="text-sm text-red-600">{t(error)}</p>}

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
							placeholder="********"
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
						<Link to="/forgot-password" className="text-sm text-brand hover:underline self-end">
							{t("login.forgot")}
						</Link>
					</div>

					<button type="submit" className="btn-primary w-full">{t("login.submit")}</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					{t("login.noAccount")}{" "}
					<Link to="/register" className="text-brand hover:underline">{t("login.register")}</Link>
				</p>
			</div>
		</div>
	);
}