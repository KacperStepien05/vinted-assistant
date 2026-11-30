import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Link } from "react-router";

type Item = {
	id: number;
	title: string;
	brand: string | null;
	size: string | null;
	status: "draft" | "listed" | "sold";
	listPrice: number | null;
};

export default function InventoryPage() {
	const [items, setItems] = useState<Item[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [status, setStatus] = useState("");
	const navigate = useNavigate();

	useEffect(() => {
		const checkItems = async () => {
			setLoading(true);
			setError(null);
			try {
				let url = "/items";
				if (status !== "") {
					url = `/items?status=${status}`;
				}
				const response = await fetch(url);
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (!response.ok) {
					setError("Could not load items");
					return;
				}
				const data = await response.json();
				setItems(data);
			} catch {
				setError("Network error");
			} finally {
				setLoading(false);
			}
		};
		checkItems();
	}, [status, navigate]);

	let content;

	if (loading) {
		content = <p>Loading ...</p>;
	} else if (error) {
		content = <p>{error}</p>;
	} else if (items.length === 0) {
		content = <p>No items yet</p>;
	} else {
		content = (
			<ul>
				{items.map((item) => (
					<li key={item.id} className="border rounded-lg p-4 flex justify-between">
						<div>
							<p className="font-semibold">
								<Link to={`/inventory/${item.id}/edit`} className="font-semibold">{item.title}</Link>
							</p>
							<p className="text-sm text-gray-500">
								{item.brand ?? "No brand"} · {item.size ?? "No size"}
							</p>
						</div>
						<div className="text-right">
							<p>{item.listPrice !== null ? `${(item.listPrice / 100).toFixed(2)} zł` : "-"}</p>
							<p className="text-sm">{item.status}</p>
						</div>
					</li>
				))}
			</ul>
		);
	}

	return (
		<>
			<button onClick={() => setStatus("")}>All</button>
			<button onClick={() => setStatus("draft")}>Draft</button>
			<button onClick={() => setStatus("listed")}>Listed</button>
			<button onClick={() => setStatus("sold")}>Sold</button>
			<Link to="/inventory/new">Add item</Link>
			{content}
		</>
	);
}