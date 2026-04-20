import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
import { config } from "dotenv";
import path from "path";

config({ path: path.resolve(__dirname, "../../.env.local") });
config({ path: path.resolve(__dirname, "../../.env") });

export const env = createEnv({
    server: {
        // Clerk
        CLERK_SECRET_KEY: z.string().min(1),
        CLERK_JWKS_URL: z.string().url(),
        // Database
        DATABASE_URL: z.string().url(),
        DIRECT_URL: z.string().url(),
        // Redis
        REDIS_URL: z.string().url(),
        // Razorpay
        RAZORPAY_KEY_ID: z.string().min(1),
        RAZORPAY_KEY_SECRET: z.string().min(1),
        RAZORPAY_WEBHOOK_SECRET: z.string().min(1),
        // GCP
        GCP_PROJECT_ID: z.string().min(1),
        // Ingest
        ISC_INGEST_SECRET: z.string().min(1),
    },
    client: {
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
        NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().min(1),
    },
    runtimeEnv: {
        CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
        CLERK_JWKS_URL: process.env.CLERK_JWKS_URL,
        DATABASE_URL: process.env.DATABASE_URL,
        DIRECT_URL: process.env.DIRECT_URL,
        REDIS_URL: process.env.REDIS_URL,
        RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
        RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
        RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
        GCP_PROJECT_ID: process.env.GCP_PROJECT_ID,
        ISC_INGEST_SECRET: process.env.ISC_INGEST_SECRET,
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
        NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    },
});