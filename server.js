const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 8080;

// Parse JSON bodies
app.use(express.json());

// Static files (serve the frontend)
app.use(express.static(path.join(__dirname)));

// Map pretty routes to their html files
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "login.html"));
});
app.get("/register", (req, res) => {
  res.sendFile(path.join(__dirname, "register.html"));
});
app.get("/learn", (req, res) => {
  res.sendFile(path.join(__dirname, "learn.html"));
});

// Logging endpoint
app.post("/logdata", (req, res) => {
  // Keep logs concise and readable
  console.log("Data received from browser:", JSON.stringify(req.body, null, 2));
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
