const fs = require("node:fs");
const html = fs.readFileSync("docs/index.html","utf8")
  .replaceAll('"/_expo/', '"./_expo/')
  .replace("</head>", "<style>body{background:#dce7df}#root{width:100%;max-width:520px;margin:auto;box-shadow:0 0 40px #123c3615}</style></head>");
fs.writeFileSync("docs/index.html",html);
fs.writeFileSync("docs/.nojekyll","");
