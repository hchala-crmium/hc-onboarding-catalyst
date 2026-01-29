'use strict';

const catalyst = require("zcatalyst-sdk-node");
const fetch = require("node-fetch");

module.exports = async (req, res) => {
  try {
    const app = catalyst.initialize(req);

    const connector = app.connection({
      hc_for_catalyst: {
        client_id: process.env.CLIENT_ID,
        client_secret: process.env.CLIENT_SECRET,
        auth_url: "https://accounts.zoho.com/oauth/v2/auth",
        refresh_url: "https://accounts.zoho.com/oauth/v2/token",
        refresh_token: process.env.REFRESH_TOKEN,
      },
    }).getConnector("hc_for_catalyst");

    const url = new URL(req.url, `http://${req.headers.host}`);
    const action = url.searchParams.get("action");
    const token = await connector.getAccessToken();

    // === LIST LEADS ===
    if (action === "list") {
      const page = url.searchParams.get("page") || 1;
      const perPage = url.searchParams.get("per_page") || 5;

      const response = await fetch(`https://www.zohoapis.com/crm/v2/Leads?page=${page}&per_page=${perPage}&fields=Last_Name,Email,Company`, {
        headers: {
          Authorization: `Zoho-oauthtoken ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
      return;
    }

    // === GET SINGLE LEAD ===
    if (action === "get") {
      const id = url.searchParams.get("id");
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Lead ID is required" }));
        return;
      }

      const response = await fetch(`https://www.zohoapis.com/crm/v2/Leads/${id}`, {
        headers: {
          Authorization: `Zoho-oauthtoken ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();
      if (!data.data || data.data.length === 0) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Lead not found" }));
        return;
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
      return;
    }

    // === CREATE LEAD ===
    if (action === "create" && req.method === "POST") {
      let body = "";
      req.on("data", chunk => { body += chunk; });
      await new Promise(resolve => req.on("end", resolve));

      const leadData = JSON.parse(body);

      if (!leadData.Last_Name || !leadData.Email) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Last_Name and Email are required" }));
        return;
      }

      const response = await fetch("https://www.zohoapis.com/crm/v2/Leads", {
        method: "POST",
        headers: {
          Authorization: `Zoho-oauthtoken ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: [leadData] }),
      });

      const data = await response.json();
      console.log("Lead created:", data);

      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
      return;
    }

    // === UPDATE LEAD ===
    if (action === "update" && (req.method === "PUT" || req.method === "POST")) {
      const id = url.searchParams.get("id");
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Lead ID is required" }));
        return;
      }

      let body = "";
      req.on("data", chunk => { body += chunk; });
      await new Promise(resolve => req.on("end", resolve));

      const updateData = JSON.parse(body);

      const response = await fetch(`https://www.zohoapis.com/crm/v2/Leads/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Zoho-oauthtoken ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: [updateData] }),
      });

      const data = await response.json();
      console.log("Lead updated:", data);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
      return;
    }

    // === INVALID ACTION ===
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Invalid action" }));
  } catch (err) {
    console.error("Error:", err);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
};
