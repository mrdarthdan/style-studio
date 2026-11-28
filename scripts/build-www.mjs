// Builds www/ for the iPhone/iPad app from the web files at the top of the repo
// (the same ones that go on vPages). The app works offline, so the CDN copies of
// supabase-js and the Fredoka font are swapped for local ones from node_modules, and the
// app-only pieces in native/ are added.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const www = join(root, "www"), nm = join(root, "node_modules");
rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, "vendor"), { recursive: true });
for (const f of ["index.html", "css", "js"]) cpSync(join(root, f), join(www, f), { recursive: true });
cpSync(join(root, "native"), join(www, "native"), { recursive: true });

const vendor = (from, to) => {
  const src = join(nm, from);
  if (!existsSync(src)) throw new Error(`missing ${from}; run npm install`);
  cpSync(src, join(www, "vendor", to), { recursive: true });
};
vendor("@supabase/supabase-js/dist/umd/supabase.js", "supabase.js");
vendor("@fontsource/fredoka", "fredoka");
vendor("@capacitor/core/dist/capacitor.js", "capacitor.js");
vendor("@capacitor-community/speech-recognition/dist/plugin.js", "speech-recognition.js");

const p = join(www, "index.html");
let s = readFileSync(p, "utf8");
const swap = (from, to) => { if (!s.includes(from)) throw new Error(`index.html: expected ${from}`); s = s.split(from).join(to); };
swap('<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">');
swap('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
swap('<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap" rel="stylesheet">',
  ["400", "500", "600", "700"].map(w => `<link rel="stylesheet" href="vendor/fredoka/${w}.css">`).join("\n"));
swap('<link rel="stylesheet" href="css/style.css">',
  '<link rel="stylesheet" href="css/style.css">\n<link rel="stylesheet" href="native/app.css">');
swap('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>',
  '<script src="vendor/capacitor.js"></script>\n<script src="vendor/speech-recognition.js"></script>\n' +
  '<script src="native/speech.js"></script>\n<script src="vendor/supabase.js"></script>\n<script src="native/auth.js"></script>');
writeFileSync(p, s);
console.log("www/ is ready");
