#!/usr/bin/env node
"use strict";

const { requestJson, remoteItems } = require("./common");

function summarizeClient(client) {
  return {
    client_id: client.client_id || client.id,
    status: client.enrollment_status,
    device_type: client.device_type,
    platform: client.platform,
    os_version: client.os_version,
    app_version: client.app_version,
    display_name: client.display_name || client.name,
    last_seen_at: client.last_seen_at,
  };
}

function summarizeEnvironment(env) {
  return {
    env_id: env.env_id || env.id,
    display_name: env.display_name || env.name,
    online: env.online,
    busy: env.busy,
    os: env.os,
    app_server_version: env.app_server_version,
    client_type: env.client_type,
    last_seen_at: env.last_seen_at,
  };
}

(async () => {
  const [clientsResult, envsResult, mfaResult] = await Promise.all([
    requestJson("/wham/remote/control/clients?limit=100"),
    requestJson("/codex/remote/control/environments?limit=100"),
    requestJson("/wham/remote/control/mfa_requirement"),
  ]);

  const clients = remoteItems(clientsResult.body, "clients").map(summarizeClient);
  const environments = remoteItems(envsResult.body, "environments").map(
    summarizeEnvironment,
  );

  console.log(
    JSON.stringify(
      {
        clients_status: clientsResult.res.status,
        environments_status: envsResult.res.status,
        mfa_status: mfaResult.res.status,
        mfa: mfaResult.body,
        clients,
        environments,
      },
      null,
      2,
    ),
  );
})().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
