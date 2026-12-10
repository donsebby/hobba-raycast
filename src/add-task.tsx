import { Action, ActionPanel, Form, Icon, popToRoot, showHUD, showToast, Toast, useNavigation } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { addTask, errorText, refreshMenuBar, snapshot } from "./hobba";

const INBOX = "inbox";

/**
 * The form. As its own command it remembers the last project; pushed from
 * a project (`projectId`), it starts there and returns to the list.
 */
export function AddTaskForm(props: { projectId?: string; onAdded?: () => void }) {
  const { projectId, onAdded } = props;
  const { pop } = useNavigation();
  const { data, isLoading } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const projects = (data?.projekte ?? []).filter((p) => !p.nur_lesen && !p.erledigt);

  async function submit(values: { text: string; project: string; notes: string }) {
    if (!values.text.trim()) {
      await showToast({ style: Toast.Style.Failure, title: "The task needs a title" });
      return;
    }
    try {
      const task = await addTask(
        values.text.trim(),
        values.project === INBOX ? undefined : values.project,
        values.notes.trim() || undefined,
      );
      refreshMenuBar();
      if (onAdded) {
        await showToast({ style: Toast.Style.Success, title: "Added", message: task.aufgabe.titel });
        onAdded?.();
        pop();
      } else {
        await showHUD(`Added to Hobba: ${task.aufgabe.titel}`);
        await popToRoot();
      }
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "Hobba", message: errorText(error) });
    }
  }

  return (
    <Form
      isLoading={isLoading}
      navigationTitle="Add Task"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Task" icon={Icon.Plus} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="text" title="Task" placeholder="Call Anna tomorrow 9am" autoFocus />
      <Form.Dropdown id="project" title="Project" defaultValue={projectId ?? INBOX} storeValue={!projectId}>
        <Form.Dropdown.Item value={INBOX} title="Inbox" icon={Icon.Tray} />
        {projects.map((p) => (
          <Form.Dropdown.Item key={p.id} value={p.id} title={p.name} icon={p.favorit ? Icon.Star : Icon.List} />
        ))}
      </Form.Dropdown>
      <Form.TextArea id="notes" title="Notes" />
      <Form.Description text="Dates, times and repeats in the title are understood, like “every Monday” or “by Friday”." />
    </Form>
  );
}

export default function Command() {
  return <AddTaskForm />;
}
