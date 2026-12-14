# MUDH-TMS

## Persistent Quick Login

PIN, Pattern, and platform biometric login are verified by the `quick-login-auth`
Supabase Edge Function. The function issues a one-time Supabase authentication
token after successful verification, so quick login can create a session after
the user has signed out. Local storage only remembers which methods were
enrolled; it is not used as proof of identity.

Before enabling Quick Login in production:

1. Apply the database migration with `supabase db push`.
2. Configure `QUICK_LOGIN_RATE_LIMIT_PEPPER` as a long, randomly generated
   secret using `supabase secrets set`. Never commit or expose this value.
3. Set `QUICK_LOGIN_ALLOWED_ORIGINS` to the exact comma-separated application
   origins, for example `https://mudhtms.pages.dev`. The checked-in defaults
   also allow localhost for development.
4. Deploy the function with `supabase functions deploy quick-login-auth`.

The Supabase Edge Runtime must also provide `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY`; the service-role key must remain server-side.
Passkeys use WebAuthn and are bound to the exact origin and RP ID, so enroll
them from the production origin where they will be used.
