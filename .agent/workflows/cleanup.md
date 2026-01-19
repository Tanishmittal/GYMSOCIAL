---
description: Routine code cleanup and audit
---

1. Run Lint Auto-Fix:
   ```bash
   npm run lint -- --fix
   ```

2. Check for unused files:
   - Look for components not imported anywhere.
   - Look for standard React Native imports (`View`, `Text`) that should be `ThemedView`, `ThemedText`.

3. Verify Hardcoded Colors:
   - Search for hex codes (e.g., `#000`, `#FFF`) in `.tsx` files.
   - Suggest replacing with `useThemeColor`.
