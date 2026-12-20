import { Link } from "react-router-dom";
import type { Course } from "../../models/Courses.model";
import { numberFormatGuaranies as gs } from "../../utils/numberFormat";

export default function CourseOptions({
  course,
  card = false,
}: {
  course: Course;
  card?: boolean;
}) {
  if (!course.purchase) return null;
  const slug = encodeURIComponent(course.slug);
  const buy = "Comprar curso completo · " + gs(course.purchase.total);
  if (!card) {
    return (
      <Link
        to={"/comprar/" + slug}
        className="ap-mt-3 ap-flex ap-justify-center ap-rounded-full ap-border ap-border-black/10 ap-px-5 ap-py-3 ap-text-sm ap-font-medium ap-text-black ap-no-underline"
      >
        Comprar curso completo · {gs(course.purchase.total)}
      </Link>
    );
  }
  return (
    <div className="ap-mt-3 ap-flex ap-flex-wrap ap-items-center ap-gap-3 ap-text-sm ap-font-medium">
      {course.inscriptionEnabled && (
        <Link className="ap-text-black ap-font-medium" to={"/checkout/" + slug}>
          Inscribirme
        </Link>
      )}
      <Link className="ap-text-black ap-font-medium" to={"/comprar/" + slug}>
        {buy}
      </Link>
    </div>
  );
}
