const dbconnect = require('../dbconnect');
const sql = require('mssql');

async function fetchCourseContent(req, res) {
  const { studentId, courseId, teacherId } = req.body;

  if (!studentId || !courseId || !teacherId) {
    return res.status(400).json({
      success: false,
      message: 'studentId, courseId, and teacherId are required',
    });
  }

  try {
    const pool = await dbconnect();

    const enrollmentResult = await pool.request()
      .input('studentId', studentId)
      .input('courseId', courseId)
      .input('teacherId', teacherId)
      .query(`
        SELECT e.*
        FROM Enroll e
        JOIN Allocation a ON e.AllocationID = a.AllocationID
        WHERE e.Sid = @studentId
          AND a.CourseID = @courseId
          AND a.Tid = @teacherId
          AND GETDATE() BETWEEN e.S_Date AND e.End_Date;
      `);

    if (!enrollmentResult.recordset.length) {
      return res.status(403).json({
        success: false,
        message: 'Student is not enrolled with this teacher or enrollment period has expired',
      });
    }

    const enrollment = enrollmentResult.recordset[0];
    const allocationID = enrollment.AllocationID;
    const timeframe = enrollment.Timeframe;
    const startDate = new Date(enrollment.S_Date);
    const today = new Date();
    const weeksPassed = Math.floor((today - startDate) / (7 * 24 * 60 * 60 * 1000)) + 1;

    const attemptedQuizResult = await pool.request()
      .input('studentId', sql.Int, studentId)
      .query(`SELECT Quiz_id FROM Quiz_Attempt WHERE Sid = @studentId`);

    const attemptedQuizIds = new Set(attemptedQuizResult.recordset.map(r => r.Quiz_id));

    // ✅ Fetch Lectures (with both PDF and Video links)
    const lectures = (await pool.request()
      .input('allocationID', allocationID)
      .query(`
        SELECT 
          lp.LID AS LectureNo,
          lp.Content AS LessonTitle,
          MAX(CASE WHEN ls.Type = 'PDF' THEN ls.Link END) AS PdfLink,
          MAX(CASE WHEN ls.Type = 'Video' THEN ls.Link END) AS VideoLink
        FROM Lectures_Plan lp
        LEFT JOIN Lessons ls ON lp.LID = ls.LID
        WHERE lp.AllocationID = @allocationID
        GROUP BY lp.LID, lp.Content
        ORDER BY lp.LID ASC;
      `)
    ).recordset;

    const quizzes = (await pool.request()
      .input('allocationID', allocationID)
      .query(`SELECT QID, QuizTitle FROM Quiz WHERE AllocationID = @allocationID ORDER BY QID ASC`)
    ).recordset;

    const assignments = (await pool.request()
      .input('allocationID', allocationID)
      .query(`
        SELECT Asid, [File]
        FROM Assignment
        WHERE AllocationID = @allocationID
        ORDER BY Asid ASC;
      `)
    ).recordset;

    const TOTAL_LECTURES = 32;
    const TOTAL_QUIZZES = 16;
    const TOTAL_ASSIGNMENTS = 8;

    const lecturesPerWeek = Math.floor(TOTAL_LECTURES / timeframe);
    const quizzesPerWeek = Math.floor(TOTAL_QUIZZES / timeframe);
    const assignmentsPerWeek = Math.floor(TOTAL_ASSIGNMENTS / timeframe);

    const contentByWeek = [];
    let lectureIndex = 0, quizIndex = 0, assignmentIndex = 0;

    for (let week = 1; week <= timeframe; week++) {
      const lecturesThisWeek = [];
      const quizzesThisWeek = [];
      const assignmentsThisWeek = [];

      for (let i = 0; i < lecturesPerWeek && lectureIndex < lectures.length; i++) {
        const lecture = lectures[lectureIndex++];
        lecturesThisWeek.push({
          lectureNo: lecture.LectureNo,
          title: lecture.LessonTitle,
          pdfLink: lecture.PdfLink || null,
          videoLink: lecture.VideoLink || null
        });
      }

      for (let i = 0; i < quizzesPerWeek && quizIndex < quizzes.length; i++) {
        const quiz = quizzes[quizIndex++];
        quizzesThisWeek.push(quiz);
      }

      for (let i = 0; i < assignmentsPerWeek && assignmentIndex < assignments.length; i++) {
        const assignment = assignments[assignmentIndex++];
        assignmentsThisWeek.push({
          Asid: assignment.Asid,
          link: `/uploads/assignments/${encodeURIComponent(assignment.File)}`
        });
      }

      // Lock content logic
      let isLocked = false;
      if (week > 1) {
        const previousWeekQuiz = contentByWeek[week - 2]?.quizzes?.[0];
        if (!previousWeekQuiz || !attemptedQuizIds.has(previousWeekQuiz.QID)) {
          isLocked = true;
        }
      }

      contentByWeek.push({
        week,
        isLocked,
        lectures: lecturesThisWeek,
        quizzes: quizzesThisWeek,
        assignments: assignmentsThisWeek
      });
    }

    return res.json({
      success: true,
      courseContent: contentByWeek,
      weeksPassed,
      timeframe,
      allocationId: allocationID
    });

  } catch (error) {
    console.error("❌ Error fetching course content:", error.stack || error.message);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
}

module.exports = fetchCourseContent;
