// controllers/getAllocationId.js

const dbconnect = require('../dbconnect');
const sql = require('mssql');

async function getAllocationId(req, res) {
  const { teacherId, courseId } = req.body;

  if (!teacherId || !courseId) {
    return res.status(400).json({ success: false, message: "Missing inputs" });
  }

  try {
    const pool = await dbconnect();
    const result = await pool.request()
      .input('teacherId', sql.Int, teacherId)
      .input('courseId', sql.Int, courseId)
      .query(`
        SELECT AllocationID 
        FROM Allocation 
        WHERE Tid = @teacherId AND CourseID = @courseId
      `);

    if (result.recordset.length > 0) {
      res.status(200).json({ success: true, allocationId: result.recordset[0].AllocationID });
    } else {
      res.status(404).json({ success: false, message: "Allocation not found" });
    }
  } catch (err) {
    console.error("Failed to get allocation ID:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

module.exports = getAllocationId;
