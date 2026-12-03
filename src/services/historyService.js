import { authRequest } from "./authRequest";

export async function getHistory() {
    const result = await authRequest("/api/history");
    return result.history || [];
}

export async function saveToHistory({
    className,
    displayName,
    confidence,
    image
}) {
    return authRequest("/api/history", {
        method: "POST",
        body: { className, displayName, confidence, image }
    });
}

// Shrink a photo (data URL) into a small JPEG thumbnail for history
export function createThumbnail(imageDataUrl, maxSize = 320, quality = 0.7) {
    return new Promise((resolve) => {
        if (!imageDataUrl) {
            resolve(null);
            return;
        }

        const img = new Image();

        img.onload = () => {
            const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");

            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);

            const context = canvas.getContext("2d");

            if (!context) {
                resolve(null);
                return;
            }

            context.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", quality));
        };

        img.onerror = () => resolve(null);
        img.src = imageDataUrl;
    });
}
