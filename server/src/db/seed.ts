import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db } from "./index.js";
import { users, items } from "./schema.js";

const DEMO_EMAIL = "demo@vinted-assistant.app";
const DEMO_PASSWORD = "demo1234";

function daysAgo(days: number) {
	return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function seed() {
	// delete the old demo user -> its items are deleted too (onDelete: cascade)
	await db.delete(users).where(eq(users.email, DEMO_EMAIL));

	const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
	const [demoUser] = await db
		.insert(users)
		.values({ email: DEMO_EMAIL, passwordHash: passwordHash })
		.returning();

	if (!demoUser) {
		throw new Error("Could not create demo user");
	}

	await db.insert(items).values([
		{ userId: demoUser.id, title: "Nike Air Force 1 Low białe", brand: "Nike", size: "42", condition: "very_good", category: "Shoes", status: "sold", buyPrice: 12000, listPrice: 26000, soldPrice: 24000, listedAt: daysAgo(20), soldAt: daysAgo(12) },
		{ userId: demoUser.id, title: "Levi's 501 jeansy niebieskie", brand: "Levi's", size: "W32 L32", condition: "good", category: "Jeans", status: "sold", buyPrice: 3000, listPrice: 9000, soldPrice: 8000, listedAt: daysAgo(18), soldAt: daysAgo(9) },
		{ userId: demoUser.id, title: "Bluza Carhartt WIP z kapturem", brand: "Carhartt", size: "L", condition: "very_good", category: "Hoodie", status: "sold", buyPrice: 9000, listPrice: 18000, soldPrice: 17000, listedAt: daysAgo(15), soldAt: daysAgo(4) },
		{ userId: demoUser.id, title: "Kurtka The North Face Nuptse", brand: "The North Face", size: "M", condition: "good", category: "Jacket", status: "listed", buyPrice: 25000, listPrice: 52000, listedAt: daysAgo(6) },
		{ userId: demoUser.id, title: "Adidas Samba OG czarne", brand: "Adidas", size: "41", condition: "new_without_tags", category: "Shoes", status: "listed", buyPrice: 20000, listPrice: 34000, listedAt: daysAgo(3) },
		{ userId: demoUser.id, title: "Ralph Lauren koszula oxford", brand: "Ralph Lauren", size: "M", condition: "very_good", category: "Shirt", status: "listed", buyPrice: 4000, listPrice: 11000, listedAt: daysAgo(2) },
		{ userId: demoUser.id, title: "New Balance 550 białe", brand: "New Balance", size: "43", condition: "new_with_tags", category: "Shoes", status: "listed", buyPrice: 30000, listPrice: 45000, listedAt: daysAgo(1) },
		{ userId: demoUser.id, title: "Sweter Tommy Hilfiger granatowy", brand: "Tommy Hilfiger", size: "L", condition: "good", category: "Sweater", status: "draft", buyPrice: 3500 },
		{ userId: demoUser.id, title: "Czapka Stone Island", brand: "Stone Island", size: "One size", condition: "very_good", category: "Hat", status: "draft", buyPrice: 8000, listPrice: 19000 },
		{ userId: demoUser.id, title: "Spodnie cargo Dickies", brand: "Dickies", size: "32", condition: "satisfactory", category: "Trousers", status: "draft" },
	]);

	console.log("Demo user and 10 items created");
	process.exit(0);
}

seed().catch((err) => {
	console.error("Seed failed:", err);
	process.exit(1);
});