const dbconnect = require('../dbconnect');

// Function to get all courses
async function getallcourses() {
    try {
        const pool = await dbconnect();
        const result = await pool.request().query(`
            SELECT * FROM Course
        `);
        return result.recordset; // return all courses
    } catch (err) {
        throw new Error('Error fetching courses: ' + err.message);
    }
}

// Export only getallcourses (since your file name is getallcourses.js)
module.exports = getallcourses;
