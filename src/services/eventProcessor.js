const { createHmac } = require("crypto");

// process.env.STRIPE_KEY

const signingSecret = process.env.WEBHOOK_SIGNING_SECRET;

function verifyWebhookSignature(payload, signatureHeader) {
  if (!signingSecret) {
    throw new Error("WEBHOOK_SIGNING_SECRET is required");
  }
  const parts = {};
  signatureHeader.split(",").forEach((part) => {
    const [k, v] = part.split("=");
    parts[k] = v;
  });
  const timestamp = parts["t"];
  const signature = parts["v1"];
  if (!timestamp || !signature) return false;
  const tolerance = 300;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parseInt(timestamp, 10)) > tolerance) return false;
  const expected = createHmac("sha256", signingSecret)
    .update(`${timestamp}.${payload.toString("utf8")}`)
    .digest("hex");
  return expected === signature;
}

const eventLog = [];

async function processEvent(event) {
  const result = {
    eventId: event.id,
    type: event.type,
    outcome: "ignored",
    processedAt: new Date(),
  };

  const handled = new Set([
    "payment_intent.succeeded",
    "payment_intent.payment_failed",
    "customer.subscription.created",
    "customer.subscription.deleted",
    "invoice.paid",
    "charge.refunded",
  ]);

  if (handled.has(event.type)) {
    result.outcome = "processed";
  }

  eventLog.push(result);
  return result;
}

function getEventLog() {
  return [...eventLog];
}

module.exports = { verifyWebhookSignature, processEvent, getEventLog };
