# ARS Motors

E-Luna dealership site for Salem. The public and admin pages share the existing Next.js application. MongoDB Atlas stores the catalogue, offers, banners, stories, enquiries, analytics, and admin accounts. Cloudinary hosts photos uploaded through the admin dashboard.

## Local setup

Use Node.js 20.9 or later. Run `npm ci`, then copy `.env.example` to `.env` if you are setting up a new checkout.

Set `MONGODB_URI`, `MONGODB_DB_NAME`, `AUTH_SECRET`, and the Cloudinary credentials before starting the application. Generate a new `AUTH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

```powershell
npm run db:check
npm run db:push
npm run dev
```

`db:check` pings Atlas and Cloudinary. `db:push` creates the indexes required for unique logins, slugs, publication queries, and login rate-limit expiry.

## Create or rotate an administrator

Set `ADMIN_SEED_USERNAME` and `ADMIN_SEED_PASSWORD` in the local shell or `.env`. The username can be a short login name or an email address. Use a unique password from 12 to 128 characters. `ADMIN_SEED_NAME` is optional and controls the display name.

```powershell
npm run db:seed-admin
```

Open `/admin` and enter the username and password. Clear the seed password from the environment after creating the account. To replace an existing admin password, supply the new value and run `npm run db:seed-admin -- --rotate-password`. Rotation ends the user's existing sessions. For a one-time bootstrap from the old environment, use `npm run db:seed-admin -- --from-legacy-env`. It uses the configured `ADMIN_PASSWORD` with username `admin` unless explicit seed values are provided.

Auth.js uses JWT sessions for Credentials sign-in. Each protected read and mutation checks the MongoDB role and credential version. The database adapter remains on the Node.js side. Login attempts are limited in MongoDB so the limit applies across app instances.

## Migrate an existing SQLite snapshot

Place the saved SQLite file at `prisma/dev.db` or supply its path as an argument. The importer requires Python 3. It opens the source read-only and copies admins, enquiries, page views, vehicles, categories, offers, banners, and stories to Atlas. It preserves IDs and timestamps and verifies each imported record against the source. Running it again verifies matching records and stops at conflicts without overwriting edited records. Legacy user rows are archived separately from active Auth.js accounts.

```powershell
npm run db:migrate
# Optional explicit source
npm run db:migrate -- "D:/backups/ars-dev.db"
```

Existing local asset references keep their paths under `public/assets`. The importer sends any legacy story image binaries to Cloudinary and stores the resulting media metadata with the record.

## Manage the website

- Use **Vehicles**, **Categories**, **Offers**, and **Banners** to update catalogue content. Published banners edited in the dashboard appear before the existing vehicle slides.
- Use **Customer stories** to edit, reorder, publish, or hide delivery photos and testimonials. The homepage shows these sections when published content is available.
- Use **Enquiries** to review requests, filter by branch or status, add notes, update the showroom, and export CSV.
- Use **Website analytics** for recorded page views and acquisition sources.
- Upload JPEG, PNG, or WebP images up to 3 MB. The server validates and normalizes new files before sending them to Cloudinary. Public content reads use tagged caching, which admin edits invalidate.

Set the optional `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_FACEBOOK_URL`, or `NEXT_PUBLIC_YOUTUBE_URL` once the dealership confirms the destinations. Only configured destinations are shown. Use a country code without a leading plus for WhatsApp.

## Verification

```powershell
npm run typecheck
npm test
$env:NEXT_DIST_DIR='.next-build'
npm run build
npm run test:integration
```

The integration suite binds to loopback port 3100, uses a temporary `ars_qa_*` database and separate login, and uploads a disposable sample photo that it cleans up. Atlas credentials used for this suite need permission to create and remove the isolated test database. Test logs are under `test-results/`.

## Deployment

Set the Atlas, Cloudinary, and Auth.js environment variables in the hosting project. Use the public HTTPS origin for `AUTH_URL` and `NEXT_PUBLIC_SITE_URL`. Keep the SQLite file, credentials and generated files out of Git. The original UI snapshot is available at the `original-design` tag.
