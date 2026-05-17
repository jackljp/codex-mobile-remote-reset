"use strict";

const fs = require("fs");
const os = require("os");

const DEFAULT_BASE_URL = "https://chatgpt.com/backend-api";
const DEFAULT_USER_AGENT = `Codex Desktop/26.513.31313 (Macintosh; ${
  process.arch === "arm64" ? "arm64" : process.arch
})`;

function decodeBase64Url(value) {
  let normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  normalized += "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(normalized, "base64").toString("utf8");
}

function readAuth() {
  const authPath = process.env.CODEX_AUTH_PATH || `${os.homedir()}/.codex/auth.json`;
  const auth = JSON.parse(fs.readFileSync(authPath, "utf8"));
  const token =
    auth.tokens?.access_token || auth.access_token || auth.accessToken || "";

  if (!token) {
    throw new Error(`No Codex access token found in ${authPath}`);
  }

  let accountId = "";
  try {
    const payload = JSON.parse(decodeBase64Url(token.split(".")[1]));
    accountId = payload["https://api.openai.com/auth"]?.chatgpt_account_id || "";
  } catch {
    accountId = "";
  }

  return { token, accountId };
}

function authHeaders() {
  const { token, accountId } = readAuth();
  const headers = {
    Authorization: `Bearer ${token}`,
    originator: "Codex Desktop",
    "User-Agent": process.env.CODEX_USER_AGENT || DEFAULT_USER_AGENT,
    "OAI-Language": process.env.OAI_LANGUAGE || "en",
  };

  if (accountId) {
    headers["ChatGPT-Account-Id"] = accountId;
  }

  return headers;
}

async function requestJson(path, options = {}) {
  const base = process.env.CODEX_API_BASE_URL || DEFAULT_BASE_URL;
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let body = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { res, body, text };
}

function remoteItems(body, key) {
  if (Array.isArray(body)) {
    return body;
  }
  return body?.items || body?.data || body?.[key] || [];
}

function requireId(value, label) {
  if (!value || typeof value !== "string") {
    console.error(`usage: node ${process.argv[1]} <${label}>`);
    process.exit(2);
  }
  return value;
}

module.exports = {
  requestJson,
  remoteItems,
  requireId,
};
