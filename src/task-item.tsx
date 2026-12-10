import { Action, ActionPanel, Color, Icon, List, showToast, Toast, Keyboard } from "@raycast/api";
import { completeTask, day, errorText, openInHobba, scheduleTask, somedayTask, Task } from "./hobba";

function accessories(task: Task): List.Item.Accessory[] {
  const out: List.Item.Accessory[] = [];
  if (task.tags?.length) out.push({ tag: task.tags.map((t) => `#${t}`).join(" ") });
  if (task.wiederholung) out.push({ icon: Icon.ArrowClockwise, tooltip: task.wiederholung });
  if (task.erinnerung) out.push({ icon: Icon.Bell, text: task.erinnerung });
  if (task.deadline) out.push({ icon: { source: Icon.Flag, tintColor: Color.Orange }, text: task.deadline });
  else if (task.tag && task.tag !== day(0)) out.push({ icon: Icon.Calendar, text: task.tag });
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
