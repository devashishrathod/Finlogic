# FinLogic Backend API

Backend server for FinLogic application.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Then edit `.env` and add your Supabase credentials:
   - `SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (from Supabase Dashboard > Settings > API)

3. **Run in development mode:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

## API Endpoints

### Health Check
- `GET /health` - Check if server is running

### API Info
- `GET /api` - Get API information

## Project Structure

```
backend/
  ├── src/
  │   ├── index.ts          # Main server file
  │   ├── routes/           # API routes
  │   ├── controllers/      # Route controllers
  │   ├── services/         # Business logic
  │   ├── middleware/       # Custom middleware
  │   └── utils/            # Utility functions
  ├── dist/                 # Compiled JavaScript (generated)
  ├── package.json
  ├── tsconfig.json
  └── README.md
```

## Development

- **Development:** `npm run dev` - Runs with hot reload using tsx
- **Build:** `npm run build` - Compiles TypeScript to JavaScript
- **Type Check:** `npm run type-check` - Checks TypeScript without building

