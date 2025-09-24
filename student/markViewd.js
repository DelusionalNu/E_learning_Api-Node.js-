const sql = require('mssql');
const dbconnect = require('../dbconnect');

async function markViewed(req, res) {
  const { studentId, allocationId, contentId, contentType } = req.body;

  if (!studentId || !allocationId || !contentId || !contentType) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  try {
    const pool = await dbconnect();

    // 📘 Lecture: Mark directly
    if (contentType === 'Lecture') {
      await pool.request()
        .input('StudentID', sql.Int, studentId)
        .input('AllocationID', sql.Int, allocationId)
        .input('ContentID', sql.Int, contentId)
        .input('ContentType', sql.VarChar, contentType)
        .query(`
          MERGE INTO [View] AS target
          USING (
            SELECT @StudentID AS StudentID, 
                   @AllocationID AS AllocationID, 
                   @ContentID AS ContentID, 
                   @ContentType AS ContentType
          ) AS source
          ON target.StudentID = source.StudentID 
            AND target.AllocationID = source.AllocationID 
            AND target.ContentID = source.ContentID 
            AND target.ContentType = source.ContentType
          WHEN MATCHED THEN
            UPDATE SET Viewed = 1
          WHEN NOT MATCHED THEN
            INSERT (StudentID, AllocationID, ContentID, ContentType, Viewed)
            VALUES (source.StudentID, source.AllocationID, source.ContentID, source.ContentType, 1);
        `);
      return res.status(200).json({ success: true, message: 'Lecture marked as viewed' });
    }

    // ❓ Quiz: Mark only if score >= 50%
    if (contentType === 'Quiz') {
      const quizResult = await pool.request()
        .input('StudentID', sql.Int, studentId)
        .input('QuizID', sql.Int, contentId)
        .query(`
          SELECT qa.QuizAttemptID
          FROM Quiz_Attempt qa
          WHERE qa.Sid = @StudentID AND qa.Quiz_id = @QuizID
        `);

      const attempt = quizResult.recordset[0];
      if (!attempt) return res.status(403).json({ success: false, message: 'No quiz attempt found' });

      const quizAttemptId = attempt.QuizAttemptID;

      const result = await pool.request()
        .input('QuizAttemptID', sql.Int, quizAttemptId)
        .query(`
          SELECT COUNT(*) AS total, SUM(CASE WHEN IsCorrect = 1 THEN 1 ELSE 0 END) AS correct
          FROM Question_Attempt
          WHERE QuizAttemptID = @QuizAttemptID
        `);

      const { total, correct } = result.recordset[0];
      const score = (correct / total) * 100;

      if (score >= 50) {
        await pool.request()
          .input('StudentID', sql.Int, studentId)
          .input('AllocationID', sql.Int, allocationId)
          .input('ContentID', sql.Int, contentId)
          .input('ContentType', sql.VarChar, contentType)
          .query(`
            MERGE INTO [View] AS target
            USING (
              SELECT @StudentID AS StudentID, 
                     @AllocationID AS AllocationID, 
                     @ContentID AS ContentID, 
                     @ContentType AS ContentType
            ) AS source
            ON target.StudentID = source.StudentID 
              AND target.AllocationID = source.AllocationID 
              AND target.ContentID = source.ContentID 
              AND target.ContentType = source.ContentType
            WHEN MATCHED THEN
              UPDATE SET Viewed = 1
            WHEN NOT MATCHED THEN
              INSERT (StudentID, AllocationID, ContentID, ContentType, Viewed)
              VALUES (source.StudentID, source.AllocationID, source.ContentID, source.ContentType, 1);
          `);
        return res.status(200).json({ success: true, message: 'Quiz marked as viewed' });
      } else {
        return res.status(200).json({ success: false, message: 'Quiz score is below 50%, not marked as viewed' });
      }
    }

    // 📄 Assignment: Mark only if teacher assigned marks
    if (contentType === 'Assignment') {
      const result = await pool.request()
        .input('StudentID', sql.Int, studentId)
        .input('AssignmentID', sql.Int, contentId)
        .query(`
          SELECT ObtMarks
          FROM Attempt
          WHERE StudentID = @StudentID AND Asid = @AssignmentID
        `);

      const attempt = result.recordset[0];
      if (attempt && attempt.ObtMarks !== null) {
        await pool.request()
          .input('StudentID', sql.Int, studentId)
          .input('AllocationID', sql.Int, allocationId)
          .input('ContentID', sql.Int, contentId)
          .input('ContentType', sql.VarChar, contentType)
          .query(`
            MERGE INTO [View] AS target
            USING (
              SELECT @StudentID AS StudentID, 
                     @AllocationID AS AllocationID, 
                     @ContentID AS ContentID, 
                     @ContentType AS ContentType
            ) AS source
            ON target.StudentID = source.StudentID 
              AND target.AllocationID = source.AllocationID 
              AND target.ContentID = source.ContentID 
              AND target.ContentType = source.ContentType
            WHEN MATCHED THEN
              UPDATE SET Viewed = 1
            WHEN NOT MATCHED THEN
              INSERT (StudentID, AllocationID, ContentID, ContentType, Viewed)
              VALUES (source.StudentID, source.AllocationID, source.ContentID, source.ContentType, 1);
          `);
        return res.status(200).json({ success: true, message: 'Assignment marked as viewed' });
      } else {
        return res.status(200).json({ success: false, message: 'Assignment not graded yet' });
      }
    }

    return res.status(400).json({ success: false, message: 'Unknown content type' });

  } catch (error) {
    console.error('❌ Error in markViewed API:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

module.exports = markViewed;
