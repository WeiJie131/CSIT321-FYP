const express = require("express");

const supabase = require("../config/supabase");
const requirePlatformManager = require("../middleware/requirePlatformManager");

const router = express.Router();

router.use(requirePlatformManager);

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

async function getAuthEmailMap() {
    const emailMap = new Map();
    let page = 1;
    const perPage = 100;

    while (true) {
        const { data, error } = await supabase.auth.admin.listUsers({
            page,
            perPage
        });
        if (error) break;
        const users = data?.users || [];
        for (const u of users) {
            emailMap.set(u.id, u.email || "");
        }
        if (users.length < perPage) break;
        page++;
    }
    return emailMap;
}

// GET /api/platform-manager/verify
router.get("/verify", (req, res) => {
    return res.json({
        message: "Platform Manager access verified successfully.",
        platformManager: req.platformManager
    });
});

// GET /api/platform-manager/dashboard
router.get("/dashboard", async (req, res) => {
    try {
        const [
            pendingContributionsResult,
            totalStorycardsResult,
            publishedStorycardsResult,
            newFeedbackResult,
            totalFeedbackResult
        ] = await Promise.all([
            supabase
                .from("contributions")
                .select("*", { count: "exact", head: true })
                .eq("status", "pending"),
            supabase
                .from("storycards")
                .select("*", { count: "exact", head: true }),
            supabase
                .from("storycards")
                .select("*", { count: "exact", head: true })
                .eq("publication_status", "published"),
            supabase
                .from("feedback")
                .select("*", { count: "exact", head: true })
                .eq("status", "new"),
            supabase
                .from("feedback")
                .select("*", { count: "exact", head: true })
        ]);

        for (const result of [
            pendingContributionsResult,
            totalStorycardsResult,
            publishedStorycardsResult,
            newFeedbackResult,
            totalFeedbackResult
        ]) {
            if (result.error) throw result.error;
        }

        return res.json({
            pendingContributions: pendingContributionsResult.count ?? 0,
            totalStorycards: totalStorycardsResult.count ?? 0,
            publishedStorycards: publishedStorycardsResult.count ?? 0,
            newFeedback: newFeedbackResult.count ?? 0,
            totalFeedback: totalFeedbackResult.count ?? 0
        });
    } catch (error) {
        console.error("Platform Manager dashboard failed:", error.message);
        return res.status(500).json({
            message: "Unable to retrieve dashboard information."
        });
    }
});

// GET /api/platform-manager/storycards
router.get("/storycards", async (req, res) => {
    try {
        const search = String(req.query.search || "").trim().toLowerCase();
        const category = String(req.query.category || "all");
        const status = String(req.query.status || "all");
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        const allowedCategories = ["all", "plant", "architecture"];
        const allowedStatuses = ["all", "published", "draft"];

        if (!allowedCategories.includes(category) || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid storycard filter."
            });
        }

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

        if (search.length > 200) {
            return res.status(400).json({
                message: "Search input is too long."
            });
        }

        const { data, error } = await supabase
            .from("storycards")
            .select(`
                id,
                class_code,
                record_type,
                architecture_type,
                name,
                scientific_name,
                location_in_garden,
                publication_status,
                image_path
            `)
            .order("id", { ascending: true });

        if (error) throw error;

        let storycards = data || [];

        if (search) {
            storycards = storycards.filter(
                (card) =>
                    (card.name || "").toLowerCase().includes(search) ||
                    (card.scientific_name || "").toLowerCase().includes(search) ||
                    (card.class_code || "").toLowerCase().includes(search)
            );
        }

        if (category !== "all") {
            storycards = storycards.filter(
                (card) => (card.record_type || "").toLowerCase() === category
            );
        }

        if (status !== "all") {
            storycards = storycards.filter(
                (card) => (card.publication_status || "").toLowerCase() === status
            );
        }

        const totalStorycards = storycards.length;
        const totalPages = Math.ceil(totalStorycards / limit);
        const startIndex = (page - 1) * limit;
        const paginatedStorycards = storycards.slice(startIndex, startIndex + limit);

        return res.json({
            storycards: paginatedStorycards,
            pagination: {
                page,
                limit,
                totalStorycards,
                totalPages
            }
        });
    } catch (error) {
        console.error("Storycard retrieval failed:", error.message);
        return res.status(500).json({
            message: "Unable to retrieve storycards."
        });
    }
});

