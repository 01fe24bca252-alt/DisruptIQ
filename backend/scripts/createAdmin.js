
const readline = require("readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const User = require("../models/User");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        await connectDB();

        const existingAdmin = await User.findOne({ role: "Admin" });

        if (existingAdmin) {
            console.log("An Admin account already exists!");
            return;
        }

        const name = await ask("Enter Admin name: ");
        const email = await ask("Enter Admin email: ");
        const password = await ask("Create Admin password: ");

        if (!name.trim() || !email.trim() || password.length < 8) {
            console.log("Enter all details. Password must be at least 8 characters.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = new User({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            role: "Admin",
            department: null
        });

        await admin.save();

        console.log("\nAdmin account created successfully!");
        console.log("Email:", admin.email);
        console.log("Role:", admin.role);

    } catch (error) {
        console.error("Admin creation error:", error.message);
    } finally {
        rl.close();
        await mongoose.connection.close();
    }
}

createAdmin();
