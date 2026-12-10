import { MenuItem, TextField } from "@mui/material";
import { useApp } from "./common";

export function TopicSelect({
  subject,
  setSubject,
  topic,
  setTopic,
}: {
  subject: string;
  setSubject: (s: string) => void;
  topic: string;
  setTopic: (s: string) => void;
}) {
  const { catalog } = useApp();
  const selected = catalog.topics.find((t) => t.id === +topic);
  const root = selected?.parentTopicId ?? selected?.id ?? "";
  return (
    <>
      <TextField
        select
        fullWidth
        label="Ders"
        value={subject}
        onChange={(e) => {
          setSubject(e.target.value);
          setTopic("");
        }}
        required
      >
        <MenuItem value="">Seçin</MenuItem>
        {catalog.subjects.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.name}
            {!s.active ? " (pasif)" : ""}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        fullWidth
        label="Konu"
        value={root}
        onChange={(e) => setTopic(e.target.value)}
        required
      >
        <MenuItem value="">Seçin</MenuItem>
        {catalog.topics
          .filter((t) => t.subjectId === +subject && !t.parentTopicId)
          .map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
      </TextField>
      <TextField
        select
        fullWidth
        label="Alt konu (isteğe bağlı)"
        value={selected?.parentTopicId ? topic : ""}
        onChange={(e) => setTopic(e.target.value || String(root))}
      >
        <MenuItem value="">Yok</MenuItem>
        {catalog.topics
          .filter((t) => t.parentTopicId === +root)
          .map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
      </TextField>
    </>
  );
}
