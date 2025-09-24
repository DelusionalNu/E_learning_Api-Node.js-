const dbconnect = require('../dbconnect'); // Adjust path to correct dbconnect module location

const uploadLecture = async (data) => {
    try {
        const { TeacherId, CourseId, LectureNo, Content, Status, Lessons } = data;

        // Validate required fields
        if (!TeacherId || !CourseId || !LectureNo || !Content || !Status) {
            throw new Error("TeacherId, CourseId, LectureNo, Content, and Status are required.");
        }

        // Validate Lessons array if provided
        if (Lessons && Array.isArray(Lessons)) {
            for (const lesson of Lessons) {
                if (!lesson.LessonNo || !lesson.Type) {
                    throw new Error("Each lesson must have LessonNo and Type.");
                }
            }
        }

        const pool = await dbconnect();

        // Verify teacher's allocation to the course
        const allocationCheck = await pool.request()
            .input('TeacherId', TeacherId)
            .input('CourseId', CourseId)
            .query(`
                SELECT AllocationID 
                FROM Allocation 
                WHERE Tid = @TeacherId AND Courseid = @CourseId
            `);

        if (allocationCheck.recordset.length === 0) {
            throw new Error("Teacher is not allocated to this course.");
        }

        // Begin transaction to ensure data consistency
        const transaction = pool.transaction();
        await transaction.begin();

        try {
            // Insert into Lectures_Plan
            const lectureResult = await transaction.request()
                .input('CourseId', CourseId)
                .input('LectureNo', LectureNo)
                .input('Content', Content)
                .input('Status', Status)
                .query(`
                    INSERT INTO Lectures_Plan (CourseID, LectureNo, Content, Status)
                    OUTPUT INSERTED.LID
                    VALUES (@CourseId, @LectureNo, @Content, @Status)
                `);

            const lectureId = lectureResult.recordset[0].LID;

            // Insert lessons if provided
            const lessonResults = [];
            if (Lessons && Lessons.length > 0) {
                for (const lesson of Lessons) {
                    const lessonResult = await transaction.request()
                        .input('LID', lectureId)
                        .input('LessonNo', lesson.LessonNo)
                        .input('Type', lesson.Type)
                        .input('Link', lesson.Link || null)
                        .query(`
                            INSERT INTO Lessons (LID, LESSON_NO, Type, Link)
                            OUTPUT INSERTED.LSID
                            VALUES (@LID, @LessonNo, @Type, @Link)
                        `);
                    lessonResults.push({ lessonId: lessonResult.recordset[0].LSID, ...lesson });
                }
            }

            // Commit transaction
            await transaction.commit();

            return {
                message: "Lecture and lessons uploaded successfully",
                lectureId,
                lessons: lessonResults
            };
        } catch (err) {
            // Rollback transaction on error
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error(" Error in uploadLecture:", err.message);
        throw err;
    }
};

module.exports = uploadLecture;