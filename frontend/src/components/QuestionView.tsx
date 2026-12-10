import { Check, Close } from "@mui/icons-material";
import { Alert, Box, Button, Dialog, IconButton, Stack } from "@mui/material";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { type Question } from "../api";

export function Images({
  items,
}: {
  items: { fileId: string; explanation: boolean }[];
}) {
  const [image, setImage] = useState<string | null>(null),
    [zoom, setZoom] = useState(1);
  return (
    <>
      <Box className="question-images">
        {items.map((i) => (
          <button
            className="image-button"
            key={i.fileId}
            onClick={() => {
              setImage(i.fileId);
              setZoom(1);
            }}
            aria-label="Görseli büyüt"
          >
            <img
              src={"/api/files/" + i.fileId}
              alt={i.explanation ? "Cevap açıklaması görseli" : "Soru görseli"}
            />
          </button>
        ))}
      </Box>
      <Dialog fullScreen open={!!image} onClose={() => setImage(null)}>
        <Box sx={{ p: 1, display: "flex", gap: 1 }}>
          <Button onClick={() => setZoom(Math.min(4, zoom + 0.5))}>
            Yakınlaştır +
          </Button>
          <Button onClick={() => setZoom(Math.max(0.5, zoom - 0.5))}>
            Uzaklaştır −
          </Button>
          <IconButton
            aria-label="Görseli kapat"
            sx={{ ml: "auto" }}
            onClick={() => setImage(null)}
          >
            <Close />
          </IconButton>
        </Box>
        <Box sx={{ overflow: "auto", flex: 1, textAlign: "center" }}>
          {image && (
            <img
              src={"/api/files/" + image}
              alt="Büyütülmüş soru görseli"
              style={{ width: `${zoom * 90}%`, maxWidth: "none" }}
            />
          )}
        </Box>
      </Dialog>
    </>
  );
}

export function QuestionView({
  question: q,
  selected,
  onSelect,
  revealed = false,
  disabled = false,
}: {
  question: Question;
  selected: number | null;
  onSelect: (id: number) => void;
  revealed?: boolean;
  disabled?: boolean;
}) {
  return (
    <>
      <Box className="markdown">
        <ReactMarkdown>{q.text}</ReactMarkdown>
      </Box>
      <Images items={q.images.filter((x) => !x.explanation)} />
      <Stack spacing={1.2} mt={2}>
        {q.options.map((o, i) => (
          <Button
            key={o.id}
            className="answer-option"
            variant="outlined"
            color={
              revealed && o.isCorrect
                ? "success"
                : revealed && selected === o.id
                  ? "error"
                  : "primary"
            }
            onClick={() => onSelect(o.id)}
            disabled={disabled}
            sx={{
              justifyContent: "flex-start",
              textAlign: "left",
              minHeight: 54,
              borderColor:
                revealed && o.isCorrect
                  ? "success.main"
                  : selected === o.id
                    ? "primary.main"
                    : "divider",
              bgcolor: selected === o.id ? "action.selected" : "transparent",
              "&.Mui-disabled": {
                color:
                  revealed && o.isCorrect ? "success.main" : "text.primary",
                borderColor:
                  revealed && o.isCorrect
                    ? "success.main"
                    : revealed && selected === o.id
                      ? "error.main"
                      : "divider",
              },
            }}
          >
            <span className="option-letter">{"ABCDE"[i]}</span>
            <span style={{ whiteSpace: "pre-wrap" }}>{o.text}</span>
            {revealed && o.isCorrect && <Check sx={{ ml: "auto" }} />}
          </Button>
        ))}
      </Stack>
      {revealed && (
        <Alert
          severity={
            q.options.some((o) => o.id === selected && o.isCorrect)
              ? "success"
              : "error"
          }
          sx={{ mt: 2 }}
        >
          <strong>
            {q.options.some((o) => o.id === selected && o.isCorrect)
              ? "Doğru cevap!"
              : "Doğru cevap: " + q.options.find((o) => o.isCorrect)?.text}
          </strong>
          {q.explanation && <ReactMarkdown>{q.explanation}</ReactMarkdown>}
          <Images items={q.images.filter((x) => x.explanation)} />
        </Alert>
      )}
    </>
  );
}

export type OptionLike = { id: number; isCorrect: boolean };
