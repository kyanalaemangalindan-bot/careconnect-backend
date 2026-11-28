import { Exclude } from 'class-transformer';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('admin')
export class Admin {
  @PrimaryGeneratedColumn({ name: 'AdminID', type: 'int' })
  adminId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Exclude()
  @Column({ name: 'Password', type: 'varchar', length: 255, select: false })
  password: string;
}
