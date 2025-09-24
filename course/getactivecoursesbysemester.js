const dbconnect = require('../dbconnect');

const getActiveCourses = async () => {
  try {
    const pool = await dbconnect();

    const result = await pool.request().query(`
      SELECT DISTINCT 
        c.Courseid, 
        c.CourseName, 
        c.Cduration, 
        c.Description
      FROM Allocation a
      JOIN Course c ON a.Courseid = c.Courseid
      WHERE c.Status = 1
    `);

    return result.recordset;
  } catch (err) {
    console.error("Error fetching active courses:", err.message);
    throw err;
  }
};

module.exports = getActiveCourses;
