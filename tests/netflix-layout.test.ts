import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

function read(path: string) {
  return readFileSync(path, "utf8");
}

test("komikcast-style shell loads the global stylesheet", () => {
  const layout = read("app/layout.tsx");

  assert.ok(existsSync("app/globals.css"), "app/globals.css must exist");
  assert.ok(layout.includes('import "./globals.css"'), "layout must load globals.css");
  assert.doesNotMatch(layout, /linear-gradient|radial-gradient|conic-gradient/);
});

test("site shell uses top navigation and brand treatment", () => {
  const layout = read("app/layout.tsx");

  assert.match(layout, /site-header/);
  assert.match(layout, /brand-wordmark/);
  assert.match(layout, /AniStream/);
  assert.match(layout, /MobileDock/);
  assert.doesNotMatch(layout, /sidebar/);
});

test("history pages render as continue-watching shelves", () => {
  const history = read("app/history/page.tsx");
  const episodes = read("app/history/episodes/page.tsx");

  assert.match(history, /Continue Watching/i);
  assert.match(history, /var\(--bg-surface\)/i);
  assert.match(episodes, /Episode Timeline/i);
  assert.match(episodes, /var\(--bg-surface\)/i);
});

test("provider history tabs keep Samehadaku and Otakudesu separate", () => {
  const history = read("app/history/page.tsx");
  const episodes = read("app/history/episodes/page.tsx");

  for (const page of [history, episodes]) {
    assert.match(page, /normalizeHistorySource/);
    assert.match(page, /source=samehadaku/);
    assert.match(page, /source=otakudesu/);
    assert.match(page, /progress_source\s*===\s*"player"/);
    assert.match(page, /progress_percent\s*!==\s*null/);
  }
});
