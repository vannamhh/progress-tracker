# ProgressTracker

An Obsidian plugin that shows the task progress of the current note in the sidebar and moves its card on your Kanban boards, for people who plan their work in Markdown notes.

![Sidebar view showing 89% and 8/9 tasks for the open note](Screenshot.jpg)

Listed in the [Obsidian community plugin directory](https://community.obsidian.md/plugins/progress-tracker), with 7,503 downloads as of 2026-12-23 ([source](https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugin-stats.json)).

## Features

- Progress bar, percentage and completed/total task count for the active note. Tasks inside code blocks are ignored.
- Updates the note's `status` property as tasks are completed, and sets a `finished` date at 100%.
- Moves the card that links to the note to the matching column of a Kanban board.
- Can add notes that contain tasks to a board you choose.
- Can map each Kanban column to a checkbox state such as `[/]` or `[-]`.
- Theme colors, a preset color scheme, or custom colors and thresholds.

## Requirements

- Obsidian 1.1.0 or later.
- The [Dataview](https://github.com/blacksmithgu/obsidian-dataview) plugin, installed and enabled. Without it the sidebar shows "Dataview not available".
- Optional: the [Kanban](https://github.com/community-archive/obsidian-kanban) plugin, if you want to use boards.

## Installation

From Obsidian:

1. Open **Settings → Community plugins** and turn on community plugins.
2. Select **Browse** and search for "ProgressTracker".
3. Install and enable the plugin.

Manually:

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/vannamhh/progress-tracker/releases/latest).
2. Copy them to `<vault>/.obsidian/plugins/progress-tracker/`.
3. Reload Obsidian and enable the plugin in **Settings → Community plugins**.

## Usage

### Track a note

Write tasks as list items with a checkbox. The `-`, `*` and `+` list markers all work:

```markdown
- [ ] Open task
- [x] Completed task
```

The view opens in the right sidebar and updates when you open a note or change its tasks. If you close it, use the **Progress Tracker** ribbon icon to open it again.

### Note properties

These updates are on by default and change the properties of notes that contain tasks:

| Progress | `status` | `finished` |
| --- | --- | --- |
| 0% | `Todo` | removed |
| 1–99% | `In Progress` | removed |
| 100% | `Completed` | today's date |

You can change the status labels in the settings. Turn off **Auto-update metadata** to stop all property updates. Card moves have their own setting, **Update Kanban boards**.

### Kanban boards

A card belongs to a note when it links to it, for example `- [ ] [[My note]]`. When you open the note or change its tasks, the plugin moves the card to the column whose name matches the note's status, or to the closest match.

A file is treated as a board if either of these is true:

- Its `kanban-plugin` property is `basic`.
- It has at least two level-2 headings that contain common column names, such as `Todo`, `In Progress` or `Done`.

Notes with "kanban" in their path are not moved or added as cards.

To add notes to a board automatically, turn on **Auto-add files to Kanban board**, then choose the board and column. When a target board is set, only that board is updated. Otherwise, the plugin checks every board in the vault.

### Custom checkbox states

Turn on **Enable custom checkbox states** to count states other than `[ ]` and `[x]` as unfinished tasks, and to set a checkbox state for each column. The default mapping is:

| Column | State |
| --- | --- |
| Todo | `[ ]` |
| In Progress | `[/]` |
| Complete | `[x]` |
| Done | `[x]` |

These options become available:

- **Enable Kanban card checkbox sync** updates a card's checkbox when you drag it to another column.
- **Auto-sync checkbox states on Kanban open** updates every card on a board the first time you open it in a session.
- **Protect custom checkbox states from Kanban normalization** restores mapped states that the Kanban plugin changes to `[x]`. It needs card checkbox sync.

Cards without a checkbox, such as `- [[My note]]`, keep their text and do not get one.

### Troubleshooting

Turn on **Show debug info** to see the task counts in the sidebar and detailed logs in the developer console. The settings page also shows whether Dataview was found. Report problems in [GitHub issues](https://github.com/vannamhh/progress-tracker/issues).

## Changelog

- **1.5.5** (2026-12-25):
  - Fixes card text being lost when custom checkbox states were synced on cards without a checkbox, such as `- [[My note]]`.
  - Keeps edits made to a board while the plugin is moving or adding a card.
  - Counts only real checkboxes as tasks, not links such as `- [[My note]]` or `- [text](url)`. Tasks with `*` and `+` list markers now count too.
  - Turning off **Auto-update metadata** now stops all changes to `status` and `finished`. The Kanban settings are always visible.
  - Shows the progress bar on screens up to 600px wide.
- **1.5.4** (2026-02-09): Skips updates for notes without tasks and removes verbose logging.
- **1.5.3** (2026-02-09): Keeps the existing `status` of notes that have no tasks.
- **1.5.2** (2026-02-09): Leaves code blocks out of the progress bar count.
- **1.5.1** (2026-01-18): Splits the source into modules.
- **1.5.0** (2025-12-04): Opens a single view, in the right sidebar instead of the left.

Earlier versions are on the [releases page](https://github.com/vannamhh/progress-tracker/releases).

## Author

Hoang Nam (https://github.com/vannamhh)

This project started from the [Obsidian sample plugin](https://github.com/obsidianmd/obsidian-sample-plugin).

## License

[GPL-3.0-only](LICENSE)
