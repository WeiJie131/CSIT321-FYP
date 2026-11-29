
const supabase = require("../config/supabase");



// Constants


const VALID_ACTIVITY_TYPES = [

    "all",
    "account_created",
    "application_approved",
    "application_rejected",
    "account_suspended",
    "account_unsuspended",
    "account_deleted"

];

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_SIZE = 10;

const MAX_PAGE_SIZE = 100;



// Validate date format


function isValidDate(value) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(
        `${value}T00:00:00.000Z`
    );

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );

}



// Singapore date range helpers


function getStartOfSingaporeDay(date) {

    return new Date(
        `${date}T00:00:00+08:00`
    ).toISOString();

}


function getNextSingaporeDay(date) {

    const nextDay = new Date(
        `${date}T00:00:00+08:00`
    );

    nextDay.setTime(
        nextDay.getTime() + 24 * 60 * 60 * 1000
    );

    return nextDay.toISOString();

}



// Escape search characters


function escapeSearchTerm(value) {

    return value
        .replace(/\\/g, "\\\\")
        .replace(/%/g, "\\%")
        .replace(/_/g, "\\_")
        .replace(/"/g, '\\"');

}



// GET Activity Logs


async function getActivityLogs(req, res) {

    try {

        // ----------------------------------
        // Read query parameters
        // ----------------------------------

        const {

            search = "",
            activity = "all",
            performedBy = "all",
            startDate = "",
            endDate = "",
            page = "1",
            limit = String(PAGE_SIZE)

        } = req.query;


        // ----------------------------------
        // Validate parameter types
        // ----------------------------------

        const parameters = [

            search,
            activity,
            performedBy,
            startDate,
            endDate,
            page,
            limit

        ];

        if (
            parameters.some(
                value => typeof value !== "string"
            )
        ) {

            return res.status(400).json({

                message: "Invalid query parameters."

            });

        }


        const searchTerm = search.trim();

        const pageNumber = Number(page);

        const pageLimit = Number(limit);


        // ----------------------------------
        // Validate search
        // ----------------------------------

        if (searchTerm.length > 200) {

            return res.status(400).json({

                message:
                    "Search must not exceed 200 characters."

            });

        }


        // ----------------------------------
        // Validate activity type
        // ----------------------------------

        if (
            !VALID_ACTIVITY_TYPES.includes(activity)
        ) {

            return res.status(400).json({

                message: "Invalid activity type."

            });

        }


        // ----------------------------------
        // Validate administrator filter
        // ----------------------------------

        if (

            performedBy !== "all" &&
            performedBy !== "self" &&
            !UUID_PATTERN.test(performedBy)

        ) {

            return res.status(400).json({

                message: "Invalid administrator filter."

            });

        }


        // ----------------------------------
        // Validate pagination
        // ----------------------------------

        if (

            !Number.isSafeInteger(pageNumber) ||
            pageNumber < 1 ||

            !Number.isSafeInteger(pageLimit) ||
            pageLimit < 1 ||
            pageLimit > MAX_PAGE_SIZE ||

            !Number.isSafeInteger(
                pageNumber * pageLimit
            )

        ) {

            return res.status(400).json({

                message: "Invalid pagination parameters."

            });

        }


        // ----------------------------------
        // Validate date range
        // ----------------------------------

        if (
            startDate && !isValidDate(startDate)
        ) {

            return res.status(400).json({

                message: "Invalid start date."

            });

        }


        if (
            endDate && !isValidDate(endDate)
        ) {

            return res.status(400).json({

                message: "Invalid end date."

            });

        }


        if (

            startDate &&
            endDate &&
            startDate > endDate

        ) {

            return res.status(400).json({

                message:
                    "Start date cannot be after end date."

            });

        }


        // ----------------------------------
        // Build database query
        // ----------------------------------

        let query = supabase

            .from("admin_activity_logs")

            .select(

                `
                log_id,
                activity_type,
                affected_user_id,
                affected_user_name,
                affected_user_email,
                performed_by,
                performed_by_name,
                performed_by_email,
                reason,
                created_at
                `,

                { count: "exact" }

            );


        // ----------------------------------
        // Search by name or email
        // ----------------------------------

        if (searchTerm) {

            const escapedSearch =
                escapeSearchTerm(searchTerm);

            const pattern =
                `"%${escapedSearch}%"`;

            query = query.or(

                [

                    `affected_user_name.ilike.${pattern}`,

                    `affected_user_email.ilike.${pattern}`,

                    `performed_by_name.ilike.${pattern}`,

                    `performed_by_email.ilike.${pattern}`

                ].join(",")

            );

        }


        // ----------------------------------
        // Filter by activity type
        // ----------------------------------

        if (activity !== "all") {

            query = query.eq(
                "activity_type",
                activity
            );

        }


        // ----------------------------------
        // Filter by performer
        // ----------------------------------

        if (performedBy === "self") {

            query = query.eq(
                "activity_type",
                "account_created"
            );

        } else if (performedBy !== "all") {

            query = query

                .eq(
                    "performed_by",
                    performedBy
                )

                .neq(
                    "activity_type",
                    "account_created"
                );

        }


        // ----------------------------------
        // Filter by Singapore date range
        // ----------------------------------

        if (startDate) {

            query = query.gte(

                "created_at",

                getStartOfSingaporeDay(startDate)

            );

        }


        if (endDate) {

            query = query.lt(

                "created_at",

                getNextSingaporeDay(endDate)

            );

        }


        // ----------------------------------
        // Pagination
        // ----------------------------------

        const from =
            (pageNumber - 1) * pageLimit;

        const to =
            from + pageLimit - 1;


        // ----------------------------------
        // Execute database query
        // ----------------------------------

        const {

            data,
            error,
            count

        } = await query

            .order(
                "created_at",
                { ascending: false }
            )

            .order(
                "log_id",
                { ascending: false }
            )

            .range(from, to);


        if (error) {

            throw error;

        }


        // ----------------------------------
        // Format response
        // ----------------------------------

        const totalLogs = count ?? 0;

        const totalPages = Math.max(

            1,

            Math.ceil(totalLogs / pageLimit)

        );


        return res.status(200).json({

            logs: data || [],

            pagination: {

                page: pageNumber,

                limit: pageLimit,

                totalLogs,

                totalPages

            }

        });

    } catch (error) {

        console.error(

            "Failed to retrieve activity logs:",

            error.message

        );

        return res.status(500).json({

            message:
                "Unable to retrieve activity logs."

        });

    }

}



// GET Activity Log Administrators


async function getActivityLogAdmins(req, res) {

    try {

        const { data, error } = await supabase

            .rpc("get_activity_log_admins");


        if (error) {

            throw error;

        }


        return res.status(200).json({

            admins: data || []

        });

    } catch (error) {

        console.error(

            "Failed to retrieve activity log administrators:",

            error.message

        );

        return res.status(500).json({

            message:
                "Unable to retrieve activity log administrators."

        });

    }

}



// Export controller functions


module.exports = {

    getActivityLogs,

    getActivityLogAdmins

};
