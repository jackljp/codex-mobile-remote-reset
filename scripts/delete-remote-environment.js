#!/usr/bin/env node
"use strict";

const { requestJson, requireId } = require("./common");

const envId = requireId(process.argv[2], "env_id");
const attempts = Number(process.env.ATTEMPTS || 1);
const delayMs = Number(process.env.DELAY_MS || 10000);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const { res, text } = await requestJson(
      `/codex/remote/control/environments/${encodeURIComponent(envId)}`,
      { method: "DELETE" },
    );

    console.log(
      JSON.stringify(
        {
          env_id: envId,
          attempt,
          status: res.status,
          status_text: res.statusText,
          body: text ? text.slice(0, 500) : "",
        },
        null,
        2,
      ),
    );

    if ([200, 202, 204, 404].includes(res.status)) {
      return;
    }

    if (attempt < attempts) {
      await sleep(delayMs);
    }
  }

  process.exit(1);
})().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
