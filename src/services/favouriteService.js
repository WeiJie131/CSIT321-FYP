import { authRequest } from "./authRequest";

export async function getFavourites() {
    const result = await authRequest("/api/favourites");
    return result.favourites || [];
}

export async function isFavourite(storycardId) {
    const result = await authRequest(
        `/api/favourites/${encodeURIComponent(storycardId)}`
    );
    return Boolean(result.saved);
}

export async function addFavourite(storycardId) {
    return authRequest("/api/favourites", {
        method: "POST",
        body: { storycardId }
    });
}

export async function removeFavourite(storycardId) {
    return authRequest(
        `/api/favourites/${encodeURIComponent(storycardId)}`,
        { method: "DELETE" }
    );
}
