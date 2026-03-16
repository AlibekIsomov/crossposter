import { VercelRequest, VercelResponse } from "@vercel/node";
import bcrypt from "bcryptjs";
import { z, ZodError } from "zod";
import { getDb } from "../../src/lib/db";
import { User } from "../../src/entities/User";
import { signToken } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6, "Password must be at least 6 characters")
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
    // Only allow POST
    if (req.method !== "POST") {
        return sendError(<any>res, "Method not allowed", 405);
    }

    try {
        const db = await getDb();
        const userRepository = db.getRepository(User);

        // Validate body
        const { email, password } = registerSchema.parse(req.body);

        // Check if user exists
        const existingUser = await userRepository.findOne({ where: { email } });
        if (existingUser) {
            return sendError(<any>res, "User already exists", 400);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = userRepository.create({
            email,
            password: hashedPassword
        });
        await userRepository.save(user);

        // Generate token
        const token = signToken(user.id);

        return sendSuccess(<any>res, { token, user: { id: user.id, email: user.email } }, 201);
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({ success: false, error: "Validation failed", details: error.issues });
        }
        console.error("Register Error:", error);
        return sendError(<any>res, "Internal server error", 500);
    }
}
