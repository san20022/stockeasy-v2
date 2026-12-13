
const express = require("express");
const passport = require("passport");

const router = express.Router();

// Start Google OAuth authentication
router.get(
    "/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
    })
);

// Google OAuth callback
router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect: "/auth/failed",
    }),
    (req, res) => {
        res.redirect("/auth/success");
    }
);

// Successful authentication
router.get("/success", (req, res) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
        return res.status(401).json({
            message: "Authentication required",
        });
    }

    return res.status(200).json({
        message: "Google login successful",
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            picture: req.user.picture,
            role: req.user.role,
        },
    });
});

// Failed authentication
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

        req.session.destroy((sessionError) => {
            if (sessionError) {
                return next(sessionError);
            }

            res.clearCookie("stockeasy.sid", {
                path: "/",
            });

            return res.status(200).json({
                message: "Logged out successfully",
            });
        });
    });
});

module.exports = router;
