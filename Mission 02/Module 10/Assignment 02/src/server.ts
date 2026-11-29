import bcrypt from "bcryptjs";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import { Pool, Result } from "pg";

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
        CREATE TABLE IF NOT EXISTS users(
        id SERIAL PRIMARY KEY,
        name VARCHAR(255),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        age INT,
        is_active BOOLEAN DEFAULT true,

        crated_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        );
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

app.post("/api/v1/users", async (req: Request, res: Response) => {
  try {
    const { name, email, password, age } = req.body;

    const hashPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `
    INSERT INTO users(name, email, password, age)
    VALUES ($1, $2, $3, $4) RETURNING *
    `,
      [name, email, hashPassword, age],
    );

    res.status(201).json({
      success: true,
      message: "User Create Successfully!!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
});

app.get("/api/v1/users", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
        SELECT * FROM users;
        `);

    res.status(200).json({
      success: true,
      message: "All users retrived successfully",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
});

app.get("/api/v1/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
        SELECT * FROM users
        WHERE id=$1
        `,
      [id],
    );

    //! যদি user না থাকে তাহলে User not found dekhabe
    if (result.rowCount === 0) {
      res.status(200).json({
        success: true,
        message: "User not found!!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Single User retrived successfully!!",
      data: result.rows[0],
    });

    console.log(id);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
});

app.put("/api/v1/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, password, age, is_active } = req.body;

    //! Coalesce user করা হয় যদি ডাটা  আপডেট না হয় তাহলে ওই আগের ডাটাই থাকবে
    const result = await pool.query(
      `
        UPDATE users
        SET

        name = COALESCE($1, name),
        password = COALESCE($2, password),
        age = COALESCE($3, age),
        is_active = COALESCE($4, is_active),
        updated_at = NOW()

        WHERE id=$5 RETURNING *
        `,
      [name ?? null, password ?? null, age ?? null, is_active ?? null, id],
    );

    console.log(result);

    res.status(200).json({
      success: true,
      message: "User update successfully!!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
});



app.listen(port, () => {
  console.log(`The Express server is running on the prot ${port}`);
});
