const dbconnect = require('../dbconnect');

const getassignedcourse = async (tid) => {
  try {
    if (!tid) {
      throw new Error('Teacher ID is required.');
    }

    const pool = await dbconnect();
    const result = await pool.request()
      .input('Tid', tid)
      .query(`
        SELECT 
          C.Courseid,
          C.CourseName,
          C.Cduration
        FROM Allocation A
        INNER JOIN Course C ON A.Courseid = C.Courseid
        WHERE A.Tid = @Tid;
      `);

    return result.recordset;
  } catch (err) {
    console.error("Error fetching assigned course:", err);
    throw err;
  }
};

module.exports = getassignedcourse;
