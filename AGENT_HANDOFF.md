# Thriv — agent handoff

**Written:** 2026-10-26. **HEAD:** `1ddf644` (`main`, in sync with `origin/main`). **Live:** <https://thriv-five.vercel.app> (deploy `thriv-7j15si5j0-khubaibvalopro-8402.vercel.app`, READY, production, built from `1ddf644`).

This file is the fast, self-contained briefing for an agent picking up this repo cold. It is **not** a replacement for the two deeper documents — it points at them and corrects what has gone stale.

---

## 0. Read order

| Document | What it is | Trust level |
| :--- | :--- | :--- |
| **`AGENT_HANDOFF.md`** (this file) | Current orientation, rules, deploy reality, open work | Current as of `1ddf644` |
| `FIX_LOG.md` | Change log, batches B1–B13, root cause → fix → verification tables | Accurate through B13; **missing the last two commits** (§14) |
| `PROJECT_HANDOVER.md` | Deep human-facing handover: business profile, credentials, per-batch detail | Accurate through B13. **§6/§7 contain one claim that is now provably wrong** (§9) |
| `AGENTS.md` / `CLAUDE.md` | Harness + Next.js 16 rules | Current |
| `AUDIT_REPORT.md` | 2026-10-17 security audit findings | Historical only |
| `docs/design/shop.md` | Direction contract for the **uncommitted** shop redesign | Local-only work, see §7 |
| `docs/perf/region-ab.md` | Why functions moved to `sin1` | Current |

Where this file and `PROJECT_HANDOVER.md` disagree, **this file wins** — it was written later against a verified live deployment.

---

## 1. Snapshot

| Thing | Value |
| :--- | :--- |
| Repo (local) | `C:\Users\InaequoSolutions-PC\OneDrive\Desktop\hasan bhai project\thriv` |
| GitHub | `KhubaibAhmed0/Thriv`, branch `main` |
| Git identity | `KhubaibAhmed0` / `khubbiahmed@gmail.com` (this exact email matters — §9) |
| Live storefront | <https://thriv-five.vercel.app> |
| Admin | <https://thriv-five.vercel.app/admin> |
| Vercel project | `thriv` — project `prj_QQiuoHK6wEVcSVrzbQWKSDvKUa9t`, team `team_IJwcF3Bw7JVwJMnMRG0EPLzs` (`khubaibvalopro-8402`, Hobby) |
| Git integration | Connected to `KhubaibAhmed0/Thriv`; pushes to `main` deploy to production automatically |
| Supabase | project ref `bsprovqalduuagsagjxh`, region `ap-southeast-1` (Singapore) |
| Next.js | 16.4.2, App Router, Turbopack |
| Node on Vercel | 24.x |
| Functions region | `sin1` (set in `vercel.json`) |
| Active catalogue | **39 products** (31 legacy thrift denim + 8 image-pack anime listings) |
| Homepage grid | **3 cards**: back-view portrait, demon slayer portrait, Tanjiro studio shot |
| Working tree | **Dirty** — uncommitted shop redesign + untracked files (§7, §11) |

---

## 2. Business context (what the site is for)

- **Brand:** Thriv (`@thriv.pk`), Karachi, Pakistan. Owner: Hassan Raza ("Hasan Bhai"). Contact with the owner is by WhatsApp; there is no ticketing system.
- **Two product lines:**
  1. **Curated thrift denim** — branded 1-of-1 pieces (Zara, Bershka, Calvin Klein, H&M, Old Navy). Stock is always exactly 1, one fixed size, no restocks, individual waist × inseam measurements, condition graded `Premium` / `Excellent` / `Very Good`.
  2. **In-house anime graphic tees** — 240 GSM, sizes S–XL, batch stock.
