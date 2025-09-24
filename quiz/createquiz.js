const sql = require('mssql');
const dbconfig = require('../dbconnect');
const { MAX_QUIZ_LIMIT } = require('../config'); 

async function createquiz(data) {
  const { QuizTitle, TQUES, TeacherID, CourseID, LectureIDs } = data;

  // Basic validation
  if (
    !QuizTitle?.trim() ||
    !Number.isInteger(TQUES) || TQUES <= 0 ||
    !Number.isInteger(TeacherID) ||
    !Number.isInteger(CourseID) ||
    !Array.isArray(LectureIDs) || LectureIDs.length === 0
  ) {
    throw new Error("Missing or invalid input fields");
  }

  const pool = await sql.connect(dbconfig);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // ✅ Step 1: Fetch AllocationID
    const allocResult = await new sql.Request(transaction)
      .input('Tid', sql.Int, TeacherID)
      .input('CourseID', sql.Int, CourseID)
      .query(`
        SELECT AllocationID FROM Allocation
        WHERE Tid = @Tid AND CourseID = @CourseID
      `);

    if (allocResult.recordset.length === 0) {
      throw new Error("Allocation not found for given TeacherID and CourseID");
    }

    const AllocationID = allocResult.recordset[0].AllocationID;

    // ✅ Step 2: Check Quiz Limit
    const countResult = await new sql.Request(transaction)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        SELECT COUNT(*) AS QuizCount
        FROM Quiz
        WHERE AllocationID = @AllocationID
      `);

    const quizCount = countResult.recordset[0].QuizCount;
    if (quizCount >= MAX_QUIZ_LIMIT) {
      throw new Error(`Quiz limit of ${MAX_QUIZ_LIMIT} reached for this course.`);
    }

    // ✅ Step 3: Insert Quiz
    const quizResult = await new sql.Request(transaction)
      .input('QuizTitle', sql.VarChar(100), QuizTitle.trim())
      .input('TQUES', sql.Int, TQUES)
      .input('TotalMarks', sql.Int, TQUES)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        INSERT INTO Quiz (QuizTitle, TQUES, TotalMarks, AllocationID)
        VALUES (@QuizTitle, @TQUES, @TQUES, @AllocationID);
        SELECT SCOPE_IDENTITY() AS QuizID;
      `);

    const quizId = quizResult.recordset[0].QuizID;

    // ✅ Step 4: Link Quiz to Lectures
    const lectureRequest = new sql.Request(transaction);
    for (const lectureId of LectureIDs) {
      await lectureRequest
        .input('QuizID', sql.Int, quizId)
        .input('LectureID', sql.Int, lectureId)
        .query(`
          INSERT INTO Quiz_Lectures (QuizID, LectureID)
          VALUES (@QuizID, @LectureID);
        `);
    }

    await transaction.commit();

    return {
      quizId,
      message: "Quiz and associated lectures created successfully"
    };

  } catch (err) {
    await transaction.rollback();
    console.error("Error in createquiz:", err.message);
    throw err;
  }
}

module.exports = createquiz;
