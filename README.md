# llm-browser-agent

A real browser, running 24/7 on a VPS, that an LLM agent can drive over Chrome DevTools Protocol (CDP) — instead of a headless browser it spins up and tears down per task.

## Why not just use a headless browser?

A headless browser is a fresh identity every run: no cookies, no session, no history, a fingerprint that screams "bot" to any site paying attention. It works until the target site cares.

This setup runs one real, persistent Brave browser instance in Docker, with a real profile on disk. The agent doesn't launch a browser — it *attaches* to one that's already running, already logged in, already trusted, over a CDP websocket. Same profile every time. Cookies persist. Sessions persist. To the target site, it looks like the same human coming back, because as far as the session is concerned, it is.

## How it works

- `docker-compose.yml` runs [linuxserver/brave](https://github.com/linuxserver/docker-brave) with CDP enabled (`--remote-debugging-port=9222`).
- CDP binds to `127.0.0.1` *inside* the container by design, so `custom-cont-init.d/install-socat.sh` proxies it to `0.0.0.0:9223`, which compose maps back out to the host. That's the websocket an agent connects to.
- Any CDP-capable library (Playwright, Puppeteer, raw `chrome-remote-interface`) can then attach with `connectOverCDP(...)` and control the real browser — same tabs, same cookies, same login state a human left behind.
- You can also watch it live over noVNC (ports 3000/3001) while the agent works, which is the fastest way to debug a broken selector.

See `example/connect.mjs` for the minimal connection pattern.

## Cookies = no re-login, no recurring captcha

Log in once, by hand, in the browser. Export the session cookies, drop them in the agent's working directory, and every future run calls `context.addCookies(...)` before navigating. The agent shows up already authenticated — which also means it skips the login-time captcha most sites throw at fresh sessions.

## When a site still throws a captcha mid-session

Some sites challenge sessions at random, not just at login. When that happens, the agent can't solve it — and shouldn't try to. It stops, sends a notification (email/Telegram, wire up whatever you already use), and waits. You open the same browser (noVNC, or your own screen if it's local), clear the challenge by hand, and the agent picks the session back up exactly where it left off. No restart, no lost context — it's the same live browser instance.

## What this is actually for

Once an agent can drive a real, already-authenticated browser, it can do anything a human can do with a mouse and keyboard in that browser — not just what a site's API happens to expose. Posting, searching a search engine directly instead of through a rate-limited API, configuring a new app's settings the first time you touch it, anything behind a login wall that has no API at all.

## Getting started

```bash
docker compose up -d
# open http://your-host:3000 once, log into whatever you need, close it
node example/connect.mjs
```

## License

MIT
