import { Link, Outlet, useNavigate } from "react-router";

export default function Layout() {
	const navigate = useNavigate();

	const handleLogout = async () => {
		await fetch("/auth/logout", { method: "POST" });
		navigate("/login");
	};

	return (
		<div className="min-h-screen">
			<nav className="bg-white border-b border-line">
				<div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
					<span className="font-semibold text-brand text-base">Vinted Assistant</span>
					<Link to="/dashboard" className="text-muted hover:text-ink">Dashboard</Link>
					<Link to="/inventory" className="text-muted hover:text-ink">Inventory</Link>
					<Link to="/inventory/new" className="btn-primary ml-auto">+ Add item</Link>
					<button onClick={handleLogout} className="text-muted hover:text-ink cursor-pointer">Logout</button>
				</div>
			</nav>
			<main className="max-w-4xl mx-auto p-6">
				<Outlet />
			</main>
		</div>
	);
}