- **Policies that are rendered in copy and must not drift:** flat **Rs 200** nationwide delivery; **all sales final** (no returns/exchanges, because 1-of-1). Payment methods: COD, bank transfer, EasyPaisa, JazzCash, card.
- Customer-facing business details (bank account/IBAN, WhatsApp number, Instagram) are documented in `PROJECT_HANDOVER.md` §2 and rendered on the site. Read them there rather than duplicating them here.

---

## 3. Architecture

- **Next.js 16 App Router** + React 19 + TypeScript (strict) + Tailwind v4 (`app/globals.css` carries the design tokens and most storefront CSS). Icons: `lucide-react`.
- **Supabase Postgres is the source of truth** for products and orders. Orders **fail closed**: an unreachable/unconfigured backend returns HTTP 503 rather than fabricating a confirmation. `data/products.ts` is a static seed used for local dev and by one smoke script; the live site reads the DB.
- **Admin auth:** Supabase Auth (email + password) plus an `admins` table membership check. TOTP MFA exists and is switchable, but is **currently disabled** (`lib/admin-mfa-config.ts` → `ADMIN_MFA_ENABLED = false`, owner request 2026-10-18). Page guards live in `proxy.ts` (Next 16 renamed `middleware.ts`); API routes self-guard via `lib/admin-auth.ts`. Both fail closed.
- **Checkout path:** `POST /api/orders` → Zod validation → Turnstile verification → honeypot → DB-backed rate limits → `place_order` RPC → returns `order_number` + an unguessable `public_token`. The confirmation page lives at `/order/[publicToken]`; sequential order numbers 404 there by design.
- **Caching (B10):** `/`, `/shop`, `/product/[slug]`, `/api/products` and the sitemap are ISR-cached for 60 s. **Any new code that writes products or stock must call `revalidateCatalog()` from `lib/revalidate.ts`** after success, or the site serves stale data for up to a minute. Direct DB edits (Studio/psql) heal within the window by design.
- **Images (B11):** uploads are resized server-side to ≤1600×2000 and re-encoded to WebP. `next/image` handles every smaller variant (AVIF first), with `minimumCacheTTL` of one year because storage objects are immutable UUID names. The remote allowlist in `next.config.ts` is pinned to the exact Supabase host, not `**.supabase.co`.
- **Security headers:** CSP, `frame-ancestors 'none'`, HSTS, `nosniff`, Referrer-Policy, Permissions-Policy, `X-Robots-Tag: noindex` on `/admin`, `/api/admin`, `/order` — all in `next.config.ts`.

### File map

```
app/
  page.tsx                    homepage — composes hero → HomeEdit → HomeCategories → grid → HomeStatement → HomeLook
  layout.tsx                  fonts, WhatsAppFAB, providers
  globals.css                 design tokens + storefront CSS (including all .home-* and .home-product-* rules)
  shop/page.tsx               catalogue (server-rendered, Suspense bridge for query state)
  product/[slug]/page.tsx     PDP (+ its own opengraph-image.tsx)
  cart, checkout, wishlist, about, faq, contact, order/[publicToken]/
  admin/                      page.tsx (orders dashboard), products/, products/new/, login/, orders/[orderNumber]/
  api/
    products/                 public catalogue (cached)
    orders/                   order creation; orders/[publicToken]/ lookup
    admin/auth/{login,logout,me,mfa/verify}
    admin/orders/…            list, detail, status
    admin/products/           POST is the ONLY writer that resizes images
    admin/products/[id]/      PATCH is JSON-only — see §11
  fonts/                      Anton + Inter (ttf + subsetted woff2); LibreCaslonDisplay-* is untracked (§7)
  sitemap.ts, robots.ts, opengraph-image.tsx, error.tsx, global-error.tsx, not-found.tsx

components/
  home/    HomeEdit, HomeCategories, HomeProducts, HomeStatement, HomeLook, HomeMedia
  shop:    ShopCatalog + ShopCatalog.module.css + ShopProductCard   ← the uncommitted redesign touches these
  storefront: Header, Footer, ProductDetailClient, CartProvider, CheckoutForm, WishlistProvider,
              OrderConfirmationClient, WhatsAppFAB, TurnstileWidget, ShopTheLook, ProductImage,
              CartPageClient, WishlistPageClient, ProductCard
  admin/   AdminOrdersListClient, AdminProductsListClient, OrderDetailClient, AddProductForm,
           AdminDropdown, AdminFeedback, AdminNavHeader
  ui/      Badge, CustomDropdown

lib/       admin-auth, admin-cookie, admin-mfa-config, admin-mfa, admin-ticket, admin-login-throttle,
           api-guard (Turnstile + honeypot + rate limits), supabase-env, supabase-server (service role,
           server-only), products-db, revalidate (revalidateCatalog), email (Resend), validation,
           admin-product-schema, audit, security-log, log, errors, order-errors, orderLabels,
           formatPrice, site-url, cart, useQuickAdd, currentProduct

data/      homepage.ts (homepage assets + grid selection), products.ts (static seed), shop.ts (untracked, §7)
types/index.ts
proxy.ts                    fail-closed /admin page guard
supabase/migrations/        9 SQL files, apply in filename order
security/attack-tests/      run.mjs (39 checks) + fixtures + TOTP helpers
scripts/                    check-admin-guard.ts, check-homepage.mjs, import-product-images.mjs, perf/region-ab.ps1
.github/workflows/ci.yml    typecheck → lint → build on push/PR
```

