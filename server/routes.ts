import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { storage } from "./storage";
import { db } from "../db";
import { 
  insertUserSchema, 
  loginSchema,
  insertConversationSchema,
  insertMessageSchema 
} from "@shared/schema";
import "./types";

const PgSession = connectPgSimple(session);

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
  } catch (error) {
    throw new Error(`Invalid DATABASE_URL format: ${error instanceof Error ? error.message : 'unknown error'}`);
  }

  return dbUrl;
}

// Create PostgreSQL pool for session store (lazy initialization)
let pool: Pool | null = null;

function getSessionPool(): Pool {
  if (!pool) {
    const dbUrl = getDatabaseUrl();
    pool = new Pool({
      connectionString: dbUrl,
    });

    // Handle connection errors
    pool.on("error", (err) => {
      console.error("Unexpected error on idle session store client", err);
    });
  }
  return pool;
}

// Session middleware setup
function setupSession(app: Express) {
  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  app.use(
    session({
      store: new PgSession({
        pool: getSessionPool(),
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      },
    })
  );
}

// Auth middleware
function requireAuth(req: any, res: any, next: any) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  setupSession(app);

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await storage.createUser({
        ...data,
        password: hashedPassword,
      });

      req.session.userId = user.id;
      res.json({ id: user.id, email: user.email, name: user.name });
    } catch (error: any) {
      console.error("Registration error:", error);
      // Check if it's a database connection error
      if (error.message && error.message.includes("SASL")) {
        console.error("Database connection error detected. DATABASE_URL:", process.env.DATABASE_URL ? "SET" : "NOT SET");
        return res.status(500).json({ 
          message: "Database connection error. Please check your DATABASE_URL configuration.",
          details: process.env.NODE_ENV === "development" ? error.message : undefined
        });
      }
      res.status(400).json({ message: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const validPassword = await bcrypt.compare(data.password, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      req.session.userId = user.id;
      res.json({ id: user.id, email: user.email, name: user.name });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ id: user.id, email: user.email, name: user.name });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Conversation routes
  app.get("/api/conversations", requireAuth, async (req, res) => {
    try {
      const conversations = await storage.getConversationsByUserId(req.session.userId!);
      res.json(conversations);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/conversations", requireAuth, async (req, res) => {
    try {
      const data = insertConversationSchema.parse({
        ...req.body,
        userId: req.session.userId,
      });
      
      const conversation = await storage.createConversation(data);
      res.json(conversation);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/conversations/:id", requireAuth, async (req, res) => {
    try {
      const conversation = await storage.getConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      if (conversation.userId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json(conversation);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/conversations/:id", requireAuth, async (req, res) => {
    try {
      const conversation = await storage.getConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      if (conversation.userId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      await storage.deleteConversation(req.params.id);
      res.json({ message: "Conversation deleted" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Message routes
  app.get("/api/messages/:conversationId", requireAuth, async (req, res) => {
    try {
      const conversation = await storage.getConversation(req.params.conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      if (conversation.userId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const messages = await storage.getMessagesByConversationId(req.params.conversationId);
      res.json(messages);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/messages", requireAuth, async (req, res) => {
    try {
      const { conversationId, content } = req.body;
      
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      if (conversation.userId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      // Save user message
      const userMessage = await storage.createMessage({
        conversationId,
        role: "user",
        content,
      });

      // Get all messages for context
      const messages = await storage.getMessagesByConversationId(conversationId);
      
      // Prepare messages for Azure OpenAI
      const chatMessages = messages.map(msg => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      }));

      let assistantContent = "I apologize, but Azure OpenAI is not configured. Please set AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY, and AZURE_OPENAI_DEPLOYMENT_NAME environment variables.";

      // Call Azure OpenAI if configured
      if (
        process.env.AZURE_OPENAI_ENDPOINT &&
        process.env.AZURE_OPENAI_API_KEY &&
        process.env.AZURE_OPENAI_DEPLOYMENT_NAME
      ) {
        try {
          const baseEndpoint = process.env.AZURE_OPENAI_ENDPOINT;
          const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME;
          const apiKey = process.env.AZURE_OPENAI_API_KEY;
          
          // Detect endpoint format and construct URL accordingly
          let endpoint: string;
          let headers: Record<string, string>;
          
          if (baseEndpoint.includes('/openai/v1')) {
            // OpenAI-compatible format (e.g., https://xxx.openai.azure.com/openai/v1)
            endpoint = `${baseEndpoint}/chat/completions`;
            headers = {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`,
            };
          } else {
            // Traditional Azure OpenAI format
            endpoint = `${baseEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=2024-02-15-preview`;
            headers = {
              "Content-Type": "application/json",
              "api-key": apiKey,
            };
          }
          
          const response = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: deploymentName,
              messages: chatMessages,
              temperature: 1, // o3-mini requires temperature 1
              max_completion_tokens: 1000, // o3-mini uses max_completion_tokens
            }),
          });

          if (!response.ok) {
            const errorData = await response.text();
            console.error("Azure OpenAI API error:", errorData);
            assistantContent = "I encountered an error while processing your request. Please try again.";
          } else {
            const data = await response.json();
            assistantContent = data.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";
          }
        } catch (error: any) {
          console.error("Error calling Azure OpenAI:", error);
          assistantContent = "I encountered an error while processing your request. Please try again.";
        }
      }

      // Save assistant message
      const assistantMessage = await storage.createMessage({
        conversationId,
        role: "assistant",
        content: assistantContent,
      });

      // Update conversation title if it's the first exchange
      if (messages.length === 1) {
        const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
        await storage.updateConversationTitle(conversationId, title);
      }

      res.json({ userMessage, assistantMessage });
    } catch (error: any) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: error.message || "Failed to send message" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
