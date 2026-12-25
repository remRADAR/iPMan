import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const logo = join(root, "public/branding/iPMAN cinema logo – 24 Dec 2026, 7.44 pm.png");
const favicon = join(root, "public/branding/ipman-cinema-favicon.svg");
const component = readFileSync(join(root, "src/components/cinema-signal.tsx"), "utf8");
const styles = readFileSync(join(root, "src/app/globals.css"), "utf8");
const layout = readFileSync(join(root, "src/app/layout.tsx"), "utf8");

test("original cinema wordmark is present and remains the animation source", () => {
  assert.equal(existsSync(logo), true);
  assert.match(component, /iPMAN%20cinema%20logo/);
});

test("cinema signal keeps a continuous glow and intermittent electrical twitch", () => {
  assert.match(styles, /@keyframes cinema-signal-twitch/);
  assert.match(styles, /@keyframes cinema-tube-glow/);
  assert.match(styles, /@keyframes cinema-halo/);
  assert.match(styles, /prefers-reduced-motion/);
});

test("animated favicon and global preloader are wired into the app shell", () => {
  assert.equal(existsSync(favicon), true);
  assert.match(readFileSync(favicon, "utf8"), /repeatCount="indefinite"/);
  assert.match(layout, /CinemaSignalPreloader/);
  assert.match(layout, /ipman-cinema-favicon\.svg/);
});
