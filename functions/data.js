// Gallery data backend — Netlify Function.
//
//   GET  /.netlify/functions/data          -> { items, settings, updatedAt }
//   POST /.netlify/functions/data          -> { token, items?, settings? }
//     token matches ADMIN_PASSWORD          -> saves items
//     token matches ADMIN_SUPER_PASSWORD    -> saves items + settings
//
// Data is kept in the Netlify Blobs store ("gallery"), so every deploy or
// page load reads the same copy — this is what makes admin edits appear on
// the shared link for everyone.
//
// The passwords come from environment variables (ADMIN_PASSWORD and
// ADMIN_SUPER_PASSWORD). Set them in the Netlify dashboard
// (Site settings -> Environment variables) so they never live in this
// file. The defaults below only exist so the site works out of the box and
// match config.js — change them once your site is up.

const { getStore } = require("@netlify/blobs");

const STORE_NAME = "gallery";
const DATA_KEY = "data";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function ok(body) {
  return { statusCode: 200, headers, body: JSON.stringify(body) };
}

function fail(status, message) {
  return { statusCode: status, headers, body: JSON.stringify({ error: message }) };
}

function readBody(event) {
  if (!event.body) return null;
  try { return JSON.parse(event.body); } catch (e) { return null; }
}

exports.handler = async function (event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  const password = process.env.ADMIN_PASSWORD || "admin123";
  const superPassword = process.env.ADMIN_SUPER_PASSWORD || "jack123";

  const store = getStore({ name: STORE_NAME });

  if (event.httpMethod === "GET") {
    try {
      const data = await store.getJSON(DATA_KEY);
      return ok(data || { items: [], settings: {} });
    } catch (e) {
      return fail(500, "Failed to read data");
    }
  }

  if (event.httpMethod === "POST") {
    const body = readBody(event);
    if (!body || typeof body.token !== "string") {
      return fail(400, "Missing token");
    }
    const isSuper = body.token === superPassword;
    const isNormal = body.token === password;
    if (!isSuper && !isNormal) {
      return fail(401, "Invalid token");
    }

    try {
      const current = (await store.getJSON(DATA_KEY)) || { items: [], settings: {} };

      if (isSuper && body.settings && typeof body.settings === "object") {
        current.settings = body.settings;
      }
      if (Array.isArray(body.items)) {
        current.items = body.items;
      }
      current.updatedAt = new Date().toISOString();

      await store.setJSON(DATA_KEY, current);
      return ok({ ok: true, updatedAt: current.updatedAt });
    } catch (e) {
      return fail(500, "Failed to save data");
    }
  }

  return fail(405, "Method not allowed");
};
