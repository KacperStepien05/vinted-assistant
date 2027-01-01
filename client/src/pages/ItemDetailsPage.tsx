import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useTranslation } from "../i18n/useTranslation";
import { formatDate, formatPrice } from "../i18n/format";
import { thumbnailUrl } from "../photos";

type Item = {
	id: number;
	title: string;
	brand: string | null;
	size: string | null;
	category: string | null;
	condition: string | null;
	description: string | null;
	status: "draft" | "listed" | "sold";
	buyPrice: number | null;
	listPrice: number | null;
	soldPrice: number | null;
	photoUrl: string | null;
	createdAt: string;
	listedAt: string | null;
	soldAt: string | null;
};

type Profit = {
	value: number;
	expected: boolean;
};

type TimelineStep = {
	label: string;
	date: string;
};

function getProfit(item: Item): Profit | null {
	if (item.status === "sold") {
		if (item.soldPrice !== null && item.buyPrice !== null) {
			return { value: item.soldPrice - item.buyPrice, expected: false }
		}
		return null
	}
	if (item.listPrice !== null && item.buyPrice !== null) {
		return { value: item.listPrice - item.buyPrice, expected: true }
	}
	return null;
}

function daysBetween(from: string, to: string): number {
	if (from !== "" && to !== "") {
		const betweenTime = new Date(to).getTime() - new Date(from).getTime()
		return Math.round(betweenTime / (1000 * 60 * 60 * 24))
	}
	return 0;
}

function getTimeline(item: Item): TimelineStep[] {
	const steps: TimelineStep[] = [
		{ label: "details.added", date: item.createdAt },
	];

	if (item.listedAt !== null && (item.status === "listed" || item.status === "sold")) {
		steps.push({ label: "details.listed", date: item.listedAt });
	}

	if (item.soldAt !== null && item.status === "sold") {
		steps.push({ label: "details.sold", date: item.soldAt });
	}

	return steps;
}

