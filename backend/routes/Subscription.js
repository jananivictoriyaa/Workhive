import express from "express";
import Student from "../models/Student.js";
import StudentSubscription from "../models/StudentSubscription.js";
import Client from "../models/Client.js";
import ClientSubscription from "../models/ClientSubscription.js";
import Proposal from "../models/Proposal.js";

const router = express.Router();

/* ---------------------------------------
   1️⃣ GET ALL SUBSCRIPTION PLANS
----------------------------------------*/
router.get("/plans", async (req, res) => {
  try {
    const plans = {
      Basic: { name: "Basic", price: 1000, features: ["Apply to unlimited projects", "After 3 free projects", "Unlimited bids", "Free chat"] },
      Pro: {
        name: "Pro",
        price: 2000,
        features: [
          "Top proposal placement",
          "Skill-match recommendations",
          "Unlimited bids",
          "Free chat"
        ],
      },
      Premium: {
        name: "Premium",
        price: 3000,
        features: [
          "Top proposal placement",
          "Skill-match recommendations",
          "Bid on high-budget projects ≥ 7000",
          "Unlimited bids",
          "Free chat"
        ],
      },
    };
    res.json(plans);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch plans" });
  }
});

/* ---------------------------------------
   2️⃣ PROCESS SUBSCRIPTION PAYMENT (Card)
----------------------------------------*/
router.post("/process-payment", async (req, res) => {
  try {
    console.log("Payment request received:", req.body);
    
    const { studentId, clientId, plan, cardNumber, expiryDate, cvv } = req.body;
    const userId = studentId || clientId;
    const userType = studentId ? "student" : "client";

    // Validate input
    if (!userId) {
      return res.status(400).json({ message: "Student ID or Client ID is required" });
    }

    if (userType === "student" && !["Basic", "Pro", "Premium"].includes(plan)) {
      return res.status(400).json({ message: "Invalid plan for student" });
    }

    if (userType === "client" && !["Basic", "Premium"].includes(plan)) {
      return res.status(400).json({ message: "Invalid plan for client" });
    }

    // Card validation
    const cardNumPattern = /^\d{16}$/;
    if (!cardNumber || !cardNumPattern.test(cardNumber.replace(/\s/g, ""))) {
      return res.status(400).json({ message: "Card number must be 16 digits" });
    }

    // Expiry date validation (MM/YY format)
    const expiryPattern = /^(0[1-9]|1[0-2])\/\d{2}$/;
    if (!expiryDate || !expiryPattern.test(expiryDate)) {
      return res.status(400).json({ message: "Expiry date must be in MM/YY format" });
    }

    // Check if card is not expired
    const [month, year] = expiryDate.split("/");
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;

    const expiryYear = parseInt(year);
    const expiryMonth = parseInt(month);

    if (expiryYear < currentYear || (expiryYear === currentYear && expiryMonth < currentMonth)) {
      return res.status(400).json({ message: "Card has expired" });
    }

    // CVV validation (3 or 4 digits)
    const cvvPattern = /^\d{3,4}$/;
    if (!cvv || !cvvPattern.test(cvv)) {
      return res.status(400).json({ message: "CVV must be 3 or 4 digits" });
    }

    // Handle Student Subscription
    if (userType === "student") {
      console.log("Processing student payment for:", studentId);
      const student = await Student.findOne({ student_id: studentId });
      if (!student) {
        console.log("Student not found with ID:", studentId);
        return res.status(404).json({ message: "Student not found" });
      }

      console.log("Student found:", student._id);

      // Save subscription to StudentSubscription model
      const planPrices = { Basic: 1000, Pro: 2000, Premium: 3000 };
      const startDate = new Date();
      const subscriptionExpiryDate = new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year
      
      const newSubscription = new StudentSubscription({
        studentId,
        subscriptionPlan: plan,
        price: planPrices[plan],
        startDate,
        expiryDate: subscriptionExpiryDate,
        isActive: true,
      });
      await newSubscription.save();

      // Update student hasPaidSubscription flag
      await Student.findOneAndUpdate(
        { student_id: studentId },
        { hasPaidSubscription: true }
      );

      res.json({ 
        message: `${plan} subscription activated successfully`, 
        subscription: newSubscription 
      });
    } 
    // Handle Client Subscription
    else if (userType === "client") {
      console.log("Processing client payment for:", clientId);
      const client = await Client.findOne({ client_id: clientId });
      if (!client) {
        console.log("Client not found with ID:", clientId);
        return res.status(404).json({ message: "Client not found" });
      }

      console.log("Client found:", client._id);

      // Plan prices and billing cycles for clients
      const planConfig = {
        Basic: { price: 199, cycle: "monthly" },
        Premium: { price: 1999, cycle: "yearly" }
      };

      const config = planConfig[plan];
      const startDate = new Date();
      const subscriptionExpiryDate = plan === "Monthly" 
        ? new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000)  // 30 days
        : new Date(startDate.getFullYear() + 1, startDate.getMonth(), startDate.getDate()); // 1 year

      const newSubscription = new ClientSubscription({
        clientId,
        subscriptionPlan: plan,
        price: config.price,
        billingCycle: config.cycle,
        startDate,
        expiryDate: subscriptionExpiryDate,
        isActive: true,
      });
      await newSubscription.save();

      // Update client subscription_plan
      await Client.findOneAndUpdate(
        { client_id: clientId },
        { subscription_plan: plan === "free" ? "free" : "paid" }
      );

      res.json({ 
        message: `${plan} subscription activated successfully`, 
        subscription: newSubscription 
      });
    }
  } catch (err) {
    console.error("Payment processing error:", err.message);
    console.error("Full error:", err);
    res.status(500).json({ message: "Payment processing failed", error: err.message });
  }
});

