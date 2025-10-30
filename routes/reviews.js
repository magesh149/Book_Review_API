import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import authMiddleware from "../middlewares/auth.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const reviewsFile = path.join(__dirname, "../data/reviews.json");

function readReviews() {
  try {
    const data = fs.readFileSync(reviewsFile, "utf-8");
    return JSON.parse(data || "[]");
  } catch {
    return [];
  }
}

function saveReviews(reviews) {
  fs.writeFileSync(reviewsFile, JSON.stringify(reviews, null, 2));
}

// POST /api/reviews
router.post("/", authMiddleware, (req, res) => {
  const { bookTitle, author, reviewText, rating, tags = [], status } = req.body;
  if (!bookTitle || !author || !reviewText || !rating)
    return res.status(400).json({ error: "Missing required fields." });
  if (rating < 1 || rating > 5)
    return res.status(400).json({ error: "Rating must be 1–5." });

  const reviews = readReviews();
  const duplicate = reviews.find(r => r.bookTitle === bookTitle && r.user === req.user);
  if (duplicate) return res.status(409).json({ error: "Duplicate review for same book by same user." });

  const newReview = {
    id: uuidv4(),
    bookTitle,
    author,
    reviewText,
    rating,
    tags,
    user: req.user,
    status: status || "pending",
    createdAt: new Date().toISOString()
  };

  reviews.push(newReview);
  saveReviews(reviews);
  res.status(201).json(newReview);
});

// GET /api/reviews
router.get("/", (req, res) => {
  const { author, rating, status, sort, order } = req.query;
  let reviews = readReviews();

  if (author) reviews = reviews.filter(r => r.author.toLowerCase().includes(author.toLowerCase()));
  if (rating) reviews = reviews.filter(r => r.rating == rating);
  if (status) reviews = reviews.filter(r => r.status === status);

  if (sort) {
    reviews.sort((a, b) => {
      const asc = order === "desc" ? -1 : 1;
      if (sort === "rating") return (a.rating - b.rating) * asc;
      if (sort === "date") return (new Date(a.createdAt) - new Date(b.createdAt)) * asc;
      return 0;
    });
  }

  res.json(reviews);
});

// PUT /api/reviews/:id
router.put("/:id", authMiddleware, (req, res) => {
  const { id } = req.params;
  const { reviewText, rating, tags } = req.body;
  let reviews = readReviews();
  const review = reviews.find(r => r.id === id);
  if (!review) return res.status(404).json({ error: "Review not found" });
  if (review.user !== req.user)
    return res.status(403).json({ error: "Forbidden: You cannot edit this review" });
  if (rating && (rating < 1 || rating > 5))
    return res.status(400).json({ error: "Rating must be 1–5" });

  if (reviewText) review.reviewText = reviewText;
  if (rating) review.rating = rating;
  if (tags) review.tags = tags;
  review.updatedAt = new Date().toISOString();

  saveReviews(reviews);
  res.json(review);
});

// DELETE /api/reviews/:id
router.delete("/:id", authMiddleware, (req, res) => {
  const { id } = req.params;
  let reviews = readReviews();
  const review = reviews.find(r => r.id === id);
  if (!review) return res.status(404).json({ error: "Review not found" });

  if (review.user !== req.user && !req.isAdmin)
    return res.status(403).json({ error: "Not authorized to delete this review." });

  reviews = reviews.filter(r => r.id !== id);
  saveReviews(reviews);
  res.json({ ok: true, message: "Review deleted." });
});

export default router;
