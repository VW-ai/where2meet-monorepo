# Where2Meet monorepo

Two independent npm packages in one git repo, with no npm workspaces: each package has its own `package.json`, `package-lock.json` and `node_modules`. Run npm commands inside the package directory, or through the root `npm run *:client` / `*:server` shortcuts.

`client/` is the Next.js app, deployed on Vercel with project root directory `client`. `server/` is the Fastify and Prisma API, deployed on Railway with service root directory `server` (its Dockerfile and `railway.toml` live there). Server development principles are in `server/META/CORE/REGULATION.md`; client docs are in `client/README.md` and `client/META/`.

## Rules

- Git hooks are installed once at the root (`npm install` here runs husky). `.husky/pre-commit` runs lint-staged, which uses each package's own config.
- CI is path-filtered: `.github/workflows/client-ci.yml` runs for `client/**`, `server-ci.yml` for `server/**`.
- Server deploys to Railway are manual: run `Server CD Production` on `main` with `confirm=deploy`. There is no staging environment, so a server deploy goes straight to users.
- Keep commits scoped to one package where possible, and prefix messages with `client:` or `server:` when it helps, so each package's history reads on its own.
