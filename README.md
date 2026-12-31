# Solid Geometry frontend

Arabic RTL student and admin site. Deploy this repo on Vercel. The API stays on the VPS.

## Local

```bash
npm install
npm run dev
```

Keep `VITE_API_URL=http://localhost:3000` in `.env`. Vite proxies API calls to the local backend.

## Vercel

1. Import `education-frontend`.
2. Framework: Vite. Build command: `npm run build`. Output: `dist`.
3. Add environment variable:
   - `VITE_API_URL` = `https://YOUR-API-DOMAIN`  
     Use the public HTTPS URL of the VPS backend. No trailing slash.
4. Deploy.

`vercel.json` sends every path to `index.html` so React Router routes such as `/admin` and `/g/G-XXXX` work.

The Vercel site is HTTPS, so the VPS API must also be HTTPS. After the Vercel URL exists, put that origin in the backend `CORS_ORIGIN` and `PUBLIC_ORIGIN`.
