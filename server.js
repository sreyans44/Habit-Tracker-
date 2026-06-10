const http = require("http");
const fs = require("fs");
const path = require("path");
const {
  initializeStorage,
  getHabits,
  createHabit,
  deleteHabit,
  toggleHabitCompletion,
  storageDriver
} = require("./database");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(JSON.stringify(data));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk.toString();
      if (body.length > 1_000_000) {
        reject(new Error("Request body is too large"));
      }
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function serveStaticFile(req, res) {
  const safePath = req.url === "/" ? "/index.html" : decodeURIComponent(req.url);
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Page not found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    res.end(content);
  });
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  try {
    if (url.pathname === "/api/habits" && req.method === "GET") {
      sendJson(res, 200, await getHabits());
      return;
    }

    if (url.pathname === "/api/habits" && req.method === "POST") {
      const body = await readRequestBody(req);
      const name = String(body.name || "").trim();
      const category = String(body.category || "Personal").trim();
      const target = String(body.target || "").trim();
      const color = String(body.color || "#1a73e8").trim();

      if (!name) {
        sendJson(res, 400, { message: "Habit name is required." });
        return;
      }

      const habit = await createHabit({
        name,
        category: category || "Personal",
        target,
        color
      });

      sendJson(res, 201, habit);
      return;
    }

    const habitMatch = url.pathname.match(/^\/api\/habits\/([^/]+)$/);
    if (habitMatch && req.method === "DELETE") {
      const deleted = await deleteHabit(habitMatch[1]);

      if (!deleted) {
        sendJson(res, 404, { message: "Habit not found." });
        return;
      }

      sendJson(res, 200, { message: "Habit deleted." });
      return;
    }

    const completionMatch = url.pathname.match(/^\/api\/habits\/([^/]+)\/toggle$/);
    if (completionMatch && req.method === "PUT") {
      const body = await readRequestBody(req);
      const date = String(body.date || new Date().toISOString().slice(0, 10));
      const habit = await toggleHabitCompletion(completionMatch[1], date);

      if (!habit) {
        sendJson(res, 404, { message: "Habit not found." });
        return;
      }

      sendJson(res, 200, habit);
      return;
    }

    sendJson(res, 404, { message: "API route not found." });
  } catch (error) {
    sendJson(res, 500, {
      message: "Server error.",
      details: error.message
    });
  }
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/")) {
    handleApi(req, res);
    return;
  }

  serveStaticFile(req, res);
});

initializeStorage()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Habit Tracker is running at http://localhost:${PORT}`);
      console.log(`Storage driver: ${storageDriver}`);
    });
  })
  .catch(error => {
    console.error("Could not initialize storage.");
    console.error(error.message);
    process.exit(1);
  });

