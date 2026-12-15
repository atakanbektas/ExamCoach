import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";

export function ActionDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Vazgeç",
  destructive = false,
  inputLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  inputLabel?: string;
  onCancel: () => void;
  onConfirm: (value: string) => void | Promise<void>;
}) {
  const [value, setValue] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setValue("");
      setBusy(false);
    }
  }, [open, title]);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm(value);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ whiteSpace: "pre-line" }}>
          {message}
        </Typography>
        {inputLabel && (
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={2}
            label={inputLabel}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            sx={{ mt: 2 }}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button disabled={busy} onClick={onCancel}>{cancelLabel}</Button>
        <Button
          variant="contained"
          color={destructive ? "error" : "primary"}
          disabled={busy}
          onClick={() => void confirm()}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
