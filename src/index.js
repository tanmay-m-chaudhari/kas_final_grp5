require("dotenv").config();
const express = require("express");
const webhookRouter = require("./routes/webhook");

const app = express();
const PORT = process.env.PORT || 5000;

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/", webhookRouter);

app.use(express.json());

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {});