**Dead code still in the tree** (kept deliberately, do not treat as live): `components/home/HomeEditorial.tsx`, `components/HeroCarousel.tsx`, `components/BrowseShopSection.tsx`, `components/YouMayAlsoLikeRow.tsx`, `components/CategoryFilterRow.tsx`, and the `FeaturedDenim` export in `components/home/HomeProducts.tsx`. `components/ProductCard.tsx` is live only via `WishlistPageClient`.

---

## 4. Homepage composition (the area that keeps changing)

`app/page.tsx` renders, in order:

1. **Hero** — cutout photo (`homeAssets.hero`) on the circle art, CTA on the concrete block.
2. **Announcement strip** — four static strings.
3. **`HomeEdit`** — three-up edit strip (`homeAssets.edit[0..2]`), links to category-filtered shop URLs.
4. **`HomeCategories`** — three category cards (Layers / Denim / Graphic tees; "Layers" links to `/shop` because no sweatshirts are for sale).
5. **Explore products** — `selectHomeProducts()` → `HomeProductCard` grid.
6. **`HomeStatement`** — dark "Layer up." feature.
7. **`HomeLook`** — the closing dark navy panel, "The daily rotation."

### The grid selection contract (`data/homepage.ts`)

```ts
export const homeProductSlugs = [
  'minimalist-back-view-fashion-portrait',
  'minimalist-demon-slayer-studio-portrait',
  'tanjiro-anime-graphic-tee-studio-shot',
];

const homeGridExclusions = new Set([
  'tanjiro-kamado-water-breathing-sticker',      // B12 art placeholder
  'minimalist-one-piece-streetwear-portrait',    // B12 art placeholder
  'luffy-rising-sun-graphic-tee',                // duplicate print (see below)
  'luffy-anime-graphic-tee-studio-portrait',     // duplicate print
]);
```

`selectHomeProducts()` returns pinned-slug matches first (only when the product exists **and has a photo**), then falls back to the newest photographed pieces, then to photo-less pieces, and slices to `homeProductSlugs.length` — i.e. **the grid is exactly as long as the pinned list**. This has replaced the older "fill five slots" behaviour; the FIX_LOG B13 note describing the old behaviour is now stale.

**Layout:** the grid is 3 equal columns and **no longer has a wide first card**. The `wide` prop, the `.home-product-wide` rule and the `.home-product:nth-child(-n+2)` height override were all deleted in `1ddf644` — do not resurrect them unless the owner asks for a hero card again. Each card uses the 4/5 panel; at ≤767px the grid is 2 columns (so 3 cards render 2 + 1).

