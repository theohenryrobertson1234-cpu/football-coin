# Project architecture
- Keep the existing root-level routes, game modules and components as the canonical app source; configure TanStack to use them instead of duplicating them under src, because existing screens already import this tree.
- All economy and payment actions must use the existing game/backend.ts wrappers; frontend reads and presentation must never write server-owned records.
- Stadium media must use an uploaded asset pointer and optional explicitly configured video slots; no video should be requested without a verified URL.
