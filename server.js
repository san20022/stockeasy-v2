
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger/swagger.json");
const connectDB = require("./database/connection");

const productRoutes = require("./routes/products");
const supplierRoutes = require("./routes/suppliers");
const categoryRoutes = require("./routes/categories");
const transactionRoutes = require("./routes/inventoryTransactions");
const authRoutes = require("./routes/auth");

const passport = require("./config/passport");
const requireAuth = require("./middleware/requireAuth");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);
app.use(express.json());

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
        },
    })
);

app.use(passport.initialize());
app.use(passport.session());

// Google OAuth routes
app.use("/auth", authRoutes);

// Protected API routes
app.use("/api/products", requireAuth, productRoutes);
app.use("/api/suppliers", requireAuth, supplierRoutes);
app.use("/api/categories", requireAuth, categoryRoutes);
app.use("/api/inventory-transactions", requireAuth, transactionRoutes);

// Public Swagger documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Public home route
app.get("/", (req, res) => {
    res.status(200).send("Welcome to StockEasy Inventory API");
});

if (require.main === module) {
    const startServer = async () => {
        try {
            await connectDB();
            app.listen(PORT, () => {
                console.log(`Server running on port ${PORT}`);
            });
        } catch (error) {
            console.error("Unable to start server:", error.message);
            process.exit(1);
        }
    };

    startServer();
}

module.exports = app;
