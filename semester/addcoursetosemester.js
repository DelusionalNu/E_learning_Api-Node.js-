const dbconnect = require('../dbconnect');

async function addCourseToSemester(semesterId, courseIds) {
    try {
        const pool = await dbconnect();

        for (const courseId of courseIds) {
            await pool.request()
                .input('semesterId', semesterId)
                .input('courseId', courseId)
                .query(`
                    INSERT INTO coursesemseter (Semester_ID, Course_ID) 
                    VALUES (@semesterId, @courseId)
                `);
        }

        return { message: "All courses successfully added to semester" };
    } catch (err) {
        throw new Error('Error adding courses to semester: ' + err.message);
    }
}

module.exports = addCourseToSemester;
