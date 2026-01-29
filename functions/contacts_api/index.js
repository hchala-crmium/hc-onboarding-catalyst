'use strict';

const catalyst = require("zcatalyst-sdk-node");

module.exports = async (req, res) => {
  try {
    const app = catalyst.initialize(req);
    const datastore = app.datastore();
    const table = datastore.table("Contacts");

    // ---------------- ENV VARIABLES ----------------
    const CRM_ORG_ID = process.env.CRM_ORG_ID;
    const DEFAULT_LEAD_SOURCE = process.env.DEFAULT_LEAD_SOURCE;
    const MAX_RECORDS = parseInt(process.env.MAX_RECORDS, 10);
    const DEBUG_MODE = process.env.DEBUG_MODE;

    if (DEBUG_MODE) {
      console.log("Environment Variables:", { CRM_ORG_ID, DEFAULT_LEAD_SOURCE, MAX_RECORDS, DEBUG_MODE });
    }

    // ---------------- CREATE ----------------
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const data = JSON.parse(body);

      if (!data.Name || !data.Email) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "Name and Email are required" }));
        return;
      }

      const now = new Date();
      const formatted = now.toISOString().slice(0, 19).replace('T', ' ');

      const row = await table.insertRow({
        Name: data.Name,
        Email: data.Email,
        Phone: data.Phone || "",
        Company: data.Company || "",
        Status: data.Status || "Active",
        CreatedAt: formatted,
        LeadSource: DEFAULT_LEAD_SOURCE
      });

      if (DEBUG_MODE) {
        console.log("Contact created:", row.ROWID);
      }

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(row));
    }

    // ---------------- READ ----------------
    else if (req.method === "GET") {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const id = url.searchParams.get("id");

      if (id) {
        try {
          const row = await table.getRow(id);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(row));
        } catch {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: "Record not found" }));
        }
      } else {
        const rows = await table.getAllRows({ maxRows: MAX_RECORDS });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(rows));
      }
    }

    // ---------------- UPDATE ----------------
    else if (req.method === "PUT") {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const id = url.searchParams.get("id");

      if (!id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "ID is required" }));
        return;
      }

      let body = "";
      for await (const chunk of req) body += chunk;
      const data = JSON.parse(body);

      try {
        const updated = await table.updateRow({ ROWID: id, ...data });
        if (DEBUG_MODE) {
          console.log("Contact updated:", id);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(updated));
      } catch {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "Record not found" }));
      }
    }

    // ---------------- DELETE ----------------
    else if (req.method === "DELETE") {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const id = url.searchParams.get("id");

      if (!id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "ID is required" }));
        return;
      }

      try {
        await table.deleteRow(id);
        if (DEBUG_MODE) {
          console.log("Contact deleted:", id);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: `Record ${id} deleted` }));
      } catch {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "Record not found" }));
      }
    }

    // ---------------- DEFAULT ----------------
    else {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: "Method not allowed" }));
    }
  } catch (err) {
    console.error("Error:", err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
};
