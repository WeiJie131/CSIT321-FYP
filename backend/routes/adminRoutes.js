const express = require("express");

const supabase = require("../config/supabase");
const requireUserAdmin = require("../middleware/requireUserAdmin");

const {
    getDeletionJob,
    prepareAccountDeletion,
    processAccountDeletion
} = require("../services/accountDeletionService");

const {

    getActivityLogs,

    getActivityLogAdmins

} = require("../controllers/activityLogController");

const router = express.Router();

// Protect all User Admin routes
router.use(requireUserAdmin);

// Prevent private admin responses from being cached
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Determine the account category
function getAccountCategory(profile, application) {

    if (profile.role === "user_admin") {
        return "user_admin";
    }

    if (profile.role === "platform_manager") {
        return "platform_manager";
    }

    if (
        profile.role === "plant_enthusiast" ||
        application
    ) {
        return "plant_enthusiast";
    }

    return profile.resident_status;
}

// Retrieve all rows in batches
async function getAllRows(table, columns, orderColumn) {

    const rows = [];
    const batchSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } = await supabase
            .from(table)
            .select(columns)
            .order(orderColumn, { ascending: true })
            .range(offset, offset + batchSize - 1);

        if (error) throw error;

        rows.push(...data);

        if (data.length < batchSize) {
            break;
        }

        offset += batchSize;
    }

    return rows;
}

// Retrieve registered Auth users
async function getAllAuthUsers() {

    const users = [];

    let page = 1;
    const perPage = 100;

    while (true) {

        const { data, error } =
            await supabase.auth.admin.listUsers({
                page,
                perPage
            });

        if (error) throw error;

        const currentUsers = data.users || [];

        users.push(...currentUsers);

        if (currentUsers.length < perPage) {
            break;
        }

        page++;
    }

    return users;
}


// GET /api/admin/verify
// Verify User Admin access


router.get("/verify", (req, res) => {

    return res.json({
        message: "User Admin access verified successfully.",
        admin: req.admin
    });
});


// GET /api/admin/dashboard
// Retrieve dashboard statistics


router.get("/dashboard", async (req, res) => {

    try {

        const [
            pendingResult,
            totalResult,
            activeResult,
            suspendedResult
        ] = await Promise.all([

            supabase
                .from("enthusiast_applications")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("application_status", "pending"),

            supabase
                .from("profiles")
                .select("*", {
                    count: "exact",
                    head: true
                }),

            supabase
                .from("profiles")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("account_status", "active"),

            supabase
                .from("profiles")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("account_status", "suspended")
        ]);

        for (const result of [
            pendingResult,
            totalResult,
            activeResult,
            suspendedResult
        ]) {
            if (result.error) {
                throw result.error;
            }
        }

        return res.json({
            pendingApplications: pendingResult.count ?? 0,
            totalUsers: totalResult.count ?? 0,
            activeUsers: activeResult.count ?? 0,
            suspendedUsers: suspendedResult.count ?? 0
        });

    } catch (error) {

        console.error(
            "Dashboard retrieval failed:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve dashboard information."
        });
    }
});


// GET /api/admin/users
// Retrieve, search and filter user accounts


