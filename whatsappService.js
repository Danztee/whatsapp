/**
 * Service to handle WhatsApp Business API interactions using native fetch
 */
class WhatsAppService {
  constructor() {
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.apiVersion = process.env.WHATSAPP_API_VERSION || "v25.0";
    this.baseUrl = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}`;
  }

  async sendMessage(to, text) {
    const url = `${this.baseUrl}/messages`;

    console.log(`📤 Sending text-message of '${text}' to ${to}...`);

    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text,
    };

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("❌ WhatsApp API Error:", JSON.stringify(data, null, 2));
        throw new Error(data.error?.message || "Failed to send template");
      }

      return data;
    } catch (error) {
      console.error("❌ Template Request Failed:", error.message);
      throw error;
    }
  }
}

module.exports = new WhatsAppService();
