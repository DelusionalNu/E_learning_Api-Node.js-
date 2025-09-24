const dbconnect = require('../dbconnect');
const mssql = require('mssql');

const getCourseContent = async (req, res) => {
  try {
    const { studentId, courseId } = req.body;

    if (!studentId || !courseId) {
      return res.status(400).json({ message: "studentId and courseId are required in JSON body." });
    }


    const pool = await dbconnect();

    // 1. Verify student is enrolled in the course via allocation
    const enrollmentCheck = await pool.request()
      .input('StudentId', mssql.Int, studentId)
      .input('CourseId', mssql.Int, courseId)
      .query(`
        SELECT Enroll.EnrollID, Allocation.AllocationID
        FROM Enroll
        JOIN Allocation ON Enroll.AllocationID = Allocation.AllocationID
        WHERE Enroll.Sid = @StudentId AND Allocation.CourseID = @CourseId
      `);

    if (enrollmentCheck.recordset.length === 0) {
      return res.status(403).json({ message: "Student not enrolled in this course." });
    }

    const allocationId = enrollmentCheck.recordset[0].AllocationID;

    // 2. Fetch lectures for this course ordered by LectureNo
    const lecturesResult = await pool.request()
      .input('CourseId', mssql.Int, courseId)
      .query(`
        SELECT LectureNo, Content, Status 
        FROM Lectures_Plan 
        WHERE CourseID = @CourseID;

      `);

    const lectures = lecturesResult.recordset;

    // 3. Fetch quizzes linked to this allocation
    const quizzesResult = await pool.request()
      .input('AllocationID', mssql.Int, allocationId)
      .query(`
        SELECT QID, QuizTitle
        FROM Quiz
        WHERE AllocationID = @AllocationID
        ORDER BY QID
      `);

    const quizzes = quizzesResult.recordset;

    // 4. Fetch assignments linked to this allocation
    const assignmentsResult = await pool.request()
      .input('AllocationID', mssql.Int, allocationId)
      .query(`
        SELECT Asid, T_Marks, Status
        FROM Assignment
        WHERE AllocationID = @AllocationID
        ORDER BY Asid
      `);

    const assignments = assignmentsResult.recordset;

    // 5. Build mixed content array: after every 2 lectures, add quiz and assignment if available

    let content = [];
    let quizIndex = 0;
    let assignmentIndex = 0;

    for (let i = 0; i < lectures.length; i++) {
      content.push({ type: 'lecture', ...lectures[i] });

      // After every 2 lectures, insert quiz and assignment if available
      if ((i + 1) % 2 === 0) {
        if (quizIndex < quizzes.length) {
          content.push({ type: 'quiz', ...quizzes[quizIndex] });
          quizIndex++;
        }
        if (assignmentIndex < assignments.length) {
          content.push({ type: 'assignment', ...assignments[assignmentIndex] });
          assignmentIndex++;
        }
      }
    }

    // If any leftover quizzes or assignments after lectures
    while (quizIndex < quizzes.length) {
      content.push({ type: 'quiz', ...quizzes[quizIndex++] });
    }
    while (assignmentIndex < assignments.length) {
      content.push({ type: 'assignment', ...assignments[assignmentIndex++] });
    }

    return res.json({ courseContent: content });

  } catch (err) {
    console.error("Error in getCourseContent:", err);
    return res.status(500).json({ message: "Internal Server Error", error: err.message });
  }
};

module.exports = getCourseContent;
