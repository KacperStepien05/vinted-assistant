import { useState } from "react";
import { useNavigate } from "react-router";
import { CATEGORY_VALUES, CONDITION_VALUES } from "../categories";
import SizeSelect from "../components/SizeSelect";
import { getSizeGroups } from "../sizes";
import { useTranslation } from "../i18n/useTranslation";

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
	const { t } = useTranslation();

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

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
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
				setError(data?.error || "common.somethingWrong");
				return;
			}

			const createdItem = await response.json();

			if (photo) {
				const formData = new FormData();
				formData.append("photo", photo);

				const photoResponse = await fetch(`/items/${createdItem.id}/photo`, {
					method: "POST",
					body: formData,
				});

				if (!photoResponse.ok) {
					console.error("Photo upload failed:", photoResponse.status);
				}
			}

			navigate("/inventory");
		} catch {
			setError("common.networkError");
		} finally {
			setSaving(false);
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
				setError(data?.error || "item.analyzeError");
				return;
			}

			setTitle(data.title);
			setBrand(data.brand ?? "");
			setCondition(data.condition);
			setDescription(data.description);
			setListPrice(String(data.suggestedPrice / 100));
			handleCategoryChange(data.category);
		} catch {
			setError("common.networkError");
		} finally {
			setAnalyzing(false);
		}
	};

	return (
		<div className="max-w-2xl">
			<h1 className="text-2xl font-semibold mb-4">{t("item.addTitle")}</h1>

			<div className="card mb-4 flex flex-col sm:flex-row gap-4 items-center">
				<label className="w-32 h-32 shrink-0 border-2 border-dashed border-line rounded-md flex items-center justify-center cursor-pointer overflow-hidden hover:border-brand">
					{preview ? (
						<img src={preview} alt={t("item.previewAlt")} className="w-full h-full object-cover" />
					) : (
						<span className="text-sm text-muted text-center px-2">{t("item.addPhotoBox")}</span>
					)}
					<input
						type="file"
						accept="image/jpeg,image/png,image/webp"
						onChange={handlePhotoChange}
						className="hidden"
					/>
				</label>
				<div>
					<p className="font-medium mb-1">{t("item.aiTitle")}</p>
					<p className="text-sm text-muted mb-3">
						{t("item.aiText")}
					</p>
					<button
						type="button"
						onClick={handleAnalyze}
						disabled={!photo || analyzing}
						className="btn-primary"
					>
						{analyzing ? t("item.analyzing") : t("item.analyze")}
					</button>
				</div>
			</div>

			<form onSubmit={handleSubmit} className="card flex flex-col gap-4">
				<div>
					<label className="label">{t("item.title")}</label>
					<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
				</div>

				<div>
					<label className="label">{t("item.category")}</label>
					<select className="input" value={category} onChange={(e) => handleCategoryChange(e.target.value)}>
						<option value="">{t("item.selectCategory")}</option>
						{CATEGORY_VALUES.map((value) => (
							<option key={value} value={value}>
								{t(`categories.${value}`)}
							</option>
						))}
					</select>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">{t("item.brand")}</label>
						<input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
					</div>
					<div>
						<label className="label">{t("item.size")}</label>
						<SizeSelect category={category} value={size} onChange={setSize} />
					</div>
				</div>

				<div>
					<label className="label">{t("item.condition")}</label>
					<select className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>
						<option value="">{t("item.selectCondition")}</option>
						{CONDITION_VALUES.map((value) => (
							<option key={value} value={value}>
								{t(`conditions.${value}`)}
							</option>
						))}
					</select>
				</div>

				<div>
					<label className="label">{t("item.description")}</label>
					<textarea
						className="input min-h-28 field-sizing-content"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
					/>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="label">{t("item.buyPrice")}</label>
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
						<label className="label">{t("item.listPrice")}</label>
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

				{error && <p className="text-sm text-red-600">{t(error)}</p>}

				<div className="flex justify-end">
					<button type="submit" className="btn-primary" disabled={saving}>
						{saving ? t("item.saving") : t("item.save")}
					</button>
				</div>
			</form>
		</div>
	);
}