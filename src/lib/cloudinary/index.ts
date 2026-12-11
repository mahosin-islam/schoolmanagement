import crypto from "node:crypto";

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const baseFolder =
    process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || "school-management";

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret, baseFolder };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

export async function uploadImageToCloudinary(
  file: File,
  subfolder = "students",
): Promise<CloudinaryUploadResult> {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error(
      "Image upload is not configured yet. Please set Cloudinary credentials in .env.",
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const cleanSubfolder = subfolder.replace(/^\/+|\/+$/g, "");
  const folder = cleanSubfolder
    ? `${config.baseFolder}/${cleanSubfolder}`
    : config.baseFolder;

  // Cloudinary signature: alphabetically sorted parameters joined with '&', followed by api_secret, hashed with SHA-1.
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(`${paramsToSign}${config.apiSecret}`)
    .digest("hex");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", config.apiKey);
  formData.append("timestamp", timestamp);
  formData.append("folder", folder);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const payload = (await response.json().catch(() => null)) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.secure_url || !payload?.public_id) {
    throw new Error(
      payload?.error?.message || "Failed to upload image to Cloudinary.",
    );
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id,
  };
}
