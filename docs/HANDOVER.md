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
In Vercel: Storage > Create Storage > **Supabase**, region Frankfurt, connect it to the project for Production. Vercel then holds the Supabase keys, and **every production deploy sets up and updates the tables by itself**. It stops without changing anything if the database already belongs to something else.

Then in Supabase:
- Authentication > Sign In / Providers: turn **off** "Allow new users to sign up".
- Authentication > URL Configuration: Site URL = the shop's final address (not localhost), and add `https://THE-ADDRESS/duka` under Redirect URLs. **Without this, emailed links open localhost and fail on phones.**
- The owner's login: on your computer run `npm run setup:store -- --owner their@email.com` (keys in `.env.local`). It prints a link. Send it to the owner on WhatsApp; they open it and choose their own password. No email is needed. Lost or expired? Run it again with `--link`.
- Advisors > Security: nothing red.

## 4. Settings in Vercel
Settings > Environment Variables, Production:

| Name | Value |
|---|---|
| `STORE_PLAN` | `duka` or `pro` |
| `OWNER_EMAIL` | the owner's email from step 3 |
| `NEXT_PUBLIC_SITE_URL` | the shop's final address |
| `CRON_SECRET` | any long random text, marked sensitive |

Never set `SAMPLE_SHOP` or `DEMO_MODE` for a client. For the checks in step 7, keep a copy of the keys in `.env.local` on your computer and delete it at handover.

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
- **Upgrade to Pro:** set `STORE_PLAN=pro` in Vercel and redeploy.
- **Forgotten password:** the owner taps "Forgot password?" at /duka. Supabase's built-in email only reaches people in its own team and only a few an hour; if it doesn't arrive: `npm run setup:store -- --owner EMAIL --reset-password`
- **Supabase says paused (free plan):** open the project in Supabase and press Restore.
- **Get new features:** `git remote add product https://github.com/bubaa002/market.git`, `git fetch product`, `git merge product/main`, test, push.
