const sql = require('mssql');
const dbconnect = require('../dbconnect');

async function getCourseRatings(req, res) {
  const { teacherId, courseId } = req.body;

  if (!teacherId || !courseId) {
    return res.status(400).json({ success: false, message: "Missing teacherId or courseId" });
  }

  try {
    const pool = await dbconnect();

    // Step 1: Get student reviews (no CreatedAt used)
    const result = await pool.request()
      .input('Tid', sql.Int, teacherId)
      .input('CourseID', sql.Int, courseId)
      .query(`
        SELECT 
          u.FName + ' ' + u.LName AS StudentName,
          u.Picture,
          cr.Rating,
          cr.Review
        FROM Rates cr
        JOIN Student s ON cr.Sid = s.Sid
        JOIN [User] u ON s.Sid = u.Uid
        WHERE cr.Tid = @Tid AND cr.CourseID = @CourseID AND cr.Review IS NOT NULL
      `);

    const ratings = result.recordset;

    // Step 2: Average Rating
    const avgResult = await pool.request()
      .input('Tid', sql.Int, teacherId)
      .input('CourseID', sql.Int, courseId)
      .query(`
        SELECT AVG(CAST(Rating AS FLOAT)) AS AverageRating
        FROM Rates
        WHERE Tid = @Tid AND CourseID = @CourseID AND Rating IS NOT NULL
      `);

    const averageRating = avgResult.recordset[0].AverageRating || 0;

    return res.json({
      success: true,
      averageRating,
      ratings,
    });

  } catch (error) {
    console.error("Error in getCourseRatings:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
}

module.exports = getCourseRatings;
