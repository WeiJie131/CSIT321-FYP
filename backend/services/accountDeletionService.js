
const supabase = require("../config/supabase");

const CREDENTIAL_BUCKET = "enthusiast-credentials";



// Retrieve deletion job


async function getDeletionJob(userId) {

    const { data, error } = await supabase

        .from("account_deletion_jobs")

        .select("*")

        .eq("user_id", userId)

        .maybeSingle();

    if (error) throw error;

    return data;

}



// Update deletion job


async function updateDeletionJob(deletionId, updates) {

    const { error } = await supabase

        .from("account_deletion_jobs")

        .update({

            ...updates,

            updated_at: new Date().toISOString()

        })

        .eq("deletion_id", deletionId)

        .neq("deletion_status", "completed");

    if (error) throw error;

}



// Prepare permanent account deletion


async function prepareAccountDeletion(userId, adminId) {

    const existingJob = await getDeletionJob(userId);

    if (existingJob) {

        return existingJob;

    }

    const { data, error } = await supabase.rpc(

        "prepare_user_account_deletion",

        {

            p_user_id: userId,

            p_admin_id: adminId

        }

    );

    if (error) throw error;

    return data;

}



// Verify whether authentication account exists


async function authAccountExists(userId) {

    const { data, error } =
        await supabase.auth.admin.getUserById(userId);

    if (error) {

        if (
            error.code === "user_not_found" ||
            error.status === 404
        ) {

            return false;

        }

        throw error;

    }

    return Boolean(data?.user);

}



// Delete authentication account


async function deleteAuthenticationAccount(job) {

    const exists = await authAccountExists(job.user_id);

    if (exists) {

        const { error } =
            await supabase.auth.admin.deleteUser(
                job.user_id,
                false
            );

        if (error) {

            // A previous attempt may have already
            // deleted the authentication account.

            const stillExists =
                await authAccountExists(job.user_id);

            if (stillExists) {

                throw error;

            }

        }

    }


    // Verify authentication account was removed.

    const stillExists =
        await authAccountExists(job.user_id);

    if (stillExists) {

        throw new Error(
            "Authentication account deletion is incomplete."
        );

    }


    await updateDeletionJob(job.deletion_id, {

        auth_deleted_at: new Date().toISOString()

    });

}



// Delete supporting document


async function deleteSupportingDocument(job) {

    if (job.credential_path) {

        // Protect documents belonging to archived
        // rejected Plant Enthusiast applications.

        const {
            data: archivedApplications,
            error: archiveError
        } = await supabase

            .from("rejected_enthusiast_applications")

            .select("application_id")

            .eq("credential_path", job.credential_path)

            .limit(1);

        if (archiveError) throw archiveError;


        const isArchived =
            archivedApplications.length > 0;


        if (!isArchived) {

            const { error } = await supabase

                .storage

                .from(CREDENTIAL_BUCKET)

                .remove([job.credential_path]);

            if (error) throw error;

        }

    }


    await updateDeletionJob(job.deletion_id, {

        storage_deleted_at: new Date().toISOString()

    });

}



// Complete deletion and create activity log


async function completeAccountDeletion(deletionId) {

    const { data, error } = await supabase.rpc(

        "complete_user_account_deletion",

        {

            p_deletion_id: deletionId

        }

    );

    if (error) throw error;

    return data;

}



// Process permanent account deletion


async function processAccountDeletion(userId) {

    let job = await getDeletionJob(userId);

    if (!job) {

        throw new Error(
            "Account deletion record not found."
        );

    }


    // Return immediately if already completed.

    if (job.deletion_status === "completed") {

        return job;

    }


    try {

        
        // Mark deletion as processing
        

        await updateDeletionJob(job.deletion_id, {

            deletion_status: "processing",

            last_error: null

        });


        
        // Delete authentication account
        

        if (!job.auth_deleted_at) {

            await deleteAuthenticationAccount(job);

        }


        
        // Retrieve latest deletion information
        

        job = await getDeletionJob(userId);

        if (job.deletion_status === "completed") {

            return job;

        }


        
        // Clean up supporting document
        

        if (!job.storage_deleted_at) {

            await deleteSupportingDocument(job);

        }


        
        // Complete deletion
        

        return await completeAccountDeletion(
            job.deletion_id
        );


    } catch (error) {

        console.error(

            "Account deletion processing error:",

            error.message

        );


        
        // Preserve failed deletion for retry
        

        try {

            await updateDeletionJob(job.deletion_id, {

                deletion_status: "failed",

                last_error: String(
                    error.message ||
                    "Unknown deletion error."
                ).slice(0, 1000)

            });

        } catch (updateError) {

            console.error(

                "Unable to update deletion job:",

                updateError.message

            );

        }

        throw error;

    }

}



// Export service functions


module.exports = {

    getDeletionJob,

    prepareAccountDeletion,

    processAccountDeletion

};