router.get("/users", async (req, res) => {

    try {

        const search = String(
            req.query.search || ""
        ).trim().toLowerCase();

        const category = String(
            req.query.category || "all"
        );

        const status = String(
            req.query.status || "all"
        );

        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        const allowedCategories = [
            "all",
            "local",
            "tourist",
            "plant_enthusiast",
            "platform_manager",
            "user_admin"
        ];

        const allowedStatuses = [
            "all",
            "active",
            "pending",
            "suspended",
            "rejected"
        ];

        // Validate filters
        if (
            !allowedCategories.includes(category) ||
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid account filter."
            });
        }

        // Validate pagination
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters."
            });
        }

        // Validate search length
        if (search.length > 200) {
            return res.status(400).json({
                message: "Search input is too long."
            });
        }

        // Retrieve profiles, Auth users and applications
        const [
            profiles,
            authUsers,
            applications
        ] = await Promise.all([

            getAllRows(
                "profiles",
                `
                    id,
                    full_name,
                    country,
                    resident_status,
                    role,
                    account_status,
                    created_at
                `,
                "id"
            ),

            getAllAuthUsers(),

            getAllRows(
                "enthusiast_applications",
                `
                    user_id,
                    application_status
                `,
                "user_id"
            )
        ]);

        // Match Auth users to profiles
        const authUserMap = new Map(
            authUsers.map(user => [
                user.id,
                user
            ])
        );

        // Match applications to profiles
        const applicationMap = new Map(
            applications.map(application => [
                application.user_id,
                application
            ])
        );

        // Combine account information
        let users = profiles.map(profile => {

            const authUser = authUserMap.get(profile.id);

            const application =
                applicationMap.get(profile.id);

            return {
                id: profile.id,
                full_name: profile.full_name,
                email: authUser?.email || "",
                country: profile.country,
                resident_status: profile.resident_status,
                role: profile.role,
                category: getAccountCategory(
                    profile,
                    application
                ),
                account_status: profile.account_status,
                application_status:
                    application?.application_status || null,
                created_at: profile.created_at
            };
        });

        // Search by name or email
        if (search) {

            users = users.filter(user =>

                (user.full_name || "")
                    .toLowerCase()
                    .includes(search) ||

                (user.email || "")
                    .toLowerCase()
                    .includes(search)
            );
        }

        // Filter by account category
        if (category !== "all") {

            users = users.filter(
                user => user.category === category
            );
        }

        // Filter by account status
        if (status !== "all") {

            users = users.filter(
                user => user.account_status === status
            );
        }

        // Sort newest accounts first
        users.sort((a, b) =>

            new Date(b.created_at || 0) -
            new Date(a.created_at || 0) ||

            a.id.localeCompare(b.id)
        );

        // Apply pagination
        const totalUsers = users.length;

        const totalPages = Math.ceil(
            totalUsers / limit
        );

        const startIndex = (page - 1) * limit;

        const paginatedUsers = users.slice(
            startIndex,
            startIndex + limit
        );

        return res.json({
            users: paginatedUsers,
            pagination: {
                page,
                limit,
                totalUsers,
                totalPages
            }
        });

    } catch (error) {

        console.error(
            "User account retrieval failed:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve user accounts."
        });
    }
});


// GET /api/admin/applications
// Retrieve Plant Enthusiast applications


