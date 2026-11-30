const supabase = require("../config/supabase");

async function requireUserAdmin(req, res, next) {

    try {

        // Retrieve the Authorization header
        const authorization = req.headers.authorization;

        if (
            !authorization ||
            !authorization.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                message: "Authentication is required."
            });
        }

        // Extract the Supabase access token
        const token = authorization.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                message: "Access token is missing."
            });
        }

        // Verify the user's identity with Supabase Auth
        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return res.status(401).json({
                message: "Invalid or expired access token."
            });
        }

        // Retrieve the user's current database profile
        const {
            data: profile,
            error: profileError
        } = await supabase
            .from("profiles")
            .select(`
                id,
                full_name,
                role,
                account_status
            `)
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) {

            console.error(
                "Admin profile lookup failed:",
                profileError.message
            );

            return res.status(500).json({
                message: "Unable to verify account permissions."
            });
        }

        // Verify that the account exists and is active
        if (
            !profile ||
            profile.account_status !== "active"
        ) {
            return res.status(403).json({
                message: "Your account is not active."
            });
        }

        // Verify User Admin permissions
        if (profile.role !== "user_admin") {
            return res.status(403).json({
                message: "User Admin access is required."
            });
        }

        // Store verified administrator information
        req.admin = {
            id: user.id,
            email: user.email,
            full_name: profile.full_name,
            role: profile.role
        };

        // Continue to the requested admin route
        return next();

    } catch (error) {

        console.error(
            "Admin authorisation failed:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to verify administrator access."
        });
    }
}

module.exports = requireUserAdmin;