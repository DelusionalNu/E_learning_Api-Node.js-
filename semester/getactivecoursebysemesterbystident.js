  const dbconnect = require('../dbconnect');

  const getActiveCoursesBySemesterForStudent = async (req, res) => {
    const { studentId } = req.body;

    if (!studentId) {
      return res.status(400).json({ message: 'Missing studentId' });
    }

    try {
      const pool = await dbconnect();

      // 🔍 Check if any active semester exists (date-only comparison)
      const semesterResult = await pool.request().query(`
        SELECT * FROM Semester 
        WHERE S_Status = 1 
          AND CAST(GETDATE() AS DATE) BETWEEN CAST(S_StartDate AS DATE) AND CAST(S_EndDate AS DATE)
      `);

      if (semesterResult.recordset.length === 0) {
        return res.status(404).json({ error: "No active semester found" });
      }

      // ✅ Enrolled Courses in active semesters
      const enrolledRequest = pool.request();
      const enrolledQuery = await enrolledRequest
        .input('studentId', studentId)
        .query(`
          SELECT DISTINCT 
            c.Courseid, 
            c.CourseName, 
            c.Cduration, 
            c.Description,
            t.Tid AS TeacherID,
            u.FName + ' ' + u.LName AS TeacherName
          FROM Enroll e
          JOIN Allocation a ON e.AllocationID = a.AllocationID
          JOIN Semester s ON a.SID = s.SID
          JOIN Course c ON a.Courseid = c.Courseid
          JOIN Teacher t ON a.Tid = t.Tid
          JOIN [User] u ON t.Tid = u.Uid
          WHERE e.Sid = @studentId 
            AND c.Status = 1 
            AND s.S_Status = 1 
            AND CAST(GETDATE() AS DATE) BETWEEN CAST(s.S_StartDate AS DATE) AND CAST(s.S_EndDate AS DATE)
        `);

      // ✅ Not Enrolled Courses in active semesters
      const notEnrolledRequest = pool.request();
      const notEnrolledQuery = await notEnrolledRequest
        .input('studentId', studentId)
        .query(`
          SELECT DISTINCT 
            c.Courseid, 
            c.CourseName, 
            c.Cduration, 
            c.Description,
            t.Tid AS TeacherID,
            u.FName + ' ' + u.LName AS TeacherName
          FROM Allocation a
          JOIN Semester s ON a.SID = s.SID
          JOIN Course c ON c.Courseid = a.Courseid
          JOIN Teacher t ON t.Tid = a.Tid
          JOIN [User] u ON u.Uid = t.Tid
          WHERE c.Status = 1 
            AND s.S_Status = 1 
            AND CAST(GETDATE() AS DATE) BETWEEN CAST(s.S_StartDate AS DATE) AND CAST(s.S_EndDate AS DATE)
            AND NOT EXISTS (
              SELECT 1 FROM Enroll e
              WHERE e.Sid = @studentId AND e.AllocationID = a.AllocationID
            )
        `);

      res.json({
        enrolledCourses: enrolledQuery.recordset,
        notEnrolledCourses: notEnrolledQuery.recordset,
      });

    } catch (err) {
      console.error("Error fetching courses:", err);
      res.status(500).json({ message: "Failed to fetch active semester", error: err.message });
    }
  };

  module.exports = getActiveCoursesBySemesterForStudent;
