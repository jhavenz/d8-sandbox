import { createServer } from "node:http";
import server from "./dist/server/server.js";
import { tryHandleInstall } from "./install-handler.js";

const port = parseInt(process.env.PORT || "3007");
const host = process.env.HOST || "0.0.0.0";

createServer(async (req, res) => {
  const protocol = req.headers["x-forwarded-proto"] || "http";
  const url = new URL(req.url, `${protocol}://${req.headers.host}`);

  // Install script routes — must be intercepted before TanStack Start because
  // server.handlers in createFileRoute is not compiled by this build pipeline.
  if (req.method === "GET" || req.method === "HEAD") {
    const installResponse = tryHandleInstall(url.pathname);
    if (installResponse) {
      res.writeHead(installResponse.status, Object.fromEntries(installResponse.headers.entries()));
      if (req.method === "GET") {
        const text = await installResponse.text();
        res.end(text);
      } else {
        res.end();
      }
      return;
    }
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  let body = null;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    body = Buffer.concat(chunks);
  }

  try {
    const response = await server.fetch(
      new Request(url, {
        method: req.method,
        headers,
        body,
        duplex: "half",
      })
    );

    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    }
    res.end();
  } catch (err) {
    console.error("Error handling request:", err);
    res.writeHead(500);
    res.end("Internal Server Error");
  }
}).listen(port, host, () => {
  console.log(`daemon8-app listening on http://${host}:${port}`);
});
