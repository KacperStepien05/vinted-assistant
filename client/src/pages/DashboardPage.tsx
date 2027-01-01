import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import { formatPrice } from "../i18n/format";

type Stats = {
	draftCount: number;
	listedCount: number;
	soldCount: number;
	revenue: number;
	profit: number;
	stockValue: number;
};

export default function DashboardPage() {
	const [stats, setStats] = useState<Stats | null>(null);
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { t, language } = useTranslation();

	useEffect(() => {
		const loadStats = async () => {
			try {
				const response = await fetch("/items/stats");
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (!response.ok) {
					setError("dashboard.loadError");
					return;
				}
				const data = await response.json();
				setStats(data);
			} catch {
				setError("common.networkError");
			}
		};
		loadStats();
	}, [navigate]);

	if (error) {
		return <p className="text-red-600">{t(error)}</p>;
	}

	if (!stats) {
		return <p className="text-muted">{t("common.loading")}</p>;
	}

	return (
		<div>
			<h1 className="text-2xl font-semibold mb-4">{t("dashboard.title")}</h1>

			<p className="text-sm text-muted mb-2">{t("dashboard.items")}</p>
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
				<div className="card">
					<p className="text-sm text-muted">{t("statuses.draft")}</p>
					<p className="text-2xl font-semibold">{stats.draftCount}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">{t("statuses.listed")}</p>
					<p className="text-2xl font-semibold text-brand">{stats.listedCount}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">{t("statuses.sold")}</p>
					<p className="text-2xl font-semibold text-green-700">{stats.soldCount}</p>
				</div>
			</div>

			<p className="text-sm text-muted mb-2">{t("dashboard.money")}</p>
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<div className="card">
					<p className="text-sm text-muted">{t("dashboard.revenue")}</p>
					<p className="text-2xl font-semibold">{formatPrice(stats.revenue, language)}</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">{t("dashboard.profit")}</p>
					<p className={`text-2xl font-semibold ${stats.profit < 0 ? "text-red-600" : "text-green-700"}`}>
						{formatPrice(stats.profit, language)}
					</p>
				</div>
				<div className="card">
					<p className="text-sm text-muted">{t("dashboard.stockValue")}</p>
					<p className="text-2xl font-semibold">{formatPrice(stats.stockValue, language)}</p>
				</div>
			</div>
		</div>
	);
}