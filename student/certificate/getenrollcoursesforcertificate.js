const sql = require('mssql');
const dbconnect = require('../../dbconnect');

async function getEnrolledCoursesforcertificate(req, res) {
  const { studentId } = req.body; 

  if (!studentId) {
    return res.status(400).json({ message: 'studentId is required' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('StudentID', sql.Int, studentId)
      .query(`
        SELECT 
          e.CourseID,
          c.CourseName,
          u.FName + ' ' + u.LName AS TeacherName,
          e.S_Date,
          e.End_Date,
          e.Certificate,
          e.AllowEarlyCertificate,
          e.AllocationID
        FROM Enroll e
        JOIN Course c ON e.CourseID = c.CourseID
        JOIN Allocation a ON e.AllocationID = a.AllocationID
        JOIN Teacher t ON a.Tid = t.Tid
        JOIN [User] u ON t.Tid = u.UID
        WHERE e.Sid = @StudentID
      `);

    res.status(200).json({
      studentId,
      enrolledCourses: result.recordset
    });

  } catch (err) {
    console.error('❌ Error fetching enrolled courses:', err);
    res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}

module.exports = getEnrolledCoursesforcertificate;
