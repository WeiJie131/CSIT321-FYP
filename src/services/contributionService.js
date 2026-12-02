
import { API_URL } from "../config/api";
import { supabase } from "../config/supabase";

export async function submitContribution({
  storycardId,
  sectionName,
  proposedText,
  referenceUrl
}) {

    const { data, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !data.session) {
    throw new Error("Please log in to submit a suggestion.");
  }

  const response = await fetch(
    `${API_URL}/api/contributions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.session.access_token}`
      },
      body: JSON.stringify({
        storycardId,
        sectionName,
        proposedText,
        referenceUrl
      })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Unable to submit your suggestion."
    );
  }

  return result.contribution;
}

export async function getMyContributions() {
  const { data, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !data.session) {
    throw new Error("Please log in to view your contributions.");
  }

  const response = await fetch(
    `${API_URL}/api/contributions/mine`,
    {
      headers: {
        Authorization: `Bearer ${data.session.access_token}`
      }
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Unable to load your contributions."
    );
  }

  return result.contributions;
}

