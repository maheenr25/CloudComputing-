const path = require("node:path");

require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const app = require("./app");
const port = Number(process.env.PORT ?? 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

app.listen(port, () => {
  console.log(`FlexiTask API listening on port ${port}`);
});
