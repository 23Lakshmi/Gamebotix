import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import http from "http";
import multer from "multer";

// API routes are forwarded to Django (port 8000) via our own proxy middleware.
// NOTE: Vite's proxy config only works when Vite runs as a standalone dev server.
// Here Vite is in middlewareMode (embedded inside Express), so the vite.config
// proxy has no effect — we handle it ourselves below.

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON & URL encoded payloads
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // CORS headers
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // Configure static uploads folder & multer uploader
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Serve the uploaded images/videos statically
  app.use("/uploads", express.static(uploadsDir));

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, file.fieldname + "-" + uniqueSuffix + ext);
    },
  });

  const upload = multer({
    storage,
    limits: {
      fileSize: 100 * 1024 * 1024, // Allow up to 100MB videos
    },
  });

  // File Upload Endpoint — handled locally by Express+Multer
  app.post("/api/upload", upload.single("file"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file was uploaded." });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });

  // ─── Django Proxy ──────────────────────────────────────────────────────────
  // Forward ALL /api/* requests (except /api/upload above) to Django on port 8000.
  // We must do this ourselves because Vite's proxy only works in standalone mode,
  // not in middlewareMode.
  app.use("/api", (req, res) => {
    const targetPath = "/api" + req.url;

    // Collect the raw request body (already parsed by express.json above — we need
    // to re-serialize it so Django receives the correct Content-Type payload).
    let bodyData = "";
    const contentType = req.headers["content-type"] || "";

    if (contentType.includes("application/json") && req.body && Object.keys(req.body).length > 0) {
      bodyData = JSON.stringify(req.body);
    }

    const headers: Record<string, string | string[]> = {};
    for (const [key, value] of Object.entries(req.headers)) {
      if (key.toLowerCase() !== "content-length" && value !== undefined) {
        headers[key] = value as string | string[];
      }
    }
    headers["host"] = "localhost:8000";
    if (bodyData) {
      headers["content-length"] = Buffer.byteLength(bodyData).toString();
      headers["content-type"] = "application/json";
    }

    const options: http.RequestOptions = {
      hostname: "localhost",
      port: 8000,
      path: targetPath,
      method: req.method,
      headers,
    };

    const proxyReq = http.request(options, (djangoRes) => {
      const statusCode = djangoRes.statusCode || 500;
      const responseHeaders: Record<string, string | string[]> = {};
      for (const [key, value] of Object.entries(djangoRes.headers)) {
        if (value !== undefined) responseHeaders[key] = value as string | string[];
      }
      res.writeHead(statusCode, responseHeaders);
      djangoRes.pipe(res, { end: true });
    });

    proxyReq.on("error", (err) => {
      console.error("[Proxy] Django connection error:", err.message);
      if (!res.headersSent) {
        res.status(502).json({
          error: "Django backend is not reachable. Make sure it is running on port 8000.",
        });
      }
    });

    if (bodyData) {
      proxyReq.write(bodyData);
      proxyReq.end();
    } else if (req.method !== "GET" && req.method !== "HEAD") {
      req.pipe(proxyReq, { end: true });
    } else {
      proxyReq.end();
    }
  });
  // ──────────────────────────────────────────────────────────────────────────

  // Vite middleware for rendering the React frontend
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[GameBotix] Server is booting on port ${PORT}`);
    console.log(`[GameBotix] Local Address: http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical server boot failure:", error);
});
