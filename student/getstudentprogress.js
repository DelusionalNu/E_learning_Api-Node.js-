const sql = require('mssql');
const dbconnect = require('../dbconnect');

async function getStudentProgress(req, res) {
  const { studentId, courseId, teacherId } = req.body;

  if (!studentId || !courseId || !teacherId) {
    return res.status(400).json({ message: 'Missing studentId, courseId or teacherId' });
  }

  try {
    const pool = await dbconnect();

    // ✅ Step 1: Get AllocationID
    const allocResult = await pool.request()
      .input('CourseID', sql.Int, courseId)
      .input('TeacherID', sql.Int, teacherId)
      .query(`
        SELECT AllocationID
        FROM Allocation
        WHERE CourseID = @CourseID AND Tid = @TeacherID
      `);

    if (allocResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Allocation not found for this teacher and course.' });
    }

    const allocationId = allocResult.recordset[0].AllocationID;

    // ✅ Step 2: Count views by ContentType
    const viewResult = await pool.request()
      .input('StudentID', sql.Int, studentId)
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT ContentType, COUNT(DISTINCT ContentID) AS ViewedCount
        FROM [View]
        WHERE StudentID = @StudentID AND AllocationID = @AllocationID AND Viewed = 1
        GROUP BY ContentType
      `);

    // ✅ Step 3: Get total available lectures, quizzes, assignments
    const totalCountsResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT 
          (SELECT COUNT(*) FROM Lectures_Plan WHERE AllocationID = @AllocationID) AS TotalLectures,
          (SELECT COUNT(*) FROM QUIZ WHERE AllocationID = @AllocationID) AS TotalQuizzes,
          (SELECT COUNT(*) FROM Assignment WHERE AllocationID = @AllocationID) AS TotalAssignments
      `);

    const totals = totalCountsResult.recordset[0];

    // ✅ Prepare viewed progress counts
    let progress = {
      lecturesViewed: 0,
      quizzesAttempted: 0,
      assignmentsViewed: 0
    };

    viewResult.recordset.forEach(row => {
      if (row.ContentType === 'Lecture') progress.lecturesViewed = row.ViewedCount;
      if (row.ContentType === 'Quiz') progress.quizzesAttempted = row.ViewedCount;
      if (row.ContentType === 'Assignment') progress.assignmentsViewed = row.ViewedCount;
    });

    // ✅ Final response
    res.status(200).json({
      studentId,
      courseId,
      teacherId,
      allocationId,
      ...progress,
      totalLectures: totals.TotalLectures,
      totalQuizzes: totals.TotalQuizzes,
      totalAssignments: totals.TotalAssignments
    });

  } catch (err) {
    console.error('❌ Error fetching student progress:', err);
    res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}

module.exports = getStudentProgress;
