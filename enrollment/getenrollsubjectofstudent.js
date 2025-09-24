const sql = require('mssql');
const dbconnect = require('../dbconnect');

const getEnrolledCoursesOfStudent = async (req, res) => {
  const { StudentID } = req.body;

  if (!StudentID) {
    return res.status(400).json({ error: 'StudentID is required in the request body.' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('StudentID', sql.Int, StudentID)
      .query(`
        SELECT
          c.CourseID,
          c.CourseName,
          c.Description,
          c.Cduration AS CourseDuration,
          e.Timeframe AS EnrollDuration,
          e.S_Date,
          t.Tid AS TeacherId,
          u.FName + ' ' + u.LName AS TeacherName,
          (
            SELECT AVG(CAST(Rating AS FLOAT))
            FROM Rates r
            WHERE r.CourseID = c.CourseID AND r.Tid = t.Tid AND r.Rating IS NOT NULL
          ) AS AverageRating
        FROM Enroll e
        JOIN Allocation a ON e.AllocationID = a.AllocationID
        JOIN Course c ON a.CourseID = c.CourseID
        JOIN Teacher t ON a.Tid = t.Tid
        JOIN [User] u ON u.Uid = t.Tid
        WHERE e.Sid = @StudentID AND e.Active_Flag = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'No active enrolled courses found.' });
    }

    // Optional: Add expiry info
    const currentDate = new Date();
    const enriched = result.recordset.map(course => {
      const enrollDate = new Date(course.S_Date);
      const expireDate = new Date(enrollDate);
      expireDate.setDate(expireDate.getDate() + (course.EnrollDuration * 7));
      course.IsExpired = expireDate < currentDate;
      return course;
    });

    res.status(200).json(enriched);
  } catch (err) {
    console.error("❌ Error fetching enrolled courses:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = getEnrolledCoursesOfStudent;
