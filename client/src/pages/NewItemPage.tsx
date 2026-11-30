import { useState } from "react";
import { useNavigate } from "react-router";

export default function NewItemPage() {
	const [title, setTitle] = useState("");
	const [brand, setBrand] = useState("");
	const [size, setSize] = useState("");
	const [listPrice, setListPrice] = useState("");
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

        type NewItemBody = {
            title: string;
            brand?: string;
            size?: string;
            listPrice?: number;
        };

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

	return (
		<form onSubmit={handleSubmit}>
			<h1>Add item</h1>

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
			{error && <p>{error}</p>}
			<button type="submit">Save</button>
		</form>
	);
}