router.get("/applications", async (req, res) => {

    try {

        const search = String(
            req.query.search || ""
        ).trim().toLowerCase();

        const status = String(
            req.query.status || "pending"
        );

        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        const allowedStatuses = [
            "pending",
            "approved",
            "rejected"
        ];

        // Validate application status
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid application status."
            });
        }

        // Validate pagination
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters."
            });
        }

        // Validate search length
        if (search.length > 200) {
            return res.status(400).json({
                message: "Search input is too long."
            });
        }

        // Retrieve application and account information
        const [
            applications,
            profiles,
            authUsers,
            archivedApplications
        ] = await Promise.all([

            getAllRows(
                "enthusiast_applications",
                `
                    application_id,
                    user_id,
                    portfolio,
                    credential_path,
                    application_status,
                    reviewed_by,
                    reviewed_at,
                    review_notes,
                    created_at
                `,
                "application_id"
            ),

            getAllRows(
                "profiles",
                `
                    id,
                    full_name,
                    country,
                    resident_status,
                    role,
                    account_status
                `,
                "id"
            ),

            getAllAuthUsers(),
            getAllRows("rejected_enthusiast_applications", "*", "application_id")
        ]);

        // Match profiles by user ID
        const profileMap = new Map(
            profiles.map(profile => [
                profile.id,
                profile
            ])
        );

        // Match Auth users by user ID
        const authUserMap = new Map(
            authUsers.map(user => [
                user.id,
                user
            ])
        );

        // Prefer archived snapshots and avoid duplicate rejected records.
        const archivedIds = new Set(archivedApplications.map(item => item.application_id));
        const liveApplications = applications.filter(item => !archivedIds.has(item.application_id));

        // Count applications by status
        const counts = {
            pending: 0,
            approved: 0,
            rejected: 0
        };

        for (const application of liveApplications) {
            if (
                Object.hasOwn(
                    counts,
                    application.application_status
                )
            ) {
                counts[application.application_status]++;
            }
        }

        // Filter applications by selected status
        let filteredApplications = liveApplications
            .filter(application =>
                application.application_status === status
            )
            .map(application => {

                const profile = profileMap.get(
                    application.user_id
                );

                const authUser = authUserMap.get(
                    application.user_id
                );

                const reviewer = profileMap.get(
                    application.reviewed_by
                );

                return {
                    application_id:
                        application.application_id,

                    user_id:
                        application.user_id,

                    full_name:
                        profile?.full_name || "Unknown User",

                    email:
                        authUser?.email || "",

                    country:
                        profile?.country || "",

                    resident_status:
                        profile?.resident_status || "",

                    role:
                        profile?.role || "",

                    account_status:
                        profile?.account_status || "",

                    portfolio:
                        application.portfolio,

                    has_credential:
                        Boolean(application.credential_path),

                    application_status:
                        application.application_status,

                    reviewed_by:
                        application.reviewed_by,

                    reviewer_name:
                        reviewer?.full_name || null,

                    reviewed_at:
                        application.reviewed_at,

                    review_notes:
                        application.review_notes,

                    created_at:
                        application.created_at
                };
            });

        counts.rejected += archivedApplications.length;

        if (status === "rejected") {
            filteredApplications.push(...archivedApplications.map(item => ({
                application_id: item.application_id,
                user_id: item.user_id,
                full_name: item.full_name,
                email: item.email,
                country: item.country,
                resident_status: item.resident_status,
                role: "visitor",
                account_status: item.account_deleted_at ? "deleted" : "rejected",
                portfolio: item.portfolio,
                has_credential: Boolean(item.credential_path),
                application_status: "rejected",
                reviewed_by: item.reviewed_by,
                reviewer_name: item.reviewer_name,
                reviewed_at: item.reviewed_at,
                review_notes: item.review_notes,
                created_at: item.created_at,
                account_deleted_at: item.account_deleted_at,
                cleanup_pending: !item.account_deleted_at
            })));
        }

        // Search by applicant name or email
        if (search) {

            filteredApplications =
                filteredApplications.filter(application =>

                    application.full_name
                        .toLowerCase()
                        .includes(search) ||

                    application.email
                        .toLowerCase()
                        .includes(search)
                );
        }

        // Sort newest applications first
        filteredApplications.sort((a, b) =>

            new Date(b.created_at || 0) -
            new Date(a.created_at || 0) ||

            a.application_id.localeCompare(
                b.application_id
            )
        );

        // Apply pagination
        const totalApplications =
            filteredApplications.length;

        const totalPages = Math.ceil(
            totalApplications / limit
        );

        const startIndex = (page - 1) * limit;

        const paginatedApplications =
            filteredApplications.slice(
                startIndex,
                startIndex + limit
            );

        return res.json({
            applications: paginatedApplications,

            counts,

            pagination: {
                page,
                limit,
                totalApplications,
                totalPages
            }
        });

    } catch (error) {

        console.error(
            "Application retrieval failed:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve Plant Enthusiast applications."
        });
    }
});

// Validate UUID format
function isValidApplicationId(id) {

    return typeof id === "string" &&

        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(id);
}



// GET /api/admin/applications/:id/document
// Retrieve supporting document


