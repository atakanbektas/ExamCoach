import { LibraryBooksOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, type Catalog } from "../api";

export type NoticeSeverity = "success" | "error" | "warning" | "info";

export const Ctx = createContext<{
  catalog: Catalog;
  refresh: () => Promise<void>;
  notify: (s: string, severity?: NoticeSeverity) => void;
}>({
  catalog: { subjects: [], topics: [], teachers: [] },
  refresh: async () => {},
  notify: () => {},
});

export const useApp = () => useContext(Ctx);

export function useLoad<T = any>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError("");
    } catch (e) {
      setError(String((e as Error).message));
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, reload, setData };
}

export function Load({ error }: { error?: string }) {
  return error ? (
    <Alert severity="error">{error}</Alert>
  ) : (
    <Box sx={{ py: 6, textAlign: "center" }}>
      <CircularProgress size={30} />
      <Typography mt={2}>Yükleniyor…</Typography>
    </Box>
  );
}

export function PageTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      gap={2}
      mb={3}
      flexWrap="wrap"
    >
      <Box>
        <Typography variant="h4" fontWeight={750}>
          {title}
        </Typography>
        {sub && (
          <Typography color="text.secondary" mt={0.8}>
            {sub}
          </Typography>
        )}
      </Box>
      {action}
    </Stack>
  );
}

export function Empty({
  text,
  action,
}: {
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <Paper className="empty">
      <LibraryBooksOutlined sx={{ fontSize: 38, color: "text.disabled" }} />
      <Typography color="text.secondary" my={2}>
        {text}
      </Typography>
      {action}
    </Paper>
  );
}

export function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <Paper className="stat">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" fontWeight={750} mt={1}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary">
          {sub}
        </Typography>
      )}
    </Paper>
  );
}
