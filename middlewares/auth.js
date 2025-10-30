import dotenv from "dotenv";
dotenv.config();

const apiKeys = (process.env.API_KEYS || "")
  .split(",")
  .map(pair => pair.trim().split(":"))
  .reduce((acc, [user, key]) => {
    if (user && key) acc[key] = user;
    return acc;
  }, {});

const adminUsers = (process.env.ADMIN_USERS || "")
  .split(",")
  .map(u => u.trim());

export default function authMiddleware(req, res, next) {
  const key = req.headers["x-api-key"] || (req.headers.authorization?.split(" ")[1]);
  if (!key || !apiKeys[key]) {
    return res.status(401).json({ error: "Unauthorized: Invalid or missing API key" });
  }
  req.user = apiKeys[key];
  req.isAdmin = adminUsers.includes(req.user);
  next();
}
