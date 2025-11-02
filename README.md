# Auto-Generated CRUD + RBAC Platform

A low-code internal developer platform that allows users to define data models from a web UI and automatically generate REST APIs with role-based access control (RBAC).

## Features

- **Model Definition UI** - Create models with dynamic fields via an intuitive form
- **Auto-Generated APIs** - REST endpoints automatically created for each model (POST, GET, PUT, DELETE)
- **Role-Based Access Control** - Define permissions per role (Admin, Manager, Viewer)
- **Admin Dashboard** - Manage models and data with a dynamic interface
- **File-Based Persistence** - Models stored as definitions in the database
- **Security** - Row Level Security (RLS) enforced at the database level
- **Ownership Rules** - Optional owner field for record ownership RBAC

## Tech Stack

- **Frontend**: Next.js 16, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **ORM**: Direct SQL with Supabase client

## Quick Start

### Prerequisites

- Node.js 18+
- Supabase account and project
- Environment variables configured (see "Environment Setup")

### Installation

1. Clone the repository:
\`\`\`bash
git clone <repo-url>
cd crud-rbac-platform
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables (see below)

4. Run database migrations:
\`\`\`bash
npm run db:migrate
\`\`\`

5. (Optional) Seed sample models:
\`\`\`bash
npm run db:seed
\`\`\`

6. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

7. Open [http://localhost:3000](http://localhost:3000) in your browser

## Environment Setup

Add these variables to your `.env.local` file (Vercel Vars section):

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000
\`\`\`

These are automatically available through the Supabase integration.

## How to Create & Publish a Model

### Via Admin Dashboard

1. **Sign up/Login** - Create an account (you'll start as "Viewer")
2. **Become Admin** - Update your role to "Admin" in the database (manual step for now)
3. **Navigate to Dashboard** - Go to `/dashboard` after login
4. **Click "Create Model"** - Fill in the model definition:
   - **Model Name**: Human-readable name (e.g., "Product")
   - **Table Name**: Database table name (auto-generated if not specified)
   - **Fields**: Add fields with name, type, and constraints
   - **RBAC Permissions**: Set permissions per role
   - **Owner Field**: (Optional) Field used to track record ownership
5. **Click "Publish Model"** - Model definition is saved and APIs are enabled

### Model Definition Example

\`\`\`json
{
  "name": "Product",
  "tableName": "products",
  "fields": [
    { "name": "id", "type": "string", "required": true },
    { "name": "name", "type": "string", "required": true },
    { "name": "description", "type": "text", "required": false },
    { "name": "price", "type": "number", "required": true },
    { "name": "stock", "type": "number", "required": true, "default": 0 },
    { "name": "isActive", "type": "boolean", "required": true, "default": true },
    { "name": "ownerId", "type": "string", "required": true }
  ],
  "ownerField": "ownerId",
  "rbac": {
    "Admin": "all",
    "Manager": ["create", "read", "update"],
    "Viewer": ["read"]
  }
}
\`\`\`

## API Endpoints

For each published model, the following endpoints are automatically generated:

### Create Record
\`\`\`bash
POST /api/model-data
Content-Type: application/json
Authorization: Bearer <token>

{
  "modelId": "model-uuid",
  "data": {
    "name": "Product Name",
    "price": 99.99
  }
}
\`\`\`

### List Records
\`\`\`bash
GET /api/model-data/[modelId]
Authorization: Bearer <token>
\`\`\`

### Get Single Record
\`\`\`bash
GET /api/model-data/[modelId]/[recordId]
Authorization: Bearer <token>
\`\`\`

### Update Record
\`\`\`bash
PUT /api/model-data/[modelId]/[recordId]
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Updated Name",
  "price": 79.99
}
\`\`\`

### Delete Record
\`\`\`bash
DELETE /api/model-data/[modelId]/[recordId]
Authorization: Bearer <token>
\`\`\`

## RBAC System

### Roles

- **Admin**: Full access to all operations
- **Manager**: Can create, read, and update records
- **Viewer**: Read-only access

### Permission Enforcement

RBAC is enforced at multiple levels:

1. **Database Level**: Row Level Security (RLS) policies prevent unauthorized access
2. **API Level**: Middleware checks user role before allowing operations
3. **Ownership Level**: Users can update/delete their own records (if `ownerField` is set)

### Permission Check Logic

\`\`\`typescript
if (userRole === "Admin") {
  // Allow all operations
} else if (isOwner && ownerField is set) {
  // Allow operation (user owns the record)
} else if (checkPermission(userRole, rbac, action)) {
  // Allow operation (role has permission)
} else {
  // Deny operation
}
\`\`\`

## File-Based Model Persistence

Models are stored in the `public.models` table with their full definitions in JSONB format:

\`\`\`sql
CREATE TABLE models (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  table_name TEXT NOT NULL,
  definition JSONB NOT NULL,  -- Contains fields, ownerField, rbac
  owner_id UUID NOT NULL,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
\`\`\`

When a model is published:
1. Model definition is validated
2. Record is inserted into `models` table
3. API routes automatically serve data for that model
4. Admin dashboard dynamically generates forms based on the definition

## Database Schema

### Core Tables

1. **models** - Stores model definitions
2. **model_data** - Stores actual data records for models
3. **profiles** - User profiles with roles

### Security (RLS Policies)

- Models: Only Admin can create/update/delete
- Model Data: Permissions enforced based on RBAC config
- Profiles: Users can only see/edit their own profile (Admins can see all)

## Testing

### Unit Tests

\`\`\`bash
npm test
\`\`\`

Tests include:
- RBAC permission checking
- Model schema validation
- API response formats

### Integration Testing

For manual testing:

1. Create multiple user accounts with different roles
2. Publish sample models (Product, Employee, Task)
3. Test CRUD operations with each role
4. Verify permission denials work correctly

Sample models are available in `scripts/002_seed_sample_models.sql`

## Project Structure

\`\`\`
├── app/
│   ├── api/
│   │   ├── models/                 # Model management endpoints
│   │   └── model-data/             # CRUD endpoints
│   ├── auth/
│   │   ├── login/
│   │   ├── sign-up/
│   │   └── sign-up-success/
│   └── dashboard/                  # Admin dashboard
├── components/
│   ├── model-editor.tsx            # Create/edit models
│   ├── model-list.tsx              # Display published models
│   ├── model-data-manager.tsx      # Manage records
│   └── dashboard-client.tsx        # Main dashboard
├── lib/
│   ├── rbac.ts                     # Permission checking
│   ├── model-schema.ts             # Model validation
│   └── supabase/                   # Supabase clients
├── middleware.ts                   # Auth middleware
├── scripts/
│   ├── 001_init_database.sql       # Database setup
│   └── 002_seed_sample_models.sql  # Sample data
└── __tests__/                      # Unit and integration tests
\`\`\`

## Sample Models

Three sample models are provided for testing (Product, Employee, Task):

\`\`\`bash
npm run db:seed
\`\`\`

These models have different RBAC configurations to test permission scenarios.

## Troubleshooting

### "Permission denied" on API calls
- Check that your user role is set correctly in the `profiles` table
- Verify the model's RBAC config allows your role for the operation
- If ownership field is set, ensure the record's owner field matches your user ID

### Model not appearing in dashboard
- Ensure the model was successfully published (check `models` table)
- Refresh the dashboard page
- Check browser console for errors

### Email confirmation loop
- After signup, check your email for confirmation link
- If using development, use `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL`

## Deployment

To deploy to Vercel:

1. Push code to GitHub
2. Create Vercel project connected to GitHub
3. Add environment variables in Vercel Dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Run database migrations in Supabase
5. Deploy!

## Future Enhancements

- [ ] Field relations and foreign keys
- [ ] Audit logging for all changes
- [ ] Model versioning
- [ ] Hot reload for model changes
- [ ] Advanced filtering and search
- [ ] Bulk operations
- [ ] Export to CSV/JSON
- [ ] Custom field validation rules
- [ ] Webhook support
- [ ] More role types (custom roles)

## License

MIT
