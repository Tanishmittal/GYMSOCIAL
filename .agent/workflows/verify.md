---
description: Run full project verification (TypeScript + Lint)
---

1. Run TypeScript check:
   ```bash
   npx tsc --noEmit
   ```

2. Run ESLint:
   ```bash
   npm run lint
   ```

3. If any errors are found, fix them before proceeding.
   - For unused variables: remove them.
   - For type errors: fix the interface or mock data.
