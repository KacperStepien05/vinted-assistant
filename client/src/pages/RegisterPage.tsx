import React, { useState } from "react";
import { useNavigate, Link } from "react-router";

export default function RegisterPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();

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
			setError(data?.error ?? "Registration failed");
		} catch {
			setError("Can't reach the server, check your connection");
		}
	}

	return (
		<div className="min-h-screen flex items-center justify-center p-6">
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">Vinted Assistant</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">Create account</h1>

					{error && <p className="text-sm text-red-600">{error}</p>}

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

					<div>
						<label className="label">Password</label>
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

					<button type="submit" className="btn-primary w-full">Register</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					Already have an account?{" "}
					<Link to="/login" className="text-brand hover:underline">Log in</Link>
				</p>
			</div>
		</div>
	);
}