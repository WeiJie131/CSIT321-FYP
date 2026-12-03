const express = require("express");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");

const router = express.Router();

const MAX_FEEDBACK_LENGTH = 2000;


// Submit feedback (logged-in users)
router.post("/", requireActiveUser, async (req, res) => {
    try {
        const { comments } = req.body || {};

        if (typeof comments !== "string" || !comments.trim()) {
            return res.status(400).json({
                message: "Please enter your feedback."
            });
        }

        const cleanComments = comments.trim();

        if (cleanComments.length > MAX_FEEDBACK_LENGTH) {
            return res.status(400).json({
                message: `Feedback must be ${MAX_FEEDBACK_LENGTH} characters or fewer.`
            });
        }

        const { data, error } = await supabase
            .from("feedback")
            .insert({
                user_id: req.user.id,
                comments: cleanComments
            })
            .select("id, created_at")
            .single();

        if (error) throw error;

        return res.status(201).json({
            message: "Thank you! Your feedback has been submitted successfully.",
            feedback: data
        });

    } catch (error) {
        console.error("Feedback submission error:", error.message);

        return res.status(500).json({
            message: "Unable to submit your feedback. Please try again."
        });
    }
});

module.exports = router;