router.get(
    "/applications/:id/document",
    async (req, res) => {

        try {

            const applicationId = req.params.id;

            // Validate application ID
            if (!isValidApplicationId(applicationId)) {
                return res.status(400).json({
                    message: "Invalid application ID."
                });
            }

            // Look in the archive first, then the live table.
            let application = null;
            for (const table of ["rejected_enthusiast_applications", "enthusiast_applications"]) {
                const { data, error } = await supabase.from(table)
                    .select("application_id,credential_path")
                    .eq("application_id", applicationId).maybeSingle();
                if (error) throw error;
                if (data) { application = data; break; }
            }

            if (!application) {
                return res.status(404).json({
                    message: "Application not found."
                });
            }

            if (!application.credential_path) {
                return res.status(404).json({
                    message: "Supporting document not found."
                });
            }

            // Generate a temporary signed URL
            const expiresIn = 300;

            const {
                data: signedDocument,
                error: signedUrlError
            } = await supabase.storage
                .from("enthusiast-credentials")
                .createSignedUrl(
                    application.credential_path,
                    expiresIn
                );

            if (signedUrlError) {
                throw signedUrlError;
            }

            if (!signedDocument?.signedUrl) {
                throw new Error(
                    "Unable to generate signed URL."
                );
            }

            return res.json({
                signedUrl: signedDocument.signedUrl,
                expiresIn
            });

        } catch (error) {

            console.error(
                "Supporting document retrieval failed:",
                error.message
            );

            return res.status(500).json({
                message: "Unable to retrieve supporting document."
            });
        }
    }
);

// Release the original rejected account by UUID, never by email.
async function releaseRejectedAccount(applicationId) {
    const { data: archive, error } = await supabase
        .from("rejected_enthusiast_applications")
        .select("application_id,user_id,account_deleted_at")
        .eq("application_id", applicationId).maybeSingle();
    if (error) throw error;
    if (!archive) throw new Error("Archived application not found.");
    if (archive.account_deleted_at) return archive.account_deleted_at;

    const { data: authData, error: authError } = await supabase.auth.admin.getUserById(archive.user_id);
    if (authError && authError.code !== "user_not_found") throw authError;
    if (!authError && !authData?.user) throw new Error("Unable to verify original account.");

    if (authData?.user) {
        const { data: profile, error: profileError } = await supabase.from("profiles")
            .select("role,account_status").eq("id", archive.user_id).maybeSingle();
        if (profileError) throw profileError;
        const { data: original, error: originalError } = await supabase.from("enthusiast_applications")
            .select("user_id,application_status").eq("application_id", applicationId).maybeSingle();
        if (originalError) throw originalError;
        if (profile?.role !== "visitor" || profile?.account_status !== "rejected" ||
            original?.user_id !== archive.user_id || original?.application_status !== "rejected") {
            throw new Error("Original account is not eligible for deletion.");
        }
        const { error: deleteError } = await supabase.auth.admin.deleteUser(archive.user_id, false);
        if (deleteError && deleteError.code !== "user_not_found") throw deleteError;
    }

    const deletedAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("rejected_enthusiast_applications")
        .update({ account_deleted_at: deletedAt }).eq("application_id", applicationId);
    if (updateError) throw updateError;
    return deletedAt;
}

router.post("/applications/:id/retry-deletion", async (req, res) => {
    if (!isValidApplicationId(req.params.id)) {
        return res.status(400).json({ message: "Invalid application ID." });
    }
    try {
        const account_deleted_at = await releaseRejectedAccount(req.params.id);
        return res.json({ message: "Original account deletion confirmed.", account_deleted_at, cleanup_pending: false });
    } catch (error) {
        console.error("Rejected account cleanup failed:", error.message);
        return res.status(500).json({ message: "Unable to confirm account deletion. Please retry." });
    }
});


// Shared application review handler