export default function ItemDetailsPage() {
	const [item, setItem] = useState<Item | null>(null);
	const [notFound, setNotFound] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [updating, setUpdating] = useState(false);
	const [showSoldInput, setShowSoldInput] = useState(false);
	const [soldPrice, setSoldPrice] = useState("");
	const [copied, setCopied] = useState<string | null>(null);
	const navigate = useNavigate();
	const { id } = useParams();
	const { t, language } = useTranslation();

	useEffect(() => {
		const loadItem = async () => {
			try {
				const response = await fetch(`/items/${id}`);
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (response.status === 404) {
					setNotFound(true);
					return;
				}
				if (!response.ok) {
					setError("common.somethingWrong");
					return;
				}
				const data = await response.json();
				setItem(data);
			} catch {
				setError("common.networkError");
			}
		};
		loadItem();
	}, [id, navigate]);

	const updateItem = async (body: { status: string; soldPrice?: number }) => {
		setUpdating(true);
		setError(null);

		try {
			const response = await fetch(`/items/${id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});

			if (response.status === 401) {
				navigate("/login");
				return;
			}

			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error || "details.updateError");
				return;
			}

			setItem(data);
		} catch {
			setError("common.networkError");
		} finally {
			setUpdating(false);
		}
	};

	const handleMarkListed = () => {
		updateItem({ status: "listed" });
	};

	const handleConfirmSold = async () => {
		if (soldPrice === "") {
			setError("details.soldPriceRequired");
			return;
		}
		await updateItem({ status: "sold", soldPrice: Math.round(Number(soldPrice) * 100) });
		setShowSoldInput(false);
	};

	const handleDelete = async () => {
		if (!window.confirm(t("item.deleteConfirm"))) {
			return;
		}
		try {
			const response = await fetch(`/items/${id}`, { method: "DELETE" });
			if (response.status === 401) {
				navigate("/login");
				return;
			}
			if (!response.ok) {
				setError("item.deleteError");
				return;
			}
			navigate("/inventory");
		} catch {
			setError("common.networkError");
		}
	};

	const handleCopy = async (text: string, label: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(label);
			setTimeout(() => setCopied(null), 2000);
		} catch {
			setError("item.copyError");
		}
	};

	if (notFound) {
		return (
			<div className="card text-center py-12">
				<p className="text-muted mb-4">{t("item.notFound")}</p>
				<Link to="/inventory" className="btn-primary">{t("item.backToInventory")}</Link>
			</div>
		);
	}

	if (!item) {
		return error ? <p className="text-red-600">{t(error)}</p> : <p className="text-muted">{t("common.loading")}</p>;
	}

	const profit = getProfit(item);
	const timeline = getTimeline(item);
	const details = [
		item.brand,
		item.size,
		item.category ? t(`categories.${item.category}`) : null,
		item.condition ? t(`conditions.${item.condition}`) : null,
	].filter(Boolean);

	const priceOrDash = (grosze: number | null) => (grosze !== null ? formatPrice(grosze, language) : "-");

	return (
		<div className="max-w-3xl">
			<Link to="/inventory" className="text-sm text-brand hover:underline">
				{t("details.back")}
			</Link>

			<div className="card mt-3 flex flex-col sm:flex-row gap-5">
				{item.photoUrl ? (
					<img
						src={thumbnailUrl(item.photoUrl, 480)}
						alt={t("item.photoAlt")}
						className="w-full sm:w-60 aspect-square shrink-0 rounded-md object-cover bg-line"
					/>
				) : (
					<div className="w-full sm:w-60 aspect-square shrink-0 rounded-md border-2 border-dashed border-line flex items-center justify-center text-center text-sm text-muted">
						{t("common.noPhoto")}
					</div>
				)}

				<div className="flex-1 min-w-0 flex flex-col gap-4">
					<div>
						<div className="flex items-start justify-between gap-3">
							<h1 className="text-xl font-semibold wrap-break-word">{item.title}</h1>
							<span className={`badge-${item.status} shrink-0`}>{t(`statuses.${item.status}`)}</span>
						</div>
						{details.length > 0 && <p className="text-sm text-muted mt-1">{details.join(" · ")}</p>}
					</div>

					<div>
						<p className="text-sm text-muted mb-2">{t("details.prices")}</p>
						<div className="grid grid-cols-3 gap-2 text-sm">
							<div>
								<p className="text-muted">{t("details.buyPrice")}</p>
								<p className="font-medium">{priceOrDash(item.buyPrice)}</p>
							</div>
							<div>
								<p className="text-muted">{t("details.listPrice")}</p>
								<p className="font-medium">{priceOrDash(item.listPrice)}</p>
							</div>
							<div>
								<p className="text-muted">{t("details.soldPrice")}</p>
								<p className="font-medium">{priceOrDash(item.soldPrice)}</p>
							</div>
						</div>
					</div>

					<div className="rounded-md bg-line/40 px-3 py-2">
						<p className="text-sm text-muted">
							{profit?.expected ? t("details.expectedProfit") : t("details.profit")}
						</p>
						<p
							className={`text-xl font-semibold ${
								profit === null ? "text-muted" : profit.value < 0 ? "text-red-600" : "text-green-700"
							}`}
						>
							{profit === null ? "-" : `${profit.value > 0 ? "+" : ""}${formatPrice(profit.value, language)}`}
						</p>
					</div>
				</div>
			</div>

			<div className="card mt-4">
				<p className="text-sm text-muted mb-3">{t("details.timeline")}</p>
				<ol className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0">
					{timeline.map((step, index) => {
						const previous = index > 0 ? timeline[index - 1] : null;
						const days = previous ? daysBetween(previous.date, step.date) : null;
						return (
							<li key={step.label} className="flex sm:items-center gap-2 sm:gap-0">
								{days !== null && (
									<span className="text-xs text-muted sm:px-3 sm:border-t sm:border-dashed sm:border-line sm:mx-2">
										{days} {days === 1 ? t("details.day") : t("details.days")}
									</span>
								)}
								<span className="flex items-center gap-2">
									<span className="w-2.5 h-2.5 rounded-full bg-brand shrink-0" />
									<span className="text-sm">
										<span className="font-medium">{t(step.label)}</span>{" "}
										<span className="text-muted">{formatDate(step.date, language)}</span>
									</span>
								</span>
							</li>
						);
					})}
				</ol>
			</div>

			<div className="card mt-4">
				<div className="flex justify-between items-center mb-1">
					<p className="text-sm text-muted">{t("item.description")}</p>
					{item.description && (
						<button
							type="button"
							onClick={() => handleCopy(item.description ?? "", "description")}
							className="text-sm text-brand hover:underline cursor-pointer"
						>
							{copied === "description" ? t("common.copied") : t("details.copyDescription")}
						</button>
					)}
				</div>
				<p className="text-sm whitespace-pre-line">{item.description || t("details.noDescription")}</p>
			</div>

			{error && <p className="text-sm text-red-600 mt-4">{t(error)}</p>}

			{showSoldInput && (
				<div className="card mt-4 flex flex-col sm:flex-row sm:items-end gap-3">
					<div className="flex-1">
						<label className="label">{t("details.soldFor")}</label>
						<input
							className="input"
							type="number"
							step="0.01"
							min="0"
							value={soldPrice}
							onChange={(e) => setSoldPrice(e.target.value)}
						/>
					</div>
					<button type="button" onClick={handleConfirmSold} className="btn-primary" disabled={updating}>
						{updating ? t("details.updating") : t("details.confirmSold")}
					</button>
					<button type="button" onClick={() => setShowSoldInput(false)} className="btn">
						{t("common.cancel")}
					</button>
				</div>
			)}

			<div className="flex flex-wrap gap-2 mt-4">
				{item.status === "draft" && (
					<button type="button" onClick={handleMarkListed} className="btn-primary" disabled={updating}>
						{updating ? t("details.updating") : t("details.markListed")}
					</button>
				)}
				{item.status === "listed" && !showSoldInput && (
					<button
						type="button"
						onClick={() => {
							setSoldPrice(item.listPrice !== null ? String(item.listPrice / 100) : "");
							setShowSoldInput(true);
						}}
						className="btn-primary"
					>
						{t("details.markSold")}
					</button>
				)}
				<Link to={`/inventory/${item.id}/edit`} className="btn">
					{t("details.edit")}
				</Link>
				<button type="button" onClick={() => handleCopy(item.title, "title")} className="btn">
					{copied === "title" ? t("common.copied") : t("details.copyTitle")}
				</button>
				<button type="button" onClick={handleDelete} className="btn text-red-600 sm:ml-auto">
					{t("common.delete")}
				</button>
			</div>
		</div>
	);
}
