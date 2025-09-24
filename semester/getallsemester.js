const dbconnect = require('../dbconnect');

async function  getallsemesters()
{
    try
    {
        const pool = await dbconnect();
        const result = await pool.request().query(`
            SELECT * FROM Semester
        `);
        return result.recordset;
    }
    catch(err)
    {
       throw new Error('Error fetching semesters: ' + err.message);
    }
    
}

module.exports = getallsemesters;