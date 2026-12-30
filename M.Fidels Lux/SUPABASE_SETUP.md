# Supabase setup

This project uses Supabase for:

- Shared product catalog
- Customer order submission
- Admin email/password login
- Order management
- Admin-only product editing

## 1. Create the project

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run the complete `supabase-schema.sql` file.

The SQL creates products, orders, order items, admin authorization, row-level
security policies, the product image storage bucket, and the public order
submission function. The function calculates prices from the database, not
from customer-submitted cart totals.

## 2. Create the admin account

1. Open Supabase **Authentication → Users**.
2. Add your admin email and a strong password.
3. Copy the new user's UUID.
4. Run this SQL, replacing the email:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where email = 'your-admin-email@example.com';
```

The admin page checks this table. An authenticated account that is not listed
will not receive admin access.

## 3. Connect the website

Open `supabase-config.js` and paste:

- The project URL
- The anon/public key

Never paste the service-role key into a browser file.

The admin can now upload JPG, PNG, WebP, or GIF product photos up to 5 MB.
Photos use the public `product-images` bucket created by the schema.

## 4. Publish

Publish the folder through Netlify or another static host. The `netlify.toml`
file includes security headers and caching rules.

## 5. Test

1. Open `admin.html` and sign in.
2. Add or edit a product.
3. Open `index.html` and place a test order.
4. Return to `admin.html`, refresh, and confirm the order appears.
5. Update the order status.

The order form remains connected to WhatsApp for direct customer contact.
Until Supabase credentials are configured, customer order details are sent as a
prefilled WhatsApp message instead of being stored in the shared admin dashboard.
