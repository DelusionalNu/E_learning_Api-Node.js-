const sql = require('mssql');
const dbconnect = require('../dbconnect');

const getEnrolledCoursesOfStudentforrating = async (req, res) => {
  const { StudentID } = req.body;

  if (!StudentID) {
    return res.status(400).json({ error: 'StudentID is required in the request body.' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('StudentID', sql.Int, StudentID)
      .query(`
        SELECT DISTINCT
          c.CourseID,
          c.CourseName,
          c.Description,
          c.Cduration AS CourseDuration,
          e.Timeframe AS EnrollDuration,
          e.S_Date AS EnrollDate,
          a.AllocationID,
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
        WHERE e.Sid = @StudentID
      `);

    const currentDate = new Date();
    const allCourses = [];

    for (const course of result.recordset) {
      const enrollDate = new Date(course.EnrollDate);
      const expireDate = new Date(enrollDate);
      expireDate.setDate(expireDate.getDate() + (course.EnrollDuration * 7));
      const isExpired = expireDate < currentDate;

      if (isExpired) continue;

      const allocationID = course.AllocationID;

      // Get total content counts
      const totalsQuery = await pool.request()
        .input('AllocationID', sql.Int, allocationID)
        .query(`
          SELECT 
            (SELECT COUNT(*) FROM Lectures_Plan WHERE AllocationID = @AllocationID) AS TotalLectures,
            (SELECT COUNT(*) FROM Quiz WHERE AllocationID = @AllocationID) AS TotalQuizzes,
            (SELECT COUNT(*) FROM Assignment WHERE AllocationID = @AllocationID) AS TotalAssignments
        `);

      const totals = totalsQuery.recordset[0];

      // Get student progress
      const viewsQuery = await pool.request()
        .input('StudentID', sql.Int, StudentID)
        .input('AllocationID', sql.Int, allocationID)
        .query(`
          SELECT ContentType, COUNT(DISTINCT ContentID) AS ViewedCount
          FROM [View]
          WHERE StudentID = @StudentID AND AllocationID = @AllocationID AND Viewed = 1
          GROUP BY ContentType
        `);

      const progress = { Lecture: 0, Quiz: 0, Assignment: 0 };
      viewsQuery.recordset.forEach(row => {
        progress[row.ContentType] = row.ViewedCount;
      });

      const lecturesComplete = progress.Lecture >= totals.TotalLectures;
      const quizzesComplete = progress.Quiz >= totals.TotalQuizzes;
      const assignmentsComplete = progress.Assignment >= totals.TotalAssignments;

      // ✅ Add CanRate flag to course
      course.CanRate = lecturesComplete && quizzesComplete && assignmentsComplete;

      allCourses.push(course);
    }

    if (allCourses.length === 0) {
      return res.status(404).json({ message: 'No active enrolled courses found or timeframe expired.' });
    }

    return res.status(200).json(allCourses);

  } catch (err) {
    console.error("❌ Error fetching enrolled courses for rating:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = getEnrolledCoursesOfStudentforrating;
