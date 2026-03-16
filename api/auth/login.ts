import { VercelRequest, VercelResponse } from "@vercel/node";
import bcrypt from "bcryptjs";
import { z, ZodError } from "zod";
import { getDb } from "../../src/lib/db";
import { User } from "../../src/entities/User";
import { signToken } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string()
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
        const { email, password } = loginSchema.parse(req.body);

        // Find user
        const user = await userRepository.findOne({ where: { email } });
        if (!user || !user.password) {
            return sendError(<any>res, "Invalid email or password", 401);
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return sendError(<any>res, "Invalid email or password", 401);
        }

        // Generate token
        const token = signToken(user.id);

        return sendSuccess(<any>res, { token, user: { id: user.id, email: user.email } });
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({ success: false, error: "Validation failed", details: error.issues });
        }
        console.error("Login Error:", error);
        return sendError(<any>res, "Internal server error", 500);
    }
}
