// Zero-dependency Node.js REST API + demo page. Run: node server/server.js
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const audit = require("../lib/audit");

const PORT = process.env.PORT || 3011;
const send = (res, code, body, type = "application/json") => {
  res.writeHead(code, { "Content-Type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};
const readBody = (req) => new Promise((resolve) => {
  let data = ""; req.on("data", (c) => (data += c));
  req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const q = Object.fromEntries(url.searchParams);
  try {
    if (url.pathname === "/" ) return send(res, 200, fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8"), "text/html");
    if (url.pathname === "/api/health") return send(res, 200, { status: "ok", sampleDataOnly: true });
    if (url.pathname === "/api/meta") return send(res, 200, {
      severities: audit.SEVERITIES, principles: audit.PRINCIPLES, levels: audit.LEVELS,
      statuses: audit.STATUSES, sorts: audit.SORTS, pages: audit.PAGES,
      transitions: audit.TRANSITIONS, summary: audit.summarize(),
    });
    if (url.pathname === "/api/summary") return send(res, 200, audit.summarize());
    if (url.pathname === "/api/issues" && req.method === "GET") {
      const out = audit.listIssues(q);
      return send(res, out.ok ? 200 : 422, out);
    }
    const m = /^\/api\/issues\/([A-Za-z0-9-]+)\/status$/.exec(url.pathname);
    if (m && req.method === "POST") {
      const body = await readBody(req);
      const out = audit.updateStatus(m[1], body.status, body.note);
      return send(res, out.ok ? 200 : out.status || 422, out);
    }
    if (url.pathname === "/api/contrast" && req.method === "POST") {
      const out = audit.checkContrast(await readBody(req));
      return send(res, out.ok ? 200 : 422, out);
    }
    return send(res, 404, { ok: false, errors: { path: "not found" } });
  } catch (e) { return send(res, 500, { ok: false, errors: { server: String(e.message || e) } }); }
});
if (require.main === module) server.listen(PORT, () => console.log(`Accessibility Audit Dashboard at http://localhost:${PORT}`));
module.exports = server;