// POST /api/platform-manager/storycards/:id/status
router.post("/storycards/:id/status", async (req, res) => {
    try {
        const storycardId = Number(req.params.id);
        const nextStatus = req.body?.publication_status;

        if (!Number.isSafeInteger(storycardId) || storycardId <= 0) {
            return res.status(400).json({ message: "Invalid storycard ID." });
        }

        if (!["published", "draft"].includes(nextStatus)) {
            return res.status(400).json({ message: "Invalid publication status." });
        }

        const { data, error } = await supabase
            .from("storycards")
            .update({ publication_status: nextStatus })
            .eq("id", storycardId)
            .select("id, name, publication_status")
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({ message: "Storycard not found." });
        }

        return res.json({
            message: `Storycard marked as ${nextStatus}.`,
            storycard: data
        });
    } catch (error) {
        console.error("Update storycard status failed:", error.message);
        return res.status(500).json({
            message: "Unable to update storycard status."
        });
    }
});

// GET /api/platform-manager/contributions
router.get("/contributions", async (req, res) => {
    try {
        const status = String(req.query.status || "pending");
        const search = String(req.query.search || "").trim().toLowerCase();
        const actionType = String(req.query.actionType || "all");

        if (!["pending", "approved", "rejected", "all"].includes(status)) {
            return res.status(400).json({ message: "Invalid contribution status." });
        }

        if (!["all", "add", "edit"].includes(actionType)) {
            return res.status(400).json({ message: "Invalid contribution action filter." });
        }

        const [contribRes, storycardsRes, profilesRes] = await Promise.all([
            supabase
                .from("contributions")
                .select("*")
                .order("created_at", { ascending: false }),
            supabase
                .from("storycards")
                .select("id, name, class_code"),
            supabase
                .from("profiles")
                .select("id, full_name")
        ]);

        if (contribRes.error) throw contribRes.error;
        if (storycardsRes.error) throw storycardsRes.error;
        if (profilesRes.error) throw profilesRes.error;

        const storycardMap = new Map(
            (storycardsRes.data || []).map((s) => [s.id, s])
        );
        const profileMap = new Map(
            (profilesRes.data || []).map((p) => [p.id, p])
        );

        const allContributions = (contribRes.data || []).map((item) => {
            const card = storycardMap.get(item.storycard_id);
            const author = profileMap.get(item.submitted_by);
            const resolvedActionType =
                item.action_type ||
                (item.proposed_storycard && !item.storycard_id ? "add" : "edit");

            return {
                ...item,
                action_type: resolvedActionType,
                storycard_name:
                    card?.name ||
                    item.proposed_storycard?.name ||
                    "Storycard",
                class_code:
                    card?.class_code ||
                    item.proposed_storycard?.class_code ||
                    "",
                submitter_name: author?.full_name || "Plant Enthusiast"
            };
        });

        const counts = {
            pending: allContributions.filter((c) => c.status === "pending").length,
            approved: allContributions.filter((c) => c.status === "approved").length,
            rejected: allContributions.filter((c) => c.status === "rejected").length
        };

        let filtered = status === "all"
            ? allContributions
            : allContributions.filter((c) => c.status === status);

        if (actionType !== "all") {
            filtered = filtered.filter((c) => c.action_type === actionType);
        }

        if (search) {
            filtered = filtered.filter(
                (c) =>
                    c.storycard_name.toLowerCase().includes(search) ||
                    c.submitter_name.toLowerCase().includes(search) ||
                    (c.section_name || "").toLowerCase().includes(search)
            );
        }

        return res.json({
            contributions: filtered,
            counts
        });
    } catch (error) {
        console.error("Retrieve contributions failed:", error.message);
        return res.status(500).json({
            message: "Unable to retrieve contributions."
        });
    }
});

