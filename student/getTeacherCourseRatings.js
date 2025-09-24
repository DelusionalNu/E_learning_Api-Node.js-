const dbconnect = require('../dbconnect');

async function getTeacherCourseRatings(req, res) {
  try {
    const pool = await dbconnect();

    const query = `
      SELECT 
        c.CourseName,
        u.FName + ' ' + u.LName AS TeacherName,
        r.Rating
      FROM Rates r
      JOIN Course c ON c.CourseID = r.CourseID
      JOIN Teacher t ON t.Tid = r.Tid
      JOIN [User] u ON u.Uid = t.Tid
      ORDER BY TeacherName, CourseName
    `;

    const result = await pool.request().query(query);

    res.json({
      success: true,
      data: result.recordset,
    });
  } catch (err) {
    console.error("Error fetching teacher-course ratings:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

module.exports = getTeacherCourseRatings;
