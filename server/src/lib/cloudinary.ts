import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

type UploadedPhoto = {
	url: string;
	publicId: string;
};

export function uploadPhoto(buffer: Buffer): Promise<UploadedPhoto> {
	return new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{ folder: "vinted-assistant/items", resource_type: "image" },
			(error, result) => {
				if (error || !result) {
					reject(error ?? new Error("Upload failed"));
					return;
				}
				resolve({ url: result.secure_url, publicId: result.public_id });
			},
		);
		stream.end(buffer);
	});
}

export async function deletePhoto(publicId: string): Promise<void> {
	try {
		await cloudinary.uploader.destroy(publicId);
	} catch (err) {
		console.error("Could not delete photo from Cloudinary:", publicId, err);
	}
}