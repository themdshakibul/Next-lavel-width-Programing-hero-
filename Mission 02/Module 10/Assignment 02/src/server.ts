import app from "./app";
import config from "./config";
import { initDB } from "./db";

const main = async () => {
  if (!config.connectingString || !config.jwtSecret) {
    throw new Error("DATABASE_URL and JWT_SECRET must be configured");
  }

  await initDB();
  app.listen(config.port, () => {
    console.log(`The Express server is running on the prot ${config.port}`);
  });
};

main().catch((error: unknown) => {
  console.error("Server startup failed", error);
  process.exitCode = 1;
});