/* ---------------------------------------
   3️⃣ VERIFY PAYMENT AND SAVE SUBSCRIPTION (DEPRECATED - Razorpay)
----------------------------------------*/
// (This route is deprecated and no longer used - kept for reference only)

/* ---------------------------------------
   4️⃣ CHECK ACCESS FOR PROJECT SUBMISSION & Features
----------------------------------------*/
router.get("/check-access", async (req, res) => {
  try {
    const studentId = req.session.student?.student_id;
    if (!studentId) {
      return res.status(401).json({ message: "Login required" });
    }

    const completedProjects = await Proposal.countDocuments({
      student_id: studentId,
      proposal_status: "accepted",
    });

    const student = await Student.findOne({ student_id: studentId });
    if (!student) return res.status(404).json({ message: "Student not found" });

    // Fetch active subscription from StudentSubscription model
    const activeSubscription = await StudentSubscription.findOne({
      studentId,
      isActive: true,
      expiryDate: { $gt: new Date() } // Not expired
    }).lean();

    const subscription = activeSubscription?.subscriptionPlan || "Basic";
    const hasPaidSubscription = !!activeSubscription; // true if active subscription exists

    const features = {
      freeProjectsCompleted: completedProjects,
      freeProjectsLimit: 3,
      topPlacement: false,
      skillMatch: false,
      highBudgetBid: false,
      unlimitedBids: true,
      freeChat: true,
    };

    // Feature assignment
    if (subscription === "Pro") {
      features.topPlacement = true;
      features.skillMatch = true;
    }
    if (subscription === "Premium") {
      features.topPlacement = true;
      features.skillMatch = true;
      features.highBudgetBid = true;
    }

    // Free tier access limit: block after 3 projects if not paid
    let allowed = true;
    let message = "Access granted";
    if (!hasPaidSubscription && completedProjects >= 3) {
      allowed = false;
      message = "You have completed 3 free projects. Please upgrade to a paid plan to continue bidding.";
    }

    res.json({
      allowed,
      message,
      subscription,
      hasPaidSubscription,
      features,
      completedProjects,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Access check failed" });
  }
});

/* ---------------------------------------
   5️⃣ GET ALL SUBSCRIPTIONS OF STUDENT
----------------------------------------*/
router.get("/subscriptions/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const subscriptions = await StudentSubscription.find({ studentId }).sort({ createdAt: -1 });
    res.json(subscriptions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch subscriptions" });
  }
});

/* =======================================
   6️⃣ CHECK CLIENT SUBSCRIPTION ACCESS
======================================== */
router.get("/client-access", async (req, res) => {
  try {
    const clientId = req.session.client?.client_id;
    if (!clientId) {
      return res.status(401).json({ message: "Login required", hasAccess: false });
    }

    const client = await Client.findOne({ client_id: clientId }).lean();
    if (!client) return res.status(404).json({ message: "Client not found", hasAccess: false });

    // Fetch active subscription from ClientSubscription model
    const activeSubscription = await ClientSubscription.findOne({
      clientId,
      isActive: true,
      expiryDate: { $gt: new Date() } // Not expired
    }).lean();

    const subscriptionPlan = activeSubscription?.subscriptionPlan || "free";
    const hasSubscription = !!activeSubscription;

    // ✅ SUBSCRIPTION PRIVILEGE HIERARCHY:
    // FREE: No project posting
    // BASIC: Can post projects (minimum requirement) + basic features
    // PREMIUM: All Basic privileges + Premium features (progress tracking, etc.)
    const canPostProjects = subscriptionPlan === "Basic" || subscriptionPlan === "Premium";
    const isPremium = subscriptionPlan === "Premium";

    res.json({
      hasAccess: canPostProjects, // TRUE for Basic and Premium, FALSE for free
      message: canPostProjects ? "Access granted" : "Minimum Basic subscription required to post projects",
      subscriptionPlan, // "free", "Basic", or "Premium"
      hasSubscription, // true only if user has active subscription in ClientSubscription table
      isPremium, // true only if subscriptionPlan === "Premium"
      expiryDate: activeSubscription?.expiryDate || null,
      subscription: activeSubscription || null
    });
  } catch (err) {
    console.error("Client access check error:", err);
    res.status(500).json({ message: "Access check failed", hasAccess: false });
  }
});

export default router;