# Where2Meet client

The Next.js 16 app behind where2meet.org. It deploys to Vercel with `client` as the project root.

## Run it

```bash
npm ci
cp .env.example .env.local   # then fill in the keys
npm run dev                  # http://localhost:3001
```

The app talks to the API in `../server`. Start that first (see `../server/docs/DEPLOYMENT.md` and `../server/docker-compose.yml`).

## Check it

```bash
npm run type-check
npm run lint
npm test
npm run build
```

CI runs the same four steps on every change under `client/`.

## Where things live

- `src/app/`: routes, layouts and API routes. The `/api/auth` and `/api/users` routes forward to the API with the visitor's cookies.
- `src/features/`: one folder per product area (meeting, blog, nyc-map, auth, and others).
- `src/content/`: blog posts and place data.
- `META/architecture/` and `META/UIUX/`: architecture and design notes.
- `docs/`: SEO, content and writing rules for the blog.
