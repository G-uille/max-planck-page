import { Link } from "react-router-dom";
import type { Course } from "../../models/Courses.model";
import { numberFormatGuaranies as gs } from "../../utils/numberFormat";
import "./course-options.css";

export default function CourseOptions({
  course,
  details = false,
}: {
  course: Course;
  details?: boolean;
}) {
  const slug = encodeURIComponent(course.slug);
  const fee = Number(course.matricula || 0);
  const purchase = course.purchase;
  return (
    <div className="mp-course-options">
      <div className="mp-course-option">
        <strong>Inscripción al curso</strong>
        <span>
          {gs(Number(course.precio || 0))} por mes ·{" "}
          {fee ? "Matrícula " + gs(fee) : "Sin matrícula"}
        </span>
        {course.inscriptionEnabled ? (
          <Link className="mp-offer-action" to={"/checkout/" + slug}>
            Inscribirme al curso
          </Link>
        ) : (
          <span>Inscripción no habilitada</span>
        )}
      </div>
      {purchase && (
        <div className="mp-course-option">
          <strong>Compra del curso completo</strong>
          <span>
            {gs(purchase.total)} en total ·{" "}
            {purchase.maxPayments > 1
              ? "Al contado o hasta " + purchase.maxPayments + " pagos"
              : "Al contado"}
          </span>
          <Link className="mp-offer-action mp-buy" to={"/comprar/" + slug}>
            Comprar curso completo
          </Link>
        </div>
      )}
      {details && (
        <Link className="mp-program-link" to={"/cursos/" + slug}>
          Ver programa
        </Link>
      )}
    </div>
  );
}
