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

    // 3️⃣ Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4️⃣ Create client
    const client = new Client({
      name,
      email,
      password: hashedPassword,
      phone_no: phone,
      client_type,
    });

    await client.save();

    // 5️⃣ Create company if needed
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
router.get("/me", async (req, res) => {
  if (req.session.client) {
    const client = await Client.findOne({ client_id: req.session.client.client_id }).select("name email client_type account_status").lean();
    
    return res.json({
      role: "client",
      client_id: req.session.client.client_id,
      name: req.session.client.name,
      email: req.session.client.email,
      client_type: req.session.client.client_type,
      account_status: client?.account_status || "active"
    });
  }

  return res.status(401).json({ message: "Not authenticated" });
});

/* ---------------- CLIENT LOGIN ---------------- */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Find client by email
    const client = await Client.findOne({ email });
    if (!client) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, client.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Store in session
    req.session.client = {
      client_id: client.client_id,
      name: client.name,
      email: client.email,
      client_type: client.client_type,
    };

    res.json({
      message: "Login successful",
      client_id: client.client_id,
      name: client.name,
      email: client.email,
      client_type: client.client_type,
    });
  } catch (err) {
    console.error("Client Login Error:", err);
    return res.status(500).json({ message: err.message });
  }
});

/* ---------------- CLIENT LOGOUT ---------------- */
router.post("/logout", async (req, res) => {
  try {
    req.session.client = null;
    res.json({ message: "Logout successful" });
  } catch (err) {
    console.error("Client Logout Error:", err);
    return res.status(500).json({ message: err.message });
  }
});

export default router;