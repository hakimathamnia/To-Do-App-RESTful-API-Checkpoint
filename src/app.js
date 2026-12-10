const http = require("http");
const { handleRequest } = require("./router");
const { HttpError, sendJson } = require("./utils/http");

function createServer() {
  return http.createServer(async (req, res) => {
    const start = Date.now();
    res.on("finish", () => {
      if (process.env.NODE_ENV !== "test") {
        console.log(`${req.method} ${req.url} ${res.statusCode} - ${Date.now() - start}ms`);
      }
    });

    try {
      await handleRequest(req, res);
    } catch (err) {
      if (res.headersSent) return res.end();

      if (err instanceof HttpError) {
        const body = { error: err.message };
        if (err.details) body.details = err.details;
        return sendJson(res, err.statusCode, body);
      }

      console.error(err);
      sendJson(res, 500, { error: "Internal server error" });
    }
  });
}

module.exports = { createServer };
