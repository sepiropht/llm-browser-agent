#!/usr/bin/env node
// Minimal example: how an LLM-driven agent attaches to the already-running
// browser instead of spawning its own headless one.
//
// Usage: node example/connect.mjs
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'fs';

const CDP_URL = process.env.CDP_URL || 'http://127.0.0.1:9222';
const COOKIES_PATH = process.env.COOKIES_PATH || './cookies.json';

async function main() {
  // connectOverCDP attaches to the real, already-open browser over the
  // websocket exposed by socat — no new browser process, no fresh
  // fingerprint, same profile a human left logged in.
  const browser = await chromium.connectOverCDP(CDP_URL);

  // One isolated context per account/session so multiple agents (or
  // multiple identities) can share the same browser without colliding.
  const context = await browser.newContext();

  if (existsSync(COOKIES_PATH)) {
    const cookies = JSON.parse(readFileSync(COOKIES_PATH, 'utf8'));
    await context.addCookies(cookies);
    console.log(`Loaded ${cookies.length} cookies — session restored, no login/captcha needed.`);
  }

  const page = await context.newPage();
  await page.goto('https://example.com');
  console.log(await page.title());

  await context.close();
  // Don't close `browser` — it's shared with whatever else is using it.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
