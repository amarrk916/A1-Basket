require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");; // Make sure this matches your backend (bcrypt or bcryptjs)
const User = require("./models/User"); 

// Connect to your cloud database
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("Connected to MongoDB Cloud..."))
    .catch(err => console.error("DB Connection Error:", err));

const createAdmins = async () => {
    try {
        const admins = [
            {
                name: "Poornesh",
                email: "npoorneshgowda2006@gmail.com",
                plainPassword: "poorni#2006",
                role: "ADMIN"
            },
            {
                name: "Prajwal",
                email: "prajwal.ece24@cmrit.ac.in",
                plainPassword: "prajwal@123",
                role: "ADMIN"
            }
        ];

        for (let admin of admins) {
            // 1. Hash the password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(admin.plainPassword, salt);

            // 2. Delete the old user if they exist (to ensure a clean overwrite)
            await User.deleteOne({ email: admin.email });

            // 3. Create the new user
            const newUser = await User.create({
                name: admin.name,
                email: admin.email,
                password: hashedPassword,
                role: admin.role
            });
            
            console.log(`✅ Successfully created/updated: ${newUser.name} (${newUser.email})`);
        }

        console.log("Finished! Both admins are ready to log in.");
        process.exit(0);
    } catch (error) {
        console.error("Error creating admins:", error);
        process.exit(1);
    }
};

createAdmins();