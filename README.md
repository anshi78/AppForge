# AppForge — AI App Generator

> A metadata-driven application runtime that converts JSON configuration into a fully-functional application with dynamic UI, APIs, database structure, and workflows.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-green?logo=postgresql)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-blue?logo=tailwindcss)

## Architecture

```
JSON Config → Validation → Rendering Engine → Dynamic UI
                         → API Generator    → CRUD APIs
                         → Schema Manager   → Database
                         → Workflow Engine   → Automation
```

### Core Systems

| System | Description |
|--------|-------------|
| **Config Validator** | Zod-based validation that NEVER throws — applies defaults, collects warnings |
| **Rendering Engine** | Recursively renders components from config with ErrorBoundary isolation |
| **Component Registry** | Maps type strings → React components; unknown types fallback gracefully |
| **Entity Manager** | CRUD on JSONB entities with validation and audit logging |
| **Schema Manager** | Handles schema evolution without breaking existing data |
| **Workflow Engine** | Trigger-based automation with conditions and action chains |
| **API Generator** | Dynamic endpoints from entity config with validation |

### Error Handling (Never-Crash Philosophy)

- **JSON Parsing**: Try-catch with fallback to empty config
- **Config Validation**: Zod `.safeParse()` — always returns usable config
- **Unknown Components**: Registry falls back to `UnknownComponent`
- **Missing Fields**: Defaults applied, warnings shown
- **Invalid Values**: Stripped/coerced, errors collected
- **API Errors**: Standardized error response, never 500 without context
- **Rendering**: ErrorBoundary per component — one widget crash doesn't kill the page

## Tech Stack

- **Frontend**: Next.js 15, React, TypeScript, TailwindCSS
- **Backend**: Next.js API Routes, TypeScript
- **Database**: PostgreSQL (Neon), Prisma ORM
- **Auth**: NextAuth.js with Google OAuth
- **State**: Zustand
- **Deployment**: Vercel + Neon

## Additional Features

1. **CSV Import** — Upload CSV files with column mapping, validation, and error reporting
2. **Workflow Automation** — Trigger-based workflows (on_create, on_update, on_delete, manual) with conditions and action chains
3. **Multi-Language (i18n)** — Full internationalization with 5 languages and locale switching

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL (Neon account or local instance)
- Google OAuth credentials

### Setup

```bash
# 1. Clone and install
cd appforge
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your Neon DATABASE_URL, Google OAuth keys, and NEXTAUTH_SECRET

# 3. Generate Prisma client and push schema
npx prisma generate
npx prisma db push

# 4. Run development server
npm run dev
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Random secret for session encryption |
| `NEXTAUTH_URL` | App URL (http://localhost:3000 for dev) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |

## JSON Configuration Schema

```json
{
  "app": {
    "name": "My App",
    "description": "...",
    "theme": { "primaryColor": "#6366f1", "mode": "dark" }
  },
  "entities": [
    {
      "name": "tasks",
      "fields": [
        { "name": "title", "type": "string", "required": true },
        { "name": "status", "type": "select", "options": [...] },
        { "name": "dueDate", "type": "date" }
      ]
    }
  ],
  "pages": [
    {
      "name": "dashboard",
      "route": "/dashboard",
      "layout": { "type": "grid", "columns": 2 },
      "components": [
        { "type": "form", "entity": "tasks" },
        { "type": "table", "entity": "tasks" },
        { "type": "chart", "entity": "tasks", "props": { "chartType": "bar" } },
        { "type": "dashboard", "title": "Stats" }
      ]
    }
  ],
  "workflows": [
    {
      "name": "Notify on create",
      "trigger": { "type": "on_create", "entity": "tasks" },
      "actions": [{ "type": "log", "config": { "message": "New task!" } }]
    }
  ],
  "i18n": {
    "defaultLocale": "en",
    "locales": ["en", "es", "fr"],
    "translations": { "es": { "title": "Mi App" } }
  }
}
```

### Supported Component Types

| Type | Description |
|------|-------------|
| `form` | Auto-generated form from entity fields |
| `table` | Data table with sort, filter, pagination |
| `dashboard` | Stats cards with entity record counts |
| `chart` | Bar, line, pie charts (SVG) |
| `stats` | Statistics widget |
| `list` | List view (alias for table) |
| *unknown* | Graceful fallback component |

### Supported Field Types

`string` · `number` · `boolean` · `date` · `datetime` · `email` · `url` · `text` · `select` · `multiselect` · `relation` · `file` · `image` · `json` · `color` · `phone`

## Deployment

### Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Set environment variables in Vercel dashboard.

### Database (Neon)

1. Create a project at [neon.tech](https://neon.tech)
2. Copy the connection string
3. Set `DATABASE_URL` in your environment
4. Run `npx prisma db push`

## Project Structure

```
src/
├── app/                    # Next.js App Router pages & API
│   ├── api/               # API routes (projects, entities, workflows, auth)
│   ├── dashboard/         # Dashboard pages (projects, config editor)
│   ├── login/             # Auth pages
│   └── page.tsx           # Landing page
├── components/
│   ├── dynamic/           # DynamicForm, DynamicTable, DashboardWidget, DynamicChart
│   ├── features/          # CSVImporter, WorkflowBuilder, LocaleSwitcher
│   ├── providers/         # Session & toast providers
│   └── ui/                # Toast component
├── lib/
│   ├── api/               # Error handler, API helpers
│   ├── auth/              # NextAuth config
│   ├── db/                # Prisma client, entity manager, schema manager
│   ├── i18n/              # I18n provider, default translations
│   ├── renderer/          # RenderEngine, ComponentRegistry, ErrorBoundary
│   ├── store/             # Zustand stores (config, data)
│   ├── types/             # TypeScript type definitions
│   ├── validation/        # Config validator, field validators (Zod)
│   └── workflows/         # Workflow engine
└── middleware.ts           # Route protection
```

## License

