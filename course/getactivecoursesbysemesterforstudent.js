const sql = require('mssql');
const dbconnect = require('../dbconnect');

const getActiveCoursesByStudent = async (req, res) => {
  const { studentId } = req.body;

  if (!studentId) {
    return res.status(400).json({ message: 'Missing studentId' });
  }

  try {
    const pool = await dbconnect();

    const addRatings = async (courses) => {
      for (const course of courses) {
        const avgResult = await pool.request()
          .input('Tid', sql.Int, course.TeacherID)
          .input('CourseID', sql.Int, course.Courseid)
          .query(`
            SELECT AVG(CAST(Rating AS FLOAT)) AS AverageRating
            FROM Rates
            WHERE Tid = @Tid AND CourseID = @CourseID AND Rating IS NOT NULL
          `);
        course.AverageRating = avgResult.recordset[0].AverageRating || 0;
      }
    };

    // ✅ Enrolled Courses with time frame check
    const enrolledQuery = await pool.request()
      .input('studentId', sql.Int, studentId)
      .query(`
        WITH RankedEnrolled AS (
          SELECT 
            e.AllocationID,
            e.S_Date,
            e.Timeframe,
            c.Courseid, 
            c.CourseName, 
            c.Cduration, 
            c.Description,
            t.Tid AS TeacherID,
            u.FName + ' ' + u.LName AS TeacherName,
            ROW_NUMBER() OVER (PARTITION BY c.Courseid ORDER BY e.AllocationID DESC) AS rn
          FROM Enroll e
          JOIN Allocation a ON e.AllocationID = a.AllocationID
          JOIN Course c ON a.Courseid = c.Courseid
          JOIN Teacher t ON a.Tid = t.Tid
          JOIN [User] u ON t.Tid = u.Uid
          WHERE c.Status = 1 AND e.Sid = @studentId
        )
        SELECT * FROM RankedEnrolled WHERE rn = 1;
      `);

    const enrolledRaw = enrolledQuery.recordset;
    const enrolledCourses = [];
    const expiredCourses = [];

    const now = new Date();

    for (const course of enrolledRaw) {
      const enrollDate = new Date(course.S_Date);
      const expireDate = new Date(enrollDate);
      expireDate.setDate(enrollDate.getDate() + (course.Timeframe * 7));

      if (now > expireDate) {
        expiredCourses.push(course); // move to notEnrolledCourses
      } else {
        enrolledCourses.push(course); // still active
      }
    }

    await addRatings(enrolledCourses);
    await addRatings(expiredCourses);

    // ✅ Not Enrolled Courses
    const notEnrolledQuery = await pool.request()
      .input('studentId', sql.Int, studentId)
      .query(`
        WITH RankedNotEnrolled AS (
          SELECT 
            a.AllocationID,
            c.Courseid, 
            c.CourseName, 
            c.Cduration, 
            c.Description,
            t.Tid AS TeacherID,
            u.FName + ' ' + u.LName AS TeacherName,
            ROW_NUMBER() OVER (PARTITION BY c.Courseid ORDER BY a.AllocationID DESC) AS rn
          FROM Allocation a
          JOIN Course c ON a.Courseid = c.Courseid
          JOIN Teacher t ON a.Tid = t.Tid
          JOIN [User] u ON u.Uid = t.Tid
          WHERE 
            c.Status = 1
            AND NOT EXISTS (
              SELECT 1 FROM Enroll e
              WHERE e.Sid = @studentId AND e.AllocationID = a.AllocationID
            )
        )
        SELECT * FROM RankedNotEnrolled WHERE rn = 1;
      `);

    const notEnrolledCourses = notEnrolledQuery.recordset;
    await addRatings(notEnrolledCourses);

    // 🔁 Combine expired + not enrolled as re-enrollable
    res.json({
      enrolledCourses,
      notEnrolledCourses: [...notEnrolledCourses, ...expiredCourses]
    });

  } catch (err) {
    console.error("❌ Error fetching courses:", err.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

module.exports = getActiveCoursesByStudent;
