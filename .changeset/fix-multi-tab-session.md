---
'@pongpakbn/auth': patch
---

Fix being signed out, and then unable to sign in, when a second tab opens the same project. Requests that carry the same refresh token now share one refresh instead of each spending it (the provider treats a second use as theft and ends the session), and a refused refresh no longer clears the cookies a parallel request has just rotated. Each login attempt now keeps its own transaction cookie, so two tabs signing in at once no longer overwrite each other's state and fail the callback with `error=session`.
