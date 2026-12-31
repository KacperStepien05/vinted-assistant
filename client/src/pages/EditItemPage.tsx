import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router"; 
import { CATEGORY_OPTIONS } from "../categories";
import SizeSelect from "../components/SizeSelect";
import { getSizeGroups } from "../sizes";
import { thumbnailUrl } from "../photos";

type EditItemBody = {
	title: string;
	brand?: string;
	size?: string;
	description?: string;
	condition?: string;
	buyPrice?: number;
	listPrice?: number;
	status?: string;
	soldPrice?: number;
	category?: string;
};

export default function EditItemPage() {
	const [title, setTitle] = useState("");
	const [brand, setBrand] = useState("");
	const [size, setSize] = useState("");
	const [description, setDescription] = useState("");
	const [condition, setCondition] = useState("");
	const [buyPrice, setBuyPrice] = useState("");
	const [listPrice, setListPrice] = useState("");
	const [soldPrice, setSoldPrice] = useState("");
	const [status, setStatus] = useState("draft");
	const [initialStatus, setInitialStatus] = useState("draft");
	const [error, setError] = useState<string | null>(null);
	const [copied, setCopied] = useState<string | null>(null);
	const [notFound, setNotFound] = useState(false)
	const [saving, setSaving] = useState(false)
	const [category, setCategory] = useState("")
	const [photoUrl, setPhotoUrl] = useState<string | null>(null);
	const [uploadingPhoto, setUploadingPhoto] = useState(false);
	const navigate = useNavigate();
	const { id } = useParams();

	useEffect(() => {
		const loadItem = async () => {
			try {
				const response = await fetch(`/items/${id}`);
				if (response.status === 401) {
					navigate("/login");
					return;
				}
				if (!response.ok) {
					setNotFound(true)
					return;
				}

				const data = await response.json();
				setTitle(data.title);
				setBrand(data.brand ?? "");
				setSize(data.size ?? "");
				setDescription(data.description ?? "");
				setCondition(data.condition ?? "");
				setStatus(data.status);
				setInitialStatus(data.status);
				setCategory(data.category ?? "");
				setPhotoUrl(data.photoUrl ?? null);
				if (data.buyPrice !== null) {
					setBuyPrice(String(data.buyPrice / 100));
				}
				if (data.listPrice !== null) {
					setListPrice(String(data.listPrice / 100));
				}
				if (data.soldPrice !== null) {
					setSoldPrice(String(data.soldPrice / 100));
				}
			} catch {
				setError("Network error");
			}
		};
		loadItem();
	}, [id, navigate]);

	const handleCategoryChange = (newCategory: string) => {
		setCategory(newCategory)
		const groups = getSizeGroups(newCategory)
		let isInList = false
		for (const group of groups) {
			if(group.sizes.includes(size)) {
				isInList = true
			}
		}
		if(!isInList) {
			setSize("")
		}
	};

	const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) {
			return;
		}
		setUploadingPhoto(true);
		setError(null);

		try {
			const formData = new FormData();
			formData.append("photo", file);

			const response = await fetch(`/items/${id}/photo`, {
				method: "POST",
				body: formData,
			});

			if (response.status === 401) {
				navigate("/login");
				return;
			}

			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error || "Could not upload photo");
				return;
			}

			setPhotoUrl(data.photoUrl);
		} catch {
			setError("Network error");
		} finally {
			setUploadingPhoto(false);
			e.target.value = "";
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true)
		setError(null);

		const body: EditItemBody = { title };

		if (brand !== "") {
			body.brand = brand;
		}
		if (size !== "") {
			body.size = size;
		}
		if (description !== "") {
			body.description = description;
		}
		if (condition !== "") {
			body.condition = condition;
		}
		if (buyPrice !== "") {
			body.buyPrice = Math.round(Number(buyPrice) * 100);
		}
		if (listPrice !== "") {
			body.listPrice = Math.round(Number(listPrice) * 100);
		}
		if (status !== initialStatus) {
			body.status = status;
		}
		if (soldPrice !== "" && status === "sold") {
			body.soldPrice = Math.round(Number(soldPrice) * 100);
		}
		if (category !== "") {
			body.category = category
		}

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
			if (!response.ok) {
				const data = await response.json().catch(() => null);
				setError(data?.error || "Something went wrong");
				return;
			}

			navigate("/inventory");
		} catch {
			setError("Network error");
		} finally {
			setSaving(false)
		}
	};

	const handleCopy = async (text: string, label: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(label);
			setTimeout(() => setCopied(null), 2000);
		} catch {
			setError("Could not copy");
		}
	};

	const handleDelete = async () => {
		if (!window.confirm("Delete this item?")) {
			return;
		}
		try {
			const response = await fetch(`/items/${id}`, { method: "DELETE" });
			if (response.status === 401) {
				navigate("/login");
				return;
			}
			if (!response.ok) {
				setError("Could not delete item");
				return;
			}
			navigate("/inventory");
		} catch {
			setError("Network error");
		}
	};

	if(notFound) {
		return (
			<div className="card text-center py-12">
				<p className="text-muted mb-4">Item not found</p>
				<Link to="/inventory" className="btn-primary">Back to inventory</Link>
			</div>
		)
	}

	return (
		<div className="max-w-2xl">
			<h1 className="text-2xl font-semibold mb-4">Edit item</h1>

			<div className="card mb-4 flex items-center gap-4">
				{photoUrl ? (
					<img
						src={thumbnailUrl(photoUrl, 256)}
						alt="Item photo"
						className="w-32 h-32 shrink-0 rounded-md object-cover bg-line"
					/>
				) : (
					<div className="w-32 h-32 shrink-0 rounded-md border-2 border-dashed border-line flex items-center justify-center text-sm text-muted">
						No photo
					</div>
				)}
				<div>
					<p className="font-medium mb-1">Photo</p>
					<p className="text-sm text-muted mb-3">JPG, PNG or WEBP, max 5 MB.</p>
					<label className={`btn ${uploadingPhoto ? "opacity-60 pointer-events-none" : "cursor-pointer"}`}>
						{uploadingPhoto ? "Uploading..." : photoUrl ? "Change photo" : "Add photo"}
						<input
							type="file"
							accept="image/jpeg,image/png,image/webp"
							onChange={handlePhotoUpload}
							disabled={uploadingPhoto}
							className="hidden"
						/>
					</label>
				</div>
			</div>

			<form onSubmit={handleSubmit} className="card flex flex-col gap-4">
				<div>
					<div className="flex justify-between items-center mb-1">
						<label className="text-sm text-muted">Title</label>
						<button
							type="button"
							onClick={() => handleCopy(title, "title")}
							className="text-sm text-brand hover:underline cursor-pointer"
						>
							{copied === "title" ? "Copied!" : "Copy"}
						</button>
					</div>
					<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
				</div>

				<div>
					<label className="label">Category</label>
					<select className="input" value={category} onChange={(e) => handleCategoryChange(e.target.value)}>
						<option value="">Select category</option>
						{CATEGORY_OPTIONS.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">Brand</label>
						<input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
					</div>
					<div>
						<label className="label">Size</label>
						<SizeSelect category={category} value={size} onChange={setSize} />
					</div>
				</div>

				<div>
					<label className="label">Condition</label>
					<select className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>
						<option value="">Select condition</option>
						<option value="new_with_tags">New with tags</option>
						<option value="new_without_tags">New without tags</option>
						<option value="very_good">Very good</option>
						<option value="good">Good</option>
						<option value="satisfactory">Satisfactory</option>
					</select>
				</div>

				<div>
					<div className="flex justify-between items-center mb-1">
						<label className="text-sm text-muted">Description</label>
						<button
							type="button"
							onClick={() => handleCopy(description, "description")}
							className="text-sm text-brand hover:underline cursor-pointer"
						>
							{copied === "description" ? "Copied!" : "Copy"}
						</button>
					</div>
					<textarea
						className="input min-h-28 field-sizing-content"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
					/>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">Buy price (zł)</label>
						<input
							className="input"
							type="number"
							step="0.01"
							min="0"
							value={buyPrice}
							onChange={(e) => setBuyPrice(e.target.value)}
						/>
					</div>
					<div>
						<label className="label">List price (zł)</label>
						<input
							className="input"
							type="number"
							step="0.01"
							min="0"
							value={listPrice}
							onChange={(e) => setListPrice(e.target.value)}
						/>
					</div>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">Status</label>
						<select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
							<option value="draft">Draft</option>
							<option value="listed">Listed</option>
							<option value="sold">Sold</option>
						</select>
					</div>
					{status === "sold" && (
						<div>
							<label className="label">Sold price (zł)</label>
							<input
								className="input"
								type="number"
								step="0.01"
								min="0"
								value={soldPrice}
								onChange={(e) => setSoldPrice(e.target.value)}
							/>
						</div>
					)}
				</div>

				{error && <p className="text-sm text-red-600">{error}</p>}

				<div className="flex gap-2">
					<button type="button" onClick={handleDelete} className="btn text-red-600 mr-auto">
						Delete
					</button>
					<button type="button" onClick={() => navigate("/inventory")} className="btn">
						Cancel
					</button>
					<button type="submit" className="btn-primary" disabled={saving}>
						{saving ? "Saving..." : "Save changes"}
					</button>
				</div>
			</form>
		</div>
	);
}