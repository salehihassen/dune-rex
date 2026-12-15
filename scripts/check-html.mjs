// Static checks that don't need a browser: inline script parses, required elements exist,
// and the hidden-attribute rule that keeps overlays dismissable is present.
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const errors = [];

const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (inline.length !== 1) errors.push(`expected 1 inline game script, found ${inline.length}`);
for (const src of inline) {
  try { new vm.Script(src, { filename: "index.html:inline" }); }
  catch (e) { errors.push(`inline script does not parse: ${e.message}`); }
}

// Everything is self-hosted: the production CSP only allows this origin, so any external URL would break in production.
const external = [...html.matchAll(/(?:src|href)=["'](https?:)?\/\/[^"']+/g), ...html.matchAll(/url\((?:["']?)https?:\/\/[^)]+\)/g)].map(m => m[0]);
for (const ref of external) errors.push(`external resource (blocked by the production CSP): ${ref}`);
const local = [...html.matchAll(/(?:src=["']|url\()(vendor\/[^"')]+)/g)].map(m => m[1]);
if (!local.includes("vendor/three.min.js")) errors.push("index.html must load vendor/three.min.js");
for (const file of local) if (!fs.existsSync(new URL("../" + file, import.meta.url))) errors.push(`missing vendored file: ${file}`);

for (const id of ["game", "touch", "ovStart", "ovEnd", "startBtn", "againBtn", "bJump", "bDash", "controls", "keys", "howTouch", "howKeys", "warn", "compass"])
  if (!html.includes(`id="${id}"`)) errors.push(`missing element #${id}`);

if (!/\[hidden\]\{display:none!important\}/.test(html)) errors.push("missing [hidden]{display:none!important}; overlays will not dismiss");
if (!/<title>[^<]+<\/title>/.test(html)) errors.push("missing <title>");

if (errors.length) { console.error(errors.map(e => "✗ " + e).join("\n")); process.exit(1); }
console.log("✓ index.html static checks passed");
