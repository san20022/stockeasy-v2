
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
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

// Use MongoDB to store sessions outside the test environment.
// Jest sets NODE_ENV to "test", so tests use the default MemoryStore.
const sessionStore =
    process.env.NODE_ENV === "test"
        ? undefined
        : MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions",
            ttl: 14 * 24 * 60 * 60,
        });

app.use(
    session({
        name: "stockeasy.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        ...(sessionStore && { store: sessionStore }),
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 14 * 24 * 60 * 60 * 1000,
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
