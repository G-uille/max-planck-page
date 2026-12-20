import { useParams } from "react-router-dom";
import usePublicCourses from "../../../hooks/use-public-courses";
import PurchaseCheckout from "../../../components/courses/PurchaseCheckout";

export default function PurchasePage() {
  const { slugCurso } = useParams();
  const { courses, loading } = usePublicCourses();
  if (loading) return <p role="status">Cargando curso…</p>;
  const course = courses.find((item) => item.slug === slugCurso);
  if (!course?.purchase)
    return <p>La compra del curso completo no está disponible.</p>;
  return <PurchaseCheckout key={course.slug} course={course} />;
}
