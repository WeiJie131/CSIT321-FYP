import { authRequest } from "./authRequest";

export async function submitFeedback(comments) {
    return authRequest("/api/feedback", {
        method: "POST",
        body: { comments }
    });
}
