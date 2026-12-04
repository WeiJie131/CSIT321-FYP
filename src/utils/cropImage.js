export default async function getCroppedImage(
  imageSrc,
  pixelCrop
) {
  const image = new Image();

  image.src = imageSrc;
  await image.decode();

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Unable to process image.");
  }

  if (pixelCrop.width <= 0 || pixelCrop.height <= 0) {
    throw new Error("Invalid crop dimensions.");
  }

  // Preserve the original cropped resolution
  canvas.width = Math.round(pixelCrop.width);
  canvas.height = Math.round(pixelCrop.height);

  // Enable high-quality image resampling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  // Export using maximum JPEG quality
  return canvas.toDataURL("image/jpeg", 1.0);
}
