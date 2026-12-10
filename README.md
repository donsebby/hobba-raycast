# Hobba for Raycast

Capture, check off and plan your Hobba tasks from Raycast.

## Commands

- **Quick Add Task** – type a task, it lands in your Inbox. Dates, times and repeats in the text are understood.
- **Add Task** – with project and notes.
- **Add Selection or Page as Task** – selected text becomes a task. In a browser the page comes along as a
  link; with nothing selected, the page itself becomes the task. Give it a hotkey.
- **Today** – Today, Inbox, Upcoming and Someday (switch with the dropdown). Check off, move to today, this
  evening, tomorrow or any day, set a reminder or deadline, edit title, note and tags, check off subtasks.
  `⌘I` shows notes and subtasks next to the list.
- **Today in Menu Bar** – how much is left for today, right in the menu bar. Click a task to check it off,
  `⌥`-click to open it in Hobba. It never starts Hobba by itself.
- **Search Tasks** – tasks and projects as you type.
- **Projects** – favorites and areas, each project's open tasks by section, add a task right into a project.

## Setup

Requires Hobba 1.17 or later for Mac. In Hobba open **Settings › Siri & Shortcuts › Connector for Claude** and
turn on **Direct access**. That's it – no Shortcut needed. If Hobba isn't running, the extension starts it in
the background.

## How it talks to Hobba

One line of JSON to `127.0.0.1:47811` (Hobba Demo: `47812`), one line back. Hobba applies its own rules
(areas the connector may see, trash, Pro); the extension holds no data of its own.

## Raycast AI

Want to ask Raycast AI about your tasks ("what's left for today?", "move everything tagged #errands to
Saturday")? Add [hobba-mcp](https://github.com/donsebby/hobba-mcp) as an MCP server in Raycast: command
`python3`, argument the path to `hobba-mcp.py`. It uses the same direct access.

## More

- Hobba: <https://gethobba.app>
- Claude connector built on the same direct access: <https://github.com/donsebby/hobba-mcp>
- Questions and bug reports: open an issue here, or write to support@gethobba.app

Written with the help of Claude.

## License

MIT, see [LICENSE](LICENSE). The license covers this extension. It does not cover the name "Hobba" or the app's
logo and icons.
