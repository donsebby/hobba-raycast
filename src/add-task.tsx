import { Action, ActionPanel, Form, Icon, popToRoot, showHUD, showToast, Toast } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { addTask, errorText, snapshot } from "./hobba";

const INBOX = "inbox";

export default function Command() {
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
      await showHUD(`Added to Hobba: ${task.aufgabe.titel}`);
      await popToRoot();
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "Hobba", message: errorText(error) });
    }
  }

  return (
    <Form
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Task" icon={Icon.Plus} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="text" title="Task" placeholder="Call Anna tomorrow 9am" autoFocus />
      <Form.Dropdown id="project" title="Project" defaultValue={INBOX} storeValue>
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