**Why the two Luffy listings are excluded (owner instruction):** the same print already leads the edit strip and the graphic-tee category card directly above the grid, so showing it twice more read as a duplicate. They **remain published** — `/shop` still lists 39 products and both product pages return 200.

---

## 5. Database

- **Migrations** (`supabase/migrations/`, apply in filename order on a fresh project):
  `20260920_initial_schema.sql`, `20260920_place_order_rpc.sql`, `20260921_products_storage.sql`, `20261017_b2_data_integrity.sql`, `20261017_b3_place_order_v3.sql`, `20261017_b4_data_truth.sql`, `20261017_b5_order_tracking.sql`, `20261017_b6_hardening.sql`, `20261018_security_hardening.sql`.
- **Never re-add the deleted legacy `supabase/schema.sql`** — it granted the anon key read access to every order (`USING (true)` on `orders`). Any SQL that does that again is a data breach.
- **Storage:** product photos live in Supabase Storage as UUID-named objects.
- **Expected test residue:** orders `THR-00009`–`THR-00016` exist as **cancelled** (attack/E2E tests, stock restored). `admins` holds exactly one row (`admin@thriv.pk`) plus one stray `admin_login_attempts` row from the owner's own typo. No probe users exist.
- **No automatic backups** on Supabase Free. The operator machine holds `SUPABASE_DB_PASSWORD`, so a periodic dump is possible; recommend it once real orders flow.

---

## 6. Secrets — never print, never commit

