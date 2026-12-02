import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const config = {
  port: process.env.PORT,
  connecting_string: process.env.DATABASE_URL as string,
  accessToken: process.env.BETTER_AUTH_TOKEN as string,
};

export default config;
