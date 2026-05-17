# codex-mobile-remote-reset

Unofficial helper scripts for resetting stuck Codex Desktop / Codex Mobile remote
connection state.

This was created after debugging a case where Codex Mobile on iPhone stayed stuck
on "Open Codex", "approve on mobile", or showed the Mac as offline even after
signing out and back in.

## What This Tries To Fix

Codex remote connection state can involve both cloud-side and local-side records:

- `remote client`: the mobile device authorization record, such as an iPhone or
  iPad.
- `remote environment`: the Mac environment exposed by Codex Desktop for mobile
  access.
- local enrollment state: remote-control IDs persisted under `~/.codex`.

If these records become stale or partially revoked, Codex Mobile may keep trying
to connect to an old environment while Codex Desktop has already re-authenticated
or re-created its local state.

## Warning

These scripts use Codex / ChatGPT backend endpoints that are not documented as a
public API. Use them at your own risk.

Before deleting anything:

1. Make sure you understand the records shown by `list-remote-state.js`.
2. Quit Codex Desktop completely with `Cmd+Q`.
3. Do not share your `~/.codex/auth.json`, tokens, client IDs, environment IDs,
   or real device names publicly.

The local cleanup script creates backups before modifying files.

## Requirements

- macOS
- Node.js 20 or newer
- Codex Desktop already signed in
- `~/.codex/auth.json` present

## Usage

List current cloud-side remote state:

```bash
node scripts/list-remote-state.js
```

Delete one stale mobile client:

```bash
node scripts/delete-remote-client.js <client_id>
```

Delete one stale Mac remote environment:

```bash
node scripts/delete-remote-environment.js <env_id>
```

If the environment is still online, quit Codex Desktop first. You can also let
the script retry while you quit Codex:

```bash
ATTEMPTS=60 DELAY_MS=10000 node scripts/delete-remote-environment.js <env_id>
```

Clear local Codex Desktop remote-control state after Codex quits:

```bash
node scripts/clear-local-remote-state.js
```

By default, the local cleanup waits up to 30 minutes for the Codex main process
to exit, then removes known remote-control keys from:

```text
~/.codex/.codex-global-state.json
~/.codex/state_5.sqlite
```

Backups are created next to the changed files.

## Recovery Flow

The flow that worked for me:

1. Sign out of Codex Desktop.
2. Quit Codex Desktop with `Cmd+Q`.
3. List and remove stale cloud-side clients/environments.
4. Run the local cleanup script.
5. Reopen Codex Desktop and sign in again.
6. Enable Mobile / Control this Mac again.
7. Reconnect from Codex Mobile.

Sometimes Codex Mobile may show the Mac as offline for a minute or two after a
fresh login. If the Mac remote environment becomes `online: true`, the phone may
recover without another cleanup.

## Notes

This is a troubleshooting helper, not an official OpenAI tool.

Related upstream issue:

https://github.com/openai/codex/issues/23112
