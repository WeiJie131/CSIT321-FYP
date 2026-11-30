
const supabase = require("../config/supabase");



// Record successful account registration


async function logAccountCreated({
    userId,
    fullName,
    email
}) {

    if (!userId || !fullName || !email) {

        throw new Error(
            "Missing required account activity details."
        );

    }

    const normalizedName = fullName.trim();

    const normalizedEmail = email.trim();

    const { error } = await supabase
        .from("admin_activity_logs")
        .insert({

            activity_type: "account_created",

            affected_user_id: userId,

            affected_user_name: normalizedName,

            affected_user_email: normalizedEmail,

            performed_by: userId,

            performed_by_name: normalizedName,

            performed_by_email: normalizedEmail,

            reason: null

        });

    if (error) {

        console.error(
            "Failed to record account creation activity:",
            error.message
        );

        throw new Error(
            "Unable to record account creation activity."
        );

    }

}



// Export service functions


module.exports = {
    logAccountCreated
};
