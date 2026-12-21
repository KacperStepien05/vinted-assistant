import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

type Stats = {
	draftCount: number;
	listedCount: number;
	soldCount: number;
	revenue: number;
	profit: number;
	stockValue: number;
};

function formatPrice(grosze: number) {
	return `${(grosze / 100).toFixed(2)} zł`;
}

export default function DashboardPage() {
	const [stats, setStats] = useState<Stats | null>(null);
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();

	useEffect(() => {
		const loadStats = async () => {
			try {
				const response = await fetch("/items/stats");
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (!response.ok) {
					setError("Could not load stats");
					return;
				}
				const data = await response.json();
				setStats(data);
			} catch {
				setError("Network error");
			}
		};
		loadStats();
	}, [navigate]);

	if (error) {
		return <p className="text-red-600">{error}</p>;
	}

	if (!stats) {
		return <p className="text-muted">Loading ...</p>;
	}

	return (
		<div>
			<h1 className="text-2xl font-semibold mb-4">Dashboard</h1>

			<p className="text-sm text-muted mb-2">Items</p>
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
				<div className="card">
					<p className="text-sm text-muted">Draft</p>
					<p className="text-2xl font-semibold">{stats.draftCount}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">Listed</p>
					<p className="text-2xl font-semibold text-brand">{stats.listedCount}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">Sold</p>
					<p className="text-2xl font-semibold text-green-700">{stats.soldCount}</p>
				</div>
			</div>

			<p className="text-sm text-muted mb-2">Money</p>
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<div className="card">
					<p className="text-sm text-muted">Revenue</p>
					<p className="text-2xl font-semibold">{formatPrice(stats.revenue)}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">Profit</p>
					<p className={`text-2xl font-semibold ${stats.profit < 0 ? "text-red-600" : "text-green-700"}`}>
						{formatPrice(stats.profit)}
					</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">Stock value</p>
					<p className="text-2xl font-semibold">{formatPrice(stats.stockValue)}</p>
				</div>
			</div>
		</div>
	);
}