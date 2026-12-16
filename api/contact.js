// Vercel Node function. Keep credentials and the destination on the server.
const recent = new Map();
export default async function contact(req, res) {
  const end = (status) => res.status(status).json({ ok: status === 200 });
  if (req.method !== "POST") return end(405);
  if (!req.headers["content-type"]?.startsWith("application/json"))
    return end(415);
  const { name, email, message, website } = req.body || {};
  const valid = (s, max) =>
    typeof s === "string" && s.trim() && s.length <= max;
  if (
    website ||
    !valid(name, 80) ||
    !valid(email, 254) ||
    !valid(message, 2500) ||
    /[\r\n]/.test(name + email) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
    return end(400);
  const { RESEND_API_KEY, CONTACT_FROM } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM) return end(503);
  const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, expires] of recent) if (expires < now) recent.delete(key);
  if (recent.has(ip)) return end(429);
  recent.set(ip, now + 30000);
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(9000),
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: ["manishkumar925657@gmail.com"],
        reply_to: email,
        subject: "Portfolio enquiry from " + name,
        text: message + "\n\n" + name + "\n" + email,
      }),
    });
    return end(response.ok ? 200 : 502);
  } catch {
    return end(502);
  }
}
