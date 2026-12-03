# Setting up a shop for a new client

The client owns every account. You are invited as a helper and removed at the end.

## Before you start
- [ ] Deposit received (docs/PRICING.md)
- [ ] From the client: shop name (14 letters or fewer), logo, WhatsApp number, address, opening hours, delivery areas and fees, shoe photos and prices
- [ ] An email address the client controls and will keep. All accounts use it, with two-step sign-in on.

## 1. The client makes the accounts (sit with them, 30 minutes)
1. GitHub: free account.
2. Supabase: new organisation and project, region **Frankfurt (eu-central-1)**, next to where the site runs. Duka: Free. Duka Pro: Pro, with their card.
3. Vercel: Pro, with their card, signed in with their GitHub.
4. Domain at a local registrar, in the client's name.
5. They invite you: GitHub (collaborator), Supabase (developer), Vercel (member; a paid seat may cost extra, so check first).

## 2. Copy the code
Make an empty **private** repository in the client's GitHub, then:
```
git clone https://github.com/bubaa002/market.git client-shop
cd client-shop
git remote set-url origin https://github.com/CLIENT/REPO.git
git push -u origin main
npm install
```

## 3. Database
```
npx supabase login
npx supabase link --project-ref PROJECT_REF
npx supabase db push
```
In Supabase:
- Authentication > Sign In / Providers: turn **off** "Allow new users to sign up".
- Authentication > Attack protection: turn on leaked password protection (Pro).
- Advisors > Security: nothing red.

Do **not** run `supabase/seed/demo.sql` for a client.

## 4. Keys
Copy `.env.example` to `.env.local` and fill it in. Put the same values in Vercel > Settings > Environment Variables, marking `SUPABASE_SECRET_KEY` and `CRON_SECRET` as sensitive. Never commit `.env.local`.
```
npm run setup:store -- --owner owner@email.com --name "Shop name"
```
It prints the owner's first password once. Give it to them in person.

## 5. Put it online
1. Vercel > Add project > the client's repository. The keys must be there before the first build.
2. Add the domain in Vercel and set the DNS records it shows at the registrar.
3. Set `NEXT_PUBLIC_SITE_URL` to the final address and deploy again.

## 6. Fill the shop
Sign in at `/duka` with the owner. Follow the checklist on the first screen, then add the shoes (a CSV is fastest; photos go in afterwards).

## 7. Check
```
npm run check:launch
```
Everything must be ✓. Then, on a real phone: order a shoe, send the WhatsApp message, confirm the order in `/duka`, see the stock go down, track the order, cancel it.

## 8. Hand over
- [ ] Second half paid
- [ ] Owner changed their password in front of you
- [ ] Owner added one shoe alone, without help
- [ ] docs/OWNER-GUIDE.md given
- [ ] The client is owner of GitHub, Supabase, Vercel and the domain
- [ ] New secret key made in Supabase and put in Vercel; your copy of `.env.local` deleted
- [ ] You removed yourself (unless they pay for care)

## Later
- **Upgrade to Pro:** set `STORE_PLAN=pro`, run `npm run setup:store`.
- **Forgotten password:** `npm run setup:store -- --owner EMAIL --reset-password`
- **Supabase says paused (free plan):** open the project in Supabase and press Restore.
- **Get new features:** `git remote add product https://github.com/bubaa002/market.git`, `git fetch product`, `git merge product/main`, `npx supabase db push`, test, push.
