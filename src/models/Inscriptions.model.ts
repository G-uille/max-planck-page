export interface Inscripcions {
  name: string;
  lastname: string;
  email: string;
  dni: string;
  ciudad: string;
  courseId: number;
  dueDate: string | Date;
  phone: string;
  smsOptIn?: boolean;
  whatsappOptIn: boolean;
}
