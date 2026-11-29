import { supabase } from "../config/supabase";
import { API_URL } from "../config/api";

// Send authenticated requests to the User Admin API
async function adminRequest(endpoint, options = {}) {

    const { data, error } =
        await supabase.auth.getSession();

    if (error) {
        throw error;
    }

    const accessToken = data.session?.access_token;

    if (!accessToken) {
        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    const headers = new Headers(options.headers);

    headers.set(
        "Authorization",
        `Bearer ${accessToken}`
    );

    headers.set("Accept", "application/json");

    const response = await fetch(
        `${API_URL}/api/admin${endpoint}`,
        {
            ...options,
            headers
        }
    );

    const result = await response
        .json()
        .catch(() => null);

    if (!response.ok) {

        const requestError = new Error(

            result?.message ||
            `Request failed (${response.status}).`

        );

        requestError.status = response.status;

        requestError.details = result;

        throw requestError;

    }

    if (!result) {
        throw new Error(
            "Invalid response from the GardenLens server."
        );
    }

    return result;
}



// Verify User Admin permissions


export function verifyAdminAccess() {

    return adminRequest("/verify");
}



// Retrieve dashboard statistics


export function getAdminDashboard() {

    return adminRequest("/dashboard");
}



// Retrieve registered user accounts


export function getAdminUsers({
    search = "",
    category = "all",
    status = "all",
    page = 1,
    limit = 10,
    signal
} = {}) {

    const params = new URLSearchParams({
        search,
        category,
        status,
        page: String(page),
        limit: String(limit)
    });

    return adminRequest(
        `/users?${params.toString()}`,
        { signal }
    );
}



// Retrieve Plant Enthusiast applications


export function getEnthusiastApplications({
    search = "",
    status = "pending",
    page = 1,
    limit = 10,
    signal
} = {}) {

    const params = new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: String(limit)
    });

    return adminRequest(
        `/applications?${params.toString()}`,
        { signal }
    );
}



// Retrieve supporting document signed URL


export function getApplicationDocument(
    applicationId
) {

    return adminRequest(
        `/applications/${encodeURIComponent(applicationId)}/document`
    );
}



// Approve Plant Enthusiast application


export function approveEnthusiastApplication(
    applicationId,
    reason = ""
) {

    return adminRequest(
        `/applications/${encodeURIComponent(applicationId)}/approve`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                reason: reason.trim()
            })
        }
    );
}



// Reject Plant Enthusiast application


export function rejectEnthusiastApplication(
    applicationId,
    reason = ""
) {

    return adminRequest(
        `/applications/${encodeURIComponent(applicationId)}/reject`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                reason: reason.trim()
            })
        }
    );
}

export function retryApplicationAccountDeletion(applicationId) {
    return adminRequest(
        `/applications/${encodeURIComponent(applicationId)}/retry-deletion`,
        {
            method: "POST"
        }
    );
}



// Manage User Accounts




// Suspend user account


export function suspendUserAccount(
    userId,
    reason = ""
) {

    return adminRequest(

        `/users/${encodeURIComponent(userId)}/suspend`,

        {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                reason: reason.trim()

            })

        }

    );

}



// Unsuspend user account


export function unsuspendUserAccount(
    userId,
    reason = ""
) {

    return adminRequest(

        `/users/${encodeURIComponent(userId)}/unsuspend`,

        {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                reason: reason.trim()

            })

        }

    );

}



// Permanently delete user account


export function deleteUserAccount(
    userId,
    confirmed = false
) {

    if (confirmed !== true) {

        throw new Error(
            "Permanent account deletion must be confirmed."
        );

    }

    return adminRequest(

        `/users/${encodeURIComponent(userId)}`,

        {

            method: "DELETE",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                confirmed: true

            })

        }

    );

}



// Retrieve unfinished account deletions


export function getAccountDeletionJobs(
    { signal } = {}
) {

    return adminRequest(

        "/deletion-jobs",

        {

            signal

        }

    );

}



// Retry incomplete account deletion


export function retryUserAccountDeletion(
    userId
) {

    return adminRequest(

        `/users/${encodeURIComponent(userId)}/retry-deletion`,

        {

            method: "POST"

        }

    );

}

// Retrieve Activity Logs

export function getActivityLogs({

    search = "",
    activity = "all",
    performedBy = "all",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 10,
    signal

} = {}) {

    const params = new URLSearchParams({

        search: search.trim(),

        activity,

        performedBy,

        startDate,

        endDate,

        page: String(page),

        limit: String(limit)

    });

    return adminRequest(

        `/activity-logs?${params.toString()}`,

        { signal }

    );

}

// Retrieve Activity Log Administrators

export function getActivityLogAdmins({

    signal

} = {}) {

    return adminRequest(

        "/activity-logs/admins",

        { signal }

    );

}