# A1 Basket Customer App

## Customer sign-in

Customers can create an account with their name, email, and password or sign in
to an existing account. Passwords must be at least 8 characters.

Google sign-in is also available when configured:

1. Create a Google OAuth **Web application** client ID in Google Cloud Console.
2. Add the customer site's origins (for example, `http://localhost:5173` and the deployed customer site's origin) to **Authorized JavaScript origins**.
3. Set the same client ID in the backend deployment as `GOOGLE_CLIENT_ID`.
4. Create `customer/.env.local` with:

   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_oauth_web_client_id
   ```

5. Add the deployed customer origin to the Google OAuth client before deploying. Rebuild and redeploy the customer app after setting its Vite variable.

The Google client ID is public configuration; never put the backend JWT secret or other server secrets in a `VITE_` variable. The backend verifies Google ID tokens.

## Local development

```sh
npm install
npm run dev
```

The customer app is a separate Vite project. Run these commands from the `customer` directory.