async function reviewApplication(
    req,
    res,
    decision
) {

    try {

        const applicationId = req.params.id;

        // Validate application ID
        if (!isValidApplicationId(applicationId)) {
            return res.status(400).json({
                message: "Invalid application ID."
            });
        }

        const submittedReason = req.body?.reason;

        // Validate reason data type
        if (
            submittedReason !== undefined &&
            submittedReason !== null &&
            typeof submittedReason !== "string"
        ) {
            return res.status(400).json({
                message: "Invalid review reason."
            });
        }

        const reason =
            submittedReason?.trim() || null;

        // Rejection reason is compulsory
        if (decision === "reject" && !reason) {
            return res.status(400).json({
                message: "Please provide a reason for rejecting this application."
            });
        }

        // Validate reason length
        if (reason && reason.length > 1000) {
            return res.status(400).json({
                message: "The reason must not exceed 1000 characters."
            });
        }

        // Execute the Supabase review function
        const { data, error } = await supabase.rpc(
            "review_enthusiast_application",
            {
                p_application_id: applicationId,

                p_admin_id: req.admin.id,

                p_decision: decision,

                p_reason: reason
            }
        );

        if (error) {

            const message = error.message || "";

            // Application no longer exists
            if (message === "Application not found.") {
                return res.status(404).json({
                    message
                });
            }

            // Application has already been reviewed
            if (
                message ===
                "This application has already been reviewed."
            ) {
                return res.status(409).json({
                    message
                });
            }

            // Applicant is no longer eligible
            if (
                message ===
                "The applicant account is not eligible for review." ||

                message ===
                "Applicant account not found."
            ) {
                return res.status(409).json({
                    message
                });
            }

            // Administrator permissions have changed
            if (
                message ===
                "User Admin access is required." ||

                message ===
                "Administrator account not found."
            ) {
                return res.status(403).json({
                    message: "User Admin access is required."
                });
            }

            // Invalid review information
            if (
                message ===
                "A rejection reason is required." ||

                message ===
                "The reason must not exceed 1000 characters." ||

                message ===
                "Invalid review decision."
            ) {
                return res.status(400).json({
                    message
                });
            }

            throw error;
        }

        if (decision === "reject") {
            try {
                if (data?.requires_account_deletion !== true) {
                    throw new Error("Archive-enabled review function is required.");
                }
                const account_deleted_at = await releaseRejectedAccount(applicationId);
                return res.json({
                    message: "Application rejected. The applicant can register again using the same email.",
                    application: { ...data, account_deleted_at, cleanup_pending: false }
                });
            } catch (cleanupError) {
                console.error("Rejected account cleanup failed:", cleanupError.message);
                return res.status(202).json({
                    message: "Application rejected, but account deletion is not confirmed. Retry deletion from the Rejected tab.",
                    application: { ...data, cleanup_pending: true }
                });
            }
        }

        return res.json({

            message: decision === "approve"

                ? "Plant Enthusiast application approved successfully."

                : "Plant Enthusiast application rejected successfully.",

            application: data
        });

    } catch (error) {

        console.error(
            "Application review failed:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to review the application. Please try again."
        });
    }
}



// POST /api/admin/applications/:id/approve
// Approve Plant Enthusiast application


router.post(
    "/applications/:id/approve",
    (req, res) => {

        return reviewApplication(
            req,
            res,
            "approve"
        );
    }
);



// POST /api/admin/applications/:id/reject
// Reject Plant Enthusiast application


router.post(
    "/applications/:id/reject",
    (req, res) => {

        return reviewApplication(
            req,
            res,
            "reject"
        );
    }
);


// Manage User Account Status
// Suspend / Unsuspend


