#!/usr/bin/env node
"use strict";

const { requestJson, requireId } = require("./common");

const clientId = requireId(process.argv[2], "client_id");

(async () => {
  const { res, text } = await requestJson(
    `/wham/remote/control/clients/${encodeURIComponent(clientId)}`,
    { method: "DELETE" },
  );

  console.log(
    JSON.stringify(
      {
        client_id: clientId,
        status: res.status,
        status_text: res.statusText,
        body: text ? text.slice(0, 500) : "",
      },
      null,
      2,
    ),
  );

  if (![200, 202, 204, 404].includes(res.status)) {
    process.exit(1);
  }
})().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
