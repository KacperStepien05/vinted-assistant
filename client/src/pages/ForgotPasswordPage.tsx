import React, { useState } from "react";
import { Link } from "react-router";

export default function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [sending, setSending] = useState(false);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);
		setMessage(null);
		setSending(true);
		try {
			const response = await fetch("/auth/forgot-password", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email }),
			});
			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error ?? "Something went wrong");
				return;
			}
			setMessage(data?.message ?? "Check your inbox");
		} catch {
			setError("Can't reach the server, check your connection");
		} finally {
			setSending(false);
		}
	}

	return (
		<div className="min-h-screen flex items-center justify-center p-6">
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">Vinted Assistant</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">Forgot password</h1>
					<p className="text-sm text-muted">
						Type your email and we'll send you a link to set a new password.
					</p>

					{error && <p className="text-sm text-red-600">{error}</p>}
					{message && (
						<p className="text-sm text-green-700">
							{message} Check your spam folder too.
						</p>
					)}

					<div>
						<label className="label">Email</label>
						<input
							className="input"
							type="email"
							value={email}
							placeholder="you@mail.com"
							onChange={(e) => setEmail(e.target.value)}
							required
						/>
					</div>

					<button type="submit" className="btn-primary w-full" disabled={sending}>
						{sending ? "Sending..." : "Send reset link"}
					</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					<Link to="/login" className="text-brand hover:underline">Back to login</Link>
				</p>
			</div>
		</div>
	);
}