// POST /api/platform-manager/contributions/:id/approve
router.post("/contributions/:id/approve", async (req, res) => {
    try {
        const contributionId = Number(req.params.id);
        if (!Number.isSafeInteger(contributionId) || contributionId <= 0) {
            return res.status(400).json({ message: "Invalid contribution ID." });
        }

        const { data: contribution, error: lookupError } = await supabase
            .from("contributions")
            .select("*")
            .eq("id", contributionId)
            .maybeSingle();

        if (lookupError) throw lookupError;
        if (!contribution) {
            return res.status(404).json({ message: "Contribution not found." });
        }
        if (contribution.status !== "pending") {
            return res.status(409).json({ message: "This contribution has already been reviewed." });
        }

        const isAddition =
            contribution.action_type === "add" ||
            (!contribution.storycard_id && contribution.proposed_storycard);

        let linkedStorycardId = contribution.storycard_id;

        if (isAddition) {
            const draft = contribution.proposed_storycard || {};
            if (!draft.name) {
                return res.status(400).json({
                    message: "Proposed storycard details are missing."
                });
            }

            const { data: insertedCard, error: insertError } = await supabase
                .from("storycards")
                .insert({
                    class_code: draft.class_code || null,
                    record_type: draft.record_type || "plant",
                    architecture_type: draft.architecture_type || null,
                    name: draft.name,
                    scientific_name: draft.scientific_name || null,
                    location_in_garden: draft.location_in_garden || null,
                    overview: draft.overview || contribution.proposed_text || null,
                    flowers: draft.flowers || null,
                    fruit: draft.fruit || null,
                    foliage: draft.foliage || null,
                    geographic_origin: draft.geographic_origin || null,
                    history: draft.history || null,
                    fun_facts: draft.fun_facts || null,
                    design_features: draft.design_features || null,
                    significance: draft.significance || null,
                    plaque_information: draft.plaque_information || null,
                    image_path: draft.image_path || "/swan-statue.jpg",
                    publication_status: "published"
                })
                .select("id")
                .single();

            if (insertError) throw insertError;
            linkedStorycardId = insertedCard?.id ?? null;
        } else {
            const allowedSections = [
                "overview",
                "history",
                "fun_facts",
                "location_in_garden",
                "flowers",
                "fruit",
                "foliage",
                "geographic_origin"
            ];
            if (!allowedSections.includes(contribution.section_name)) {
                return res.status(400).json({ message: "Invalid storycard section." });
            }

            const { error: storycardError } = await supabase
                .from("storycards")
                .update({ [contribution.section_name]: contribution.proposed_text })
                .eq("id", contribution.storycard_id);

            if (storycardError) throw storycardError;
        }

        const { data: updated, error: updateError } = await supabase
            .from("contributions")
            .update({
                storycard_id: linkedStorycardId,
                status: "approved",
                reviewed_at: new Date().toISOString()
            })
            .eq("id", contributionId)
            .select("*")
            .maybeSingle();

        if (updateError) throw updateError;

        return res.json({
            message: isAddition
                ? "New storycard approved and published."
                : "Storycard change approved and published.",
            contribution: updated
        });
    } catch (error) {
        console.error("Approve contribution failed:", error.message);
        return res.status(500).json({
            message: "Unable to approve contribution."
        });
    }
});

// POST /api/platform-manager/contributions/:id/reject
router.post("/contributions/:id/reject", async (req, res) => {
    try {
        const contributionId = Number(req.params.id);
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

        if (!Number.isSafeInteger(contributionId) || contributionId <= 0) {
            return res.status(400).json({ message: "Invalid contribution ID." });
        }
        if (!reason) {
            return res.status(400).json({ message: "Please provide a reason for rejecting this contribution." });
        }
        if (reason.length > 1000) {
            return res.status(400).json({ message: "Reason must not exceed 1000 characters." });
        }

        const { data: contribution, error: lookupError } = await supabase
            .from("contributions")
            .select("*")
            .eq("id", contributionId)
            .maybeSingle();

        if (lookupError) throw lookupError;
        if (!contribution) {
            return res.status(404).json({ message: "Contribution not found." });
        }
        if (contribution.status !== "pending") {
            return res.status(409).json({ message: "This contribution has already been reviewed." });
        }

        const { data: updated, error: updateError } = await supabase
            .from("contributions")
            .update({
                status: "rejected",
                reviewed_at: new Date().toISOString(),
                rejection_reason: reason
            })
            .eq("id", contributionId)
            .select("*")
            .maybeSingle();

        if (updateError) throw updateError;

        return res.json({
            message: "Contribution rejected.",
            contribution: updated
        });
    } catch (error) {
        console.error("Reject contribution failed:", error.message);
        return res.status(500).json({
            message: "Unable to reject contribution."
        });
    }
});

