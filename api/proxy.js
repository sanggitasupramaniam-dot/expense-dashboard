// Vercel serverless function: /api/proxy
// Forwards ?action=status (or advise, rows) to your Apps Script and returns the JSON.
const SHEET_URL = "https://script.google.com/macros/s/AKfycbyGOkmZ1vhmgMVO6KfvzuLd5l6Om2CTDA04zxfSSMu-JehF7651WKSlNNnh7GqkOfY/exec"; // the https://script.google.com/macros/s/.../exec URL

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const params = new URLSearchParams(req.query || {});
    if (!params.get("action")) params.set("action", "status");
    const response = await fetch(`${SHEET_URL}?${params.toString()}`, { redirect: "follow" });
    const data = await response.json();
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
