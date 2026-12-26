// Shared code reads optional settings from the environment. A browser has none.
(globalThis as { process?: unknown }).process ??= { env: {} };
