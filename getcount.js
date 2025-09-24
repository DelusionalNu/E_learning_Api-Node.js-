const dbconnect = require('./dbconnect');

async function getCounts() {
    try {
        const pool = await dbconnect();

        const result = await pool.request().query(`
            SELECT 
                (SELECT COUNT(*) FROM Student) AS StudentCount,
                (SELECT COUNT(*) FROM Teacher) AS TeacherCount,
                (SELECT COUNT(*) FROM Course) AS CourseCount,
                (SELECT COUNT(*) FROM Course WHERE Status = 1) AS ActiveCourseCount
        `);

        const counts = result.recordset[0];

        return {
            students: counts.StudentCount,
            teachers: counts.TeacherCount,
            courses: counts.CourseCount,
            activeCourses: counts.ActiveCourseCount
        };
    } catch (err) {
        throw new Error('Error fetching counts: ' + err.message);
    }
}

module.exports = getCounts;
