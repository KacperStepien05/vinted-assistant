import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

export default function ResetPasswordPage() {
	const [searchParams] = useSearchParams();
	const token = searchParams.get("token");
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const navigate = useNavigate();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		if (password !== confirm) {
			setError("Passwords don't match");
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
				setError(data?.error ?? "Something went wrong");
				return;
			}
			navigate("/login?reset=success");
		} catch {
			setError("Can't reach the server, check your connection");
		} finally {
			setSaving(false);
		}
	}

	if (!token) {
		return (
			<div className="min-h-screen flex items-center justify-center p-6">
				<div className="card text-center p-6 max-w-sm">
					<p className="text-muted mb-4">This reset link is invalid.</p>
					<Link to="/forgot-password" className="btn-primary">Request a new link</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex items-center justify-center p-6">
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">Vinted Assistant</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">Set a new password</h1>

					{error && <p className="text-sm text-red-600">{error}</p>}

					<div>
						<label className="label">New password</label>
						<input
							className="input"
							type="password"
							value={password}
							minLength={8}
							placeholder="At least 8 characters"
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
					</div>

					<div>
						<label className="label">Repeat password</label>
						<input
							className="input"
							type="password"
							value={confirm}
							onChange={(e) => setConfirm(e.target.value)}
							required
						/>
					</div>

					<button type="submit" className="btn-primary w-full" disabled={saving}>
						{saving ? "Saving..." : "Change password"}
					</button>
				</form>
			</div>
		</div>
	);
}