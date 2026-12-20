import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button, CircularProgress } from "@mui/material";

export function CheckoutAction({
  valid,
  loading,
  onClick,
  label = "Confirmar inscripción",
}: {
  valid: boolean;
  loading: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <Button
      fullWidth
      disabled={!valid || loading}
      onClick={onClick}
      sx={{
        mt: 2,
        minHeight: 50,
        borderRadius: "999px",
        bgcolor: valid ? "#FFC62D" : "rgba(0,0,0,.09)",
        color: valid ? "#111" : "rgba(0,0,0,.35)",
        boxShadow: "none",
        textTransform: "none",
        font: "500 14px Poppins",
        "&:hover": {
          bgcolor: valid ? "#EAB400" : "rgba(0,0,0,.09)",
          boxShadow: "none",
        },
        "&.Mui-disabled": {
          bgcolor: "rgba(0,0,0,.09)",
          color: "rgba(0,0,0,.35)",
        },
      }}
    >
      {loading ? (
        <CircularProgress size={19} sx={{ color: "#806100" }} />
      ) : (
        label
      )}
    </Button>
  );
}

type Props = {
  slug: string;
  heading: string;
  courseTitle: string;
  amount: string;
  fields: ReactNode;
  summary: ReactNode;
  action: ReactNode;
  mobileExtra?: ReactNode;
  feedback?: ReactNode;
};
export function CheckoutFrame({
  slug,
  heading,
  courseTitle,
  amount,
  fields,
  summary,
  action,
  mobileExtra,
  feedback,
}: Props) {
  return (
    <div className="ap-min-h-screen ap-bg-[#F7F1E5] ap-px-5 ap-pb-44 ap-pt-8 md:ap-px-8 md:ap-pb-20 md:ap-pt-12">
      <div className="ap-mx-auto ap-max-w-[1280px]">
        <div className="ap-mb-9">
          <Link
            to={"/cursos/" + encodeURIComponent(slug)}
            className="ap-text-xs ap-font-medium ap-uppercase ap-tracking-[.16em] ap-text-black/45 ap-no-underline"
          >
            ← Volver al curso
          </Link>
          <h1 className="ap-mt-4 ap-text-4xl ap-font-semibold ap-leading-tight ap-tracking-[-.045em] md:ap-text-5xl">
            {heading}
          </h1>
        </div>
        <div className="ap-grid ap-gap-6 lg:ap-grid-cols-[minmax(0,1fr)_410px] lg:ap-items-start">
          <section className="ap-rounded-[26px] ap-border ap-border-black/10 ap-bg-white ap-p-5 md:ap-p-8">
            {fields}
          </section>
          <div className="ap-hidden lg:ap-block lg:ap-sticky lg:ap-top-24">
            {summary}
            {action}
          </div>
        </div>
      </div>
      <div className="ap-fixed ap-inset-x-0 ap-bottom-0 ap-z-50 ap-border-t ap-border-black/10 ap-bg-white ap-p-4 ap-shadow-[0_-12px_35px_rgba(0,0,0,.08)] lg:ap-hidden">
        <div className="ap-mb-3 ap-flex ap-items-center ap-justify-between ap-gap-4">
          <div className="ap-min-w-0">
            <p className="ap-truncate ap-text-xs ap-font-medium">
              {courseTitle}
            </p>
            <p className="ap-mt-1 ap-text-[11px] ap-text-black/45">
              Total inicial
            </p>
          </div>
          <strong className="ap-shrink-0 ap-text-lg ap-font-semibold">
            {amount}
          </strong>
        </div>
        {mobileExtra}
        {action}
      </div>
      {feedback}
    </div>
  );
}
