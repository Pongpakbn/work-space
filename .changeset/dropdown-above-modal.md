---
"@pongpakbn/tokens": patch
---

Raise `layer.dropdown` from 100 to 500, the popover layer. Select, Combobox and DropdownMenu portal their lists to `<body>`, so inside a Modal (400, overlay 300) the list opened behind the dialog. Lists now open above the modal that holds them, like the DatePicker calendar already did. Toasts (600) and tooltips (700) stay above.
