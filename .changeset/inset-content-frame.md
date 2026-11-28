---
"@pongpakbn/ui": minor
---

- `Sidebar` covers a full app shell, so products stop hand-rolling their own side menu:

  - `SidebarItem` without `href` is a button (`onClick`) for items that open a panel or start a mode; new `disabled` (stays visible and named, cannot be activated) and `title`.
  - The current item gets an indicator bar in `nav.indicator`. There is one bar per sidebar and it slides from the old item to the new one when the current page changes (the sidebar stays mounted in a layout), with the active background fading in and the icon popping once. All on motion tokens, so reduced motion is instant.
  - `Sidebar` takes `action` (the view's primary button between the header and the items, hidden in the rail) and `collapseBelow` (`md`, `lg` or `xl`): an icon rail below the breakpoint and the full sidebar from it up, in CSS only, with tooltips in the rail. In the rail a `badge` becomes a dot on the icon.
  - New `SidebarBrand` (`icon`, `name`) for `header`: the product tile and name, the same in Workspace and every app; the name is visually hidden in the rail. With `collapseBelow`, the collapse toggle shows only where the full sidebar does.
- Inside a `SidebarFrame` (the sidebar, the content panel) and in sheets, drawers and dialogs, every scroll area gets a thin, faded scrollbar with no arrow buttons, just the thumb (darker on hover); scrolling is unchanged.
- New app frame, the Inset Content layout every workspace product uses: `SidebarFrame`, `SidebarInset`, `SidebarInsetHeader`, `SidebarTrigger` and `useSidebarFrame`.
  - `SidebarFrame` (`variant: 'default' | 'inset'`, `breakpoint`: `md`, `lg` (default) or `xl`). With `inset` the sidebar sits on the frame's subtle background without a border, and the content (`SidebarInset`) is a rounded, raised panel with a gap on the top, bottom and end, from the breakpoint up (flush below it). By default (`scroll="panel"`) the panel is exactly the viewport minus the gaps and scrolls itself, so its rounded corners always show; `scroll="document"` lets the window scroll instead.
  - Pass the sidebar as `sidebar` and the frame runs it: a sticky full-height column from the breakpoint up, a left drawer below it (closed again when an item is chosen), and the collapse state (`storageKey` remembers it on the device, `autoCollapseBelow` (default `xl`) starts it collapsed on narrower screens). A `Sidebar` inside follows the frame and drops its own toggle; `useSidebarFrame()` gives custom parts `collapsed` and `inDrawer`.
  - `SidebarInsetHeader` is the top of the panel, not a full-width top bar: sticky, the panel's background, `SidebarTrigger` (collapse or expand from the breakpoint up, open the drawer below it) and `title` at the start, actions (`children`) at the end.
  - The frame sets `--wds-sidebar-inset-height` (content area height: 100dvh while flush, the panel inner height when inset), `--wds-sidebar-inset-header-height` and `--wds-sidebar-inset-gap` for pages locked to the visible height.
- `SidebarGroup` takes `className` (for example `mt-auto` to pin settings to the bottom).
  - New CSS variable `--wds-nav-sidebar-rail-width` so a page can offset its content next to a fixed sidebar.
