const sql = require('mssql');
const dbconfig = require('../dbconnect');

async function uploadQuiz(data) {
  const { QuizTitle, TQUES, TotalMarks, TeacherID, CourseID, LectureIDs } = data;

  // Validate input fields
  if (
    QuizTitle === undefined || QuizTitle === null ||
    TQUES === undefined || TQUES === null ||
    TotalMarks === undefined || TotalMarks === null ||
    TeacherID === undefined || TeacherID === null ||
    CourseID === undefined || CourseID === null ||
    !Array.isArray(LectureIDs) || LectureIDs.length === 0
  ) {
    throw new Error("Missing or invalid input fields");
  }

  const pool = await sql.connect(dbconfig);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // Step 1: Get AllocationID using TeacherID and CourseID
    const allocRequest = new sql.Request(transaction);
    const allocResult = await allocRequest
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

    // Step 2: Insert into Quiz table
    const quizRequest = new sql.Request(transaction);
    const quizResult = await quizRequest
      .input('QuizTitle', sql.VarChar(100), QuizTitle)
      .input('TQUES', sql.Int, TQUES)
      .input('TotalMarks', sql.Int, TotalMarks)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        INSERT INTO Quiz (QuizTitle, TQUES, TotalMarks, AllocationID)
        VALUES (@QuizTitle, @TQUES, @TotalMarks, @AllocationID);
        SELECT SCOPE_IDENTITY() AS QuizID;
      `);

    const quizId = quizResult.recordset[0].QuizID;

    // Step 3: Insert into Quiz_Lectures
    for (const lectureId of LectureIDs) {
      const lectureRequest = new sql.Request(transaction);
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
    console.error("Error in uploadQuiz:", err.message);
    throw err;
  }
}

module.exports = uploadQuiz;
