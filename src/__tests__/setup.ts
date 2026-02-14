import { vi } from "vitest";

// Set required env vars for tests
process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
process.env.VOYAGE_API_KEY = "test-voyage-key";
process.env.SUPABASE_URL = "https://test.supabase.co";
process.env.SUPABASE_ANON_KEY = "test-anon-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";

// Suppress console.error in tests (pipeline logs errors)
vi.spyOn(console, "error").mockImplementation(() => {});
