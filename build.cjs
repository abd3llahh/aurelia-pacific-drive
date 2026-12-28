const fs = require("fs");
let js = require("esbuild").buildSync({
  entryPoints: ["src/game.js"],
  bundle: true,
  minify: true,
  write: false,
}).outputFiles[0].text;
fs.writeFileSync(
  "docs/index.html",
  "<!doctype html><meta charset=utf-8><title>AURELIA / Pacific Drive</title><style>body{margin:0;background:#101620;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%}</style><script type=module>" +
    js.replace(/<\/script/gi, "<\\/script") +
    "</script><!--" +
    fs.readFileSync("THREE-LICENSE.txt") +
    "-->",
);