async function manageUserAccountStatus(req, res, action) {

    try {

        const userId = req.params.id;

        
        // Validate user ID
        

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (
            typeof userId !== "string" ||
            !uuidPattern.test(userId)
        ) {

            return res.status(400).json({
                message: "Invalid user account ID."
            });

        }


        
        // Validate administrative action
        

        if (!["suspend", "unsuspend"].includes(action)) {

            return res.status(400).json({
                message: "Invalid account action."
            });

        }


        
        // Prevent self-management
        

        if (userId.toLowerCase() === req.admin.id.toLowerCase()) {

            return res.status(403).json({
                message:
                    "You cannot modify your own account status."
            });

        }


        
        // Validate reason
        

        const submittedReason = req.body?.reason;

        if (
            submittedReason !== undefined &&
            submittedReason !== null &&
            typeof submittedReason !== "string"
        ) {

            return res.status(400).json({
                message: "Invalid reason format."
            });

        }

        const reason =
            submittedReason?.trim() || null;


        // Suspension reason is compulsory

        if (action === "suspend" && !reason) {

            return res.status(400).json({
                message:
                    "Please provide a reason for suspending this account."
            });

        }


        // Maximum reason length

        if (reason && reason.length > 1000) {

            return res.status(400).json({
                message:
                    "The reason must not exceed 1000 characters."
            });

        }


        
        // Execute Supabase RPC function
        

        const { data, error } = await supabase.rpc(
            "manage_user_account_status",
            {
                p_user_id: userId,
                p_admin_id: req.admin.id,
                p_action: action,
                p_reason: reason
            }
        );


        
        // Handle database errors
        

        if (error) {

            console.error(
                "Manage account status error:",
                error.message
            );

            const errorStatusMap = {

                "Invalid account action.": 400,

                "A suspension reason is required.": 400,

                "The reason must not exceed 1000 characters.": 400,

                "Administrator account not found.": 403,

                "Administrator authentication account not found.": 403,

                "User Admin access is required.": 403,

                "You cannot modify your own account status.": 403,

                "User Admin accounts cannot be suspended or unsuspended.": 403,

                "User account not found.": 404,

                "User authentication account not found.": 404,

                "Only active accounts can be suspended.": 409,

                "Only suspended accounts can be unsuspended.": 409,

                "This account is scheduled for permanent deletion.": 409,

            };

            const statusCode =
                errorStatusMap[error.message] || 500;

            return res.status(statusCode).json({

                message:

                    statusCode === 500

                        ? "Unable to update account status. Please try again."

                        : error.message

            });

        }


        
        // Return successful response
        

        return res.status(200).json({

            message:

                action === "suspend"

                    ? "User account suspended successfully."

                    : "User account unsuspended successfully.",

            user: data

        });


    } catch (error) {

        console.error(
            "Unexpected account status error:",
            error.message
        );

        return res.status(500).json({

            message:
                "Unable to update account status. Please try again."

        });

    }

}



// POST /api/admin/users/:id/suspend


router.post(
    "/users/:id/suspend",
    (req, res) => {

        return manageUserAccountStatus(
            req,
            res,
            "suspend"
        );

    }
);



// POST /api/admin/users/:id/unsuspend


router.post(
    "/users/:id/unsuspend",
    (req, res) => {

        return manageUserAccountStatus(
            req,
            res,
            "unsuspend"
        );

    }
);



// Permanent User Account Deletion


const deletionUserIdPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;



// Format deletion response


function formatDeletionResponse(job) {

    return {

        deletion_id: job.deletion_id,

        user_id: job.user_id,

        full_name: job.full_name,

        email: job.email,

        deletion_status: job.deletion_status,

        auth_deleted_at: job.auth_deleted_at,

        storage_deleted_at: job.storage_deleted_at,

        completed_at: job.completed_at

    };

}



// Handle deletion preparation errors


function handleDeletionPreparationError(res, error) {

    const errorStatusMap = {

        "Administrator account not found.": 403,

        "Administrator authentication account not found.": 403,

        "User Admin access is required.": 403,

        "You cannot delete your own account.": 403,

        "User Admin accounts cannot be deleted.": 403,

        "User account not found.": 404,

        "User authentication account not found.": 404,

        "Rejected accounts must use the application deletion workflow.": 409,

        "This account is not eligible for deletion.": 409

    };

    const statusCode =
        errorStatusMap[error.message] || 500;

    return res.status(statusCode).json({

        message:

            statusCode === 500

                ? "Unable to prepare account deletion."

                : error.message

    });

}



// DELETE /api/admin/users/:id


