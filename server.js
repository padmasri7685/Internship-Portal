require("dotenv").config();
const path = require("node:path");
const { createApp } = require("./app");
const { openDatabase } = require("./db");

const port = Number(process.env.PORT) || 3000;
const databasePath = process.env.DB_PATH || path.join(__dirname, "..", "database", "internships.sqlite");
const db = openDatabase(databasePath);
const app = createApp({ db, adminToken: process.env.ADMIN_API_TOKEN });

const server = app.listen(port, () => {
  console.info(`Internship Portal is listening on port ${port}`);
});

function shutDown(signal) {
  console.info(`${signal} received; closing server.`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutDown("SIGINT"));
process.on("SIGTERM", () => shutDown("SIGTERM"));
