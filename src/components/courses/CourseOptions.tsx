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
  return (
    <div className="mp-course-options">
      {course.inscriptionEnabled ? (
        <Link className="mp-offer-action" to={"/checkout/" + slug}>
          <span>Inscribirme al curso</span>
          <span>{gs(Number(course.precio || 0))}/mes</span>
        </Link>
      ) : (
        <span>Inscripción no habilitada</span>
      )}
      {course.purchase && (
        <Link className="mp-offer-action mp-buy" to={"/comprar/" + slug}>
          <span>Comprar curso completo</span>
          <span>{gs(course.purchase.total)} total</span>
        </Link>
      )}
      {Number(course.matricula) > 0 && (
        <small>Matrícula: {gs(Number(course.matricula))}</small>
      )}
      {details && (
        <Link className="mp-program-link" to={"/cursos/" + slug}>
          Ver programa
        </Link>
      )}
    </div>
  );
}
