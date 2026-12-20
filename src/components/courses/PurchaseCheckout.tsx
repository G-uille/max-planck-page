import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./course-options.css";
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
  const back = (
    <Link to={"/cursos/" + encodeURIComponent(course.slug)}>
      ← Volver al curso
    </Link>
  );
  if (done)
    return (
      <main className="mp-purchase-form">
        {back}
        <h1>Recibimos tu solicitud de compra #{done}</h1>
        <p>
          Cuando confirmemos tu primer pago te enviaremos por correo el acceso a{" "}
          {course.titulo}.
        </p>
      </main>
    );
  return (
    <form className="mp-purchase-form" onSubmit={submit}>
      {back}
      <h1>Comprar curso completo · {course.titulo}</h1>
      <p>El primer pago confirmado habilita todos los materiales del curso.</p>
      <label>
        Plan de pago
        <select
          value={count}
          disabled={busy}
          onChange={(e) => {
            setQuote(null);
            setError("");
            setCount(Number(e.target.value));
          }}
        >
          {Array.from({ length: course.purchase!.maxPayments }, (_, i) => (
            <option key={i} value={i + 1}>
              {i ? i + 1 + " pagos" : "Al contado"}
            </option>
          ))}
        </select>
      </label>
      {quote && (
        <div className="mp-purchase-summary">
          <strong>Precio total · {gs(quote.terms.total)}</strong>
          <strong>Pagás hoy {gs(quote.schedule[0].amount)}</strong>
          <span>
            Saldo después del primer pago ·{" "}
            {gs(quote.terms.total - quote.schedule[0].amount)}
          </span>
          {quote.schedule.slice(1).map((r) => (
            <span key={r.due}>
              {r.due} · {gs(r.amount)}
            </span>
          ))}
          {quote.terms.instructions && (
            <p style={{ whiteSpace: "pre-line" }}>{quote.terms.instructions}</p>
          )}
        </div>
      )}
      <label>
        Nombre
        <input name="first" maxLength={100} required />
      </label>
      <label>
        Apellido
        <input name="last" maxLength={100} required />
      </label>
      <label>
        Correo para acceder al aula
        <input name="email" type="email" required />
      </label>
      <label>
        Comprobante (PDF, JPG o PNG, hasta 4 MB)
        <input
          name="proof"
          type="file"
          required
          accept="application/pdf,image/jpeg,image/png"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={!quote || busy}>
        {busy ? "Enviando…" : "Enviar solicitud de compra"}
      </button>
    </form>
  );
}
