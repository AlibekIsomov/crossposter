import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from "typeorm";
import { Platform } from "./Platform";
import { Post } from "./Post";

@Entity()
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password?: string;

    @CreateDateColumn()
    createdAt!: Date;

    @OneToMany(() => Platform, (platform: Platform) => platform.user)
    platforms!: Platform[];

    @OneToMany(() => Post, (post: Post) => post.user)
    posts!: Post[];
}
