# STRYDE shoe shop

An online shop for **one shoe business**, with its own owner area (`/duka`, Swahili and English). Every client gets their own copy, database and accounts; nothing is shared between shops. One business can list several locations (Duka Pro). Next.js on Vercel, database, login and photos on Supabase. Orders are finished on WhatsApp.

```
npm install
npm run dev        # http://localhost:3500 with sample data, no accounts needed. Owner area: /duka, password "demo"
npm test           # database rules and helpers, run in a real Postgres engine
npm run lint
npm run build
```

Without Supabase keys the site runs on sample data in memory (development, or `DEMO_MODE=1`). Without keys in production it refuses to serve a shop. If any key is set it never uses sample data.

| Where | What |
|---|---|
| `supabase/migrations` | Tables, security rules and every function the site calls |
| `lib/db.ts` | The only door to the database: `asVisitor`, `asServer`, `asStaff` |
| `lib/actions.ts`, `lib/duka-actions.ts` | What shoppers and shop staff can do |
| `components/duka` | Owner area |
| `docs/HANDOVER.md` | Selling it to a new client, step by step |
| `docs/PRICING.md` | The two plans and the rules that protect you |
| `docs/OWNER-GUIDE.md` | One page for the owner |

The plan (`duka` or `pro`) is stored in the database. Change `STORE_PLAN` and run `npm run setup:store` to upgrade.
