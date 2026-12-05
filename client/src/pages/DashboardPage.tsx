import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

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
		return <p>{error}</p>;
	}

	if (!stats) {
		return <p>Loading ...</p>;
	}

	return (
		<div className="max-w-3xl mx-auto p-6">
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-2xl font-bold">Dashboard</h1>
				<Link to="/inventory" className="underline">Go to inventory</Link>
			</div>

			<div className="grid grid-cols-3 gap-4 mb-4">
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Draft</p>
					<p className="text-2xl font-bold">{stats.draftCount}</p>
				</div>
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Listed</p>
					<p className="text-2xl font-bold">{stats.listedCount}</p>
				</div>
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Sold</p>
					<p className="text-2xl font-bold">{stats.soldCount}</p>
				</div>
			</div>

			<div className="grid grid-cols-3 gap-4">
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Revenue</p>
					<p className="text-2xl font-bold">{formatPrice(stats.revenue)}</p>
				</div>
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Profit</p>
					<p className={`text-2xl font-bold ${stats.profit < 0 ? "text-red-600" : "text-green-600"}`}>
						{formatPrice(stats.profit)}
					</p>
				</div>
				<div className="border rounded-lg p-4">
					<p className="text-sm text-gray-500">Stock value</p>
					<p className="text-2xl font-bold">{formatPrice(stats.stockValue)}</p>
				</div>
			</div>
		</div>
	);
}