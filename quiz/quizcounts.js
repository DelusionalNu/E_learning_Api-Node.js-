const sql = require('mssql');
const dbconfig = require('../dbconnect');

async function getQuizCount(teacherId, courseId) {
  if (!teacherId || !courseId) {
    throw new Error("Missing teacherId or courseId");
  }

  const pool = await sql.connect(dbconfig);

  // Step 1: Find AllocationID
  const allocResult = await pool.request()
    .input('Tid', sql.Int, teacherId)
    .input('CourseID', sql.Int, courseId)
    .query(`
      SELECT AllocationID FROM Allocation
      WHERE Tid = @Tid AND CourseID = @CourseID
    `);

  if (allocResult.recordset.length === 0) {
    throw new Error("Allocation not found for the given teacher and course");
  }

  const allocationId = allocResult.recordset[0].AllocationID;

  // Step 2: Count quizzes
  const quizResult = await pool.request()
    .input('AllocationID', sql.Int, allocationId)
    .query(`
      SELECT COUNT(*) AS QuizCount
      FROM Quiz
      WHERE AllocationID = @AllocationID
    `);

  return quizResult.recordset[0].QuizCount;
}

module.exports = getQuizCount;