| Where | What |
| :--- | :--- |
| Vercel env (Production **and** Preview) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, (`RESEND_FROM_EMAIL` once a domain is verified) |
| Local dev | `.env.local` (git-ignored; same keys, minus `RESEND_FROM_EMAIL`) |
| Operator machine | `%USERPROFILE%\.config\thriv\operator.env` (`VERCEL_TOKEN`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`) and `%USERPROFILE%\.config\thriv\supabase-keys.env` |
| Vercel CLI session | `%APPDATA%\com.vercel.cli\Data\auth.json` — holds a short-lived `token` + `refreshToken`. Scripts may read it; **never echo it.** |

The admin password is **not** in the repo (it leaked once and was rotated 2026-10-17). It lives with the owner. `.env.example` carries the full key list with documentation.

`.vercelignore` must keep excluding `.next`, `node_modules`, `.git`, `.vercel` — that is what keeps CLI uploads at a few hundred KB.

---

## 7. Uncommitted work — read before touching git

The working tree is **dirty** and the dirty part is a **complete shop redesign that the owner has repeatedly said must not ship yet.**

| Path | Status |
| :--- | :--- |
| `app/shop/page.tsx` | modified |
| `components/ShopCatalog.tsx` | modified (~230 lines changed) |
| `components/ShopCatalog.module.css` | modified (~320 lines changed) |
| `components/ShopProductCard.tsx` | modified |
| `components/Header.tsx`, `components/Footer.tsx` | modified (shop overlay-header / white-footer variants) |
| `docs/design/shop.md` | modified (direction contract) |
| `data/shop.ts` | **untracked** (collection banner asset map) |
| `app/fonts/LibreCaslonDisplay-Regular.ttf` + `-OFL.txt` | **untracked** (locally hosted serif for the redesign) |
| `vaulttrade-repo-context-review-and-code-map.json` | **untracked, 8.7 MB** — unrelated local tooling dump (§11) |

**What it is:** the Ralph Lauren collection-page reference the owner supplied on 2026-10-21 — white catalogue ground, navy text, wide banner, serif headings, square-edged photos, a right-side filter drawer, 30-product initial grid. Scope is explicitly "localhost only"; the homepage and other routes keep their current design. It compiles: `tsc --noEmit`, `eslint`, and `next build` all pass with it in the tree.

**What is not done:** it has **never been visually verified**. `docs/design/shop.md` §Verification records that browser observation was blocked, and that earlier screenshot results belong to the superseded design. Do not claim it looks right.

**Rules while it is uncommitted:**

- Do **not** commit it, and do **not** run `vercel --prod` / `vercel` from this working directory — the CLI uploads the working tree, so it would ship the redesign. `git push` is safe because a Git deploy only sees committed files.
- Local `npm run build` and `npm run start` **do** include it, so anything you verify locally on `/shop` is the redesign, not production.
- CI (`.github/workflows/ci.yml`) checks out the committed tree, so it is unaffected by it.
- If you need to build/verify the committed state locally, use a clean copy (`git archive` of `HEAD`, plus `.vercel/project.json` if you intend to deploy from it) rather than stashing the owner's work.

---

## 8. Hard rules

1. **Minimal diffs that match surrounding style.** No refactors, no design or copy changes unless the owner asks. Customer-visible copy is tuned — do not casually reword it.
2. **Dependencies:** the only additions ever approved are `zod`, `sharp`, `server-only` (all present). Anything new: stop and ask.
3. **Never print, log or commit secrets.** Refer to them by env-var name.
4. **SQL:** show the exact statement before running it against the live database, and report affected rows afterwards.
5. **Catalogue writes must call `revalidateCatalog()`** (`lib/revalidate.ts`).
6. **Never weaken a security control to make a feature work.** That needs an explicit owner override — the MFA-off flag is the only one granted (2026-10-18).
7. **Never re-introduce "allow when unconfigured" fallbacks** in `lib/admin-auth.ts`, `proxy.ts`, or admin API routes. They must fail closed. Same for Turnstile and the rate limiters.
8. **Never set the admin cookie before TOTP verification** when MFA is on, and never trust `aal` claims from an unverified JWT.
9. **`useSearchParams()` in a client component requires a `<Suspense>` boundary** on its page or the static build fails (`ShopCatalog` does this via a query bridge).
10. **Verify before claiming.** `npm run build` (which includes TypeScript) before pushing; after pushing, wait for the deployment of *that exact commit* to reach READY and probe production. If the same check fails twice, stop and report — do not guess-fix.
11. **Document every change set** as a batch entry in `FIX_LOG.md` (root cause → fix → verification table) and keep the handover current.
12. **Image writes reuse the one resize chain** in `app/api/admin/products/route.ts` (`.rotate().resize({width:1600,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:82})`) or the bulk importer `scripts/import-product-images.mjs` (`--dry-run` first). Nothing else may write photos.

---

## 9. Deploy & verify (this is where the old docs are wrong)

### The corrected finding: `git push` works

`PROJECT_HANDOVER.md` §7 and the end of `FIX_LOG.md` claim that deploys are blocked because commits are authored by `khubbiahmed@gmail.com` while the Vercel team owner is `khubaibvalopro@gmail.com`, and that B12/B13 had to ship from a `git archive` copy.

**That is not what the deployment history shows.** Deployments whose `githubCommitSha` matches a commit authored by `khubbiahmed@gmail.com` are READY and were triggered by plain `git push`:

```
2026-10-24 03:46  READY  git  production  1ddf644   ← this handoff's HEAD
2026-10-23 17:20  READY  git  production  48d83af
2026-10-18 15:30  READY  git  production  0c3d68b
2026-10-18 15:00  READY  git  production  b840c61
2026-10-21 13:43  BLOCKED cli  production  (no commit)  ← the one that was blocked
```

The blocked deployment was a **CLI** upload, not a Git build. So: prefer `git push`, and only fall back to the archive route if a future push genuinely comes back blocked. Confirm the author before pushing with `git log --format='%ae' origin/main..HEAD`.

### Standard loop

```bash
git config user.name  "KhubaibAhmed0"          # must be this identity (§9)
git config user.email "khubbiahmed@gmail.com"
npm run typecheck && npm run lint && npm run build   # all three
git push origin main
# then wait for the deployment whose meta.githubCommitSha == your HEAD to reach READY
# then probe production (below) before reporting done
```

`git push` writes its progress to **stderr**, so PowerShell surfaces exit code 1 even on success — read the text (`0c3d68b..48d83af  main -> main`), not `$LASTEXITCODE`.

### Vercel CLI on this machine

The CLI (64.5.0) is **unusable without `CI=1`** — `vercel whoami` alone dies with `Worker timed out after 10 seconds` / `write EPIPE`:

```powershell
$env:CI="1"; $env:NO_UPDATE_NOTIFIER="1"
vercel whoami        # → khubaibvalopro-8402
```

Also: the stored access token in `%APPDATA%\com.vercel.cli\Data\auth.json` reads as `invalidToken` for direct API calls until the CLI refreshes it. Running `CI=1 vercel whoami` once fixes it for the session. If a read-only helper script suddenly returns HTTP 403 `invalidToken`, that is the cause — run the `whoami` refresh, then retry.

### Polling a deployment

```
GET https://api.vercel.com/v6/deployments?projectId=prj_QQiuoHK6wEVcSVrzbQWKSDvKUa9t&teamId=team_IJwcF3Bw7JVwJMnMRG0EPLzs&limit=8
Authorization: Bearer $TOKEN
```

Match on `meta.githubCommitSha`. The first poll can return the *previous* deployment, so filter by SHA rather than trusting index 0. `readyState: READY` + `target: production` is the bar.

---

## 10. Verification toolkit that actually works here

Headless Chrome works, but the storefront body uses `justify-between`, so tall viewports distort vertical layout. **Crop the element, don't trust full-page proportions.** Anchor URLs (`#hash`) render blank in this setup, and `next/image` is lazy, so an element below the fold captures as an empty grey panel unless you scroll it into view and wait for `naturalWidth > 0`.

Drop this in a scratch file, run with `node shot.cjs <url> <out.png> <width> [selector]`:

```js
const { spawn } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333, [url, out, wArg, selArg] = process.argv.slice(2);
const width = Number(wArg || 1440), sel = selArg || '.home-collection';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, `--window-size=${width},1200`, 'about:blank'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {} await sleep(500); }
    const t = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
    const ws = new WebSocket(t.webSocketDebuggerUrl);              // Node 22+ has a global WebSocket
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = new Map(); const events = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data);
      if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
      else events.push(m.method); };
    const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1200, deviceScaleFactor: 1, mobile: width < 768 });
    await send('Page.navigate', { url });
    for (let i = 0; i < 60 && !events.includes('Page.loadEventFired'); i++) await sleep(250);
    await sleep(2000);

    const rect = (await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()` })).result.value;
    if (!rect) throw new Error('selector not found: ' + sel);

    await send('Runtime.evaluate', { expression: `scrollTo(0, ${Math.max(0, Math.round(rect.y) - 200)})` });
    for (let i = 0; i < 40; i++) {                                 // wait for lazy next/image to decode
      const r = (await send('Runtime.evaluate', { returnByValue: true, expression:
        `(() => { const a = [...document.querySelectorAll('img')]; return [a.length, a.filter(i => i.complete && i.naturalWidth).length]; })()` })).result.value;
      if (r[0] && r[0] === r[1]) break; await sleep(250);
    }

    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
      clip: { ...rect, scale: 1 } });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log('saved', out, fs.statSync(out).size, 'bytes  rect=', JSON.stringify(rect));
  } finally { chrome.kill(); }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
