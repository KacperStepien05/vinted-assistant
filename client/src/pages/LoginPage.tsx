import React, { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router";

export default function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	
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
			setError(data?.error ?? "Login failed");
		} catch {
			setError("Can't reach the server, check your connection");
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
            setError("Demo account is not available");
        } catch {
            setError("Can't reach the server, check your connection");
        }
    }

	return (
		<div className="min-h-screen flex items-center justify-center p-6">
			<div className="w-full max-w-sm">
				<p className="text-center text-xl font-semibold text-brand mb-6">Vinted Assistant</p>

				<form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-6">
					<h1 className="text-lg font-semibold">Log in</h1>
                    <button type="button" onClick={handleDemo} className="btn w-full">
                        Try the demo
                    </button>
					{resetDone && <p className="text-sm text-green-700">Password changed. You can log in now.</p>}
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
							placeholder="********"
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
						<Link to="/forgot-password" className="text-sm text-brand hover:underline self-end">
							Forgot password?
						</Link>
					</div>

					<button type="submit" className="btn-primary w-full">Log in</button>
				</form>

				<p className="text-center text-sm text-muted mt-4">
					No account?{" "}
					<Link to="/register" className="text-brand hover:underline">Register</Link>
				</p>
			</div>
		</div>
	);
}