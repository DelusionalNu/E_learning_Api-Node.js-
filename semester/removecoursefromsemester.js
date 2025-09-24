const dbconnect = require('../dbconnect');

async function removeCourseFromSemester(semesterId, courseId) {
    try {
        const pool = await dbconnect();

        await pool.request()
            .input('semesterId', semesterId)
            .input('courseId', courseId)
            .query(`
                DELETE FROM CourseSemester
                WHERE SemesterId = @semesterId AND CourseId = @courseId
            `);
        return { message: "Course successfully removed from semester" };
    } catch (err) {
        throw new Error('Error removing course from semester: ' + err.message);
    }
}

module.exports = removeCourseFromSemester;
