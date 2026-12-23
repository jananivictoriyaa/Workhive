import express from "express";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import Client from "../models/Client.js";
import Student from "../models/Student.js";
import Team from "../models/Team.js";
import TeamMember from "../models/TeamMember.js";

const router = express.Router();

/* -------- Helper Functions -------- */

function isProjectCompletedLate(deadline, endDate) {
  if (!deadline || !endDate) return false;
  const deadlineDate = new Date(deadline);
  deadlineDate.setHours(23, 59, 59, 999);
  const completionDate = new Date(endDate);
  return completionDate > deadlineDate;
}

function isWithinGracePeriod(deadline, endDate) {
  const deadlineDate = new Date(deadline);
  deadlineDate.setHours(23, 59, 59, 999);

  const gracePeriodEnd = new Date(deadlineDate);
  gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
  gracePeriodEnd.setHours(23, 59, 59, 999);

  const completionDate = new Date(endDate);
  return completionDate > deadlineDate && completionDate <= gracePeriodEnd;
}

function calculatePaymentAmount(bidAmount, deadline, endDate) {
  if (!deadline || !endDate) {
    return { paymentAmount: bidAmount, isLate: false, deductionPercent: 0 };
  }

  const isLate = isProjectCompletedLate(deadline, endDate);
  if (!isLate) {
    return { paymentAmount: bidAmount, isLate: false, deductionPercent: 0 };
  }

  const withinGrace = isWithinGracePeriod(deadline, endDate);
  if (withinGrace) {
    return { paymentAmount: bidAmount, isLate: true, deductionPercent: 0, withinGrace: true };
  }

  const reducedAmount = bidAmount * 0.75;
  return {
    paymentAmount: reducedAmount,
    isLate: true,
    withinGrace: false,
    deductionPercent: 25,
    originalAmount: bidAmount,
    deductedAmount: bidAmount * 0.25,
  };
}

