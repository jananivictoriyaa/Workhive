import express from "express";
import Client from "../models/Client.js";
import bcrypt from "bcryptjs";
import Student from "../models/Student.js";
import Company from "../models/Company.js";

const router = express.Router();

/* ---------------- CLIENT REGISTER ---------------- */
router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      client_type,
      company_name,
      industry_type,
      company_address,
      company_description,
      company_size,
    } = req.body;

    // 1️⃣ Basic validation
    if (!name || !email || !password || !phone || !client_type) {
      return res.status(400).json({ message: "All required fields must be filled" });
    }

    if (!/^\d{4}$/.test(password)) {
      return res.status(400).json({ message: "Password must be exactly 4 digits" });
    }

    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ message: "Phone number must be 10 digits" });
    }

    if (!email.includes("@")) {
      return res.status(400).json({ message: "Invalid email" });
    }

    if (client_type !== "individual") {
      if (!company_name || !industry_type) {
        return res.status(400).json({ message: "Company name and industry type are required" });
      }
    }

    // ✅ GLOBAL phone + email uniqueness check
    const phoneOrEmailExists =
      (await Client.findOne({ $or: [{ phone_no: phone }, { email }] })) ||
      (await Student.findOne({ $or: [{ phone_no: phone }, { email }] }));

    if (phoneOrEmailExists) {
      return res.status(400).json({
        message: "Email or phone number already registered",
      });
    }

    // 3️⃣ Create client
    const client = new Client({
      name,
      email,
      password,
      phone_no: phone,
      client_type,
    });

    await client.save();

    // 4️⃣ Create company if needed
    let company = null;
    if (client_type !== "individual") {
      company = new Company({
        client_id: client.client_id,
        company_name,
        industry_type,
        company_address: company_address || "",
        company_description: company_description || "",
        company_size: company_size || "small",
      });

      await company.save();
    }

    return res.status(201).json({
      message: "Client registered successfully",
      client_id: client.client_id,
      company_id: company?.company_id || null,
    });

  } catch (err) {
    console.error("Client Register Error:", err);
    return res.status(500).json({ message: err.message });
  }
});

/* ---------------- GET LOGGED-IN CLIENT ---------------- */
router.get("/me", (req, res) => {
  if (req.session.client) {
    return res.json({
      role: "client",
      client_id: req.session.client.client_id,
      name: req.session.client.name,
      email: req.session.client.email,
      client_type: req.session.client.client_type
    });
  }

  return res.status(401).json({ message: "Not authenticated" });
});

export default router;