# Changelog

## 1.1.0

Requires Obsidian 1.13 or later.

### Fixed

- Callouts show their colors again. Obsidian 1.13 changed the color format; existing callouts are converted automatically, and the original file is backed up.
- Names with uppercase letters or spaces now work. They are saved the way Obsidian reads them (#1).
- Saving no longer deletes other CSS in `custom-callouts.css`.
- Names in non-Latin scripts are no longer lost.
- Saving works when the vault has no snippets folder.

### Added

- Search in the callout window, and click a callout to copy its template.
- A starting set of 36 callouts, with the CSS snippet turned on automatically.
- A warning in the settings when the snippet is turned off.
- Icon preview, and checks for missing icons and duplicate or invalid names.
