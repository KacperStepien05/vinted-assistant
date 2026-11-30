import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

export default function EditItemPage() {
	const [title, setTitle] = useState("");
	const [brand, setBrand] = useState("");
	const [size, setSize] = useState("");
	const [listPrice, setListPrice] = useState("");
	const [status, setStatus] = useState("draft");
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { id } = useParams();
        
	type EditItemBody = {
        title: string;
        brand?: string;
        size?: string;
        listPrice?: number;
		status: string;
    };

	useEffect(() => {
		const loadItem = async () => {
			const response = await fetch(`/items/${id}`);
			if(response.status === 401) {
				navigate("/login")
				return
			}
			if(!response.ok) {
				setError("Item not found")
				return
			}

			const data = await response.json();
			setTitle(data.title);
			setBrand(data.brand ?? "");
			setSize(data.size ?? "");
			setStatus(data.status);
			if (data.listPrice !== null) {
				setListPrice(String(data.listPrice / 100));
			}
		};
		loadItem();
	}, [id, navigate]);


	

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);



		const body: EditItemBody = { title, status };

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
			const response = await fetch(`/items/${id}`, {
				method: "PATCH",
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
			<h1>Edit item</h1>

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
			<select value={status} onChange={(e) => setStatus(e.target.value)}>
				<option value="draft">Draft</option>
				<option value="listed">Listed</option>
				<option value="sold">Sold</option>
			</select>
			{error && <p>{error}</p>}
			<button type="submit">Save</button>
		</form>
	);
}