# ComponentHub

A tracking web-based system/application for electronics borrowing, logging, and inventory for managing lab hardware checkouts, returns, and condition tracking.

**Live Demo:** [https://your-componenthub.vercel.app](https://your-componenthub.vercel.app)

## Current Features
- Role Based Access Control (RBAC): Separate webpages for Admin (Restocking, Borrowing log view, CSV exports) and Students (Component Borrowing & Browsing, and Personal Return Tracking).
- Authentication & Security: JWT-based authentication (5-hour expiration) with `bcryptjs` password hashing on registration and login, protected routes, and `CLIENT_ORIGIN` CORS allowlisting.
- Checkout & Return Tracking: Real Time tracking of borrowed components & returned components.
- Return Condition Tracking: Students can set the quality/condition of the component to be tracked by the Admins.

## Requirements
- **Node.js** (v18 or Higher) and **npm**
- **Supabase** Account (for online database).

## Database Requirements
- **Components Table:** `id`, `name`, `category`, `quantity`, and `status`
- **User Accounts:** `id`, `email`, `password`, `full_name`, `borrower_key`, `role`, and `timestamp`
- **Borrow Logs (`borrow_logs`):** `id`, `component_id`, `user_id`, `borrower_name`, `quantity`, `status`, `return_quality`, `borrowed_at`, and `returned_at`

## Local Development Setup

### 1. Clone the Repository
```bash
git clone [https://github.com/Eru-PH/ComponentHub.git](https://github.com/Eru-PH/ComponentHub.git)
cd ComponentHub
```
### 2. Backend Setup

1. Move into the backend directory and install dependencies:
```bash
cd backend
npm install
```

2. Set environment variables in backend/.env:
```bash
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_api_key
SUPABASE_SECRETS_KEY=your_jwt_signing_secret
CLIENT_ORIGIN=http://localhost:5173
```
**Note: If you rename any of these variables, update the matching process.env.* references in backend/ as well.**

3. Start backend server:
```bash
npm run dev
```

### 3. Frontend Setup

1. Move into the frontend directory and install dependencies:
```bash
cd frontend
npm install
```

2. Set environment variables in frontend/.env:
```bash
VITE_API_URL=http://localhost:5000
```

3. Start frontend server:
```bash
npm run dev
```