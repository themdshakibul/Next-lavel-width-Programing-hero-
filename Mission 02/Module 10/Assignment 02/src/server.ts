import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import { Pool } from "pg";

const app: Application = express();
const port = 8000;

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

const pool = new Pool({
  connectionString:
    "postgresql://neondb_owner:npg_lw52XRLjxVHo@ep-nameless-mud-bi3amj9b.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=false&channel_binding=require",
});

const initDB = async () => {
  try {
    await pool.query(`
        
    `);
    console.log("Database Connected!!");
  } catch (error) {
    console.log(error);
  }
};

initDB();

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "md shakibul islam",
  });
});

app.post("/api/v1/users", (req: Request, res: Response) => {
  const body = req.body;

  res.status(200).json({
    success: true,
    message: "This is test api!!",
    data: body,
  });
});

app.listen(port, () => {
  console.log(`The Express server is running on the prot ${port}`);
});
