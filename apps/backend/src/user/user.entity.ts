import {
  Column,
  // CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('user')
@Unique(['id'])
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', nullable: true })
  firstname: string;

  @Column({ type: 'varchar', nullable: true })
  lastname: string;

  @Column({ type: 'varchar' })
  email: string;

  // Jamais chargé par défaut (relations, find…) : à demander explicitement (login)
  @Column({ type: 'varchar', select: false })
  password: string;

  // @CreateDateColumn({ type: 'timestamp' })
  // createdAt: Date;

  // @Column({ nullable: true })
  // hashedRefreshToken?: string;
}
