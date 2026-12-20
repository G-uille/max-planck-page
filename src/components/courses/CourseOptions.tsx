import { Link } from "react-router-dom";
import type { Course } from "../../models/Courses.model";
import "./course-options.css";

export default function CourseOptions({
  course,
  card = false,
}: {
  course: Course;
  card?: boolean;
}) {
  if (!course.purchase) return null;
  const slug = encodeURIComponent(course.slug);
  const buy = "Comprar curso completo";
  if (!card) {
    return (
      <Link
        to={"/comprar/" + slug}
        className="mp-buy-course ap-mt-3"
      >
        {buy}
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
      <Link className="mp-buy-course" to={"/comprar/" + slug}>
        {buy}
      </Link>
    </div>
  );
}
