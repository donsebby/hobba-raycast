import { LaunchProps, showHUD, showToast, Toast } from "@raycast/api";
import { addTask, errorText } from "./hobba";

export default async function Command(props: LaunchProps<{ arguments: { text: string } }>) {
  const text = props.arguments.text.trim();
  if (!text) return;
  try {
    const task = await addTask(text);
    await showHUD(`Added to Hobba: ${task.aufgabe.titel}`);
  } catch (error) {
    await showToast({ style: Toast.Style.Failure, title: "Hobba", message: errorText(error) });
  }
}
