# Sign-in and registration

## What exists

`/sign-in` (Username or email, Password) and `/register` (Username, Email,
Password, "Create account"). Both sit on the auth layout with the 3D desk.
Sign out is a button in the app bar. Sessions are an `aux_session` cookie.

## How a user reaches it

Any signed-out visit to a protected page redirects to `/sign-in` and returns
there after sign-in. A signed-in visit to `/sign-in` or `/register` redirects
to `/`.

## How to drive it

- Success: sign in as `verify_guest`; the URL becomes `/`.
- Error: a wrong password shows the alert "Wrong username, email or
  password." and keeps the URL.
- Return path: open `/admin/songs` signed out, sign in as `verify_host`, and
  land on `/admin/songs`.
- Reload: reload `/` while signed in and stay signed in.
- Rows: `SELECT username, role FROM users`, `SELECT count(*) FROM sessions`.

## What usually goes wrong

- Registration allows a burst of 3, then 1 per minute, per source IP, and
  `seed` spends 2 of them. Every browser behind Vite shares one IP. Sign in
  as the seeded users; register only when registration is the change.
- Registering does not start a session; the client logs in afterwards.
- A `401` on `/api/users/me` before sign-in is expected and logged to the
  console.
- Reduced motion shows the 3D desk's still frame; check both settings when
  the desk changes.
