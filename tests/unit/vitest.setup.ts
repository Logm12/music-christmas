import { vi } from "vitest";

// Allow importing `server-only` modules inside Node-based Vitest unit tests
vi.mock("server-only", () => ({}));
