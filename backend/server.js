require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const productRoutes = require("./routes/products")
const authRoutes = require("./routes/auth")
const orderRoutes = require("./routes/orders")
const customRequestRoutes = require("./routes/customRequest");

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(
  cors({
    origin: [ "http://localhost:3000", "http://localhost:5173", "https://nool-kadhai.vercel.app", ],
  })
);

app.use(express.json());
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/custom-requests", customRequestRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "Nool Kadhai API",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Nool Kadhai API running on http://localhost:${PORT}`);
});