const sql = require('mssql');
const dbconnect = require('../dbconnect'); // your custom DB connection module

async function recordView(req, res) {
  const { studentId, contentId, contentType, teacherId, courseId } = req.body;

  // Validation
  if (!studentId || !contentId || !contentType || !teacherId || !courseId) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const validTypes = ['Lecture', 'Assignment', 'Quiz'];
  if (!validTypes.includes(contentType)) {
    return res.status(400).json({ message: 'Invalid content type' });
  }

  try {
    const pool = await dbconnect(); // Get DB connection
    const request = pool.request();

    // Fetch AllocationID
    request.input('TeacherID', sql.Int, teacherId);
    request.input('CourseID', sql.Int, courseId);

    const allocationResult = await request.query(`
      SELECT AllocationID FROM Allocation 
      WHERE CourseID = @CourseID AND Tid = @TeacherID
    `);

    if (allocationResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Allocation not found' });
    }

    const allocationId = allocationResult.recordset[0].AllocationID;

    // Insert into View table
    const insertRequest = pool.request();
    insertRequest.input('StudentID', sql.Int, studentId);
    insertRequest.input('ContentType', sql.VarChar(20), contentType);
    insertRequest.input('ContentID', sql.Int, contentId);
    insertRequest.input('AllocationID', sql.Int, allocationId);

    await insertRequest.query(`
      INSERT INTO [View] (StudentID, ContentType, ContentID, AllocationID)
      VALUES (@StudentID, @ContentType, @ContentID, @AllocationID)
    `);

    res.status(200).json({ message: '✅ View recorded successfully' });
  } catch (err) {
    console.error('❌ Error recording view:', err);
    res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}

module.exports = recordView;
