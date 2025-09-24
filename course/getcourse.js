const dbconnect = require('../dbconnect');

const getCourseWithLectures = async (courseId) => {
    try {
        if (!courseId) throw new Error("Course ID is required.");

        const pool = await dbconnect();
        const result = await pool.request()
            .input('CourseID', courseId)
            .query(`
                SELECT 
                    c.CourseID, c.CourseName, c.CDuration, c.Description, c.Status,
                    l.LID, l.LectureNo, l.Content AS LectureContent, l.Status AS LectureStatus,
                    ls.LESSON_NO, ls.Type, ls.Link
                FROM Course c
                LEFT JOIN Lectures_Plan l ON c.CourseID = l.CourseID
                LEFT JOIN Lessons ls ON l.LID = ls.LID
                WHERE c.CourseID = @CourseID
            `);

        if (result.recordset.length === 0) {
            throw new Error("Course not found.");
        }

        // Format data into a structured object
        const course = {
            CourseID: result.recordset[0].CourseID,
            CourseName: result.recordset[0].CourseName,
            CDuration: result.recordset[0].CDuration,
            Description: result.recordset[0].Description,
            Status: result.recordset[0].Status,
            Lectures: []
        };

        const lecturesMap = new Map();

        result.recordset.forEach(row => {
            if (!lecturesMap.has(row.LID) && row.LID) {
                lecturesMap.set(row.LID, {
                    LID: row.LID,
                    LectureNo: row.LectureNo,
                    Content: row.LectureContent,
                    Status: row.LectureStatus,
                    Lessons: []
                });
            }

            if (row.LESSON_NO) {
                lecturesMap.get(row.LID).Lessons.push({
                    LessonNo: row.LESSON_NO,
                    Type: row.Type,
                    Link: row.Link
                });
            }
        });

        course.Lectures = Array.from(lecturesMap.values());

        return course;
    } catch (err) {
        console.error("Error fetching course:", err.message);
        throw err;
    }
};

module.exports = { getCourseWithLectures };
