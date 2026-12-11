---
"@pongpakbn/auth": patch
---

Hub: share one refresh exchange between requests that carry the same refresh token, so parallel tabs and prefetches no longer trip the provider's reuse detection or show a signed-in person as signed out. Email links of every type (`magiclink`, `invite`, `email_change`) are verified as their own type instead of as a signup, and unknown types are refused. `/auth/token?refresh=1` answers with the still-valid access token when the forced refresh cannot be done.
