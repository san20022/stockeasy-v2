
const express = require("express");
const passport = require("passport");

const router = express.Router();

// Start Google authentication
router.get(
    "/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
    })
);

// Google authentication callback
router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect: "/auth/failed",
    }),
    (req, res) => {
        res.redirect("/auth/success");
    }
);

// Successful login
router.get("/success", (req, res) => {
    res.status(200).json({
        message: "Google login successful",
        user: req.user,
    });
});

// Failed login
router.get("/failed", (req, res) => {
    res.status(401).json({
        message: "Google authentication failed",
    });
});

// Logout
router.get("/logout", (req, res, next) => {
    req.logout((error) => {
        if (error) {
            return next(error);
        }

        req.session.destroy(() => {
            res.status(200).json({
                message: "Logged out successfully",
            });
        });
    });
});

module.exports = router;
