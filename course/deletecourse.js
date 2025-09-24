const dbconnect = require('../dbconnect');

const deletecourse = async (CourseID) => {
  try {
    if (!CourseID) {
      throw new Error("CourseID is required.");
    }

    const pool = await dbconnect();

    // Check if course exists
    const check = await pool.request()
      .input('Courseid', CourseID)
      .query(`SELECT * FROM Course WHERE Courseid = @Courseid`);

    if (check.recordset.length === 0) {
      throw new Error("Course not found.");
    }

    // Step 1: Get all Allocation IDs related to the course
    const allocations = await pool.request()
      .input('Courseid', CourseID)
      .query(`SELECT AllocationID FROM Allocation WHERE Courseid = @Courseid`);

    const allocationIds = allocations.recordset.map(row => row.AllocationID);

    // Step 2: Delete related records from Enroll table
    for (const id of allocationIds) {
      await pool.request()
        .input('AllocationID', id)
        .query(`DELETE FROM Enroll WHERE AllocationID = @AllocationID`);
    }

    // Step 3: Delete from Allocation table
    await pool.request()
      .input('Courseid', CourseID)
      .query(`DELETE FROM Allocation WHERE Courseid = @Courseid`);

    // Step 4: Delete from coursesemseter table
    await pool.request()
      .input('Courseid', CourseID)
      .query(`DELETE FROM coursesemseter WHERE Course_ID = @Courseid`);

    // Step 5: Finally, delete the course
    const result = await pool.request()
      .input('Courseid', CourseID)
      .query(`DELETE FROM Course WHERE Courseid = @Courseid`);

    return result.rowsAffected[0]; // Number of deleted rows
  } catch (err) {
    console.error("Error deleting course:", err);
    throw err;
  }
};

module.exports = deletecourse;
