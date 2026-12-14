import { ArrowForward, CheckCircleOutline } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { api, type Question } from "../api";
import { PageTitle } from "../components/common";
import { QuestionView } from "../components/QuestionView";

export function ReviewCard({
  kind,
  onChange,
}: {
  kind: "wrong" | "due";
  onChange?: () => void;
}) {
  const [q, setQ] = useState<Question | null>(null),
    [selected, setSelected] = useState<number | null>(null),
    [revealed, setRevealed] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const next = useCallback(
    async (exclude?: number) => {
      try {
        const d = await api(
          "/review?kind=" + kind + (exclude ? "&exclude=" + exclude : ""),
        );
        setQ(d.question);
        setSelected(null);
        setRevealed(false);
        setError("");
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [kind],
  );
  useEffect(() => {
    void next();
  }, [next]);
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={1}
      >
        <Typography variant="h6" fontWeight={700}>
          {kind === "wrong" ? "Bilemediğim Sorular" : "Zamanı gelen tekrarlar"}
        </Typography>
        <Chip
          size="small"
          color={kind === "wrong" ? "error" : "primary"}
          variant="outlined"
          label={kind === "wrong" ? "TEKRAR ET" : "ARALIKLI TEKRAR"}
        />
      </Stack>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {kind === "wrong"
          ? "Doğru cevaplasan da bu soru burada kalır. Hazır olduğunda Bildim olarak işaretle."
          : "Bilgilerini doğru zamanda tazele."}
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {q ? (
        <>
          <QuestionView
            question={q}
            selected={selected}
            revealed={revealed}
            disabled={revealed || busy}
            onSelect={async (id) => {
              if (busy) return;
              setBusy(true);
              try {
                const ans = await api<Question>("/review/" + q.id + "/answer", {
                  optionId: id,
                });
                setQ({
                  ...ans,
                  options: q.options.map((o) =>
                    ans.options.find((a) => a.id === o.id)!,
                  ),
                });
                setSelected(id);
                setRevealed(true);
                onChange?.();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
          {revealed && (
            <Stack direction="row" gap={1} flexWrap="wrap" mt={2}>
              {q.status === "Bilemedim" && (
                <Button
                  variant="outlined"
                  color="success"
                  disabled={busy}
                  startIcon={<CheckCircleOutline />}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await api("/questions/bulk", {
                        ids: [q.id],
                        action: "status",
                        status: "Bildim",
                      });
                      setQ({ ...q, status: "Bildim" });
                      onChange?.();
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Bildim olarak işaretle
                </Button>
              )}
              {q.status === "Bildim" && <Chip color="success" label="Bildim" />}
              <Button
                endIcon={<ArrowForward />}
                disabled={busy}
                onClick={() => next(q.id)}
              >
                Sonraki soru
              </Button>
            </Stack>
          )}
        </>
      ) : (
        <Box sx={{ py: 3, textAlign: "center" }}>
          <CheckCircleOutline sx={{ fontSize: 36, color: "success.main" }} />
          <Typography mt={1} color="text.secondary">
            {kind === "wrong"
              ? "Şu anda tekrar edilecek başka yanlış sorun yok."
              : "Şu anda zamanı gelen başka tekrar yok."}
          </Typography>
          <Button onClick={() => next()}>Yenile</Button>
        </Box>
      )}
    </Paper>
  );
}

export function ReviewPage() {
  return (
    <>
      <PageTitle
        title="Tekrar Merkezi"
        sub="Yanlışlarını öğren, bildiklerini kalıcı hale getir."
      />
      <Box className="grid two">
        <ReviewCard kind="wrong" />
        <ReviewCard kind="due" />
      </Box>
    </>
  );
}
