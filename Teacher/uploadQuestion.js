const dbconnect = require('../dbconnect');

const uploadQuestion = async (data) => {
  try {
    const {
      TeacherId, CourseId, LectureNo, // LectureNo here is LID from frontend
      QuestionText, Op1, Op2, Op3, Op4,
      Answer, DifficultyLevel
    } = data;

    // Validate required fields
    if (!TeacherId || !CourseId || !LectureNo || !QuestionText || !Op1 || !Op2 || !Op3 || !Op4 || !Answer) {
      throw new Error("Missing required fields.");
    }

    const validDifficultyLevels = ['Easy', 'Medium', 'Hard'];
    const finalDifficultyLevel = validDifficultyLevels.includes(DifficultyLevel) ? DifficultyLevel : 'Medium';

    if (![Op1, Op2, Op3, Op4].includes(Answer)) {
      throw new Error("Answer must match one of the options.");
    }

    const pool = await dbconnect();

    // Check teacher-course allocation
    const allocationCheck = await pool.request()
      .input('TeacherId', TeacherId)
      .input('CourseId', CourseId)
      .query(`
        SELECT AllocationID 
        FROM Allocation 
        WHERE Tid = @TeacherId AND Courseid = @CourseId
      `);

    if (allocationCheck.recordset.length === 0) {
      throw new Error("Teacher not allocated to this course.");
    }

    // Check Lecture ID (passed as LectureNo)
    const lectureCheck = await pool.request()
      .input('CourseId', CourseId)
      .input('LID', LectureNo)
      .query(`
        SELECT LID 
        FROM Lectures_Plan 
        WHERE CourseID = @CourseId AND LID = @LID
      `);

    if (lectureCheck.recordset.length === 0) {
      throw new Error("Invalid Lecture ID for this course.");
    }

    // Insert question
    const insertResult = await pool.request()
      .input('LectureID', LectureNo)
      .input('QuestionText', QuestionText)
      .input('Op1', Op1)
      .input('Op2', Op2)
      .input('Op3', Op3)
      .input('Op4', Op4)
      .input('Answer', Answer)
      .input('DifficultyLevel', finalDifficultyLevel)
      .query(`
        INSERT INTO Questions (LectureID, Op1, Op2, Op3, Op4, Answer, DifficultyLevel, question)
        OUTPUT INSERTED.QsNO
        VALUES (@LectureID, @Op1, @Op2, @Op3, @Op4, @Answer, @DifficultyLevel, @QuestionText)
      `);

    return {
      message: "MCQ question uploaded successfully",
      questionId: insertResult.recordset[0].QsNO,
      question: {
        LectureID: LectureNo,
        QuestionText,
        Op1, Op2, Op3, Op4,
        Answer,
        DifficultyLevel: finalDifficultyLevel
      }
    };
  } catch (err) {
    console.error("Error in uploadQuestion:", err.message);
    throw err;
  }
};

module.exports = uploadQuestion;
