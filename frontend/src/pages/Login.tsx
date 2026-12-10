import { ArrowForward, SchoolOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { api } from "../api";

export function Login({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("atakan"),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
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
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api("/auth/login", { username, password });
              onLogin();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Kullanıcı adı"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
            <TextField
              label="Şifre"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