/* -------- Get Completed Projects For Payment -------- */
router.get("/completed-projects", async (req, res) => {
  try {
    const projects = await Project.find({ status: "completed" });
    console.log(`📋 Found ${projects.length} completed projects`);

    let result = [];

    for (let project of projects) {
      const proposal = await Proposal.findOne({
        project_id: project.project_id,
        proposal_status: "accepted",
      });

      if (!proposal) continue;

      const student = await Student.findOne(
        { student_id: proposal.student_id },
        "name"
      ).lean();

      const isTeamProject = project.project_type === "team";

      let teamMembers = [];
      let teamName = null;
      let totalTeamMembers = 1;

      if (isTeamProject) {
        const team = await Team.findOne({
          proposal_id: proposal.proposal_id,
        }).lean();

        if (team) {
          teamName = team.team_name;

          const allMembers = [];

          // Add leader
          const leaderStudent = await Student.findOne(
            { student_id: proposal.student_id },
            "name"
          ).lean();
          allMembers.push({
            student_id: proposal.student_id,
            name: leaderStudent?.name || "Unknown",
            is_leader: true,
          });

          // ✅ Exclude leader from TeamMember query to prevent duplicate cards
          const membersData = await TeamMember.find({
            team_id: team.team_id,
            student_id: { $ne: proposal.student_id },
          }).lean();

          for (let member of membersData) {
            const memberStudent = await Student.findOne(
              { student_id: member.student_id },
              "name"
            ).lean();
            allMembers.push({
              student_id: member.student_id,
              name: memberStudent?.name || "Unknown",
              is_leader: false,
            });
          }

          totalTeamMembers = allMembers.length;

          // Filter to only unpaid members
          for (let member of allMembers) {
            const memberAlreadyPaid = await Payment.findOne({
              project_id: project.project_id,
              student_id: member.student_id,
            }).lean();

            if (!memberAlreadyPaid) {
              teamMembers.push(member);
            }
          }
        }
      } else {
        const studentAlreadyPaid = await Payment.findOne({
          project_id: project.project_id,
          student_id: proposal.student_id,
        }).lean();

        if (!studentAlreadyPaid) {
          teamMembers.push({
            student_id: proposal.student_id,
            name: student?.name || "Unknown",
            is_leader: false,
          });
        }
        totalTeamMembers = 1;
      }

      if (teamMembers.length > 0) {
        result.push({
          proposal_id: proposal.proposal_id,
          project_id: project.project_id,
          title: project.title,
          student_id: proposal.student_id,
          student_name: student?.name || "Unknown",
          team_name: teamName || null,
          team_members: teamMembers,
          total_team_members: totalTeamMembers,
          bid_amt: proposal.bid_amount,
          is_team: isTeamProject,
          project_type: project.project_type || "individual",
          project_status: project.status,
          payment_details: calculatePaymentAmount(
            proposal.bid_amount,
            project.deadline,
            project.end_date
          ),
        });
      }
    }

    console.log(`✅ Returning ${result.length} projects ready for payment`);
    res.status(200).json(result);
  } catch (error) {
    console.error("❌ /completed-projects error:", error);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
});

/* -------- Make Payment -------- */
router.post("/make-payment", async (req, res) => {
  try {
    console.log("📥 /make-payment body:", req.body); // ✅ Log full request body

    const { project_id, student_id } = req.body;

    // ✅ Parse total_team_members as a number immediately
    const total_team_members = req.body.total_team_members
      ? Number(req.body.total_team_members)
      : null;

    if (!project_id || !student_id) {
      return res
        .status(400)
        .json({ message: "project_id and student_id are required" });
    }

    // Check duplicate payment
    const existingPayment = await Payment.findOne({ project_id, student_id });
    if (existingPayment) {
      console.log(`⚠️ Duplicate payment attempt: ${student_id} for ${project_id}`);
      return res
        .status(400)
        .json({ message: "Payment already made for this student" });
    }

    // Find accepted proposal
    const proposal = await Proposal.findOne({
      project_id,
      proposal_status: "accepted",
    });
    console.log("📄 Proposal found:", proposal?.proposal_id, "bid:", proposal?.bid_amount);

    if (!proposal) {
      return res
        .status(404)
        .json({ message: "Accepted proposal not found for this project" });
    }

    // Find project
    const project = await Project.findOne({ project_id });
    console.log("🏗️ Project found:", project?.project_id, "status:", project?.status, "type:", project?.project_type);

    if (!project || project.status !== "completed") {
      return res.status(400).json({ message: "Project not completed yet" });
    }

    const paymentCalc = calculatePaymentAmount(
      proposal.bid_amount,
      project.deadline,
      project.end_date
    );
    console.log("💰 Payment calc:", paymentCalc);

    const method =
      req.body.paymentMethod || req.body.payment_method || "gpay";

    const isTeamProject = project.project_type === "team";

    if (isTeamProject) {
      console.log("👥 Team project payment - student:", student_id);

      const team = await Team.findOne({
        proposal_id: proposal.proposal_id,
      }).lean();
      console.log("👥 Team found:", team?.team_id, team?.team_name);

      if (!team) {
        return res.status(400).json({ message: "Team not found" });
      }

      // ✅ Calculate total members directly from DB (leader + members, no duplicates)
      const memberCount = await TeamMember.countDocuments({
        team_id: team.team_id,
        student_id: { $ne: proposal.student_id }, // exclude leader
      });
      const totalMembers = total_team_members || memberCount + 1; // +1 for leader
      console.log("👥 Total members for split:", totalMembers);

      if (!totalMembers || totalMembers < 1) {
        return res
          .status(400)
          .json({ message: "Could not determine total team members" });
      }

      const totalPayment = paymentCalc.paymentAmount;
      const studentPayment = Math.round(totalPayment / totalMembers);
      console.log(`✅ Split: ₹${totalPayment} ÷ ${totalMembers} = ₹${studentPayment}`);

      const payment = new Payment({
        project_id,
        student_id,
        bid_amt: proposal.bid_amount,
        student_earnings: studentPayment,
        payment_method: method,
      });

      await payment.save();
      console.log("✅ Team payment saved:", payment.payment_id);

      return res.status(201).json({
        message: "Payment successful",
        payment_id: payment.payment_id,
        project_id,
        student_id,
        original_bid_amount: proposal.bid_amount,
        total_team_amount: totalPayment,
        total_team_members: totalMembers,
        your_share: studentPayment,
        is_late: paymentCalc.isLate,
        within_grace: paymentCalc.withinGrace,
        deduction_percent: paymentCalc.deductionPercent,
      });
    } else {
      console.log("👤 Individual project payment - student:", student_id);

      const payment = new Payment({
        project_id,
        student_id,
        bid_amt: proposal.bid_amount,
        student_earnings: paymentCalc.paymentAmount,
        payment_method: method,
      });

      await payment.save();
      console.log("✅ Individual payment saved:", payment.payment_id);

      return res.status(201).json({
        message: "Payment successful",
        payment_id: payment.payment_id,
        project_id,
        student_id,
        original_amount: proposal.bid_amount,
        payment_amount: paymentCalc.paymentAmount,
        is_late: paymentCalc.isLate,
        within_grace: paymentCalc.withinGrace,
        deduction_percent: paymentCalc.deductionPercent,
      });
    }
  } catch (error) {
    // ✅ Log the FULL error so you can see exactly what crashed
    console.error("❌ /make-payment error:", error.message);
    console.error(error.stack);
    res.status(500).json({ message: "Payment failed", error: error.message });
  }
});

/* ===== STUDENT PAYMENT HISTORY ===== */
router.get("/student", async (req, res) => {
  try {
    const student_id = req.session.student?.student_id;
    if (!student_id) {
      return res.status(401).json({ message: "Not logged in" });
    }

    const payments = await Payment.find({ student_id }).lean();
    const results = [];

    for (const pay of payments) {
      const project = await Project.findOne({
        project_id: pay.project_id,
      }).lean();
      if (!project) continue;

      const client = await Client.findOne({
        client_id: project.requester_id,
      }).lean();

      // Determine if team or individual project
      const isTeam = project.project_type === "team";
      let teamInfo = null;
      if (isTeam) {
        const team = await Team.findOne({
          proposal_id: pay.project_id // Try to find team by project
        }).lean();
        if (team) {
          teamInfo = {
            team_id: team.team_id,
            team_name: team.team_name,
            team_size: await TeamMember.countDocuments({ team_id: team.team_id }) + 1 // +1 for leader
          };
        }
      }

      results.push({
        payment_id: pay.payment_id,
        project_id: pay.project_id,
        project_title: project.title || "Unknown",
        client_name: client?.name || "Unknown",
        amount_earned: pay.student_earnings,
        payment_method: pay.payment_method || "gpay",
        date: pay.createdAt,
        is_team: isTeam,
        team_info: teamInfo,
        project_budget: project.budget
      });
    }

    res.json(results);
  } catch (err) {
    console.error("Student payment history error:", err);
    res.status(500).json({ message: "Failed to fetch payments" });
  }
});

/* ===== ADMIN: GET ALL PAYMENTS ===== */
router.get("/admin/all-payments", async (req, res) => {
  try {
    const payments = await Payment.find().lean().sort({ createdAt: -1 });
    const results = [];

    for (const payment of payments) {
      const project = await Project.findOne({
        project_id: payment.project_id,
      }).lean();
      if (!project) continue;

      const student = await Student.findOne({
        student_id: payment.student_id,
      }).lean();
      const client = await Client.findOne({
        client_id: project.requester_id,
      }).lean();

      results.push({
        payment_id: payment.payment_id,
        project_id: payment.project_id,
        student_earnings: payment.student_earnings,
        payment_method: payment.payment_method || "gpay",
        payment_date: payment.createdAt,
        project_title: project.title,
        project_budget: project.budget,
        student_id: payment.student_id,
        student_name: student?.name || "Unknown",
        client_id: project.requester_id,
        client_name: client?.name || "Unknown",
      });
    }

    res.json(results);
  } catch (err) {
    console.error("Admin payment history error:", err);
    res.status(500).json({ message: "Failed to fetch payments" });
  }
});

/* ===== ADMIN: GET PAYMENT BY ID ===== */
router.get("/admin/payment/:payment_id", async (req, res) => {
  try {
    const payment = await Payment.findOne({
      payment_id: req.params.payment_id,
    }).lean();
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    const project = await Project.findOne({
      project_id: payment.project_id,
    }).lean();
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const student = await Student.findOne({
      student_id: payment.student_id,
    }).lean();
    const client = await Client.findOne({
      client_id: project.requester_id,
    }).lean();

    res.json({
      payment_id: payment.payment_id,
      project_id: payment.project_id,
      student_id: payment.student_id,
      student_earnings: payment.student_earnings,
      payment_method: payment.payment_method,
      payment_date: payment.createdAt,
      project_title: project.title,
      project_budget: project.budget,
      student_name: student?.name || "Unknown",
      client_name: client?.name || "Unknown",
    });
  } catch (err) {
    console.error("Get payment error:", err);
    res.status(500).json({ message: "Failed to fetch payment" });
  }
});

/* ===== CLIENT: GET TOTAL SPENT ===== */
router.get("/client/total-spent", async (req, res) => {
  try {
    const clientId = req.session.client?.client_id;
    if (!clientId) {
      return res.status(401).json({ message: "Not logged in" });
    }

    const payments = await Payment.find().lean();
    let totalSpent = 0;
    const paymentDetails = [];

    for (const payment of payments) {
      const project = await Project.findOne({
        project_id: payment.project_id,
      }).lean();
      if (!project) continue;

      if (project.requester_id === clientId) {
        totalSpent += payment.student_earnings || 0;
        paymentDetails.push({
          payment_id: payment.payment_id,
          project_id: payment.project_id,
          amount_paid: payment.student_earnings,
          payment_date: payment.createdAt,
        });
      }
    }

    res.status(200).json({
      total_spent: totalSpent,
      payment_count: paymentDetails.length,
      payments: paymentDetails,
    });
  } catch (error) {
    console.error("❌ Client total spent error:", error);
    res.status(500).json({ message: "Failed to fetch total spent" });
  }
});

export default router;