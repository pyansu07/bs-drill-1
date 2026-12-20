const fs = require("fs");
setInterval(() => fs.appendFileSync("app.log", new Date().toISOString() + " INFO tick\n"), 1000);