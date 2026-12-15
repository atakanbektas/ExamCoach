import {
  DeleteOutline,
  FileDownloadOutlined,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { api, n } from "../api";
import { Load, PageTitle, useApp, useLoad } from "../components/common";

export function Settings() {
  const { catalog, refresh, notify } = useApp();
  const { data: s, error, setData } = useLoad<any>("/settings");
  const { data: goals, reload: reloadGoals } = useLoad<any[]>("/goals");
  const { data: report, reload: reloadReport } = useLoad("/workbook/report");
  const [days, setDays] = useState(""),
    [password, setPassword] = useState({
      currentPassword: "",
      newPassword: "",
    });
  const [goal, setGoal] = useState({
    subjectId: "",
    period: "Günlük",
    metric: "Soru",
    target: 40,
  });
  useEffect(() => {
    if (s) setDays(s.reviewDays.join(", "));
  }, [s?.id]);
  if (!s) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title="Ayarlar"
        sub="Hedeflerini, tekrar aralıklarını ve çalışma alanını kişiselleştir."
      />
      <Box className="grid two">
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={3}>
            Günlük hedefler ve tekrar
          </Typography>
          <Stack spacing={2}>
            <TextField
              type="number"
              label="Günlük video hedefi (dakika)"
              value={s.dailyVideoMinutes}
              onChange={(e) =>
                setData({ ...s, dailyVideoMinutes: +e.target.value })
              }
            />
            <TextField
              type="number"
              label="Günlük toplam soru hedefi"
              value={s.dailyQuestions}
              onChange={(e) =>
                setData({ ...s, dailyQuestions: +e.target.value })
              }
            />
            <FormControlLabel
              control={
                <Switch
                  checked={s.spacedReview}
                  onChange={(_, v) => setData({ ...s, spacedReview: v })}
                />
              }
              label="Aralıklı tekrar açık"
            />
            <TextField
              type="number"
              label="Yanlış cevaptan sonra tekrar (dakika)"
              value={s.wrongMinutes}
              onChange={(e) => setData({ ...s, wrongMinutes: +e.target.value })}
            />
            <TextField
              label="Ardışık doğru cevap aralıkları (gün)"
              helperText="Virgülle ayır: 1, 3, 7, 15, 30, 90, 180"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
            <Button
              variant="contained"
              onClick={async () => {
                try {
                  const reviewDays = days
                    .split(",")
                    .map((x) => Number(x.trim()));
                  setData(await api("/settings", { ...s, reviewDays }, "PUT"));
                  notify("Ayarlar kaydedildi.");
                } catch (e) {
                  notify((e as Error).message, "error");
                }
              }}
            >
              Ayarları kaydet
            </Button>
          </Stack>
        </Paper>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Dersleri etkinleştir
          </Typography>
          {catalog.subjects.map((sub) => (
            <Stack
              direction="row"
              key={sub.id}
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography>{sub.name}</Typography>
              <Switch
                checked={sub.active}
                inputProps={{ "aria-label": sub.name + " aktif" }}
                onChange={async (_, active) => {
                  try {
                    await api("/subjects/" + sub.id, { ...sub, active }, "PUT");
                    await refresh();
                  } catch (e) {
                    notify((e as Error).message, "error");
                  }
                }}
              />
            </Stack>
          ))}
          <Divider sx={{ my: 3 }} />
          <Typography variant="h6" mb={2}>
            Şifre değiştir
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Mevcut şifre"
              type="password"
              value={password.currentPassword}
              onChange={(e) =>
                setPassword({ ...password, currentPassword: e.target.value })
              }
            />
            <TextField
              label="Yeni şifre"
              type="password"
              helperText="En az 12 karakter. Değişiklik tüm oturumları kapatır."
              value={password.newPassword}
              onChange={(e) =>
                setPassword({ ...password, newPassword: e.target.value })
              }
            />
            <Button
              variant="outlined"
              onClick={async () => {
                try {
                  await api("/auth/password", password);
                  window.dispatchEvent(new Event("unauthorized"));
                  notify("Şifre değiştirildi. Yeniden giriş yapın.");
                } catch (e) {
                  notify((e as Error).message, "error");
                }
              }}
            >
              Şifreyi değiştir
            </Button>
          </Stack>
        </Paper>
      </Box>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Ders ve dönem hedefleri
        </Typography>
        <Box className="grid four">
          <TextField
            select
            label="Ders"
            value={goal.subjectId}
            onChange={(e) => setGoal({ ...goal, subjectId: e.target.value })}
          >
            <MenuItem value="">Tüm dersler</MenuItem>
            {catalog.subjects.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Dönem"
            value={goal.period}
            onChange={(e) => setGoal({ ...goal, period: e.target.value })}
          >
            {["Günlük", "Haftalık", "Aylık"].map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Ölçüm"
            value={goal.metric}
            onChange={(e) => setGoal({ ...goal, metric: e.target.value })}
          >
            <MenuItem value="Soru">Soru</MenuItem>
            <MenuItem value="Dakika">Video dakikası</MenuItem>
          </TextField>
          <TextField
            label="Hedef"
            type="number"
            value={goal.target}
            onChange={(e) => setGoal({ ...goal, target: +e.target.value })}
          />
        </Box>
        <Button
          sx={{ my: 2 }}
          onClick={async () => {
            try {
              await api("/goals", {
                ...goal,
                subjectId: goal.subjectId ? +goal.subjectId : null,
              });
              await reloadGoals();
            } catch (e) {
              notify((e as Error).message, "error");
            }
          }}
        >
          Hedef ekle
        </Button>
        {goals?.map((g) => (
          <Stack key={g.id} direction="row" alignItems="center" gap={2}>
            <Typography>
              {catalog.subjects.find((s) => s.id === g.subjectId)?.name ??
                "Tüm dersler"}{" "}
              · {g.period} {g.target} {g.metric}
            </Typography>
            <IconButton
              aria-label="Hedefi sil"
              onClick={async () => {
                await api("/goals/" + g.id, undefined, "DELETE");
                await reloadGoals();
              }}
            >
              <DeleteOutline />
            </IconButton>
          </Stack>
        ))}
      </Paper>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Çalışma planı Excel aktarımı
        </Typography>
        <Alert severity="info" sx={{ mb: 2 }}>
          Tekrar aktarım mevcut video ilerlemesini ve notlarını değiştirmez.
          Eksik kayıtlar eklenir. Kaynak dosyanın tüm hücreleri denetim amacıyla
          saklanır.
        </Alert>
        <Button component="label" startIcon={<UploadFileOutlined />}>
          Takip dosyasını yükle
          <input
            hidden
            type="file"
            accept=".xlsx"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const fd = new FormData();
                fd.append("file", f);
                const result = await api("/workbook/import", fd);
                notify(
                  `${result.added} video eklendi, ${result.existing} mevcut video korundu.`,
                );
                await reloadReport();
                await refresh();
              } catch (e) {
                notify((e as Error).message, "error");
              }
              e.target.value = "";
            }}
          />
        </Button>
        {report && (
          <>
            <Typography my={2}>
              {report.videoCount} video · {n(report.totalMinutes / 60, 2)} saat
              · {n(report.watchedMinutes, 2)} dakika izlendi · %
              {n(report.progress, 2)}
            </Typography>
            <Box className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ders / hoca</th>
                    <th>Video</th>
                    <th>Saat</th>
                  </tr>
                </thead>
                <tbody>
                  {[...report.bySubject, ...report.byTeacher].map((x: any) => (
                    <tr key={x.name}>
                      <td>{x.name}</td>
                      <td>{x.count}</td>
                      <td>{n(x.hours, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
            <Button href="/api/workbook/report" target="_blank">
              Ayrıntılı doğrulama raporu
            </Button>
            <Button href="/api/workbook/records" target="_blank">
              Kaynak hücre kayıtları
            </Button>
          </>
        )}
      </Paper>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={1}>
          Yedekleme
        </Typography>
        <Typography color="text.secondary" mb={2}>
          Soru Excel/ZIP çıktısı soru bankasını içerir. Tüm cevap geçmişi, video
          ilerlemesi ve dosyalar için sunucuda scripts/backup.sh kullanılır.
          Geri yükleme adımları README dosyasındadır.
        </Typography>
        <Button
          href="/api/questions/export?zip=true"
          startIcon={<FileDownloadOutlined />}
        >
          Görselli soru ZIP yedeği
        </Button>
      </Paper>
    </>
  );
}
