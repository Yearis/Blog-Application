# NeXus — Frontend

This is the web client for NeXus, built with Next.js App Router, React 19, Tailwind CSS, and TanStack Query.

## Stack

- **Next.js 16.5.3** (App Router, Turbopack)
- **React 19.3.1**
- **Tailwind CSS v4** with custom light/dark theme variables (`Inter` font)
- **TanStack Query v5** for caching, background refetches, and infinite scrolling
- **Base UI / shadcn** primitives and **Lucide** icons

## Architecture

```mermaid
flowchart TD
    Layout["RootLayout (QueryProvider, AuthProvider, NotificationProvider)"] --> Nav["NavBar & SideBar"]
    Layout --> Pages["App Router Pages"]
    Pages --> Hooks["useApiData / useInfiniteApiData"]
    Hooks --> Api["apiFetch (cookies + X-XSRF-TOKEN)"]
    Api --> Backend["Spring Boot API"]
```

## Folder Overview

- `src/app/` — pages and routes (`/`, `/following`, `/history`, `/liked`, `/saved`, `/search`, `/post/...`, `/profile/...`, `/settings`, `/notifications`, `/appeals`, `/banned`, `/admin/...`)
- `src/app/sitemap.js` & `src/app/robots.js` — SEO sitemap and crawler rules
- `src/app/icon.svg` — favicon for browser tabs and search results
- `src/components/` — cards, forms, bars, menus, dialogs, `PostFeed`, `CommentSection`, `ProfileView`, `SelectDropdown`
- `src/context/AuthContext.jsx` — session state (`/api/users/me`), login refresh, logout + cache clearing
- `src/hooks/` — `useApiData` (`useQuery`) and `useInfiniteApiData` (`useInfiniteQuery`)
- `src/lib/` — `api.js`, `roles.js`, `formatDate.js`

## Environment Variables

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL="http://localhost:8080/blog-application"
# Optional: used by sitemap.xml and robots.txt in production
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

## Scripts

```bash
npm install      # install dependencies
npm run dev      # start dev server on http://localhost:3000
npm run build    # production build
npm run start    # run production build
npm run lint     # run ESLint
```
