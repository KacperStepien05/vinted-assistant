export type SizeGroup = {
	label: string; // translation key, e.g. "sizes.clothing"
	sizes: string[];
};

const CLOTHING: SizeGroup = {
	label: "sizes.clothing",
	sizes: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"],
};

const WAIST: SizeGroup = {
	label: "sizes.waist",
	sizes: ["W24", "W25", "W26", "W27", "W28", "W29", "W30", "W31", "W32", "W33", "W34", "W36", "W38", "W40"],
};

const SHOES: SizeGroup = {
	label: "sizes.shoes",
	sizes: [
		"35", "35.5", "36", "36.5", "37", "37.5", "38", "38.5",
		"39", "39.5", "40", "40.5", "41", "41.5", "42", "42.5",
		"43", "43.5", "44", "44.5", "45", "45.5", "46", "46.5",
		"47", "47.5", "48", "49", "50",
	],
};

const ONE_SIZE: SizeGroup = {
	label: "sizes.other",
	sizes: ["One size"],
};

export const ALL_SIZE_GROUPS = [CLOTHING, WAIST, SHOES, ONE_SIZE];

export const CATEGORY_SIZE_GROUPS: Record<string, SizeGroup[]> = {
	tshirts: [CLOTHING],
	shirts: [CLOTHING],
	hoodies: [CLOTHING],
	sweaters: [CLOTHING],
	jackets: [CLOTHING],
	jeans: [WAIST],
	trousers: [WAIST, CLOTHING],
	shorts: [CLOTHING, WAIST],
	dresses: [CLOTHING],
	skirts: [CLOTHING],
	sneakers: [SHOES],
	shoes: [SHOES],
	boots: [SHOES],
	bags: [ONE_SIZE],
	hats: [ONE_SIZE, CLOTHING],
	accessories: [ONE_SIZE],
	sportswear: [CLOTHING],
	other: ALL_SIZE_GROUPS,
};

export function getSizeGroups(category: string): SizeGroup[] {
    if(category === "" || !CATEGORY_SIZE_GROUPS[category]) {
	    return ALL_SIZE_GROUPS;
    }
    return CATEGORY_SIZE_GROUPS[category]
}