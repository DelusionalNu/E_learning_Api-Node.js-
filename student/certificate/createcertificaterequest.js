const sql = require('mssql');
const dbconnect = require('../../dbconnect');

async function createCertificateRequest(req, res) {
  const { Sid, CourseID, TeacherID } = req.body;

  if (!Sid || !CourseID || !TeacherID) {
    return res.status(400).json({ message: 'Sid, CourseID, and TeacherID are required' });
  }

  try {
    const pool = await dbconnect();

    // ✅ Find AllocationID for this TeacherID + CourseID
    const allocationResult = await pool.request()
      .input('CourseID', sql.Int, CourseID)
      .input('TeacherID', sql.Int, TeacherID)
      .query(`
        SELECT AllocationID 
        FROM Allocation 
        WHERE CourseID = @CourseID AND Tid = @TeacherID
      `);

    if (allocationResult.recordset.length === 0) {
      return res.status(404).json({ message: 'No allocation found for the given CourseID and TeacherID.' });
    }

    const AllocationID = allocationResult.recordset[0].AllocationID;

    // ✅ Check progress: lectures, quizzes, assignments, timeframe
    // Get total counts
    const totalsResult = await pool.request()
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        SELECT 
          (SELECT COUNT(*) FROM Lectures_Plan WHERE AllocationID = @AllocationID) AS TotalLectures,
          (SELECT COUNT(*) FROM QUIZ WHERE AllocationID = @AllocationID) AS TotalQuizzes,
          (SELECT COUNT(*) FROM Assignment WHERE AllocationID = @AllocationID) AS TotalAssignments
      `);
    const totals = totalsResult.recordset[0];

    // Get student progress
    const viewResult = await pool.request()
      .input('StudentID', sql.Int, Sid)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        SELECT ContentType, COUNT(DISTINCT ContentID) AS ViewedCount
        FROM [View]
        WHERE StudentID = @StudentID AND AllocationID = @AllocationID AND Viewed = 1
        GROUP BY ContentType
      `);

    const progress = { lectures: 0, quizzes: 0, assignments: 0 };
    viewResult.recordset.forEach(row => {
      if (row.ContentType === 'Lecture') progress.lectures = row.ViewedCount;
      if (row.ContentType === 'Quiz') progress.quizzes = row.ViewedCount;
      if (row.ContentType === 'Assignment') progress.assignments = row.ViewedCount;
    });

    // ✅ Get enrollment timeframe
    const enrollResult = await pool.request()
      .input('Sid', sql.Int, Sid)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        SELECT End_Date FROM Enroll
        WHERE Sid = @Sid AND AllocationID = @AllocationID
      `);

    if (enrollResult.recordset.length === 0) {
      return res.status(404).json({ message: 'No enrollment found for this student and allocation.' });
    }

    const EndDate = new Date(enrollResult.recordset[0].End_Date);
    const now = new Date();
    const timeframeCompleted = now >= EndDate;

    // ✅ Enforce your rule: progress fully done but timeframe not yet over
    const lecturesOk = progress.lectures === totals.TotalLectures;
    const quizzesOk = progress.quizzes === totals.TotalQuizzes;
    const assignmentsOk = progress.assignments === totals.TotalAssignments;

    if (!(lecturesOk && quizzesOk && assignmentsOk)) {
      return res.status(400).json({ 
        message: 'You can only request if all lectures, quizzes, and assignments are completed.'
      });
    }

    if (timeframeCompleted) {
      return res.status(400).json({ 
        message: 'Timeframe is already completed. No need for early certificate request.'
      });
    }

    // ✅ Check if request already exists
    const existing = await pool.request()
      .input('Sid', sql.Int, Sid)
      .input('CourseID', sql.Int, CourseID)
      .input('AllocationID', sql.Int, AllocationID)
      .query(`
        SELECT RequestID 
        FROM CertificateRequest 
        WHERE Sid = @Sid AND CourseID = @CourseID AND AllocationID = @AllocationID
      `);

    if (existing.recordset.length > 0) {
      return res.status(409).json({ message: 'Certificate request already exists for this course.' });
    }

    // ✅ Insert request
    await pool.request()
      .input('Sid', sql.Int, Sid)
      .input('CourseID', sql.Int, CourseID)
      .input('AllocationID', sql.Int, AllocationID)
      .input('TeacherID', sql.Int, TeacherID)
      .input('RequestDate', sql.DateTime, new Date())
      .query(`
        INSERT INTO CertificateRequest (Sid, CourseID, AllocationID, TeacherID, RequestDate, Status)
        VALUES (@Sid, @CourseID, @AllocationID, @TeacherID, @RequestDate, 'Pending')
      `);

    return res.status(200).json({ message: 'Certificate request created successfully.' });

  } catch (err) {
    console.error('❌ Error creating certificate request:', err);
    return res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}

module.exports = createCertificateRequest;
