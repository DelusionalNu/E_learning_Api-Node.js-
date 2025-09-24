const dbconnect = require('../dbconnect');
const sql = require('mssql');

async function getNotifications(req, res) {
  const { teacherId } = req.body;

  if (!teacherId) {
    return res.status(400).json({
      success: false,
      message: "Missing teacherId",
    });
  }

  try {
    const pool = await dbconnect();

    // 📌 1️⃣ Unmarked Assignments
    const unmarkedAssignmentsResult = await pool.request()
      .input('TeacherId', sql.Int, teacherId)
      .query(`
        SELECT 
          A.AttemptID,
          A.StudentID,
          A.Asid,
          A.StdFile,
          A.ObtMarks,
          U.FName + ' ' + U.LName AS StudentName,
          C.CourseName,
          C.CourseID,
          ASG.Asid AS AssignmentId
        FROM Attempt A
        JOIN Assignment ASG ON A.Asid = ASG.Asid
        JOIN Allocation AL ON AL.AllocationID = ASG.AllocationID
        JOIN Course C ON AL.CourseID = C.CourseID
        JOIN Student S ON A.StudentID = S.Sid
        JOIN [User] U ON U.Uid = S.Sid
        WHERE A.ObtMarks IS NULL AND AL.Tid = @TeacherId
        ORDER BY A.AttemptID DESC
      `);

    // 📌 2️⃣ Early Certificate Requests
    const earlyCertificateRequestsResult = await pool.request()
      .input('TeacherId', sql.Int, teacherId)
      .query(`
        SELECT 
          ECR.RequestID,
          ECR.Sid,
          ECR.CourseID,
          ECR.AllocationID,
          ECR.RequestDate,
          ECR.Approved,
          U.FName + ' ' + U.LName AS StudentName,
          C.CourseName
        FROM EarlyCertificateRequest ECR
        JOIN Allocation AL ON ECR.AllocationID = AL.AllocationID
        JOIN Course C ON ECR.CourseID = C.CourseID
        JOIN Student S ON ECR.Sid = S.Sid
        JOIN [User] U ON U.Uid = S.Sid
        WHERE AL.Tid = @TeacherId
        ORDER BY ECR.RequestDate DESC
      `);

    // ✅ Combined response
    res.status(200).json({
      success: true,
      unmarkedAssignments: unmarkedAssignmentsResult.recordset,
      earlyCertificateRequests: earlyCertificateRequestsResult.recordset
    });

  } catch (err) {
    console.error("❌ Failed to fetch notifications:", err);
    res.status(500).json({
      success: false,
      message: "Server error while fetching notifications",
      error: err.message,
    });
  }
}

module.exports = getNotifications;