// GET /api/platform-manager/feedback
router.get("/feedback", async (req, res) => {
    try {
        const status = String(req.query.status || "all");
        const role = String(req.query.role || "all");

        if (!["all", "new", "reviewed"].includes(status)) {
            return res.status(400).json({ message: "Invalid feedback filter." });
        }
        if (!["all", "user", "plant_enthusiast"].includes(role)) {
            return res.status(400).json({ message: "Invalid sender role filter." });
        }

        const [feedbackRes, profilesRes, emailMap] = await Promise.all([
            supabase
                .from("feedback")
                .select("*")
                .order("created_at", { ascending: false }),
            supabase
                .from("profiles")
                .select("id, full_name, role, resident_status"),
            getAuthEmailMap()
        ]);

        if (feedbackRes.error) throw feedbackRes.error;
        if (profilesRes.error) throw profilesRes.error;

        const profileMap = new Map(
            (profilesRes.data || []).map((p) => [p.id, p])
        );

        const allFeedback = (feedbackRes.data || []).map((item) => {
            const sender = item.user_id ? profileMap.get(item.user_id) : null;
            const senderRole =
                sender?.role === "plant_enthusiast"
                    ? "plant_enthusiast"
                    : "user";

            return {
                ...item,
                submitter_name: sender?.full_name || "Visitor",
                submitter_email: item.user_id ? emailMap.get(item.user_id) || "" : "",
                submitter_role: senderRole,
                resident_status: sender?.resident_status || null
            };
        });

        const roleFiltered =
            role === "all"
                ? allFeedback
                : allFeedback.filter((f) => f.submitter_role === role);

        const counts = {
            all: roleFiltered.length,
            new: roleFiltered.filter((f) => f.status === "new").length,
            reviewed: roleFiltered.filter((f) => f.status === "reviewed").length,
            users: allFeedback.filter((f) => f.submitter_role === "user").length,
            enthusiasts: allFeedback.filter(
                (f) => f.submitter_role === "plant_enthusiast"
            ).length
        };

        const filtered =
            status === "all"
                ? roleFiltered
                : roleFiltered.filter((f) => f.status === status);

        return res.json({
            feedback: filtered,
            counts
        });
    } catch (error) {
        console.error("Retrieve feedback failed:", error.message);
        return res.status(500).json({
            message: "Unable to retrieve feedback."
        });
    }
});

// POST /api/platform-manager/feedback/:id/review
router.post("/feedback/:id/review", async (req, res) => {
    try {
        const feedbackId = Number(req.params.id);
        if (!Number.isSafeInteger(feedbackId) || feedbackId <= 0) {
            return res.status(400).json({ message: "Invalid feedback ID." });
        }

        const { data, error } = await supabase
            .from("feedback")
            .update({ status: "reviewed" })
            .eq("id", feedbackId)
            .select("*")
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            return res.status(404).json({ message: "Feedback record not found." });
        }

        return res.json({
            message: "Feedback marked as reviewed.",
            feedback: data
        });
    } catch (error) {
        console.error("Update feedback status failed:", error.message);
        return res.status(500).json({
            message: "Unable to update feedback status."
        });
    }
});

