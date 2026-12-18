import { ArrowBack, ArrowForward, SchoolOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";

type LoginMode = "login" | "forgot" | "reset";

export function Login({ onLogin }: { onLogin: () => void }) {
  const initialToken = new URLSearchParams(window.location.search).get("reset") ?? "";
  const [mode, setMode] = useState<LoginMode>(initialToken ? "reset" : "login");
  const [username, setUsername] = useState("atakan");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [recoveryAvailable, setRecoveryAvailable] = useState(false);

  useEffect(() => {
    void api<{ available: boolean }>("/auth/password-reset/availability")
      .then((result) => setRecoveryAvailable(result.available))
      .catch(() => setRecoveryAvailable(false));
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "login") {
        await api("/auth/login", { username, password });
        onLogin();
      } else if (mode === "forgot") {
        await api("/auth/password-reset/request", {});
        setNotice(
          "Hesap için kurtarma ayarı varsa, sıfırlama bağlantısı kayıtlı e-posta adresine gönderildi.",
        );
      } else {
        if (newPassword.length < 12)
          throw new Error("Yeni şifre en az 12 karakter olmalı.");
        if (newPassword !== confirmPassword)
          throw new Error("Şifreler aynı değil.");
        await api("/auth/password-reset/confirm", {
          token: initialToken,
          newPassword,
        });
        setMode("login");
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        window.history.replaceState(null, "", window.location.pathname);
        setNotice("Şifren yenilendi. Yeni şifrenle giriş yapabilirsin.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box className="login">
      <Paper sx={{ p: { xs: 3, sm: 5 }, width: 420, maxWidth: "100%" }}>
        <Box className="brand-mark">
          <SchoolOutlined />
        </Box>
        <Typography variant="h4" fontWeight={800} mt={3}>
          KPSS 2028
        </Typography>
        <Typography color="text.secondary" mt={1} mb={4}>
          Hedefine her gün bir adım daha.
        </Typography>
        <form onSubmit={(event) => void submit(event)}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            {mode === "login" ? (
              <>
                <TextField
                  label="Kullanıcı adı"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  required
                />
                <TextField
                  label="Şifre"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <Button
                  size="large"
                  type="submit"
                  variant="contained"
                  disabled={busy}
                >
                  Çalışma alanıma gir <ArrowForward sx={{ ml: 1 }} />
                </Button>
                {recoveryAvailable && (
                  <Button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setNotice("");
                    }}
                  >
                    Şifremi unuttum
                  </Button>
                )}
              </>
            ) : mode === "forgot" ? (
              <>
                <Typography color="text.secondary">
                  Hesap kurtarma için ayarlanmış e-posta adresine 30 dakika geçerli bir bağlantı gönderilir.
                </Typography>
                <Button size="large" type="submit" variant="contained" disabled={busy || !!notice}>
                  {notice ? "Bağlantı gönderildi" : "Sıfırlama bağlantısı gönder"}
                </Button>
                <Button
                  type="button"
                  startIcon={<ArrowBack />}
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setNotice("");
                  }}
                >
                  Girişe dön
                </Button>
              </>
            ) : (
              <>
                <Typography color="text.secondary">
                  Yeni şifren en az 12 karakter olmalı.
                </Typography>
                <TextField
                  label="Yeni şifre"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  inputProps={{ minLength: 12, maxLength: 128 }}
                  required
                />
                <TextField
                  label="Yeni şifreyi tekrar yaz"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  inputProps={{ minLength: 12, maxLength: 128 }}
                  required
                />
                <Button size="large" type="submit" variant="contained" disabled={busy}>
                  Şifreyi yenile
                </Button>
              </>
            )}
          </Stack>
        </form>
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          mt={4}
        >
          Kişisel çalışma ve soru bankası
        </Typography>
      </Paper>
    </Box>
  );
}
