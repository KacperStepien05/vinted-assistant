type SendEmailInput = {
    to: string,
    subject: string,
    html: string,
    text: string,
}


export async function sendEmail({ to, subject, html, text }: SendEmailInput) {
    const apiKey = process.env.BREVO_API_KEY
    const from = process.env.EMAIL_FROM
    if (!apiKey || !from) {
        throw new Error("Email is not configured")
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "api-key": apiKey,
        },
		body: JSON.stringify({
			sender: { name: "Vinted Assistant", email: from },
			to: [{ email: to }],
			subject,
			htmlContent: html,
			textContent: text,
		}),
		signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
        const details = await response.text()
        throw new Error(`Brevo error ${response.status}: ${details}`)
    }
}