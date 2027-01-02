import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import { formatPrice } from "../i18n/format";
import { thumbnailUrl } from "../photos";

type Stats = {
	draftCount: number;
	listedCount: number;
	soldCount: number;
	revenue: number;
	profit: number;
	stockValue: number;
};

type RecentItem = {
	id: number;
	title: string;
	brand: string | null;
	status: "draft" | "listed" | "sold";
	listPrice: number | null;
	soldPrice: number | null;
	photoUrl: string | null;
};

const ICONS: Record<string, string> = {
	revenue: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
	profit: "M3 17l6-6 4 4 8-8M15 7h6v6",
	stock: "M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10",
};

function StatIcon({ name }: { name: string }) {
	return (
		<span className="w-10 h-10 rounded-md bg-brand-light text-brand flex items-center justify-center shrink-0">
			<svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
				<path d={ICONS[name]} />
			</svg>
		</span>
	);
}

export default function DashboardPage() {
	const [stats, setStats] = useState<Stats | null>(null);
	const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { t, language } = useTranslation();

	useEffect(() => {
		let ignore = false;

		const loadDashboard = async () => {
			try {
				const [statsResponse, itemsResponse] = await Promise.all([fetch("/items/stats"), fetch("/items")]);
				if (ignore) {
					return;
				}
				if (statsResponse.status === 401 || itemsResponse.status === 401) {
					navigate("/login");
					return;
				}
				if (!statsResponse.ok || !itemsResponse.ok) {
					setError("dashboard.loadError");
					return;
				}

				const [statsData, itemsData] = await Promise.all([statsResponse.json(), itemsResponse.json()]);
				if (ignore) {
					return;
				}
				setStats(statsData);
				setRecentItems(itemsData.slice(0, 5));
			} catch {
				if (!ignore) {
					setError("common.networkError");
				}
			}
		};

		loadDashboard();

		return () => {
			ignore = true;
		};
	}, [navigate]);

	if (error) {
		return <p className="text-danger">{t(error)}</p>;
	}

	if (!stats) {
		return <p className="text-muted">{t("common.loading")}</p>;
	}

	const statusCards = [
		{ key: "draft", count: stats.draftCount, dot: "bg-muted" },
		{ key: "listed", count: stats.listedCount, dot: "bg-brand" },
		{ key: "sold", count: stats.soldCount, dot: "bg-success" },
	];

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold">{t("dashboard.title")}</h1>
					<p className="text-muted mt-1">{t("dashboard.subtitle")}</p>
				</div>
				<Link to="/inventory/new" className="btn-primary self-start sm:hidden">
					{t("nav.addItem")}
				</Link>
			</div>

			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<div className="card flex items-start gap-3">
					<StatIcon name="revenue" />
					<div className="min-w-0">
						<p className="text-sm text-muted">{t("dashboard.revenue")}</p>
						<p className="text-2xl font-semibold truncate">{formatPrice(stats.revenue, language)}</p>
					</div>
				</div>
				<div className="card flex items-start gap-3">
					<StatIcon name="profit" />
					<div className="min-w-0">
						<p className="text-sm text-muted">{t("dashboard.profit")}</p>
						<p className={`text-2xl font-semibold truncate ${stats.profit < 0 ? "text-danger" : "text-success"}`}>
							{formatPrice(stats.profit, language)}
						</p>
					</div>
				</div>
				<div className="card flex items-start gap-3">
					<StatIcon name="stock" />
					<div className="min-w-0">
						<p className="text-sm text-muted">{t("dashboard.stockValue")}</p>
						<p className="text-2xl font-semibold truncate">{formatPrice(stats.stockValue, language)}</p>
					</div>
				</div>
			</div>

			<div className="grid grid-cols-3 gap-3">
				{statusCards.map((card) => (
					<div key={card.key} className="card py-3">
						<p className="text-sm text-muted flex items-center gap-2">
							<span className={`w-2 h-2 rounded-full ${card.dot}`} />
							{t(`statuses.${card.key}`)}
						</p>
						<p className="text-xl font-semibold mt-1">{card.count}</p>
					</div>
				))}
			</div>

			<div className="card p-0">
				<div className="flex items-center justify-between px-4 py-3 border-b border-line">
					<h2 className="font-semibold">{t("dashboard.recentTitle")}</h2>
					<Link to="/inventory" className="text-sm text-brand hover:underline">
						{t("dashboard.seeAll")} →
					</Link>
				</div>

				{recentItems.length === 0 ? (
					<p className="px-4 py-8 text-center text-muted">{t("dashboard.recentEmpty")}</p>
				) : (
					<ul>
						{recentItems.map((item) => {
							const price = item.status === "sold" ? item.soldPrice : item.listPrice;
							return (
								<li key={item.id} className="border-b border-line last:border-b-0">
									<Link to={`/inventory/${item.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-page">
										{item.photoUrl ? (
											<img
												src={thumbnailUrl(item.photoUrl, 96)}
												alt=""
												loading="lazy"
												className="w-12 h-12 shrink-0 rounded-md object-cover bg-line"
											/>
										) : (
											<div className="w-12 h-12 shrink-0 rounded-md border border-dashed border-line flex items-center justify-center text-center leading-tight text-[10px] text-muted px-1">
												{t("common.noPhoto")}
											</div>
										)}
										<div className="min-w-0 flex-1">
											<p className="font-medium truncate">{item.title}</p>
											<p className="text-sm text-muted truncate">{item.brand ?? t("common.noBrand")}</p>
										</div>
										<div className="text-right shrink-0">
											<p className="text-sm font-medium">{price !== null ? formatPrice(price, language) : "-"}</p>
											<span className={`badge-${item.status}`}>{t(`statuses.${item.status}`)}</span>
										</div>
									</Link>
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</div>
	);
}
