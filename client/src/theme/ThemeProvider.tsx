import { useState } from "react";
import type { ReactNode } from "react";
import { ThemeContext } from "./ThemeContext";
import type { Theme } from "./ThemeContext";

function getInitialTheme(): Theme {
	try {
		const saved = localStorage.getItem("theme");
		if (saved === "light" || saved === "dark") {
			return saved;
		}
	} catch {
		console.error("Could not read theme");
	}
	if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
		return "dark";
	}
	return "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [theme, setTheme] = useState<Theme>(getInitialTheme);

	const toggleTheme = () => {
		const newTheme: Theme = theme === "dark" ? "light" : "dark";
		setTheme(newTheme);
		try {
			localStorage.setItem("theme", newTheme);
		} catch {
			console.error("Could not save theme");
		}
		document.documentElement.classList.toggle("dark", newTheme === "dark");
	};

	return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
