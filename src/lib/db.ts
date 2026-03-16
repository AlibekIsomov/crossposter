import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "../entities/User";
import { Platform } from "../entities/Platform";
import { Post } from "../entities/Post";
import { PostResult } from "../entities/PostResult";

let initializedDataSource: DataSource | null = null;

// Allow turning off SSL for local docker dev
const isLocal = process.env.DATABASE_URL?.includes("localhost") || process.env.DATABASE_URL?.includes("db:5432");

export const AppDataSource = new DataSource({
    type: "postgres",
    url: process.env.DATABASE_URL,
    synchronize: process.env.NODE_ENV !== "production", // auto-create tables in dev
    logging: process.env.NODE_ENV !== "production",
    entities: [User, Platform, Post, PostResult],
    subscribers: [],
    migrations: [],
    ssl: isLocal ? false : {
        rejectUnauthorized: false
    }
});

export const getDb = async () => {
    if (initializedDataSource) {
        return initializedDataSource;
    }
    
    if (AppDataSource.isInitialized) {
        initializedDataSource = AppDataSource;
        return initializedDataSource;
    }

    initializedDataSource = await AppDataSource.initialize();
    console.log("Database connection initialized");
    return initializedDataSource;
};
