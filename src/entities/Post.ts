import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany } from "typeorm";
import { User } from "./User";
import { PostResult } from "./PostResult";

@Entity()
export class Post {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("uuid")
    userId!: string;

    @Column({ nullable: true })
    content?: string;

    @Column("simple-array")
    mediaUrls!: string[];

    @Column({ nullable: true })
    mediaType?: string; // "image" | "video"

    @Column({ default: "pending" })
    status!: string; // "pending"|"partial"|"published"|"failed"

    @CreateDateColumn()
    createdAt!: Date;

    @ManyToOne(() => User, (user: User) => user.posts, { onDelete: "CASCADE" })
    user!: User;

    @OneToMany(() => PostResult, (result: PostResult) => result.post)
    results!: PostResult[];
}