```

For text checks, plain `fetch` is enough and survives ISR — the homepage is ISR-cached for 60 s, so check the `age` header if a fresh deploy still shows old markup. A brand-new deployment is never stale; only a redeploy of the same commit can be.

Local production run: `npm run start -- -p 3210` (`.env.local` is already configured; `next start` will refuse if a `next dev` on `:3001` is running, and a rebuild in place needs the old server stopped first).

---

## 11. Known gaps, debt and risks

**Functional gaps**

1. `PATCH /api/admin/products/[id]` accepts **JSON only** and there is **no product edit page**. Editing a price/description, or attaching photos to an existing row, needs a script. This is the single biggest admin-UI gap.
2. Prices and descriptions on the **8 anime listings are still placeholders** from the B12 import.
3. `/shop`'s default sort can still lead with the 31 photo-less legacy thrift pieces (grey tiles). The homepage no longer does.
4. `scripts/check-homepage.mjs` is **stale and fails on `HEAD`** — it asserts the five legacy slugs are returned, but the selection logic has required photos since B12/B13 and the fixture in `data/products.ts` has `images: []`. It was already failing before the last two commits; nothing runs it automatically (there is no `npm test`). Either fix it to the pinned-slug contract or delete it.
5. The grid's membership lives in **code** (`homeProductSlugs` in `data/homepage.ts`) while the products themselves live in the **DB**. Nothing warns you if a pinned slug is renamed or removed in Supabase — the grid quietly shrinks. If the owner reports "a card disappeared", check the slug first.

**Repo hygiene**

6. `vaulttrade-repo-context-review-and-code-map.json` — **8.7 MB, untracked, not gitignored**, sitting in the repo root. It is unrelated tooling output (a repo code map). Delete it or add it to `.gitignore`; standing risk is committing it by accident.
7. `graphify-out/` is a local knowledge-graph tool output and **is** gitignored.
8. `AGENTS.md` is rewritten by `next dev` on every run (the `<!-- BEGIN:nextjs-agent-rules -->` block). Committing it with your work keeps the tree clean; deleting the block only re-creates the diff.

**Infrastructure risks**

9. **Supabase Free has no automatic backups.**
10. **Supabase Free pauses after 7 days of zero activity.** An active store never hits it; if the shop goes quiet that long, unpause in the dashboard first. Data is never lost.
11. **Vercel Hobby is officially non-commercial.** A live store arguably is commercial; the compliant option is Pro ($20/mo). Nothing breaks on free at this scale — owner's call.
12. `security/attack-tests/run.mjs` — 39 checks. **While MFA is off, checks #25, #27–#29, #37 and the `aal1`-admin assertion in #32 fail by design.** Use a fresh `IP_OFFSET` per run; `teardown.mjs` must null `order_events.created_by` before deleting users or Supabase Auth returns 500.

---

## 12. Owner actions still outstanding

1. **Buy the domain** (`thriv.pk` or similar) — the one purchase that matters. Then: connect it in Vercel (set primary), verify it in Resend (SPF/DKIM), set `RESEND_FROM_EMAIL`, redeploy, run an end-to-end order test.
2. **Add the site link to the `@thriv.pk` Instagram bio** (once the custom domain exists).
3. **Paste real Cloudflare Turnstile keys** into Vercel — test keys are in place until then.
4. **Approve or abandon the shop redesign** (§7). It needs the owner's screenshots for a visual pass before it can ship.
5. Decide on the untracked 8.7 MB JSON (§11.6).
6. Optional: DB backup routine; Vercel Pro; re-enable admin MFA (`lib/admin-mfa-config.ts` → `ADMIN_MFA_ENABLED = true`, redeploy; first login then shows the enrolment QR).

---

## 13. Environment quirks on this machine

- The repo lives under **OneDrive**, which makes recursive filesystem scans slow and can flake `next dev` (Supabase calls fail sometimes; restarting `:3001` fixes it). Prefer targeted paths over `-Recurse` from the repo root.
- Only one `next dev` runs at a time; a second refuses to start.
- Stop a running `next start` before rebuilding in place.
- `gh` (GitHub CLI) is **not installed** — no way to inspect CI runs or open PRs from here.
- `git push` progress goes to stderr → PowerShell reports a failure exit code on success. Set `$env:GIT_TERMINAL_PROMPT="0"` so a missing credential fails fast instead of hanging on a prompt.
- Vercel CLI needs `CI=1` (§9).
- Scratch space: `C:\Users\InaequoSolutions-PC\AppData\Local\Temp\opencode\` (this is wiped between sessions — helper scripts there will not survive; the CDP snippet in §10 is the one worth keeping).
- Admin MFA is off, so `/admin` login is password-only right now.
- `RESEND_FROM_EMAIL` is unset, so customer sends are attempted, rejected (403) and logged; orders are unaffected and the confirmation page deliberately keeps WhatsApp-primary copy. `canDeliverCustomerEmail()` in `lib/email.ts` is the single gate that flips this.

---

## 14. Recent changes not yet in `FIX_LOG.md`

Both are committed, pushed and live. Write them up as the next batch entry (B14 or later) when you next touch the docs.

**`1ddf644` — "fix(home): keep the explore grid to three cards"** (2026-10-24)
- `data/homepage.ts`: `homeProductSlugs` repointed to the three image-pack pieces; `luffy-rising-sun-graphic-tee` and `luffy-anime-graphic-tee-studio-portrait` added to `homeGridExclusions`; slice changed from a fixed 5 to `homeProductSlugs.length`.
- `app/page.tsx`, `components/home/HomeProducts.tsx`: dropped the `wide` first card.
- `app/globals.css`: deleted `.home-product-wide` (both breakpoints) and the `.home-product:nth-child(-n+2) .home-media` height override.
- Verified locally (`:3210`) and in production: 3 grid cards, correct three slugs, no wide class, `/shop` still 39 products, both Luffy product pages 200, no `LibreCaslon` leakage.

**`48d83af` — "feat(home): rebuild the daily rotation and trim placeholder grid cards"** (2026-10-23)
- Rewrote `components/home/HomeLook.tsx` + its `.home-look*` CSS to match the owner's reference in Thriv's palette: navy panel, slate disc, pale ghost type behind the model cutout, three skewed rules, copy in a cream seal, pill CTA. The `h2` remains the accessible heading and doubles as the ghost type; customer-facing copy untouched.
- Stripes hidden at ≤767px; at ≤600px the seal becomes a cream card with the CTA beneath it.
- Also excluded two B12 art placeholders from the grid in that commit (superseded in scope by `1ddf644`).
- This push also carried seven earlier unpushed commits (ISR caching, image caps, B12 import, homepage image pack, docs) — production had been behind `origin/main` since 2026-10-18.

**Doc drift to fix when you write the entry:** `FIX_LOG.md`'s B13 tail says the grid fills with photographed products first and that the five legacy slugs still win when they have images — no longer true. `PROJECT_HANDOVER.md` §6/§7's blocked-deploy claim is also wrong (§9 here).

---

## Appendix — commands worth memorising

```powershell
# gates (all three must be clean before pushing)
npm run typecheck ; npm run lint ; npm run build

# local production render (committed tree + uncommitted shop redesign!)
npm run start -- -p 3210

# confirm the author identity Vercel expects
git log --format='%ae' origin/main..HEAD
git config user.email                    # khubbiahmed@gmail.com

# push (stderr carries the progress line; $LASTEXITCODE lies)
$env:GIT_TERMINAL_PROMPT="0"; git push origin main 2>&1 | Select-Object -Last 4

# Vercel CLI, always with CI=1
$env:CI="1"; $env:NO_UPDATE_NOTIFIER="1"; vercel whoami

# what is actually deployed right now
#   → GET /v6/deployments?projectId=prj_QQiuoHK6wEVcSVrzbQWKSDvKUa9t&teamId=team_IJwcF3Bw7JVwJMnMRG0EPLzs
#   → match meta.githubCommitSha to HEAD, require readyState READY + target production
```
