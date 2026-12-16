require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const path = require("path");

const {
  APP_USER = "ITCC22.1A",
  APP_PASS = "cyberops",
  MJ_APIKEY_PUBLIC,
  MJ_APIKEY_PRIVATE,
  MAIL_FROM,
  PORT = 3000,
} = process.env;

const app = express();
app.set("trust proxy", 1); // Required on Render so rate-limiting reads real user IPs
app.use(express.json({ limit: "2kb" }));
app.use(express.static(path.join(__dirname, "main")));

const TTL = 5 * 60 * 1000;
const MAX_TRIES = 3;
const RESEND_WAIT = 30 * 1000;
const sessions = new Map();
const hits = new Map();

const sha = (v) => crypto.createHash("sha256").update(String(v)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

function limited(req) {
  const ip = req.ip,
    now = Date.now();
  let h = hits.get(ip);
  if (!h || now > h.reset) h = { n: 0, reset: now + 15 * 60 * 1000 };
  h.n++;
  hits.set(ip, h);
  return h.n > 20;
}

async function sendOtp(s) {
  const code = String(crypto.randomInt(100000, 1000000));
  s.hash = sha(code).toString("hex");
  s.expires = Date.now() + TTL;
  s.tries = 0;
  s.sentAt = Date.now();

  const auth = Buffer.from(`${MJ_APIKEY_PUBLIC}:${MJ_APIKEY_PRIVATE}`).toString(
    "base64",
  );
  const res = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: MAIL_FROM, Name: "Christmas Portal" },
          To: [{ Email: s.email }],
          Subject: "Your verification code",
          TextPart: `Your verification code is ${code}. It expires in 5 minutes.`,
          HTMLPart: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;border:1px solid #ddd;border-radius:12px">
            <h2>🎄 Verification code</h2>
            <p>Use this code to finish signing in:</p>
            <p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#c1121f">${code}</p>
            <p style="color:#666">Expires in 5 minutes. If this wasn't you, ignore this email.</p></div>`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Mailjet API error (${res.status}): ${errText}`);
  }
}

app.post("/api/login", async (req, res) => {
  if (limited(req))
    return res
      .status(429)
      .json({ error: "Too many attempts. Try again later." });
  const { username, password, email } = req.body || {};
  if (!same(username ?? "", APP_USER) | !same(password ?? "", APP_PASS))
    return res.status(401).json({ error: "Invalid username or password." });
  if (!/^\S+@\S+\.\S+$/.test(email || ""))
    return res.status(400).json({ error: "Enter a valid email address." });
  const id = crypto.randomUUID();
  const s = { email };
  try {
    await sendOtp(s);
  } catch (e) {
    console.error(e);
    return res
      .status(502)
      .json({ error: "Could not send the email. Check Mailjet settings." });
  }
  sessions.set(id, s);
  res.json({ sessionId: id, expiresIn: TTL / 1000 });
});

app.post("/api/resend", async (req, res) => {
  const s = sessions.get(req.body?.sessionId);
  if (!s)
    return res
      .status(400)
      .json({ error: "Session expired. Please sign in again." });
  if (Date.now() - s.sentAt < RESEND_WAIT)
    return res
      .status(429)
      .json({ error: "Please wait a few seconds before resending." });
  try {
    await sendOtp(s);
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Could not send the email." });
  }
  res.json({ expiresIn: TTL / 1000 });
});

app.post("/api/verify", (req, res) => {
  const { sessionId, code } = req.body || {};
  const s = sessions.get(sessionId);
  if (!s)
    return res
      .status(400)
      .json({ error: "Session expired. Please sign in again." });
  if (Date.now() > s.expires)
    return res.status(400).json({ error: "Code expired. Please resend." });
  if (s.tries >= MAX_TRIES)
    return res
      .status(429)
      .json({ error: "Too many attempts. Please resend a new code." });
  s.tries++;
  if (sha(code ?? "").toString("hex") !== s.hash)
    return res
      .status(401)
      .json({ error: `Incorrect code (${MAX_TRIES - s.tries} tries left).` });
  sessions.delete(sessionId);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
