import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import reviewsRouter from "./routes/reviews.js";
import errorHandler from "./middlewares/errorHandler.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.json({ ok: true, message: "Book Reviews API running" }));
app.use("/api/reviews", reviewsRouter);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
