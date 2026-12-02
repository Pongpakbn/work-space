# Asset provenance

This package contains the eight color cats approved in this chat: Marmalade, Mocha, Peaches, Domino, Pebble, Cloud,
Bluebell and Maple. It does not include the Marmalade expression set or the original monochrome illustration set.

Each cat was generated individually with the built-in image generation tool. The source illustration family was informed
by the tapered warm-ink approach in Niyam's Notionaly, but this color exploration was explicitly requested by the user
and is not the upstream project's strict monochrome style. No upstream showcase or reference-library artwork is shipped.

The approved transparent 1024 px WebP masters are preserved in `design/masters/`. `scripts/prepare-assets.mjs` exports
512 px WebP files at quality 90 while preserving the alpha channel. `design/asset-checks.json` records byte counts,
transparency and the circular crop check. The npm package includes only these eight optimized images in `assets/`.

Existing masters and earlier delivery files remain in the parent workspace's `icon-drafts/avatar-suite/color/`.
The package can be rebuilt and used independently of that directory; no source code imports parent-workspace files.
