---
'@pongpakbn/auth': minor
---

Change the profile picture from inside a project. Supabase does not let a project's OAuth token edit the account, so the project sends its token to the Workspace (`POST /api/profile`, CORS limited to registered project origins) and the Workspace saves the avatar for the token's owner: `handleAvatarRequest` in `@pongpakbn/auth/hub`, `saveAvatar` in `@pongpakbn/auth/browser`, and an `AvatarPickerDialog` to choose the cat. The project token route also accepts `?refresh=1` to swap in a fresh token so the new picture shows at once.
