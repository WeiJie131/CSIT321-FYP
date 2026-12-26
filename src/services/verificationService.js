import { ML_API_URL } from "../config/api";

export async function verifyStorycard(item) {
    const response = await fetch(
        `${ML_API_URL}/verify-storycard`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                class_code: item.class_code,
                section_name: item.section_name,
                proposed_text: item.proposed_text
            })
        }
    );

    if (!response.ok) {
        throw new Error("Unable to verify storycard.");
    }

    return response.json();
}