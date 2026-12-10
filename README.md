# Hobba for Raycast

Capture, check off and find your Hobba tasks from Raycast.

## Commands

- **Quick Add Task** – type a task, it lands in your Inbox. Dates, times and repeats in the text are understood.
- **Add Task** – with project and notes.
- **Today** – check off, move to today / tomorrow / someday, open in Hobba.
- **Search Tasks** – tasks and projects as you type.
- **Projects** – favorites and areas, with each project's open tasks.

## Setup

Requires Hobba for Mac with the direct line. In Hobba open **Settings › Connector for Claude** and turn on
**Direct access**. That's it – no Shortcut needed. If Hobba isn't running, the extension starts it in the
background.

## How it talks to Hobba

One line of JSON to `127.0.0.1:47811` (Hobba Demo: `47812`), one line back. Hobba applies its own rules
(areas the connector may see, trash, Pro); the extension holds no data of its own.

## More

- Hobba: <https://gethobba.app>
- Claude connector built on the same direct line: <https://github.com/donsebby/hobba-mcp>
- Questions and bug reports: open an issue here, or write to support@gethobba.app

Written with the help of Claude.

## License

MIT, see [LICENSE](LICENSE). The license covers this extension. It does not cover the name "Hobba" or the app's
logo and icons.
