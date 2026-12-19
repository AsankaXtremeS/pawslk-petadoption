# Agent guidelines for PawConnect

Rules for AI coding agents working in this repository.

## Coding best practices

Always follow good coding practice, not just "code that works".

- Read the surrounding code first and match its patterns, naming and folder structure. Reuse existing helpers (`src/lib`, `src/hooks`, `src/utils`) instead of writing new ones.
- Keep changes focused on the task. Don't refactor or reformat unrelated code in the same change.
- Use clear, descriptive names. Keep functions small enough to read in one go, and avoid duplicating logic.
- Use TypeScript types properly. Avoid `any`, and don't silence errors with `@ts-ignore` or `as unknown as`.
- Handle errors and loading states. Never swallow an error silently unless doing so is intentional and commented.
- Write comments that explain *why*, not what the code already says.
- Before finishing, run the typecheck (`npx tsc --noEmit -p tsconfig.app.json`), `npm run lint`, `npm test` and `npm run build`, and fix what they report.

## Security

Think about security in every change. This is a public repository with real user data.

- **Secrets:** never commit keys, tokens or passwords. Only `VITE_` publishable values may reach the browser. Server-only secrets stay in Vercel or Supabase environment variables.
- **Database:** every table needs Row Level Security. Never trust the client: check ownership and admin rights in RLS policies or RPCs (the `x-user-token` pattern), not only in the UI. Migrations are additive, and the owner backs up and applies them.
- **User input:** validate on the server as well as the client. Escape anything put into HTML. Use `dangerouslySetInnerHTML` only for JSON-LD or HTML already escaped by our own code, never for raw user content.
- **Links and URLs:** use `rel="noopener noreferrer"` with `target="_blank"`. Check slugs, IDs and redirect targets against an allow-list or pattern, and never redirect to a URL taken from user input.
- **Uploads:** check file type and size, and upload through the existing Cloudinary flow.
- **Personal data:** don't log or expose phone numbers, emails or tokens. Only return the columns the page needs.
- **Dependencies:** don't add a package without a clear need. Prefer well-maintained ones, and pin versions through the lockfile.
- If a request would weaken security, for example by turning off RLS or exposing a secret, stop and explain the risk before doing it.

## Tests

Write tests only for behaviour that would cause real damage if it broke.

- **Test:** routing and redirects, SEO output (meta tags, canonical, sitemap), data parsing and transformation, auth and permission logic, and bug fixes where the bug could come back.
- **Don't test:** button or label changes, copy and translation text, styling and layout, or that a component renders some markup.
- Keep new tests few and focused. One test that checks the real outcome is better than several that restate the implementation.
- Before adding a test, ask: "Would this catch a bug a user or Google would notice?" If not, skip it.

## React components

Split components by meaning, not by size.

- A component should be a meaningful piece of UI with its own purpose, for example `ArticleCard`, `ShareButtons` or `RelatedArticles`.
- Don't create many tiny components (a wrapper for one `<span>`, a "read more" link, a date line) just to shorten a file. Keep that markup inline in the component that uses it.
- Extract a component when it is reused in more than one place, or when it has its own state or logic.
- Prefer one clear component with a prop (for example `featured`) over several near-identical small ones.
- Keep page files readable top to bottom. A page with a few meaningful sections is better than one spread across many single-use helpers.
