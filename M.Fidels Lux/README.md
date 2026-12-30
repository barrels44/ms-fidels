# Ms Fidels Luxury website

A responsive static storefront with catalog search, category filters, a persistent
shopping bag, WhatsApp quote requests, and a browser-based catalog manager.

## Files

- `index.html` - storefront
- `styles.css` - storefront design
- `script.js` - catalog, filters, cart, and WhatsApp quote flow
- `catalog.js` - shared sample catalog used by the storefront and dashboard
- `supabase-config.js` - public Supabase project URL and anon key
- `supabase.js` - products, orders, login, and local fallback data layer
- `supabase-schema.sql` - database tables, security policies, and order function
- `SUPABASE_SETUP.md` - account setup and publishing checklist
- `admin.html` - catalog manager
- `admin.css` / `admin.js` - dashboard design and behavior
- `netlify.toml` - hosting and security headers

## Supabase setup

The project is ready for Supabase but is currently in local fallback mode because
no project credentials were provided.

1. Create a Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL editor.
3. Create an admin email/password in Supabase Authentication.
4. Add the admin's user ID to the `admin_users` table:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'your-admin-email@example.com';
   ```

5. Copy the project URL and anon/public key into `supabase-config.js`.
6. Publish the files.

The dashboard will then require the approved admin account. Customers can submit
orders without signing in. The admin can view orders and update their status.

See `SUPABASE_SETUP.md` for the complete setup guide.

## Catalog management

Open `admin.html` to add, edit, delete, or export products and review customer
orders. With Supabase configured, the dashboard supports admin sign-in, product
image uploads, shared catalog updates, and order status management. In local
fallback mode it stores changes in this browser only.

For a real production catalog:

1. Configure Supabase and create your admin account.
2. Sign in at `admin.html`.
3. Add product information and a photo; then save.
4. Publish the updated files.

When Supabase is configured, products and orders are shared across devices.
Without Supabase credentials, local mode is for testing only; the site is not
ready for shared catalog management or secure administration. The storefront
still routes customer order details directly to WhatsApp in local mode.

## Publish on Netlify

1. Create a Netlify account.
2. Drag this folder into Netlify Drop or connect a Git repository.
3. Set the publish directory to `.`.
4. Deploy.

The included `netlify.toml` applies caching and security headers.

## Connect a custom domain

1. Register `msfidelsluxury.com` with a domain registrar.
2. In Netlify, open **Domain settings** and add the domain.
3. Follow Netlify's DNS instructions.
4. Enable HTTPS after DNS propagation.

Domain registration and hosting accounts require your credentials and cannot be
completed from this workspace.
