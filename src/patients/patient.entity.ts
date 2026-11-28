import { Exclude } from 'class-transformer';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { Notification } from '../notifications/notification.entity';

@Entity('patient')
export class Patient {
  @PrimaryGeneratedColumn({ name: 'PatientID', type: 'int' })
  patientId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 20 })
  phoneNumber: string;

  @Exclude()
  @Column({ name: 'Password', type: 'varchar', length: 255, select: false })
  password: string;

  @OneToMany(() => Appointment, (appointment) => appointment.patient)
  appointments: Appointment[];

  @OneToMany(() => Notification, (notification) => notification.patient)
  notifications: Notification[];
}
