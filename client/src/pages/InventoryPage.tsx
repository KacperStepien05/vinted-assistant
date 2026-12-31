import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { thumbnailUrl } from "../photos";

type Item = {
	id: number;
	title: string;
	brand: string | null;
	size: string | null;
	status: "draft" | "listed" | "sold";
	listPrice: number | null;
	photoUrl: string | null;
};

const tabs = [
	{ value: "", label: "All" },
	{ value: "draft", label: "Draft" },
	{ value: "listed", label: "Listed" },
	{ value: "sold", label: "Sold" },
];

export default function InventoryPage() {
	const [items, setItems] = useState<Item[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [status, setStatus] = useState("");
	const navigate = useNavigate();

	useEffect(() => {
		let ignore = false;

		const checkItems = async () => {
			setLoading(true);
			setError(null);
			try {
				let url = "/items";
				if (status !== "") {
					url = `/items?status=${status}`;
				}
				const response = await fetch(url);
				if (ignore) {
					return;
				}
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (!response.ok) {
					setError("Could not load items");
					return;
				}
				const data = await response.json();
				if (ignore) {
					return;
				}
				setItems(data);
			} catch {
				if (!ignore) {
					setError("Network error");
				}
			} finally {
				if (!ignore) {
					setLoading(false);
				}
			}
		};
		checkItems();

		return () => {
			ignore = true;
		};
	}, [status, navigate]);

	let content;

	if (loading) {
		content = <p className="text-muted">Loading ...</p>;
	} else if (error) {
		content = <p className="text-red-600">{error}</p>;
	} else if (items.length === 0) {
		content = (
			<div className="card text-center py-12">
				<p className="text-muted mb-4">No items yet</p>
				<Link to="/inventory/new" className="btn-primary">Add your first item</Link>
			</div>
		);
	} else {
		content = (
			<ul className="flex flex-col gap-2">
				{items.map((item) => (
					<li key={item.id}>
						<Link
							to={`/inventory/${item.id}/edit`}
							className="card flex justify-between items-center gap-4 hover:border-brand transition-colors"
						>
							<div className="flex items-center gap-3 min-w-0">
								{item.photoUrl ? (
									<img
										src={thumbnailUrl(item.photoUrl, 112)}
										alt=""
										loading="lazy"
										className="w-14 h-14 shrink-0 rounded-md object-cover bg-line"
									/>
								) : (
									<div className="w-14 h-14 shrink-0 rounded-md border border-dashed border-line flex items-center justify-center text-xs text-muted">
										No photo
									</div>
								)}
								<div className="min-w-0">
									<p className="font-medium truncate">{item.title}</p>
									<p className="text-sm text-muted truncate">
										{item.brand ?? "No brand"} · {item.size ?? "No size"}
									</p>
								</div>
							</div>
							<div className="flex items-center gap-4 shrink-0">
								<p className="font-medium">
									{item.listPrice !== null ? `${(item.listPrice / 100).toFixed(2)} zł` : "-"}
								</p>
								<span className={`badge-${item.status}`}>{item.status}</span>
							</div>
						</Link>
					</li>
				))}
			</ul>
		);
	}

	return (
		<div>
			<h1 className="text-2xl font-semibold mb-4">Inventory</h1>

			<div className="flex gap-1 mb-4 border-b border-line">
				{tabs.map((tab) => (
					<button
						key={tab.value}
						onClick={() => setStatus(tab.value)}
						className={`px-4 py-2 text-sm -mb-px border-b-2 cursor-pointer ${
							status === tab.value
								? "border-brand text-brand font-medium"
								: "border-transparent text-muted hover:text-ink"
						}`}
					>
						{tab.label}
					</button>
				))}
			</div>

			{content}
		</div>
	);
}