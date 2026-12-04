import { useState } from "react";
import { useNavigate } from "react-router";

type NewItemBody = {
    title: string;
    brand?: string;
    size?: string;
    listPrice?: number;
    buyPrice?: number
    description?: string;
    condition?: string;
    
};

export default function NewItemPage() {
	const [title, setTitle] = useState("");
	const [brand, setBrand] = useState("");
	const [size, setSize] = useState("");
	const [listPrice, setListPrice] = useState("");
    const [buyPrice, setBuyPrice] = useState("");
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
    const [description, setDescription] = useState("");
    const [condition, setCondition] = useState("");
    const [photo, setPhoto] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		const body: NewItemBody = { title };

        if(brand !== "") {
            body.brand = brand
        } 

        if(size !== "") {
            body.size = size
        } 

        if(listPrice !== "") {
            body.listPrice = Math.round(Number(listPrice) * 100)
        }

        if(buyPrice !== "") {
            body.buyPrice = Math.round(Number(buyPrice) * 100)
        }

        if (description !== "") {
            body.description = description;
        }

        if (condition !== "") {
            body.condition = condition;
        }


		try {
			const response = await fetch("/items", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});
            if(response.status === 401) {
                navigate("/login")
                return
            }

			if (!response.ok) {
				const data = await response.json().catch(() => null);
                setError(data?.error || "Something went wrong")
				return;
			}

			navigate("/inventory");
		} catch {
			setError("Network error");
		}
	};

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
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

            setTitle(data.title)
            setBrand(data.brand ?? "")
            setCondition(data.condition)
            setDescription(data.description)
            setListPrice(String(data.suggestedPrice / 100))
            
        } catch {
            setError("Network error");
        } finally {
            setAnalyzing(false);
        }
    };

	return (
		<form onSubmit={handleSubmit}>
			<h1>Add item</h1>

            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
            {preview && <img src={preview} alt="Preview" className="w-48 rounded-lg" />}
            <button type="button" onClick={handleAnalyze} disabled={!photo || analyzing}>
                {analyzing ? "Analyzing..." : "Analyze with AI"}
            </button>

			<input
				placeholder="Title"
				value={title}
				onChange={(e) => setTitle(e.target.value)}
			/>
            <input
				placeholder="Brand"
				value={brand}
				onChange={(e) => setBrand(e.target.value)}
			/>
            <input
				placeholder="Size"
				value={size}
				onChange={(e) => setSize(e.target.value)}
			/>
            <input
                type="number"
                step="0.01"
                min="0"
                placeholder="List price (zł)"
                value={listPrice}
                onChange={(e) => setListPrice(e.target.value)}
            />
            <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Buy price (zł)"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
            />
            <textarea
                placeholder="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
            />
            <select value={condition} onChange={(e) => setCondition(e.target.value)}>
                <option value="">Select condition</option>
                <option value="new_with_tags">New with tags</option>
                <option value="new_without_tags">New without tags</option>
                <option value="very_good">Very good</option>
                <option value="good">Good</option>
                <option value="satisfactory">Satisfactory</option>
            </select>
			{error && <p>{error}</p>}
			<button type="submit">Save</button>
		</form>
	);
}