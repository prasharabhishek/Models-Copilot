# Gridlines Agent - Experimental

## Overview

Gridlines Agent is an AI-powered chat application designed for financial modeling, spreadsheet analysis, and data insights. The application provides a ChatGPT-like interface with a dark-first design aesthetic, featuring real-time conversations with an AI assistant powered by Azure OpenAI. Users can create multiple conversation threads, view conversation history, and interact with the AI through a clean, modern chat interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component System**: The application uses shadcn/ui components built on top of Radix UI primitives, providing an extensive library of accessible, customizable components. The design system follows a "New York" style with dark mode as the primary theme.

**Styling**: Tailwind CSS with custom configuration supporting both light and dark themes through CSS variables. The color system uses HSL values for dynamic theming, with teal/cyan accents for interactive elements against dark charcoal backgrounds.

**Routing**: Wouter is used for lightweight client-side routing, handling authentication flows and chat navigation.

**State Management**: TanStack Query (React Query) manages server state, API calls, and caching. The application uses session-based authentication state persisted on the server.

**Form Handling**: React Hook Form with Zod schema validation ensures type-safe form inputs and error handling.

### Backend Architecture

**Runtime**: Node.js with Express.js framework serving both API endpoints and static assets in production.

**Development Mode**: Vite development server with HMR (Hot Module Replacement) for rapid frontend development, while Express handles API routes.

**Production Mode**: Pre-built static frontend assets served by Express from the dist/public directory.

**Session Management**: Express-session with PostgreSQL session store (connect-pg-simple) provides persistent, server-side session storage. Sessions last 30 days and include HTTP-only cookies for security.

**Authentication**: Password-based authentication using bcrypt for secure password hashing. Login and registration flows validate credentials against the database and establish user sessions.

**API Structure**: RESTful API endpoints organized by resource type (auth, conversations, messages). Middleware enforces authentication requirements for protected routes.

### Data Storage

**Database**: PostgreSQL accessed through Neon's serverless driver for connection pooling and edge compatibility.

**ORM**: Drizzle ORM provides type-safe database queries and schema management. The schema is defined in TypeScript and includes automatic migrations.

**Schema Design**:
- **Users**: Stores user credentials (email, hashed password) and optional profile information
- **Conversations**: Links to users, tracks conversation metadata (title, timestamps)
- **Messages**: Stores chat messages with role (user/assistant) and content, linked to conversations
- All tables use UUID primary keys with cascade deletion for referential integrity

**Data Access Layer**: A dedicated storage interface (`IStorage`) abstracts database operations, making the codebase testable and allowing potential database swaps without changing business logic.

### External Dependencies

**Azure OpenAI Service**: The primary AI integration providing chat completion capabilities. The application sends conversation history to Azure OpenAI's API and streams responses back to users. Configuration requires Azure credentials (endpoint, API key, deployment name).

**Neon Database**: Serverless PostgreSQL hosting with WebSocket support for edge deployments. The database URL is configured via environment variables.

**Session Storage**: PostgreSQL database doubles as session storage backend, eliminating the need for separate Redis or memory stores.

**Font Loading**: Google Fonts (Inter family) loaded from CDN for consistent typography.

### Design System

**Component Library**: shadcn/ui components provide the foundation, with customizations for the dark-first aesthetic. Components support both controlled and uncontrolled patterns.

**Typography**: Inter font family used throughout, with carefully defined hierarchy (page titles, chat messages, sidebar items, metadata).

**Spacing System**: Consistent Tailwind spacing units (2, 3, 4, 6, 8) create visual rhythm across the interface.

**Layout**: Two-column layout with fixed-width sidebar (280px) and flexible main content area. Mobile-responsive with collapsible sidebar.

**Interaction Patterns**: Hover and active states use elevation changes (shadows) rather than color shifts, creating a subtle depth effect matching modern design trends.

### Security Considerations

**Password Security**: Bcrypt hashing with salt rounds protects user passwords in the database.

**Session Security**: HTTP-only cookies prevent XSS attacks, secure flag enabled in production for HTTPS-only transmission.

**CSRF Protection**: Session-based authentication with same-origin policy enforced through credentials: "include" on fetch requests.

**Environment Variables**: Sensitive configuration (database URLs, API keys, session secrets) stored in environment variables, never committed to source control.