const dbconnect = require('../dbconnect');

const getActiveSemesterDetails = async (req, res) => {
  try {
    const pool = await dbconnect();

    // 🔍 Get active semester(s) based on current date
    const result = await pool.request().query(`
      SELECT * FROM Semester 
      WHERE S_Status = 1 
        AND CAST(GETDATE() AS DATE) BETWEEN CAST(S_StartDate AS DATE) AND CAST(S_EndDate AS DATE)
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'No active semester found.' });
    }

    res.json({
      activeSemesters: result.recordset,
    });
  } catch (err) {
    console.error("Error fetching active semester details:", err);
    res.status(500).json({ message: "Failed to fetch active semester", error: err.message });
  }
};

module.exports = getActiveSemesterDetails;
