const dbconnect = require('../dbconnect');

const courseinfo = async (data) => {
    try {
        const { CourseName, CDuration, Description } = data;

        if (!CourseName || !CDuration || !Description) {
            throw new Error("CourseName, CDuration, and Description are required.");
        }

        const pool = await dbconnect();
        const result = await pool.request()
            .input('CourseName', CourseName)
            .input('CDuration', CDuration)
            .input('Description', Description)
            .input('Status', 1) // Use 1 for Active
            .query(`
                INSERT INTO Course (CourseName, CDuration, Description, Status)
                OUTPUT INSERTED.CourseID
                VALUES (@CourseName, @CDuration, @Description, @Status)
            `);

        return { courseId: result.recordset[0].CourseID };
    } catch (err) {
        console.error("❌ Error in insertSimpleCourse:", err.message);
        throw err;
    }
};

module.exports = courseinfo;
