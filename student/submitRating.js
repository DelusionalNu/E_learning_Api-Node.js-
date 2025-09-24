const dbconnect = require('../dbconnect');

async function submitRating(req, res) {
  const { StudentID, CourseID, TeacherID, Rating, Review } = req.body;

  if (!StudentID || !CourseID || !TeacherID || !Rating) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    const pool = await dbconnect();

    // Check if rating already exists
    const checkQuery = `
      SELECT * FROM Rates 
      WHERE Sid = @StudentID AND CourseID = @CourseID AND Tid = @TeacherID
    `;

    const checkResult = await pool.request()
      .input('StudentID', StudentID)
      .input('CourseID', CourseID)
      .input('TeacherID', TeacherID)
      .query(checkQuery);

    if (checkResult.recordset.length > 0) {
      return res.status(409).json({ success: false, message: "Rating already submitted" });
    }

    // Insert new rating
    const insertQuery = `
      INSERT INTO Rates (Sid, CourseID, Tid, Rating, Review)
      VALUES (@StudentID, @CourseID, @TeacherID, @Rating, @Review)
    `;

    await pool.request()
      .input('StudentID', StudentID)
      .input('CourseID', CourseID)
      .input('TeacherID', TeacherID)
      .input('Rating', Rating)
      .input('Review', Review || '')
      .query(insertQuery);

    res.json({ success: true, message: "Rating submitted successfully" });
  } catch (err) {
    console.error("Error submitting rating:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

module.exports = submitRating;
