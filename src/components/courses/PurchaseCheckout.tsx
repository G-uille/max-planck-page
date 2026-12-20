import React, { useEffect, useState } from "react";
import { Checkbox } from "@mui/material";
import { Link } from "react-router-dom";
import MUIInput from "../common/MUIInput";
import { CheckoutFrame, CheckoutAction } from "./CheckoutFrame";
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
  const [student, setStudent] = useState({ first: "", last: "", email: "", phone: "" });
  const [valid, setValid] = useState({
    first: false,
    last: false,
    email: false,
    phone: false,
  });
  const [notifications, setNotifications] = useState(false);
  const [proof, setProof] = useState<File | null>(null);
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
  async function submit() {
    if (busy || !quote || quote.schedule.length !== count || !proof || !ready)
      return;
    const data = new FormData();
    data.set("first", student.first.trim());
    data.set("last", student.last.trim());
    data.set("email", student.email.trim());
    data.set("phone", student.phone.trim());
    data.set("notificationOptIn", String(notifications));
    data.set("proof", proof);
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
  const ready = Boolean(
    proof &&
      quote &&
      Object.values(student).every((x) => x.trim()) &&
      Object.values(valid).every(Boolean),
  );
  if (done)
    return (
      <main className="ap-min-h-screen ap-bg-[#F7F1E5] ap-px-5 ap-py-16">
        <div className="ap-mx-auto ap-max-w-md ap-rounded-[26px] ap-border ap-border-black/10 ap-bg-white ap-p-8 ap-text-center">
          <h1 className="ap-text-2xl ap-font-semibold">
            Solicitud de compra #{done} recibida
          </h1>
          <p className="ap-mt-3 ap-text-sm ap-leading-6 ap-text-black/50">
            Te enviaremos el acceso a {course.titulo} cuando confirmemos tu
            pago.
          </p>
          <Link className="mp-program-link" to={"/cursos/" + course.slug}>
            Volver al curso
          </Link>
        </div>
      </main>
    );
  const headingClass = "ap-text-xl ap-font-semibold ap-tracking-[-.02em]";
  const grid = "ap-mt-7 ap-grid ap-gap-5 md:ap-grid-cols-2";
  const control =
    "ap-h-[49px] ap-w-full ap-rounded-lg ap-border ap-border-black/20 ap-bg-white ap-px-3 ap-text-sm ap-font-normal ap-outline-none focus:ap-border-black";
  function field(key: keyof typeof student, label: string, rule: string) {
    return (
      <MUIInput
        label={label}
        id={"purchase-" + key}
        name={key}
        value={student[key]}
        rules={["required", rule]}
        filledColor="#FFFFFF"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setStudent((prev) => ({ ...prev, [key]: e.target.value }))
        }
        onChangeError={(ok: boolean) =>
          setValid((prev) => ({ ...prev, [key]: ok }))
        }
      />
    );
  }
  const today = quote ? gs(quote.schedule[0].amount) : "…";
  const summary = (
    <aside className="ap-rounded-[26px] ap-border ap-border-black/10 ap-bg-white ap-p-6">
      <p className="ap-text-xs ap-font-medium ap-uppercase ap-tracking-[.16em] ap-text-black/40">
        Tu compra
      </p>
      <h2 className="ap-mt-4 ap-text-xl ap-font-semibold ap-leading-7">
        {course.titulo}
      </h2>
      {quote && (
        <div className="ap-mt-6 ap-space-y-3 ap-text-sm">
          <div className="ap-flex ap-justify-between ap-gap-4">
            <span>Precio total</span>
            <span>{gs(quote.terms.total)}</span>
          </div>
          {quote.schedule.length > 1 && (
            <>
              <div className="ap-flex ap-justify-between ap-gap-4">
                <span>Saldo tras la entrega</span>
                <span>{gs(quote.terms.total - quote.schedule[0].amount)}</span>
              </div>
              {quote.schedule.slice(1).map((r) => (
                <div
                  key={r.due}
                  className="ap-flex ap-justify-between ap-gap-4 ap-text-black/60"
                >
                  <span>{r.due.split("-").reverse().join("/")}</span>
                  <span>{gs(r.amount)}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      <div className="ap-mt-6 ap-flex ap-items-end ap-justify-between ap-gap-4 ap-border-t ap-border-black/10 ap-pt-5">
        <span className="ap-text-sm ap-text-black/55">Total a pagar hoy</span>
        <strong className="ap-text-2xl ap-font-semibold ap-tracking-[-.03em]">
          {today}
        </strong>
      </div>
    </aside>
  );
  return (
    <CheckoutFrame
      slug={course.slug}
      heading="Completá tu compra"
      courseTitle={course.titulo}
      amount={today}
      summary={summary}
      action={
        <CheckoutAction
          valid={ready}
          loading={busy}
          onClick={submit}
          label="Confirmar compra"
        />
      }
      fields={
        <>
          <h2 className={headingClass}>Datos del estudiante</h2>
          <div className={grid}>
            {field("first", "Nombres *", "isAlphabet")}
            {field("last", "Apellidos *", "isAlphabet")}
            {field("email", "Correo electrónico *", "email")}
            {field("phone", "Teléfono *", "phoneNumber")}
          </div>
          <div className="ap-my-9 ap-h-px ap-bg-black/10" />
          <h2 className={headingClass}>Pago</h2>
          <div className={grid}>
            <label className="ap-flex ap-flex-col ap-gap-2">
              <span className="ap-text-xs ap-font-medium ap-text-black/55">
                Plan de pago
              </span>
              <select
                className={control}
                value={count}
                disabled={busy}
                onChange={(e) => {
                  setError("");
                  setQuote(null);
                  setCount(Number(e.target.value));
                }}
              >
                {Array.from(
                  { length: course.purchase!.maxPayments },
                  (_, i) => (
                    <option key={i} value={i + 1}>
                      {i ? i + 1 + " pagos" : "Al contado"}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="ap-flex ap-flex-col ap-gap-2">
              <span className="ap-text-xs ap-font-medium ap-text-black/55">
                Comprobante · PDF, JPG o PNG (4 MB)
              </span>
              <input
                className="mp-checkout-proof"
                type="file"
                name="proof"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  if (f && f.size > 4 * 1024 * 1024) {
                    setError("El comprobante debe pesar hasta 4 MB.");
                    setProof(null);
                    e.target.value = "";
                  } else {
                    setError("");
                    setProof(f);
                  }
                }}
              />
            </label>
          </div>
          {quote?.terms.instructions && (
            <p
              className="ap-mt-4 ap-text-sm"
              style={{ whiteSpace: "pre-line" }}
            >
              {quote.terms.instructions}
            </p>
          )}
          <label className="ap-mt-8 ap-flex ap-items-start ap-gap-3 ap-rounded-2xl ap-bg-[#F7F1E5] ap-p-4">
            <Checkbox checked={notifications} onChange={e=>setNotifications(e.target.checked)} sx={{p:0,color:"#8A6A00","&.Mui-checked":{color:"#8A6A00"}}}/>
            <span className="ap-text-xs ap-leading-5 ap-text-black/60">Acepto recibir notificaciones sobre mi curso por WhatsApp y SMS.</span>
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="ap-mt-6 lg:ap-hidden">{summary}</div>
        </>
      }
    />
  );
}
