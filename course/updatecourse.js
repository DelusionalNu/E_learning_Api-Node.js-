const dbconnect = require('../dbconnect');

const updatecourse = async (Courseid, data) => {
  try {
    // Ensure Courseid is passed
    if (!Courseid) {
      throw new Error("CourseId is required.");
    }

    // Validate data object
    if (!data || typeof data !== 'object') {
      throw new Error("Data object is invalid or undefined.");
    }

    // Connect to the database
    const pool = await dbconnect();
    
    // Perform the update query
    const result = await pool.request()
      .input('Courseid', Courseid)
      .input('CourseName', data.CourseName )
      .input('Cduration', data.Cduration )
      .input('Description', data.Description )
      .input('Status', data.Status )
      .query(`
        UPDATE Course 
        SET 
          CourseName = @CourseName, 
          Cduration = @Cduration, 
          Description = @Description, 
          Status = @Status 
        WHERE Courseid = @Courseid
      `);

    return result.rowsAffected[0]; // Return the number of rows affected
  } catch (err) {
    console.error("Error updating course:", err.message);
    throw err;
  }
};

module.exports = updatecourse;
