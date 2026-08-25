// importing packages
const mongoose = require("mongoose");
const express = require("express");
const cors = require("cors");
const path = require("path");
// import Routes
const authRoutes = require("./routes/auth");
const messageRoutes = require("./routes/messages");
const friendsRoutes = require("./routes/friends");

// dotenv
const dotenv = require("dotenv");
dotenv.config();

// setup app
const app = express();

// using middlewares
app.use(express.json());
app.use(cors());

// database connection middleware / helper for serverless environment
let isConnected = false;
const connectDB = async () => {
  if (isConnected) return;
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL is not defined in environment variables");
    return;
  }
  try {
    const db = await mongoose.connect(process.env.DATABASE_URL);
    isConnected = db.connections[0].readyState === 1;
    console.log("Database Connected");
  } catch (err) {
    console.log("Error Occured While Connecting Database " + err.message);
  }
};

app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// adding  server check route
app.get("/", (req, res) =>
  res.json({ success: true, message: "Server is Running Fine" })
);

// Special Route: Which will server the uploads folder
app.use("/uploads", express.static("uploads"));

// adding external routes
app.use("/auth", authRoutes);
app.use("/messages", messageRoutes);
app.use("/friends", friendsRoutes);

// starting app (only listen if not running in serverless / imported)
if (require.main === module) {
  let PORT = process.env.PORT || 8000;
  app.listen(PORT, () => console.log(`Server is Running on PORT :  ${PORT}`));
}

module.exports = app;
