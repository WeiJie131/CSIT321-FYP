// Quiz access is shared by the sidebar and the protected route.
export function canAccessQuiz(user, profile) {
  if (!user || !profile || profile.id !== user.id || profile.account_status !== "active") {
    return false;
  }

  return (
    profile.role === "plant_enthusiast" ||
    (profile.role === "visitor" &&
      ["local", "tourist"].includes(profile.resident_status))
  );
}
