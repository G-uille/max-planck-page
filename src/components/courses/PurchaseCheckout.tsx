import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { global } from "../../config/global";
import type { Course } from "../../models/Courses.model";
import { numberFormatGuaranies as gs } from "../../utils/numberFormat";

type Quote = {
  terms: NonNullable<Course["purchase"]>;
  schedule: { due: string; amount: number }[];
};

export default function PurchaseCheckout({ course }: { course: Course }) {
  const endpoint = global.url + "/public-purchases/" + course.backendCourseId;
  const [count, setCount] = useState(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [requestId] = useState(() => crypto.randomUUID());
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setQuote(null);
    fetch(endpoint + "/quote?count=" + count, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("No se pudo cargar el plan.");
        return res.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setQuote(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [endpoint, count, revision]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !quote || quote.schedule.length !== count) return;
    const data = new FormData(event.currentTarget);
    if ((data.get("proof") as File).size > 4 * 1024 * 1024) {
      setError("El comprobante debe pesar hasta 4 MB.");
      return;
    }
    data.set("requestId", requestId);
    data.set("quote", JSON.stringify(quote));
    data.set("count", String(count));
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, { method: "POST", body: data });
      if (res.status === 409) refresh((v) => v + 1);
      const result = await res.json();
      if (!res.ok)
        throw new Error(result.message || "No se pudo enviar la compra.");
      setDone(result.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisá tu conexión.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Paper sx={{ maxWidth: 640, mx: "auto", my: 4, p: { xs: 3, md: 5 } }}>
      {done ? (
        <Stack spacing={2}>
          <Typography variant="h5">
            Recibimos tu solicitud de compra #{done}
          </Typography>
          <p>
            Cuando confirmemos tu primer pago te enviaremos por correo el acceso
            a {course.titulo}.
          </p>
        </Stack>
      ) : (
        <Stack component="form" onSubmit={submit} spacing={2}>
          <Typography variant="h4">Comprar {course.titulo}</Typography>
          <Typography>
            El primer pago confirmado habilita todos los materiales del curso.
          </Typography>
          <TextField
            select
            label="Plan de pago"
            value={count}
            disabled={busy}
            onChange={(e) => {
              setQuote(null);
              setCount(Number(e.target.value));
            }}
          >
            {Array.from({ length: course.purchase!.maxPayments }, (_, i) => (
              <MenuItem key={i} value={i + 1}>
                {i ? i + 1 + " pagos" : "Al contado"}
              </MenuItem>
            ))}
          </TextField>
          {quote && (
            <>
              <Typography variant="h6">
                Precio total · {gs(quote.terms.total)}
              </Typography>
              <strong>Pagás hoy {gs(quote.schedule[0].amount)}</strong>
              <span>
                Saldo después del primer pago ·{" "}
                {gs(quote.terms.total - quote.schedule[0].amount)}
              </span>
              {quote.schedule.slice(1).map((r) => (
                <div key={r.due}>
                  {r.due} · {gs(r.amount)}
                </div>
              ))}
              <Typography sx={{ whiteSpace: "pre-line" }}>
                {quote.terms.instructions}
              </Typography>
            </>
          )}
          <TextField
            name="first"
            label="Nombre"
            inputProps={{ maxLength: 100 }}
            required
          />
          <TextField
            name="last"
            label="Apellido"
            inputProps={{ maxLength: 100 }}
            required
          />
          <TextField
            name="email"
            label="Correo para acceder al aula"
            type="email"
            required
          />
          <label>
            Comprobante (PDF, JPG o PNG, hasta 4 MB)
            <input
              required
              name="proof"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
            />
          </label>
          {error && <Alert severity="error">{error}</Alert>}
          <Button variant="contained" type="submit" disabled={!quote || busy}>
            {busy ? "Enviando…" : "Enviar solicitud de compra"}
          </Button>
        </Stack>
      )}
    </Paper>
  );
}
