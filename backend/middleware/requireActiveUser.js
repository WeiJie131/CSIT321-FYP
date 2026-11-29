const supabase = require("../config/supabase");



// Require an active authenticated user


async function requireActiveUser(req, res, next) {

    try {

        
        // Retrieve access token
        

        const authorization =
            req.headers.authorization;

        if (
            !authorization ||
            !authorization.startsWith("Bearer ")
        ) {

            return res.status(401).json({

                message:
                    "Authentication is required."

            });

        }

        const token = authorization
            .substring(7)
            .trim();

        if (!token) {

            return res.status(401).json({

                message:
                    "Invalid authentication token."

            });

        }


        
        // Verify Supabase authentication
        

        const {
            data: authData,
            error: authError
        } = await supabase.auth.getUser(token);

        if (authError || !authData?.user) {

            return res.status(401).json({

                message:
                    "Invalid or expired authentication session."

            });

        }

        const user = authData.user;


        
        // Retrieve latest profile
        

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
                "Active user profile error:",
                profileError.message
            );

            return res.status(500).json({

                message:
                    "Unable to verify account status."

            });

        }


        
        // Verify profile exists
        

        if (!profile) {

            return res.status(403).json({

                code: "ACCOUNT_NOT_FOUND",

                message:
                    "User account is unavailable."

            });

        }


        
        // Verify active account status
        

        if (profile.account_status !== "active") {

            return res.status(403).json({

                code: "ACCOUNT_INACTIVE",

                message:
                    "Your account is currently unavailable.",

                account_status:
                    profile.account_status

            });

        }


        
        // Attach verified user information
        

        req.user = {

            id: user.id,

            email: user.email,

            full_name: profile.full_name,

            role: profile.role,

            account_status:
                profile.account_status

        };


        next();


    } catch (error) {

        console.error(
            "Active user verification error:",
            error.message
        );

        return res.status(500).json({

            message:
                "Unable to verify user access."

        });

    }

}


module.exports = requireActiveUser;