'use strict';

module.exports = async (req, res) => {
  const startTime = new Date();
  console.log("Function started at:", startTime);

  try {
    console.log("Method:", req.method);
    console.log("Headers:", req.headers);

    const url = new URL(req.url, `http://${req.headers.host}`);
    const name = url.searchParams.get("name") || "Guest";
    const action = url.searchParams.get("action") || "default";

    if (req.method === "GET") {
      let message;
      if (action === "hello") {
        message = `Hello, ${name}!`;
      } else if (action === "bye") {
        message = `Goodbye, ${name}!`;
      } else {
        message = `Action '${action}' is not recognized.`;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.write(JSON.stringify({
        message,
        timestamp: new Date().toISOString()
      }));
      res.end();
    }

    else if (req.method === "POST") {
      let body = "";
      req.on("data", chunk => { body += chunk; });
      req.on("end", () => {
        try {
          const data = JSON.parse(body);
          console.log("Body:", data);

          if (!data.name) {
            throw new Error("Missing required field: name");
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.write(JSON.stringify({
            received: data,
            message: `POST request processed for ${data.name}`,
            timestamp: new Date().toISOString()
          }));
          res.end();
        } catch (err) {
          console.error("Error parsing body:", err.message);
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.write(JSON.stringify({ error: err.message }));
          res.end();
        }
      });
    }

    else {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.write(JSON.stringify({ error: "Method Not Allowed" }));
      res.end();
    }

    console.log("Function completed in", new Date() - startTime, "ms");
  } catch (error) {
    console.error("Unexpected error:", error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.write(JSON.stringify({ error: "Internal Server Error" }));
    res.end();
  }
};
