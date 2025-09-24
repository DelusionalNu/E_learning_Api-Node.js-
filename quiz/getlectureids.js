const sql = require('mssql');  
const dbconnect = require('../dbconnect');

async function getLectureIds(req, res) {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({ message: 'Missing courseId or teacherId' });
  }

  try {
    const pool = await dbconnect();
    const request = pool.request();

    request.input('CourseID', sql.Int, courseId);
    request.input('TeacherID', sql.Int, teacherId);

    // Step 1: Get AllocationID
    const allocResult = await request.query(`
      SELECT AllocationID 
      FROM Allocation 
      WHERE CourseID = @CourseID AND Tid = @TeacherID
    `);

    if (allocResult.recordset.length === 0) {
      return res.status(404).json({ message: 'No Allocation found for this teacher and course.' });
    }

    const allocationId = allocResult.recordset[0].AllocationID;

    // Step 2: Fetch LIDs using AllocationID
    const lectureResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT LID 
        FROM Lectures_Plan 
        WHERE AllocationID = @AllocationID
      `);

    const lectureIds = lectureResult.recordset.map(row => row.LID);
    res.status(200).json(lectureIds);
  } catch (err) {
    console.error('❌ Error fetching lecture IDs:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = getLectureIds;
