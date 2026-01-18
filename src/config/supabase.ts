import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

// Load .env file - explicitly specify the path to backend/.env
const envPath = path.resolve(process.cwd(), ".env");

// Check if .env file exists
if (!fs.existsSync(envPath)) {
  console.error(`❌ .env file not found at: ${envPath}`);
  console.error("Current working directory:", process.cwd());
} else {
  console.log(`✓ .env file found at: ${envPath}`);
}

const result = dotenv.config({ path: envPath, override: false });

if (result.error) {
  console.warn("Warning: Could not load .env file");
  console.warn("Error:", result.error.message);
  console.warn("Looking for .env at:", envPath);
  console.warn("Current working directory:", process.cwd());
} else {
  console.log("✅ Successfully loaded .env file");
  console.log("Loaded from:", envPath);
  if (result.parsed) {
    const keys = Object.keys(result.parsed);
    console.log("Loaded variables:", keys.join(", "));
    console.log("Total variables loaded:", keys.length);
    console.log(
      "SUPABASE_URL from parsed:",
      result.parsed.SUPABASE_URL ? "Found" : "Missing",
    );
    console.log(
      "SUPABASE_SERVICE_ROLE_KEY from parsed:",
      result.parsed.SUPABASE_SERVICE_ROLE_KEY ? "Found" : "Missing",
    );

    // Debug: show actual values (truncated for security)
    if (result.parsed.SUPABASE_URL) {
      console.log(
        "SUPABASE_URL value:",
        result.parsed.SUPABASE_URL.substring(0, 30) + "...",
      );
    }
    if (result.parsed.SUPABASE_SERVICE_ROLE_KEY) {
      console.log(
        "SUPABASE_SERVICE_ROLE_KEY value:",
        result.parsed.SUPABASE_SERVICE_ROLE_KEY.substring(0, 30) + "...",
      );
    }
  } else {
    console.warn("⚠️ result.parsed is null/undefined");
  }
  // Also check process.env directly
  console.log(
    "process.env.SUPABASE_URL:",
    process.env.SUPABASE_URL ? "Found" : "Missing",
  );
  console.log(
    "process.env.SUPABASE_SERVICE_ROLE_KEY:",
    process.env.SUPABASE_SERVICE_ROLE_KEY ? "Found" : "Missing",
  );
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error("Environment variables check:");
  console.error("SUPABASE_URL:", supabaseUrl ? "Found" : "Missing");
  console.error(
    "SUPABASE_SERVICE_ROLE_KEY:",
    supabaseServiceRoleKey ? "Found" : "Missing",
  );
  console.error("Current working directory:", process.cwd());
  throw new Error(
    "Missing Supabase environment variables. Please check your .env file.",
  );
}

//Create Supabase client with service role key (for backend operations)
export const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Create Supabase client for user operations (with user's JWT)
export const createUserClient = (accessToken: string) => {
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// import { createClient } from "@supabase/supabase-js";

// export const supabase = createClient(
//   process.env.SUPABASE_URL!,
//   process.env.SUPABASE_SERVICE_ROLE_KEY!,
//   {
//     auth: {
//       autoRefreshToken: false,
//       persistSession: false,
//     },
//   },
// );

// // ✅ User-scoped client (RLS applies)
// export const createUserClient = (accessToken: string) => {
//   return createClient(
//     process.env.SUPABASE_URL!,
//     process.env.SUPABASE_ANON_KEY!, // ✅ CORRECT
//     {
//       global: {
//         headers: {
//           Authorization: `Bearer ${accessToken}`,
//         },
//       },
//       auth: {
//         autoRefreshToken: false,
//         persistSession: false,
//       },
//     },
//   );
// };
