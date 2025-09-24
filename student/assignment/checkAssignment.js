const sql = require('mssql');

const dbconnect = require('../../dbconnect');

async function checkAssignment(req, res) {
  const { studentId, asid, obtMarks, remarks } = req.body;

  // ✅ Input validation
  if (!studentId || !asid || obtMarks === undefined || !remarks) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const pool = await dbconnect();

    // ✅ Step 1: Check if attempt exists
    const checkResult = await pool.request()
      .input('StudentID', sql.Int, studentId)
      .input('Asid', sql.BigInt, asid)
      .query(`
        SELECT AttemptID FROM Attempt WHERE StudentID = @StudentID AND Asid = @Asid
      `);

    if (checkResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Assignment attempt not found for this student.' });
    }

    const attemptId = checkResult.recordset[0].AttemptID;

    // ✅ Step 2: Update ObtMarks and Remarks
    await pool.request()
      .input('AttemptID', sql.Int, attemptId)
      .input('ObtMarks', sql.Int, obtMarks)
      .input('Remarks', sql.VarChar(sql.MAX), remarks)
      .query(`
        UPDATE Attempt
        SET ObtMarks = @ObtMarks,
            Remarks = @Remarks
        WHERE AttemptID = @AttemptID
      `);

    res.status(200).json({ message: 'Marks and remarks updated successfully.' });

  } catch (error) {
    console.error('❌ Error updating assignment marks:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
}

module.exports = checkAssignment;
