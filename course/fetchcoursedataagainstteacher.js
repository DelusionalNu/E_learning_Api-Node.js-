const dbconnect = require('../dbconnect');

async function fetchCourseContent(req, res) {
  const { studentId, courseId } = req.body;

  if (!studentId || !courseId) {
    return res.status(400).json({
      success: false,
      message: 'studentId and courseId are required',
    });
  }

  try {
    // ✅ First connect to DB and assign pool
    const pool = await dbconnect();

    // ✅ Then use pool
    const enrollmentResult = await pool.request()
      .input('studentId', studentId)
      .input('courseId', courseId)
      .query(`
        SELECT * FROM Enroll 
        WHERE Sid = @studentId 
          AND CourseID = @courseId 
          AND GETDATE() BETWEEN S_Date AND End_Date;
      `);

    if (!enrollmentResult.recordset.length) {
      return res.status(403).json({
        success: false,
        message: 'Student not enrolled or enrollment expired',
      });
    }

    const enrollment = enrollmentResult.recordset[0];
    const allocationID = enrollment.AllocationID;
    const timeframe = enrollment.Timeframe;
    const startDate = new Date(enrollment.S_Date);
    const today = new Date();
    const weeksPassed = Math.floor((today - startDate) / (7 * 24 * 60 * 60 * 1000)) + 1;

    const lecturesResult = await pool.request()
      .input('courseId', courseId)
      .query(`
        SELECT lp.LID AS LectureNo, lp.Content AS LessonTitle, ls.Link AS MediaLink
        FROM Lectures_Plan lp
        LEFT JOIN Lessons ls ON lp.LID = ls.LID
        WHERE lp.CourseID = @courseId
        ORDER BY lp.LID ASC;
      `);

    const quizzesResult = await pool.request()
      .input('allocationID', allocationID)
      .query(`SELECT QID, QuizTitle FROM Quiz WHERE AllocationID = @allocationID ORDER BY QID ASC;`);

    const assignmentsResult = await pool.request()
      .input('allocationID', allocationID)
      .query(`SELECT Asid, [File] FROM Assignment WHERE AllocationID = @allocationID ORDER BY Asid ASC;`);

    const lectures = lecturesResult.recordset;
    const quizzes = quizzesResult.recordset;
    const assignments = assignmentsResult.recordset;

    // Prepare courseContent
    const lecturesPerWeek = Math.ceil(lectures.length / timeframe);
    const quizzesPerWeek = Math.ceil(quizzes.length / timeframe);
    const assignmentsPerWeek = Math.ceil(assignments.length / timeframe);

    const courseContent = [];

    for (let week = 1; week <= timeframe; week++) {
      const weekLectures = lectures.slice((week - 1) * lecturesPerWeek, week * lecturesPerWeek);
      const weekQuizzes = quizzes.slice((week - 1) * quizzesPerWeek, week * quizzesPerWeek);
      const weekAssignments = assignments.slice((week - 1) * assignmentsPerWeek, week * assignmentsPerWeek);

      const content = [];

      weekLectures.forEach(lec => content.push({
        type: 'lecture',
        data: {
          lectureNo: lec.LectureNo,
          title: lec.LessonTitle,
          mediaLink: lec.MediaLink,
        }
      }));

      weekQuizzes.forEach(qz => content.push({ type: 'quiz', data: qz }));
      weekAssignments.forEach(asn => content.push({ type: 'assignment', data: asn }));

      courseContent.push({
        weekNumber: week,
        unlocked: week <= weeksPassed,
        content,
      });
    }

    return res.json({
      success: true,
      weeksPassed,
      courseContent
    });

  } catch (error) {
    console.error('❌ Error:', error.stack || error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error'
    });
  }
}

module.exports = fetchCourseContent;