router.delete("/users/:id", async (req, res) => {

    const userId = req.params.id;


    
    // Validate user ID
    

    if (!deletionUserIdPattern.test(userId)) {

        return res.status(400).json({

            message: "Invalid user account ID."

        });

    }


    
    // Prevent self-deletion
    

    if (
        userId.toLowerCase() ===
        req.admin.id.toLowerCase()
    ) {

        return res.status(403).json({

            message:
                "You cannot delete your own account."

        });

    }


    
    // Verify permanent deletion confirmation
    

    if (req.body?.confirmed !== true) {

        return res.status(400).json({

            message:
                "Permanent account deletion must be confirmed."

        });

    }


    
    // Prepare deletion
    

    let job;

    try {

        job = await prepareAccountDeletion(

            userId,

            req.admin.id

        );

    } catch (error) {

        console.error(

            "Account deletion preparation error:",

            error.message

        );

        return handleDeletionPreparationError(
            res,
            error
        );

    }


    
    // Process deletion
    

    try {

        const completedJob =
            await processAccountDeletion(userId);

        return res.status(200).json({

            message:
                "User account deleted successfully.",

            deletion:
                formatDeletionResponse(completedJob),

            cleanup_pending: false

        });

    } catch (error) {

        console.error(

            "Account deletion error:",

            error.message

        );

        return res.status(503).json({

            message:
                "Account deletion is incomplete. Please retry the deletion.",

            deletion_id: job.deletion_id,

            user_id: userId,

            cleanup_pending: true

        });

    }

});


// GET /api/admin/deletion-jobs
// Retrieve unfinished deletion jobs

router.get("/deletion-jobs", async (req, res) => {

    try {

        const { data, error } = await supabase

            .from("account_deletion_jobs")

            .select(`

                deletion_id,

                user_id,

                full_name,

                email,

                role,

                previous_account_status,

                deletion_status,

                requested_by_name,

                auth_deleted_at,

                storage_deleted_at,

                created_at,

                updated_at

            `)

            .neq("deletion_status", "completed")

            .order("created_at", {

                ascending: false

            })

            .limit(100);

        if (error) throw error;


        return res.status(200).json({

            deletionJobs: data || []

        });

    } catch (error) {

        console.error(

            "Retrieve deletion jobs error:",

            error.message

        );

        return res.status(500).json({

            message:
                "Unable to retrieve unfinished account deletions."

        });

    }

});



// POST /api/admin/users/:id/retry-deletion


router.post(
    "/users/:id/retry-deletion",
    async (req, res) => {

        const userId = req.params.id;


     
        // Validate user ID
     

        if (!deletionUserIdPattern.test(userId)) {

            return res.status(400).json({

                message: "Invalid user account ID."

            });

        }


       
        // Retrieve existing deletion job
     

        let job;

        try {

            job = await getDeletionJob(userId);

        } catch (error) {

            console.error(

                "Retrieve deletion job error:",

                error.message

            );

            return res.status(500).json({

                message:
                    "Unable to retrieve account deletion record."

            });

        }


        if (!job) {

            return res.status(404).json({

                message:
                    "Account deletion record not found."

            });

        }


        // Retry unfinished operations

        try {

            const completedJob =
                await processAccountDeletion(userId);

            return res.status(200).json({

                message:
                    "User account deleted successfully.",

                deletion:
                    formatDeletionResponse(completedJob),

                cleanup_pending: false

            });

        } catch (error) {

            console.error(

                "Retry account deletion error:",

                error.message

            );

            return res.status(503).json({

                message:
                    "Account deletion is still incomplete. Please try again.",

                deletion_id: job.deletion_id,

                user_id: userId,

                cleanup_pending: true

            });

        }

    }
);


// Activity Logs Routes
// Retrieve administrators for filter dropdown

router.get(

    "/activity-logs/admins",

    getActivityLogAdmins

);


// Retrieve activity logs

router.get(

    "/activity-logs",

    getActivityLogs

);
module.exports = router;