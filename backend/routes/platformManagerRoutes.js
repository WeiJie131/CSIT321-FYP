const express = require("express");

const supabase = require("../config/supabase");
const requirePlatformManager = require("../middleware/requirePlatformManager");

const router = express.Router();

router.use(requirePlatformManager);

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseRecordId(rawId) {
    const value = String(rawId ?? "").trim();
    if (!value) return null;
    if (/^\d+$/.test(value)) {
        const num = Number(value);
        if (Number.isSafeInteger(num) && num > 0) return num;
        return /^0+$/.test(value) ? null : value;
    }
    if (UUID_REGEX.test(value)) {
        return value;
    }
    return null;
}

function parseProposedStorycard(raw) {
    if (!raw) return null;
    if (typeof raw === "object") return raw;
    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" ? parsed : null;
        } catch {
            return null;
        }
    }
    return null;
}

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
        const storycardId = parseRecordId(req.params.id);
        const nextStatus = req.body?.publication_status;

        if (!storycardId) {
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
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        if (!["pending", "approved", "rejected", "all"].includes(status)) {
            return res.status(400).json({ message: "Invalid contribution status." });
        }

        if (!["all", "add", "edit"].includes(actionType)) {
            return res.status(400).json({ message: "Invalid contribution action filter." });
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
            (storycardsRes.data || []).map((s) => [String(s.id), s])
        );
        const profileMap = new Map(
            (profilesRes.data || []).map((p) => [String(p.id), p])
        );

        const allContributions = (contribRes.data || []).map((item) => {
            const draft = parseProposedStorycard(item.proposed_storycard);
            const card =
                item.storycard_id != null
                    ? storycardMap.get(String(item.storycard_id))
                    : null;
            const author =
                item.submitted_by != null
                    ? profileMap.get(String(item.submitted_by))
                    : null;
            const resolvedActionType =
                item.action_type === "add" ||
                (draft && !item.storycard_id) ||
                item.section_name === "new_storycard"
                    ? "add"
                    : "edit";

            return {
                ...item,
                proposed_storycard: draft,
                action_type: resolvedActionType,
                storycard_name:
                    card?.name ||
                    draft?.name ||
                    "Storycard",
                class_code:
                    card?.class_code ||
                    draft?.class_code ||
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

        const totalContributions = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalContributions / limit));
        const startIndex = (page - 1) * limit;
        const paginatedContributions = filtered.slice(
            startIndex,
            startIndex + limit
        );

        return res.json({
            contributions: paginatedContributions,
            counts,
            pagination: {
                page,
                limit,
                totalContributions,
                totalPages
            }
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
        const contributionId = parseRecordId(req.params.id);
        if (!contributionId) {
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

        const draft = parseProposedStorycard(contribution.proposed_storycard);
        const isAddition =
            contribution.action_type === "add" ||
            contribution.section_name === "new_storycard" ||
            (!contribution.storycard_id && Boolean(draft));

        let linkedStorycardId = contribution.storycard_id;

        if (isAddition) {
            if (draft?.name) {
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
            } else if (contribution.storycard_id) {
                const { error: publishError } = await supabase
                    .from("storycards")
                    .update({ publication_status: "published" })
                    .eq("id", contribution.storycard_id);

                if (publishError) throw publishError;
            } else {
                return res.status(400).json({
                    message: "Proposed storycard details are missing."
                });
            }
        } else {
            if (!contribution.storycard_id) {
                return res.status(400).json({
                    message: "Target storycard ID is missing for this edit."
                });
            }

            const allowedSections = [
                "name",
                "scientific_name",
                "overview",
                "history",
                "fun_facts",
                "location_in_garden",
                "flowers",
                "fruit",
                "foliage",
                "geographic_origin",
                "design_features",
                "significance",
                "plaque_information"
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
        const contributionId = parseRecordId(req.params.id);
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

        if (!contributionId) {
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
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        if (!["all", "new", "reviewed"].includes(status)) {
            return res.status(400).json({ message: "Invalid feedback filter." });
        }
        if (!["all", "user", "plant_enthusiast"].includes(role)) {
            return res.status(400).json({ message: "Invalid sender role filter." });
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
            (profilesRes.data || []).map((p) => [String(p.id), p])
        );

        const allFeedback = (feedbackRes.data || []).map((item) => {
            const sender = item.user_id
                ? profileMap.get(String(item.user_id))
                : null;
            const senderRole =
                sender?.role === "plant_enthusiast"
                    ? "plant_enthusiast"
                    : "user";

            return {
                ...item,
                submitter_name: sender?.full_name || "Visitor",
                submitter_email: item.user_id
                    ? emailMap.get(item.user_id) || ""
                    : "",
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

        const totalFeedback = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalFeedback / limit));
        const startIndex = (page - 1) * limit;
        const paginatedFeedback = filtered.slice(startIndex, startIndex + limit);

        return res.json({
            feedback: paginatedFeedback,
            counts,
            pagination: {
                page,
                limit,
                totalFeedback,
                totalPages
            }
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
        const feedbackId = parseRecordId(req.params.id);
        if (!feedbackId) {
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
// Only storycard approvals, storycard rejections, and reviewed feedback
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
            "contribution_approved",
            "contribution_rejected",
            "feedback_reviewed"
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
            contribRes,
            storycardsRes,
            feedbackRes
        ] = await Promise.all([
            supabase.from("profiles").select("id, full_name, role, resident_status"),
            getAuthEmailMap(),
            supabase.from("contributions").select("*"),
            supabase.from("storycards").select("id, name"),
            supabase.from("feedback").select("*")
        ]);

        if (profilesRes.error) throw profilesRes.error;
        if (contribRes.error) throw contribRes.error;
        if (storycardsRes.error) throw storycardsRes.error;
        if (feedbackRes.error) throw feedbackRes.error;

        const profileMap = new Map(
            (profilesRes.data || []).map((p) => [String(p.id), p])
        );
        const storycardMap = new Map(
            (storycardsRes.data || []).map((s) => [String(s.id), s])
        );

        const combinedLogs = [];

        // 1. Storycard approvals & rejections
        for (const c of contribRes.data || []) {
            if (!["approved", "rejected"].includes(c.status)) {
                continue;
            }

            const draft = parseProposedStorycard(c.proposed_storycard);
            const author =
                c.submitted_by != null
                    ? profileMap.get(String(c.submitted_by))
                    : null;
            const cardName =
                (c.storycard_id != null
                    ? storycardMap.get(String(c.storycard_id))?.name
                    : null) ||
                draft?.name ||
                "Storycard";
            const isAdd =
                c.action_type === "add" ||
                c.section_name === "new_storycard" ||
                (!c.storycard_id && Boolean(draft));
            const sectionLabel = (c.section_name || "")
                .replaceAll("_", " ")
                .trim();

            if (c.status === "approved") {
                combinedLogs.push({
                    log_id: `contrib-approve-${c.id}`,
                    activity_type: "contribution_approved",
                    actor_id: c.submitted_by,
                    actor_name: author?.full_name || "Plant Enthusiast",
                    actor_email: c.submitted_by
                        ? emailMap.get(c.submitted_by) || ""
                        : "",
                    actor_role: "plant_enthusiast",
                    summary: isAdd
                        ? `Approved new storycard "${cardName}"`
                        : `Approved edit to "${cardName}"${sectionLabel ? ` (${sectionLabel})` : ""}`,
                    details: draft?.overview || c.proposed_text || null,
                    created_at: c.reviewed_at || c.created_at
                });
            }

            if (c.status === "rejected") {
                combinedLogs.push({
                    log_id: `contrib-reject-${c.id}`,
                    activity_type: "contribution_rejected",
                    actor_id: c.submitted_by,
                    actor_name: author?.full_name || "Plant Enthusiast",
                    actor_email: c.submitted_by
                        ? emailMap.get(c.submitted_by) || ""
                        : "",
                    actor_role: "plant_enthusiast",
                    summary: isAdd
                        ? `Rejected new storycard "${cardName}"`
                        : `Rejected edit to "${cardName}"${sectionLabel ? ` (${sectionLabel})` : ""}`,
                    details: c.rejection_reason || null,
                    created_at: c.reviewed_at || c.created_at
                });
            }
        }

        // 2. Reviewed feedback only
        for (const fb of feedbackRes.data || []) {
            if (fb.status !== "reviewed") {
                continue;
            }

            const sender = fb.user_id
                ? profileMap.get(String(fb.user_id))
                : null;
            const actorRole =
                sender?.role === "plant_enthusiast" ? "plant_enthusiast" : "user";

            combinedLogs.push({
                log_id: `feedback-reviewed-${fb.id}`,
                activity_type: "feedback_reviewed",
                actor_id: fb.user_id,
                actor_name: sender?.full_name || "Visitor",
                actor_email: fb.user_id ? emailMap.get(fb.user_id) || "" : "",
                actor_role: actorRole,
                summary: `Reviewed feedback from ${sender?.full_name || "Visitor"}`,
                details: fb.comments,
                created_at: fb.reviewed_at || fb.updated_at || fb.created_at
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
