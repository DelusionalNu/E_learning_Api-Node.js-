const sql = require('mssql');
const dbconnect = require('../../dbconnect');

async function getStudentCertificates(req, res) {
  const { studentId } = req.body;

  if (!studentId) {
    return res.status(400).json({ message: 'studentId is required' });
  }

  try {
    const pool = await dbconnect();

    // Get all enrollments for this student
    const enrollmentsResult = await pool.request()
      .input('StudentID', sql.Int, studentId)
      .query(`
        SELECT 
          e.EnrollID,
          e.S_Date,
          e.End_Date,
          e.CourseID,
          e.AllocationID,
          c.CourseName,
          t.Tid AS TeacherID,
          u.FName + ' ' + u.LName AS TeacherName
        FROM Enroll e
        JOIN Course c ON e.CourseID = c.CourseID
        JOIN Allocation a ON e.AllocationID = a.AllocationID
        JOIN Teacher t ON a.Tid = t.Tid
        JOIN [User] u ON t.Tid = u.UID
        WHERE e.Sid = @StudentID
      `);

    const certificates = [];

    for (const enroll of enrollmentsResult.recordset) {
      const {
        AllocationID,
        CourseID,
        S_Date,
        End_Date,
        CourseName,
        TeacherName,
        TeacherID
      } = enroll;

      // Get viewed content progress
      const viewResult = await pool.request()
        .input('StudentID', sql.Int, studentId)
        .input('AllocationID', sql.Int, AllocationID)
        .query(`
          SELECT ContentType, COUNT(DISTINCT ContentID) AS ViewedCount
          FROM [View]
          WHERE StudentID = @StudentID AND AllocationID = @AllocationID AND Viewed = 1
          GROUP BY ContentType
        `);

      const progress = { lectures: 0, quizzes: 0, assignments: 0 };
      viewResult.recordset.forEach(row => {
        if (row.ContentType === 'Lecture') progress.lectures = row.ViewedCount;
        if (row.ContentType === 'Quiz') progress.quizzes = row.ViewedCount;
        if (row.ContentType === 'Assignment') progress.assignments = row.ViewedCount;
      });

      // Get total available content
      const totalResult = await pool.request()
        .input('AllocationID', sql.Int, AllocationID)
        .query(`
          SELECT 
            (SELECT COUNT(*) FROM Lectures_Plan WHERE AllocationID = @AllocationID) AS TotalLectures,
            (SELECT COUNT(*) FROM QUIZ WHERE AllocationID = @AllocationID) AS TotalQuizzes,
            (SELECT COUNT(*) FROM Assignment WHERE AllocationID = @AllocationID) AS TotalAssignments
        `);

      const totals = totalResult.recordset[0];

      const today = new Date();
      const endDate = new Date(End_Date);
      const timeframeCompleted = today >= endDate;

      const quizPercentage = totals.TotalQuizzes > 0
        ? Math.round((progress.quizzes / totals.TotalQuizzes) * 100)
        : 0;

      // ✅ Real eligibility check: all viewed AND time frame passed
      const eligibleForCertificate =
        progress.lectures === totals.TotalLectures &&
        progress.quizzes === totals.TotalQuizzes &&
        progress.assignments === totals.TotalAssignments &&
        timeframeCompleted;

      certificates.push({
        courseName: CourseName,
        teacherName: TeacherName,
        teacherId: TeacherID,
        courseId: CourseID,
        allocationId: AllocationID,
        startDate: S_Date,
        endDate: End_Date,
        lecturesViewed: progress.lectures,
        totalLectures: totals.TotalLectures,
        quizzesAttempted: progress.quizzes,
        totalQuizzes: totals.TotalQuizzes,
        assignmentsViewed: progress.assignments,
        totalAssignments: totals.TotalAssignments,
        timeframeCompleted,
        quizPercentage,
        eligibleForCertificate
      });
    }

    return res.status(200).json({
      studentId,
      certificates
    });

  } catch (err) {
    console.error('❌ Error fetching certificates:', err);
    return res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}

module.exports = getStudentCertificates;
