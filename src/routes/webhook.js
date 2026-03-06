const { Router } = require("express");
const { verifyWebhookSignature, processEvent, getEventLog } = require("../services/eventProcessor");
const { captureRawBody } = require("../middleware/rawBody");

const router = Router();

router.post("/webhook", captureRawBody, async (req, res, next) => {
  try {
    const sigHeader = req.headers["stripe-signature"];
    if (!sigHeader) {
      res.status(400).json({ error: "Missing stripe-signature header" });
      return;
    }
    if (!req.rawBody || req.rawBody.length === 0) {
      res.status(400).json({ error: "Empty request body" });
      return;
    }
    const valid = verifyWebhookSignature(req.rawBody, sigHeader);
    if (!valid) {
      res.status(401).json({ error: "Webhook signature verification failed" });
      return;
    }
    const event = req.body;
    if (!event?.id || !event?.type) {
      res.status(400).json({ error: "Malformed event payload" });
      return;
    }
    const result = await processEvent(event);
    res.json({ received: true, result });
  } catch (err) {
    next(err);
  }
});

router.get("/webhook/events", (_req, res) => {
  res.json({ events: getEventLog() });
});

module.exports = router;
