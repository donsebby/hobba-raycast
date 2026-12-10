import { Action, ActionPanel, Form, Icon, showToast, Toast, useNavigation } from "@raycast/api";
import { editTask, errorText, iso, refreshMenuBar, tagLabel, Task } from "./hobba";

type Values = { titel: string; notiz: string; tags: string[]; newTags: string; deadline: Date | null };

/** Title, note, tags and deadline. Hobba takes the title literally here, no dates are read from it. */
export function EditTaskForm(props: { task: Task; knownTags: string[]; onSaved: () => void }) {
  const { task, knownTags, onSaved } = props;
  const { pop } = useNavigation();
  const tagChoices = [...new Set([...knownTags, ...(task.tags ?? [])])].sort((a, b) => a.localeCompare(b));

  async function submit(values: Values) {
    const titel = values.titel.trim();
    if (!titel) {
      await showToast({ style: Toast.Style.Failure, title: "The task needs a title" });
      return;
    }
    const extra = values.newTags
      .split(/[,\s]+/)
      .map((t) => t.replace(/^#/, "").trim())
      .filter(Boolean);
    try {
      // Only what changed: tags handed back unchanged would turn tags the
      // project passes down into the task's own.
      const tags = [...new Set([...values.tags, ...extra])];
      const sameTags = tags.length === (task.tags ?? []).length && tags.every((t) => task.tags?.includes(t));
      const deadline = values.deadline ? iso(values.deadline) : "";
      await editTask(task.id, {
        ...(titel !== task.titel ? { titel } : {}),
        ...(values.notiz !== (task.notiz ?? "") ? { notiz: values.notiz } : {}),
        ...(deadline !== (task.deadline ?? "") ? { deadline } : {}),
        ...(sameTags ? {} : { tags }),
      }).catch((error) => {
        // Nothing changed is not a failure.
        if (!/Nichts zu ändern/.test(errorText(error))) throw error;
      });
      await showToast({ style: Toast.Style.Success, title: "Saved", message: titel });
      onSaved();
      refreshMenuBar();
      pop();
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "Hobba", message: errorText(error) });
    }
  }

  const [y, m, d] = (task.deadline ?? "").split("-").map(Number);
  return (
    <Form
      navigationTitle="Edit Task"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save" icon={Icon.Check} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="titel" title="Title" defaultValue={task.titel} autoFocus />
      <Form.TextArea id="notiz" title="Note" defaultValue={task.notiz ?? ""} />
      <Form.TagPicker id="tags" title="Tags" defaultValue={task.tags ?? []}>
        {tagChoices.map((t) => (
          <Form.TagPicker.Item key={t} value={t} title={tagLabel(t)} />
        ))}
      </Form.TagPicker>
      <Form.TextField id="newTags" title="New Tags" placeholder="errands, phone" />
      <Form.DatePicker
        id="deadline"
        title="Deadline"
        type={Form.DatePicker.Type.Date}
        defaultValue={task.deadline ? new Date(y, m - 1, d) : null}
      />
    </Form>
  );
}
