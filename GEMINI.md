# GYMSOCIAL — Project Guidelines & AI Rules

## Gym subscriptions are intentionally paused

V1 uses Follow, informational gym plans and enquiries. Preserve subscription code, migrations, tests and data. Do not remove them as dead code or re-enable them as unfinished work. See [the product decision](docs/gym-subscriptions.md).

## 1. Project Overview & Stack
- **Framework:** React Native (0.81+) with Expo (SDK 54) & Expo Router
- **Language:** TypeScript (Strict mode, avoid `any`)
- **Backend & Database:** Supabase (`@supabase/supabase-js`)
- **Animations & 3D:** `react-native-reanimated`, Three.js (`@react-three/fiber`, `expo-three`)
- **Icons & Assets:** `@expo/vector-icons`, `expo-image`, `expo-linear-gradient`

---

## 2. React Native & Mobile Constraints
- **Native-First Primitives:** Never use Web DOM APIs (`window`, `document`, `localStorage`, `div`, etc.). Always use React Native components (`View`, `Text`, `Pressable`, `ScrollView`, `FlatList`).
- **Safe Area Insets:** Never hardcode fixed status bar or bottom bar heights. Always leverage `useSafeAreaInsets()` from `react-native-safe-area-context`.
- **Keyboard Handling:** Wrap input forms in `KeyboardAvoidingView` with `ScrollView(keyboardShouldPersistTaps="handled")` to prevent UI cutoffs on physical devices.
- **Storage:** Use `@react-native-async-storage/async-storage` for local persistence.

---

## 3. Data Flow & Supabase Architecture
- **Service Layer Pattern:** Keep UI components decoupled from database logic. All Supabase queries, auth methods, and data mutations must reside in `src/services/` (e.g. `auth.service.ts`, `profile.service.ts`, `fitness.service.ts`).
- **Type Safety:** Maintain matching TypeScript interfaces for database tables and RPC responses in `src/types/`.
- **Environment Variable Hygiene:** Never hardcode API keys, Supabase URLs, or project secrets in source files as fallbacks. Always read from `process.env.EXPO_PUBLIC_*` and manage credentials strictly via `.env` and CI secrets.
- **Error & Edge-Case Handling:**
  - Wrap async database operations in `try / catch` blocks.
  - Return informative errors or fallback gracefully rather than leaving screens in infinite loading states.
- **Forward-Only Database Migrations:** Never edit existing/applied migration files in-place to rollback or alter schema. Always create a new timestamped migration file (`YYYYMMDDHHMMSS_<description>.sql`) so `supabase db push` reliably detects and applies the changes.

---

## 4. UI/UX & Design Standards
- **Aesthetic:** Light-mode first, premium fitness app aesthetic (consistent Light background `#000000`/`#121212`, energetic accents, sleek card borders, and subtle gradients).
- **State Completeness:** Every screen/feature must support all 3 vital states:
  1. **Loading State:** Smooth activity indicator or skeleton.
  2. **Empty State:** Helpful illustration or message with a clear CTA.
  3. **Error State:** Friendly message with an action to retry.
- **Touch Targets:** Ensure interactive elements (buttons, icons, tabs) have a minimum touch area of 44x44 points.

---

## 5. Code Quality & AI Behavioral Rules
- **Focused Changes:** Modify only the files and functions directly requested. Do not rewrite unrelated components or remove existing comments/docstrings.
- **Preserve Working Logic:** When refactoring, ensure existing features (like Expo Router navigation or existing hooks) remain intact.
- **Explicit Git Permissions:** Never run `git push` or create unrequested commits without explicit user approval. Always show the diff and confirm before pushing to any remote branches.
- **Concise & Actionable Output:** Keep explanations clear and link directly to affected files.
- **Minimize Shell Commands & Avoid Permission Fatigue:** Never use terminal/shell commands (`run_command`, inline `node -e`, `powershell`) to inspect files, images, or metadata when native agent tools (`view_file`, `grep_search`, `find_by_name`, `list_dir`) can do so without prompting. Reserve terminal commands strictly for essential operations (e.g. running tests, type-checking, or dev server commands).
