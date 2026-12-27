type QuoteEmailInput = {
  to: string;
  bookingReference: string;
  companyName: string;
  pickupCity: string;
  destinationCity: string;
  quote: number;
  expiresAt: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] || char);
}

export async function sendCustomerQuoteEmail(input: QuoteEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "RESEND_API_KEY is not configured." };

  const trackUrl = `https://www.hkloadx.com/request-quote/track?ref=${encodeURIComponent(input.bookingReference)}`;
  const expiry = new Date(input.expiresAt).toLocaleString("en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
  });
  const safe = {
    company: escapeHtml(input.companyName),
    reference: escapeHtml(input.bookingReference),
    route: escapeHtml(input.pickupCity + " → " + input.destinationCity),
    expiry: escapeHtml(expiry),
    amount: "₹" + Number(input.quote).toLocaleString("en-IN"),
  };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "HK LOADX <no-reply@auth.hkloadx.com>",
        to: [input.to],
        subject: `Your HK LOADX transport quote – ${input.bookingReference}`,
        html: `<div style="font-family:Arial,sans-serif;color:#14243a;max-width:600px;margin:auto">
          <h2 style="color:#b8860b">HK LOADX</h2>
          <p>Hello ${safe.company},</p>
          <p>Your transport quote is ready.</p>
          <p><strong>Booking reference:</strong> ${safe.reference}<br/>
          <strong>Route:</strong> ${safe.route}<br/>
          <strong>Customer quote:</strong> ${safe.amount}<br/>
          <strong>Valid until:</strong> ${safe.expiry}</p>
          <p><a href="${trackUrl}" style="display:inline-block;background:#f5bd20;color:#071426;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:bold">View & Respond to Quote</a></p>
          <p>For security, verify the email address used when submitting your booking to view and respond.</p>
          <p>Regards,<br/>HK LOADX Team</p>
        </div>`,
        text: `Your HK LOADX quote is ready. Booking: ${input.bookingReference}. Route: ${input.pickupCity} to ${input.destinationCity}. Quote: ₹${Number(input.quote).toLocaleString("en-IN")}. Valid until: ${expiry}. View and respond: ${trackUrl}`,
      }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { sent: false, reason: typeof result?.message === "string" ? result.message : `Resend returned HTTP ${response.status}.` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "Could not connect to the email service." };
  }
}
