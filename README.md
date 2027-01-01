# CalloutX

An Obsidian plugin to view, add and edit custom callouts: name, color and icon.

## Features

- Browse your custom callouts with their icons and colors, and search them by name or icon.
- Click a callout to copy its template, ready to paste into a note.
- Add, edit and delete callouts from the plugin settings.
- Starts with a set of 36 callouts.

## Installation

1. Open **Settings → Community plugins** and turn on community plugins.
2. Select **Browse** and search for **CalloutX**.
3. Install the plugin and enable it.

CalloutX requires Obsidian 1.13 or later, on desktop.

## Usage

- Run **CalloutX: Show callout icons** from the command palette to see your callouts and copy one.
- Open **Settings → CalloutX** to add, edit or delete callouts.

Icon names come from [Lucide](https://lucide.dev/icons/). Obsidian may not include the most recent ones; the form tells you if an icon is missing.

Obsidian reads callout names in lowercase, with hyphens instead of spaces. CalloutX saves them the same way: a callout named `My Note` is saved as `my-note`, and both `> [!My Note]` and `> [!my-note]` work.

## Where callouts are stored

Callouts are saved in the CSS snippet `custom-callouts.css`, in your vault's snippets folder. CalloutX creates the snippet and turns it on the first time it runs. If you turn it off later, your callouts lose their style; you can turn it on again from the plugin settings.

You can also edit the file by hand:

```css
.callout[data-callout="your-callout-name"] {
    --callout-color: #41c96c;
    --callout-icon: icon-name;
}
```

CalloutX changes only the rules in this form and leaves any other CSS in the file as it is.

## Updating from 1.0.0

Obsidian 1.13 changed the format of callout colors, and callouts made with CalloutX 1.0.0 lost theirs. Version 1.1.0 converts them the first time it runs. The original file is kept in the plugin folder as `custom-callouts.backup.css`.

## Development

```sh
npm install
npm test
npm run build
```

## Support

Please report problems and suggestions in the [GitHub issues](https://github.com/br4in/calloutX/issues).
