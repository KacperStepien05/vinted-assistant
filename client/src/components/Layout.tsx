import { Link, Outlet, useNavigate } from "react-router";

export default function Layout() {
	const navigate = useNavigate();

	const handleLogout = async () => {
		await fetch("/auth/logout", { method: "POST" });
		navigate("/login");
	};

	return (
		<div className="min-h-screen bg-gray-50">
			<nav className="bg-white border-b">
				<div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-6">
					<span className="font-bold text-teal-700">Vinted Assistant</span>
					<Link to="/dashboard" className="hover:underline">Dashboard</Link>
					<Link to="/inventory" className="hover:underline">Inventory</Link>
					<Link to="/inventory/new" className="hover:underline">Add item</Link>
					<button onClick={handleLogout} className="ml-auto text-gray-500 hover:underline">
						Logout
					</button>
				</div>
			</nav>
			<main className="max-w-4xl mx-auto p-6">
				<Outlet />
			</main>
		</div>
	);
}