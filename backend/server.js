require("dotenv").config();

const app = require("./app");
const port = Number(process.env.PORT) || 3001;

const server = app.listen(port, () => {
  console.log(`FlexiTask API listening on port ${port}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
