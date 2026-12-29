import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connect } from "./db/client.js";
import { logError } from "./errors.js";
import { expireOrders, removeOldBuyers } from "./orders.js";

function readConfig() {
  try {
    return loadConfig(process.env);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}

const config = readConfig();
const { db, close } = connect(config.databaseUrl);

const server = createApp(db, config).listen(config.port, (error) => {
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${config.port}`);
});

function everyMinute() {
  expireOrders(db).catch(logError);
  removeOldBuyers(db).catch(logError);
}
everyMinute();
const timer = setInterval(everyMinute, 60_000);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    clearInterval(timer);
    server.close(async () => {
      await close();
      process.exit(0);
    });
  });
}
