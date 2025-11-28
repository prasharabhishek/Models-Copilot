// import { drizzle } from "drizzle-orm/neon-serverless";
// import ws from "ws";
// import * as schema from "@shared/schema";

// if (!process.env.DATABASE_URL) {
//   throw new Error("DATABASE_URL environment variable is not set");
// }

// export const db = drizzle({
//   connection: process.env.DATABASE_URL,
//   schema,
//   ws: ws,
// });


import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@shared/schema";

// Helper function to get and validate DATABASE_URL
function getDatabaseUrl(): string {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set. Please check your .env file.");
  }

  const dbUrl = process.env.DATABASE_URL.trim();
  
  if (!dbUrl) {
    throw new Error("DATABASE_URL is empty. Please check your .env file.");
  }

  if (!dbUrl.startsWith("postgresql://") && !dbUrl.startsWith("postgres://")) {
    throw new Error(`DATABASE_URL must start with 'postgresql://' or 'postgres://'. Current value: ${dbUrl.substring(0, 20)}...`);
  }

  // Validate connection string format
  try {
    const url = new URL(dbUrl);
    if (!url.hostname || !url.pathname) {
      throw new Error("Invalid DATABASE_URL format: missing hostname or database name");
    }
    // Check if password is present (username:password@host)
    if (url.username && !url.password && dbUrl.includes("@")) {
      // This might indicate an empty password, which could cause SASL errors
      console.warn("Warning: DATABASE_URL appears to have an empty password. This may cause connection issues.");
    }
  } catch (error) {
    throw new Error(`Invalid DATABASE_URL format: ${error instanceof Error ? error.message : 'unknown error'}`);
  }

  return dbUrl;
}

// Lazy initialization - only create pool when db is first accessed
let pool: Pool | null = null;
let dbInstance: ReturnType<typeof drizzle> | null = null;

function getPool(): Pool {
  if (!pool) {
    const dbUrl = getDatabaseUrl();
    pool = new Pool({
      connectionString: dbUrl,
    });

    // Handle connection errors
    pool.on("error", (err) => {
      console.error("Unexpected error on idle database client", err);
      if (err.message && err.message.includes("SASL")) {
        console.error("SASL error detected. This usually indicates a problem with the database password in DATABASE_URL.");
        console.error("Please verify your DATABASE_URL connection string format.");
      }
    });
  }
  return pool;
}

// Lazy getter for db - ensures dotenv has loaded before accessing DATABASE_URL
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, prop) {
    if (!dbInstance) {
      dbInstance = drizzle(getPool(), { schema });
    }
    const value = dbInstance[prop as keyof typeof dbInstance];
    if (typeof value === "function") {
      return value.bind(dbInstance);
    }
    return value;
  },
});