// GET /api/platform-manager/activity-logs
router.get("/activity-logs", async (req, res) => {
    try {
        const search = String(req.query.search || "").trim().toLowerCase();
        const roleFilter = String(req.query.role || "all");
        const activityFilter = String(req.query.activity || "all");
        const startDate = String(req.query.startDate || "");
        const endDate = String(req.query.endDate || "");
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        if (!["all", "user", "plant_enthusiast"].includes(roleFilter)) {
            return res.status(400).json({ message: "Invalid user role filter." });
        }

        const validActivities = [
            "all",
            "account_created",
            "application_approved",
            "contribution_submitted",
            "contribution_approved",
            "contribution_rejected",
            "feedback_submitted",
            "plant_recognised"
        ];
        if (!validActivities.includes(activityFilter)) {
            return res.status(400).json({ message: "Invalid activity type filter." });
        }

        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({ message: "Invalid pagination parameters." });
        }

        const [
            profilesRes,
            emailMap,
            adminLogsRes,
            contribRes,
            storycardsRes,
            feedbackRes,
            historyRes
        ] = await Promise.all([
            supabase.from("profiles").select("id, full_name, role, resident_status"),
            getAuthEmailMap(),
            supabase.from("admin_activity_logs").select("*"),
            supabase.from("contributions").select("*"),
            supabase.from("storycards").select("id, name"),
            supabase.from("feedback").select("*"),
            supabase.from("recognition_history").select("*")
        ]);

        if (profilesRes.error) throw profilesRes.error;
        if (adminLogsRes.error) throw adminLogsRes.error;
        if (contribRes.error) throw contribRes.error;
        if (storycardsRes.error) throw storycardsRes.error;
        if (feedbackRes.error) throw feedbackRes.error;
        if (historyRes.error) throw historyRes.error;

        const profileMap = new Map(
            (profilesRes.data || []).map((p) => [p.id, p])
        );
        const storycardMap = new Map(
            (storycardsRes.data || []).map((s) => [s.id, s])
        );

        const combinedLogs = [];

        // 1. Account activity logs for users & plant enthusiasts
        for (const log of adminLogsRes.data || []) {
            const affectedProfile = profileMap.get(log.affected_user_id);
            if (
                affectedProfile &&
                ["user_admin", "platform_manager"].includes(affectedProfile.role)
            ) {
                continue;
            }
            const actorRole =
                affectedProfile?.role === "plant_enthusiast"
                    ? "plant_enthusiast"
                    : "user";

            if (
                !["account_created", "application_approved"].includes(
                    log.activity_type
                )
            ) {
                continue;
            }

            combinedLogs.push({
                log_id: `account-${log.log_id}`,
                activity_type: log.activity_type,
                actor_id: log.affected_user_id,
                actor_name: log.affected_user_name || affectedProfile?.full_name || "User",
                actor_email: log.affected_user_email || emailMap.get(log.affected_user_id) || "",
                actor_role: actorRole,
                summary:
                    log.activity_type === "application_approved"
                        ? "Plant Enthusiast account approved"
                        : "Registered a GardenLens account",
                details: log.reason || null,
                created_at: log.created_at
            });
        }

        // 2. Storycard addition & change contributions by Plant Enthusiasts
        for (const c of contribRes.data || []) {
            const author = profileMap.get(c.submitted_by);
            const cardName =
                storycardMap.get(c.storycard_id)?.name ||
                c.proposed_storycard?.name ||
                "Storycard";
            const isAdd =
                c.action_type === "add" ||
                (!c.storycard_id && c.proposed_storycard);

            combinedLogs.push({
                log_id: `contrib-submit-${c.id}`,
                activity_type: "contribution_submitted",
                actor_id: c.submitted_by,
                actor_name: author?.full_name || "Plant Enthusiast",
                actor_email: emailMap.get(c.submitted_by) || "",
                actor_role: "plant_enthusiast",
                summary: isAdd
                    ? `Submitted new storycard "${cardName}"`
                    : `Suggested edit to "${cardName}" (${(c.section_name || "").replaceAll("_", " ")})`,
                details: c.proposed_text || null,
                created_at: c.created_at
            });

            if (c.status === "approved" && c.reviewed_at) {
                combinedLogs.push({
                    log_id: `contrib-approve-${c.id}`,
                    activity_type: "contribution_approved",
                    actor_id: c.submitted_by,
                    actor_name: author?.full_name || "Plant Enthusiast",
                    actor_email: emailMap.get(c.submitted_by) || "",
                    actor_role: "plant_enthusiast",
                    summary: isAdd
                        ? `New storycard "${cardName}" approved & published`
                        : `Edit to "${cardName}" approved & published`,
                    details: null,
                    created_at: c.reviewed_at
                });
            }

            if (c.status === "rejected" && c.reviewed_at) {
                combinedLogs.push({
                    log_id: `contrib-reject-${c.id}`,
                    activity_type: "contribution_rejected",
                    actor_id: c.submitted_by,
                    actor_name: author?.full_name || "Plant Enthusiast",
                    actor_email: emailMap.get(c.submitted_by) || "",
                    actor_role: "plant_enthusiast",
                    summary: isAdd
                        ? `New storycard "${cardName}" rejected`
                        : `Edit to "${cardName}" rejected`,
                    details: c.rejection_reason || null,
                    created_at: c.reviewed_at
                });
            }
        }

        // 3. Feedback submissions by users and plant enthusiasts
        for (const fb of feedbackRes.data || []) {
            const sender = fb.user_id ? profileMap.get(fb.user_id) : null;
            const actorRole =
                sender?.role === "plant_enthusiast" ? "plant_enthusiast" : "user";

            combinedLogs.push({
                log_id: `feedback-${fb.id}`,
                activity_type: "feedback_submitted",
                actor_id: fb.user_id,
                actor_name: sender?.full_name || "Visitor",
                actor_email: fb.user_id ? emailMap.get(fb.user_id) || "" : "",
                actor_role: actorRole,
                summary: "Submitted feedback to GardenLens",
                details: fb.comments,
                created_at: fb.created_at
            });
        }

        // 4. Plant / landmark recognitions by users and plant enthusiasts
        for (const rec of historyRes.data || []) {
            const member = profileMap.get(rec.user_id);
            const actorRole =
                member?.role === "plant_enthusiast" ? "plant_enthusiast" : "user";

            combinedLogs.push({
                log_id: `recognition-${rec.id}`,
                activity_type: "plant_recognised",
                actor_id: rec.user_id,
                actor_name: member?.full_name || "Member",
                actor_email: emailMap.get(rec.user_id) || "",
                actor_role: actorRole,
                summary: `Recognised ${rec.display_name || rec.class_name}`,
                details:
                    typeof rec.confidence === "number"
                        ? `Confidence score: ${(rec.confidence * 100).toFixed(1)}%`
                        : null,
                created_at: rec.recognised_at
            });
        }

        let filtered = combinedLogs;

        if (roleFilter !== "all") {
            filtered = filtered.filter((log) => log.actor_role === roleFilter);
        }

        if (activityFilter !== "all") {
            filtered = filtered.filter(
                (log) => log.activity_type === activityFilter
            );
        }

        if (search) {
            filtered = filtered.filter(
                (log) =>
                    (log.actor_name || "").toLowerCase().includes(search) ||
                    (log.actor_email || "").toLowerCase().includes(search) ||
                    (log.summary || "").toLowerCase().includes(search)
            );
        }

        if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
            const startIso = new Date(`${startDate}T00:00:00+08:00`).toISOString();
            filtered = filtered.filter((log) => log.created_at >= startIso);
        }

        if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            const endDay = new Date(`${endDate}T00:00:00+08:00`);
            endDay.setTime(endDay.getTime() + 24 * 60 * 60 * 1000);
            const endIso = endDay.toISOString();
            filtered = filtered.filter((log) => log.created_at < endIso);
        }

        filtered.sort(
            (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );

        const totalLogs = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalLogs / limit));
        const startIndex = (page - 1) * limit;
        const logs = filtered.slice(startIndex, startIndex + limit);

        return res.json({
            logs,
            pagination: {
                page,
                limit,
                totalLogs,
                totalPages
            }
        });
    } catch (error) {
        console.error("Platform Manager activity logs failed:", error.message);
        return res.status(500).json({
            message: "Unable to retrieve activity logs."
        });
    }
});

module.exports = router;
