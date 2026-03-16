import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from "typeorm";
import { User } from "./User";

@Entity()
export class Platform {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("uuid")
    userId!: string;

    @Column()
    type!: string; // "telegram" | "discord" | "instagram"

    @Column()
    name!: string;

    @Column({ type: "jsonb" })
    credentials!: any;

    @CreateDateColumn()
    createdAt!: Date;

    @ManyToOne(() => User, user => user.platforms, { onDelete: "CASCADE" })
    user!: User;
}
