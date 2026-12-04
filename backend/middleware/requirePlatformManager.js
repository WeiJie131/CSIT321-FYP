const supabase = require("../config/supabase");

async function requirePlatformManager(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication is required."
            });
        }

        const token = authorization.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                message: "Access token is missing."
            });
        }

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return res.status(401).json({
                message: "Invalid or expired access token."
            });
        }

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
                "Platform Manager profile lookup failed:",
                profileError.message
            );
            return res.status(500).json({
                message: "Unable to verify account permissions."
            });
        }

        if (!profile || profile.account_status !== "active") {
            return res.status(403).json({
                message: "Your account is not active."
            });
        }

        if (profile.role !== "platform_manager") {
            return res.status(403).json({
                message: "Platform Manager access is required."
            });
        }

        req.platformManager = {
            id: user.id,
            email: user.email,
            full_name: profile.full_name,
            role: profile.role
        };

        return next();
    } catch (error) {
        console.error(
            "Platform Manager authorisation failed:",
            error.message
        );
        return res.status(500).json({
            message: "Unable to verify Platform Manager access."
        });
    }
}

module.exports = requirePlatformManager;
