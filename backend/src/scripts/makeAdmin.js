import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import connectDB from "../db/index.js";
import { User } from "../models/user.model.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const identifier = process.argv[2]?.trim().toLowerCase();

if (!identifier) {
    console.error("Usage: npm run make-admin -- <email-or-username>");
    process.exit(1);
}

try {
    await connectDB();
    const user = await User.findOneAndUpdate(
        { $or: [{ email: identifier }, { userName: identifier }] },
        { $set: { role: "admin", isBlocked: false } },
        { new: true }
    ).select("userName email role");

    if (!user) {
        console.error(`No user found matching "${identifier}"`);
        process.exitCode = 1;
    } else {
        console.log(`Promoted to admin: ${user.userName} (${user.email})`);
    }
} finally {
    await mongoose.disconnect();
}
