---
'@pongpakbn/auth': patch
---

saveAvatar posts to the hub's /api/profile/ with the trailing slash. The Workspace redirects /api/profile, and a cross-origin preflight cannot follow a redirect, so the picture could not be saved from a project.

