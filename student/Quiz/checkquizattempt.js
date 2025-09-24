const dbconnect = require('../../dbconnect');
const sql = require('mssql');

const checkQuizAttempt = async (req, res) => {
  const { quizId, Sid } = req.body; // Now from JSON body

  if (!quizId || !Sid) {
    return res.status(400).json({ error: 'Missing quizId or Sid.' });
  }

  try {
    const pool = await dbconnect();
    const result = await pool.request()
      .input('Quiz_id', sql.Int, quizId)
      .input('Sid', sql.Int, Sid)
      .query(`
        SELECT COUNT(*) as attemptCount FROM Quiz_Attempt
        WHERE Quiz_id = @Quiz_id AND Sid = @Sid
      `);

    const attemptCount = result.recordset[0].attemptCount;
    return res.status(200).json({
      hasAttempted: attemptCount > 0
    });

  } catch (err) {
    console.error('Error checking quiz attempt:', err.message);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = checkQuizAttempt;
