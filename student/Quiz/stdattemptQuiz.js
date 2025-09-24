const dbconnect = require('../../dbconnect');
const sql = require('mssql');

const attemptQuiz = async (req, res) => {
  const { quizId } = req.params;
  const { Sid, QuestionID, StdAnswer } = req.body;

  // Only require Sid and QuestionID; allow StdAnswer to be null or empty
  if (!Sid || !QuestionID) {
    return res.status(400).json({ error: "Missing Sid or QuestionID." });
  }

  try {
    const pool = await dbconnect();

    // Step 1: Get correct answer for the question
    const questionResult = await pool.request()
      .input('QuestionID', sql.Int, QuestionID)
      .query(`
        SELECT Answer 
        FROM Questions 
        WHERE QsNO = @QuestionID
      `);

    if (questionResult.recordset.length === 0) {
      return res.status(404).json({ error: "Question not found." });
    }

    const correctAnswer = questionResult.recordset[0].Answer;

    // Compare answers only if StdAnswer provided, else mark incorrect (0)
    const isCorrect = (typeof StdAnswer === 'string' && StdAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase()) ? 1 : 0;

    // Step 2: Check if Quiz_Attempt record exists
    const existingAttempt = await pool.request()
      .input('Quiz_id', sql.Int, quizId)
      .input('Sid', sql.Int, Sid)
      .query(`
        SELECT QuizAttemptID FROM Quiz_Attempt
        WHERE Quiz_id = @Quiz_id AND Sid = @Sid
      `);

    let quizAttemptId;

    if (existingAttempt.recordset.length > 0) {
      quizAttemptId = existingAttempt.recordset[0].QuizAttemptID;
    } else {
      // Create new Quiz_Attempt record
      const newAttempt = await pool.request()
        .input('Quiz_id', sql.Int, quizId)
        .input('Sid', sql.Int, Sid)
        .query(`
          INSERT INTO Quiz_Attempt (Quiz_id, Sid)
          OUTPUT INSERTED.QuizAttemptID
          VALUES (@Quiz_id, @Sid)
        `);

      quizAttemptId = newAttempt.recordset[0].QuizAttemptID;
    }

    // Step 3: Insert student's answer into Question_Attempt
    await pool.request()
      .input('QuizAttemptID', sql.Int, quizAttemptId)
      .input('QsNo', sql.Int, QuestionID)
      // Store empty string if StdAnswer is null or undefined
      .input('SelectedAnswer', sql.VarChar, StdAnswer || '')
      .input('IsCorrect', sql.Bit, isCorrect)
      .query(`
        INSERT INTO Question_Attempt (QuizAttemptID, QsNo, SelectedAnswer, IsCorrect)
        VALUES (@QuizAttemptID, @QsNo, @SelectedAnswer, @IsCorrect)
      `);

    // Return success response
    return res.status(200).json({
      message: "✅ Answer recorded.",
      Obtmarks: isCorrect
    });

  } catch (err) {
    console.error("❌ Error attempting quiz:", err.message);
    return res.status(500).json({ error: "Internal server error." });
  }
};

module.exports = attemptQuiz;
