const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const whatsappService = require("./whatsappService");

// Basic Route
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "WhatsApp API Proxy Server is running",
    version: "1.0.0",
    uptime: process.uptime(),
  });
});

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

// Send WhatsApp Route
app.post("/api/whatsapp/send", async (req, res, next) => {
  const { to, text } = req.body;

  if (!to) {
    return res
      .status(400)
      .json({ status: "error", message: "Recipient number (to) is required" });
  }

  try {
    await whatsappService.sendMessage(to, text);

    res.json({
      status: "success",
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/whatsapp/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log("✅ Webhook Verified!");
    res.set("Content-Type", "text/plain");
    return res.status(200).send(challenge);
  } else {
    console.error("❌ Webhook Verification Failed!");
    return res.sendStatus(403);
  }
});

// Handling Webhook Events (Status updates, incoming messages, etc)
app.post("/api/whatsapp/webhook", (req, res) => {
  const body = req.body;

  console.log("Incoming Webhook Event:");
  console.log(JSON.stringify(body, null, 2));

  // WhatsApp sends multiple updates in one call
  if (body.object === "whatsapp_business_account") {
    if (
      body.entry &&
      body.entry[0].changes &&
      body.entry[0].changes[0].value.messages
    ) {
      // Logic for incoming messages
      const message = body.entry[0].changes[0].value.messages[0];
      const from = message.from;
      const text = message.text ? message.text.body : "non-text message";
      console.log(`📩 Message from ${from}: ${text}`);
    }

    if (
      body.entry &&
      body.entry[0].changes &&
      body.entry[0].changes[0].value.statuses
    ) {
      // Logic for status updates (sent, delivered, read, failed)
      const status = body.entry[0].changes[0].value.statuses[0];
      const recipient = status.recipient_id;
      const statusType = status.status; // "sent", "delivered", "read", "failed"

      console.log(`📡 Status update for ${recipient}: ${statusType}`);

      if (statusType === "failed") {
        console.error("❌ Message Delivery Failed!");
        console.error(
          "Detailed Errors:",
          JSON.stringify(status.errors, null, 2),
        );
      }
    }

    res.sendStatus(200);
  } else {
    // Not a WhatsApp Business Account event
    res.sendStatus(404);
  }
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: "error",
    message: "Something went wrong!",
    error: process.env.NODE_ENV === "development" ? err.message : {},
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`
🚀 Server is screaming at http://localhost:${PORT}
📂 Environment: ${process.env.NODE_ENV || "development"}
  `);
});
