require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const Faculty = require("./models/Faculty");
const Student = require("./models/Student");

const seedDatabase = async () => {
  await connectDB();
  
  try {
    // Clear existing data
    await Faculty.deleteMany();
    await Student.deleteMany();

    // Hash passwords before storing
    const facultyHash = await bcrypt.hash("password123", 10);
    const studentHash = await bcrypt.hash("123456", 10);

    // Create a demo faculty
    await Faculty.create({
      name: "Prof. John Smith",
      email: "faculty@college.edu",
      password: facultyHash,
      department: "Computer Science"
    });

    // Create demo students
    await Student.insertMany([
      { name: "Alice Smith", rollNumber: "CS101", email: "alice@college.edu", password: studentHash, department: "CS" },
      { name: "Bob Jones", rollNumber: "CS102", email: "bob@college.edu", password: studentHash, department: "CS" },
      { name: "Charlie Brown", rollNumber: "CS103", email: "charlie@college.edu", password: studentHash, department: "CS" },
      { name: "Diana Prince", rollNumber: "CS104", email: "diana@college.edu", password: studentHash, department: "CS" },
    ]);

    console.log("Database seeded successfully with test faculty and students!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
};

seedDatabase();
