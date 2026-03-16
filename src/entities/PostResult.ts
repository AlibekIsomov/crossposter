import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from "typeorm";
import { Post } from "./Post";

@Entity()
export class PostResult {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("uuid")
    postId!: string;

    @Column()
    platformId!: string;

    @Column()
    platformType!: string;

    @Column({ nullable: true })
    targetId?: string; // e.g., Telegram Chat ID, Discord Channel ID

    @Column()
    status!: string; // "success" | "failed" | "pending"

    @Column({ nullable: true })
    error?: string;

    @Column({ nullable: true })
    externalId?: string;

    @CreateDateColumn()
    createdAt!: Date;

    @ManyToOne(() => Post, post => post.results, { onDelete: "CASCADE" })
    post!: Post;
}
