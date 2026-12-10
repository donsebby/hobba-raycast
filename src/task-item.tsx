import { Action, ActionPanel, Color, Icon, Keyboard, List, showToast, Toast } from "@raycast/api";
import {
  completeTask,
  day,
  editTask,
  errorText,
  iso,
  isoTime,
  openInHobba,
  planTask,
  pretty,
  refreshMenuBar,
  scheduleTask,
  setSubtask,
  somedayTask,
  tagLabel,
  Task,
} from "./hobba";
import { AddTaskForm } from "./add-task";
import { EditTaskForm } from "./edit-task";

function accessories(task: Task): List.Item.Accessory[] {
  const out: List.Item.Accessory[] = [];
  const subtasks = task.unteraufgaben ?? [];
  if (subtasks.length) {
    const done = subtasks.filter((s) => s.erledigt).length;
    out.push({ icon: Icon.BulletPoints, text: `${done}/${subtasks.length}`, tooltip: "Subtasks" });
  }
  if (task.notiz) out.push({ icon: Icon.Document, tooltip: "Has a note" });
  if (task.tags?.length) out.push({ tag: task.tags.map(tagLabel).join(" ") });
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

function Detail(props: { task: Task; projectName?: string }) {
  const { task, projectName } = props;
  const subtasks = task.unteraufgaben ?? [];
  const lines = [`## ${task.titel}`];
  if (task.notiz) lines.push(task.notiz);
  if (subtasks.length) {
    lines.push(subtasks.map((s) => (s.erledigt ? `☑ ~~${s.titel}~~` : `☐ ${s.titel}`)).join("\n\n"));
  }
  const M = List.Item.Detail.Metadata;
  return (
    <List.Item.Detail
      markdown={lines.join("\n\n")}
      metadata={
        <M>
          <M.Label title="Project" text={projectName ?? task.projekt ?? "Inbox"} />
          {task.irgendwann ? <M.Label title="When" text="Someday" /> : null}
          {task.tag ? <M.Label title="When" text={pretty(task.tag) + (task.abends ? ", this evening" : "")} /> : null}
          {task.erinnerung ? <M.Label title="Reminder" icon={Icon.Bell} text={task.erinnerung} /> : null}
          {task.deadline ? <M.Label title="Deadline" icon={Icon.Flag} text={pretty(task.deadline)} /> : null}
          {task.wiederholung ? <M.Label title="Repeats" icon={Icon.ArrowClockwise} text={task.wiederholung} /> : null}
          {task.tags?.length ? (
            <M.TagList title="Tags">
              {task.tags.map((t) => (
                <M.TagList.Item key={t} text={tagLabel(t)} />
              ))}
            </M.TagList>
          ) : null}
        </M>
      }
    />
  );
}

/** One task with the actions you'd reach for: check off, plan, edit, open. */
export function TaskItem(props: {
  task: Task;
  projectName?: string;
  knownTags?: string[];
  showDetail?: boolean;
  onToggleDetail?: () => void;
  /** Offers "Add Task" (⌘N): into this project, or with "" into the Inbox. */
  addTo?: string;
  onChange: () => void;
}) {
  const { task, projectName, knownTags, showDetail, onToggleDetail, addTo, onChange } = props;
  const subtasks = task.unteraufgaben ?? [];

  async function run(title: string, work: () => Promise<unknown>) {
    const toast = await showToast({ style: Toast.Style.Animated, title });
    try {
      await work();
      toast.style = Toast.Style.Success;
      toast.title = `${title}: ${task.titel}`;
      onChange();
      refreshMenuBar();
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Hobba";
      toast.message = errorText(error);
    }
  }

  return (
    <List.Item
      title={task.titel}
      subtitle={showDetail ? undefined : (projectName ?? task.projekt)}
      icon={task.erledigt ? Icon.CheckCircle : Icon.Circle}
      accessories={showDetail ? undefined : accessories(task)}
      detail={showDetail ? <Detail task={task} projectName={projectName} /> : undefined}
      actions={
        <ActionPanel>
          <Action
            title="Complete"
            icon={Icon.CheckCircle}
            onAction={() => run("Completed", () => completeTask(task.id))}
          />
          <Action
            title="Open in Hobba"
            icon={Icon.AppWindow}
            shortcut={Keyboard.Shortcut.Common.Open}
            onAction={() => openInHobba(`task/${task.id}`)}
          />
          {onToggleDetail ? (
            <Action
              title={showDetail ? "Hide Details" : "Show Details"}
              icon={Icon.Sidebar}
              shortcut={{ modifiers: ["cmd"], key: "i" }}
              onAction={onToggleDetail}
            />
          ) : null}
          <ActionPanel.Section title="Plan">
            <Action
              title="Move to Today"
              icon={Icon.Sun}
              shortcut={{ modifiers: ["cmd"], key: "t" }}
              onAction={() => run("Moved to Today", () => scheduleTask(task.id, "heute"))}
            />
            <Action
              title="Move to This Evening"
              icon={Icon.Moon}
              shortcut={{ modifiers: ["cmd", "shift"], key: "e" }}
              onAction={() => run("Moved to This Evening", () => planTask(task.id, { tag: "heute", abends: true }))}
            />
            <Action
              title="Move to Tomorrow"
              icon={Icon.Calendar}
              shortcut={{ modifiers: ["cmd"], key: "m" }}
              onAction={() => run("Moved to Tomorrow", () => scheduleTask(task.id, day(1)))}
            />
            <Action.PickDate
              title="Schedule…"
              icon={Icon.Calendar}
              type={Action.PickDate.Type.Date}
              shortcut={{ modifiers: ["cmd", "shift"], key: "t" }}
              onChange={(date) =>
                date && run(`Scheduled for ${pretty(iso(date))}`, () => scheduleTask(task.id, iso(date)))
              }
            />
            <Action
              title="Move to Someday"
              icon={Icon.Tray}
              shortcut={{ modifiers: ["cmd", "shift"], key: "y" }}
              onAction={() => run("Moved to Someday", () => somedayTask(task.id))}
            />
            <Action.PickDate
              title="Remind Me…"
              icon={Icon.Bell}
              type={Action.PickDate.Type.DateTime}
              shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
              onChange={(date) => date && run("Reminder set", () => planTask(task.id, { erinnerung: isoTime(date) }))}
            />
            <Action.PickDate
              title="Set Deadline…"
              icon={Icon.Flag}
              type={Action.PickDate.Type.Date}
              shortcut={{ modifiers: ["cmd", "shift"], key: "l" }}
              onChange={(date) => date && run("Deadline set", () => editTask(task.id, { deadline: iso(date) }))}
            />
            {task.erinnerung ? (
              <Action
                title="Remove Reminder"
                icon={Icon.BellDisabled}
                onAction={() => run("Reminder removed", () => planTask(task.id, { erinnerung: "" }))}
              />
            ) : null}
            {task.deadline ? (
              <Action
                title="Remove Deadline"
                icon={Icon.XMarkCircle}
                onAction={() => run("Deadline removed", () => editTask(task.id, { deadline: "" }))}
              />
            ) : null}
          </ActionPanel.Section>
          <ActionPanel.Section>
            {addTo !== undefined ? (
              <Action.Push
                title={addTo ? `Add Task to ${projectName ?? "Project"}` : "Add Task"}
                icon={Icon.Plus}
                shortcut={Keyboard.Shortcut.Common.New}
                target={<AddTaskForm projectId={addTo || undefined} onAdded={onChange} />}
              />
            ) : null}
            <Action.Push
              title="Edit Task"
              icon={Icon.Pencil}
              shortcut={Keyboard.Shortcut.Common.Edit}
              target={<EditTaskForm task={task} knownTags={knownTags ?? []} onSaved={onChange} />}
            />
            {subtasks.length ? (
              <ActionPanel.Submenu
                title="Check off Subtask"
                icon={Icon.BulletPoints}
                shortcut={{ modifiers: ["cmd", "shift"], key: "u" }}
              >
                {subtasks.map((s) => (
                  <Action
                    key={s.id}
                    title={s.titel}
                    icon={s.erledigt ? Icon.CheckCircle : Icon.Circle}
                    onAction={() =>
                      run(s.erledigt ? `Reopened “${s.titel}”` : `Checked off “${s.titel}”`, () =>
                        setSubtask(s.id, !s.erledigt),
                      )
                    }
                  />
                ))}
              </ActionPanel.Submenu>
            ) : null}
            <Action.CopyToClipboard title="Copy Title" content={task.titel} />
          </ActionPanel.Section>
        </ActionPanel>
      }
    />
  );
}
