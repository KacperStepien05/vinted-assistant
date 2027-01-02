// Logs in as the shared demo account. Used by the landing page and the login page.
// Returns true if the login worked, false if the server said no.
// Throws if the server can't be reached (network error).
export async function loginAsDemo(): Promise<boolean> {
	const response = await fetch("/auth/login", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email: "demo@vinted-assistant.app", password: "demo1234" }),
	});
	return response.ok;
}
