import { Action, ActionPanel, Color, Icon, List, showToast, Toast, Keyboard } from "@raycast/api";
import { completeTask, day, errorText, openInHobba, scheduleTask, somedayTask, Task } from "./hobba";

/** "Today", "Tomorrow", "Yesterday", else "Sep 1" (with year if not this year). */
function pretty(iso: string): string {
  if (iso === day(0)) return "Today";
  if (iso === day(1)) return "Tomorrow";
  if (iso === day(-1)) return "Yesterday";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const sameYear = y === new Date().getFullYear();
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

function accessories(task: Task): List.Item.Accessory[] {
  const out: List.Item.Accessory[] = [];
  if (task.tags?.length) out.push({ tag: task.tags.map((t) => `#${t}`).join(" ") });
  if (task.wiederholung) out.push({ icon: Icon.ArrowClockwise, tooltip: task.wiederholung });
  if (task.erinnerung) out.push({ icon: Icon.Bell, text: task.erinnerung.slice(-5), tooltip: task.erinnerung });
  const today = day(0);
  if (task.deadline) {
    const late = task.deadline < today;
    out.push({
      icon: { source: Icon.Flag, tintColor: late ? Color.Red : Color.Orange },
      text: { value: pretty(task.deadline), color: late ? Color.Red : undefined },
      tooltip: `Deadline ${task.deadline}`,
    });
  } else if (task.tag && task.tag !== today) {
    const late = task.tag < today;
    out.push({
      icon: { source: Icon.Calendar, tintColor: late ? Color.Red : undefined },
      text: { value: pretty(task.tag), color: late ? Color.Red : undefined },
      tooltip: task.tag,
    });
  }
  return out;
}

/** One task with the actions you'd reach for: check off, postpone, open. */
export function TaskItem(props: { task: Task; projectName?: string; onChange: () => void }) {
  const { task, projectName, onChange } = props;

  async function run(title: string, work: () => Promise<unknown>) {
    const toast = await showToast({ style: Toast.Style.Animated, title });
    try {
      await work();
      toast.style = Toast.Style.Success;
      toast.title = `${title}: ${task.titel}`;
      onChange();
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Hobba";
      toast.message = errorText(error);
    }
  }

  return (
    <List.Item
      title={task.titel}
      subtitle={projectName ?? task.projekt}
      icon={task.erledigt ? Icon.CheckCircle : Icon.Circle}
      accessories={accessories(task)}
      actions={
        <ActionPanel>
          <Action
            title="Complete"
            icon={Icon.CheckCircle}
            onAction={() => run("Completed", () => completeTask(task.id))}
          />
          <Action title="Open in Hobba" icon={Icon.AppWindow} onAction={() => openInHobba(`task/${task.id}`)} />
          <ActionPanel.Section>
            <Action
              title="Move to Today"
              icon={Icon.Sun}
              shortcut={{ modifiers: ["cmd"], key: "t" }}
              onAction={() => run("Moved to Today", () => scheduleTask(task.id, "heute"))}
            />
            <Action
              title="Move to Tomorrow"
              icon={Icon.Calendar}
              shortcut={{ modifiers: ["cmd"], key: "m" }}
              onAction={() => run("Moved to Tomorrow", () => scheduleTask(task.id, day(1)))}
            />
            <Action
              title="Move to Someday"
              icon={Icon.Tray}
              shortcut={Keyboard.Shortcut.Common.Duplicate}
              onAction={() => run("Moved to Someday", () => somedayTask(task.id))}
            />
          </ActionPanel.Section>
          <ActionPanel.Section>
            <Action.CopyToClipboard title="Copy Title" content={task.titel} />
          </ActionPanel.Section>
        </ActionPanel>
      }
    />
  );
}
