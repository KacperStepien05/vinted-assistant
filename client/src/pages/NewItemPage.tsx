import { useState } from "react";
import { useNavigate } from "react-router";
import { CATEGORY_OPTIONS } from "../categories";

type NewItemBody = {
	title: string;
	brand?: string;
	size?: string;
	listPrice?: number;
	buyPrice?: number;
	description?: string;
	condition?: string;
	category?: string;
};

export default function NewItemPage() {
	const [title, setTitle] = useState("");
	const [brand, setBrand] = useState("");
	const [size, setSize] = useState("");
	const [listPrice, setListPrice] = useState("");
	const [buyPrice, setBuyPrice] = useState("");
	const [description, setDescription] = useState("");
	const [condition, setCondition] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [photo, setPhoto] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [analyzing, setAnalyzing] = useState(false);
	const [saving, setSaving] = useState(false);
	const [category, setCategory] = useState("");
	const navigate = useNavigate();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true)
		setError(null);

		const body: NewItemBody = { title };

		if (brand !== "") {
			body.brand = brand;
		}
		if (size !== "") {
			body.size = size;
		}
		if (listPrice !== "") {
			body.listPrice = Math.round(Number(listPrice) * 100);
		}
		if (buyPrice !== "") {
			body.buyPrice = Math.round(Number(buyPrice) * 100);
		}
		if (description !== "") {
			body.description = description;
		}
		if (condition !== "") {
			body.condition = condition;
		}
		if (category !== "") {
			body.category = category;
		}

		try {
			const response = await fetch("/items", {
				method: "POST",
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

	const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) {
			return;
		}
		if (preview) {
			URL.revokeObjectURL(preview)
		}
		setPhoto(file);
		setPreview(URL.createObjectURL(file));
	};

	const handleAnalyze = async () => {
		if (!photo) {
			return;
		}
		setAnalyzing(true);
		setError(null);

		try {
			const formData = new FormData();
			formData.append("photo", photo);

			const response = await fetch("/ai/analyze", {
				method: "POST",
				body: formData,
			});

			if (response.status === 401) {
				navigate("/login");
				return;
			}

			const data = await response.json().catch(() => null);
			if (!response.ok) {
				setError(data?.error || "Could not analyze photo");
				return;
			}

			setTitle(data.title);
			setBrand(data.brand ?? "");
			setCondition(data.condition);
			setDescription(data.description);
			setListPrice(String(data.suggestedPrice / 100));
			setCategory(data.category)
		} catch {
			setError("Network error");
		} finally {
			setAnalyzing(false);
		}
	};

	return (
		<div className="max-w-2xl">
			<h1 className="text-2xl font-semibold mb-4">Add item</h1>

			<div className="card mb-4 flex flex-col sm:flex-row gap-4 items-center">
				<label className="w-32 h-32 shrink-0 border-2 border-dashed border-line rounded-md flex items-center justify-center cursor-pointer overflow-hidden hover:border-brand">
					{preview ? (
						<img src={preview} alt="Preview" className="w-full h-full object-cover" />
					) : (
						<span className="text-sm text-muted text-center px-2">+ Add photo</span>
					)}
					<input
						type="file"
						accept="image/jpeg,image/png,image/webp"
						onChange={handlePhotoChange}
						className="hidden"
					/>
				</label>
				<div>
					<p className="font-medium mb-1">Fill the form with AI</p>
					<p className="text-sm text-muted mb-3">
						Add a photo and get a title, description and price suggestion.
					</p>
					<button
						type="button"
						onClick={handleAnalyze}
						disabled={!photo || analyzing}
						className="btn-primary"
					>
						{analyzing ? "Analyzing..." : "Analyze with AI"}
					</button>
				</div>
			</div>

			<form onSubmit={handleSubmit} className="card flex flex-col gap-4">
				<div>
					<label className="label">Title</label>
					<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">Brand</label>
						<input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
					</div>
					<div>
						<label className="label">Size</label>
						<select className="input" value={size} onChange={(e) => setSize(e.target.value)}>
							<option value="">Select size</option>

							<optgroup label="Clothing">
								{["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((s) => (
									<option key={s} value={s}>{s}</option>
								))}
							</optgroup>

							<optgroup label="Shoes (EU)">
								{[
									"35", "35.5", "36", "36.5", "37", "37.5", "38", "38.5",
									"39", "39.5", "40", "40.5", "41", "41.5", "42", "42.5",
									"43", "43.5", "44", "44.5", "45", "45.5", "46", "46.5",
									"47", "47.5", "48", "49", "50",
								].map((s) => (
									<option key={s} value={s}>{s}</option>
								))}
							</optgroup>

							<optgroup label="Jeans (waist)">
								{["W24", "W25", "W26", "W27", "W28", "W29", "W30", "W31", "W32", "W33", "W34", "W36", "W38", "W40"].map((s) => (
									<option key={s} value={s}>{s}</option>
								))}
							</optgroup>
						</select>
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
					<label className="label">Category</label>
					<select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
						<option value="">Select category</option>
						{CATEGORY_OPTIONS.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
				</div>

				<div>
					<label className="label">Description</label>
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

				{error && <p className="text-sm text-red-600">{error}</p>}

				<div className="flex justify-end">
					<button type="submit" className="btn-primary" disabled={saving}>
						{saving ? "Saving..." : "Save item"}
					</button>
				</div>
			</form>
		</div>
	);
}