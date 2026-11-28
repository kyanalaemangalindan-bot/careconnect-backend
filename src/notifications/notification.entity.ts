import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { Patient } from '../patients/patient.entity';

@Entity('notification')
export class Notification {
  @PrimaryGeneratedColumn({ name: 'NotificationID', type: 'int' })
  notificationId: number;

  @Column({ name: 'AppointmentID', type: 'int' })
  appointmentId: number;

  @ManyToOne(() => Appointment, (appointment) => appointment.notifications, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'AppointmentID' })
  appointment: Appointment;

  @Column({ name: 'PatientID', type: 'int' })
  patientId: number;

  @ManyToOne(() => Patient, (patient) => patient.notifications, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'PatientID' })
  patient: Patient;

  @Column({ name: 'Message', type: 'varchar', length: 255 })
  message: string;

  @Column({ name: 'NotificationType', type: 'varchar', length: 20 })
  notificationType: string;

  @Column({ name: 'SentDate', type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  sentDate: Date;

  @Column({ name: 'Status', type: 'varchar', length: 20 })
  status: string;
}
