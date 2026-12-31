// Cloudinary can resize through the URL: add the transformation after "/upload/"
// c_fill = crop to fill the square, f_auto = best format (webp/avif), q_auto = good quality, smaller file
export function thumbnailUrl(url: string, size: number): string {
	return url.replace("/upload/", `/upload/c_fill,w_${size},h_${size},f_auto,q_auto/`);
}