const dbconnect = require('../dbconnect');
const sql = require('mssql');

async function fetchLectures(req, res) {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({
      success: false,
      message: 'courseId and teacherId are required',
    });
  }

  try {
    const pool = await dbconnect();

    // ✅ Step 1: Get AllocationID (only teacher-based allocation)
    const allocationResult = await pool.request()
      .input('Courseid', sql.Int, courseId)
      .input('Tid', sql.Int, teacherId)
      .query(`
        SELECT AllocationID
        FROM Allocation
        WHERE Courseid = @Courseid AND Tid = @Tid 
      `);

    if (allocationResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No Allocation found for the provided CourseID and TeacherID',
      });
    }

    const allocationID = allocationResult.recordset[0].AllocationID;

    // ✅ Step 2: Fetch lectures for that AllocationID
    const lectureResult = await pool.request()
      .input('AllocationID', sql.Int, allocationID)
      .query(`
        SELECT 
          lp.LID AS LectureNo,
          lp.Content AS LessonTitle,
          lp.Status,
          ls.Link AS MediaLink
        FROM Lectures_Plan lp
        LEFT JOIN Lessons ls ON lp.LID = ls.LID
        WHERE lp.AllocationID = @AllocationID
        ORDER BY lp.LID ASC;
      `);

    return res.status(200).json({
      success: true,
      allocationId: allocationID,
      lectures: lectureResult.recordset
    });

  } catch (error) {
    console.error("❌ Error fetching lectures:", error.stack || error.message);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
}

module.exports = fetchLectures;
