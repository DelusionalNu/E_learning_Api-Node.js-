const dbconnect = require('../dbconnect');

const getEnrollmentCount = async (Sid) => {
    try {
        if (!Sid) {
            throw new Error("Student ID is required.");
        }

        const pool = await dbconnect();
        if (!pool) throw new Error("Database connection failed.");

        const result = await pool.request()
            .input('Sid', Sid)
            .query(`
                SELECT COUNT(*) AS EnrolledSubjectCount
                FROM Enroll
                WHERE Sid = @Sid
            `);

        return result.recordset[0]; // { EnrolledSubjectCount: 3 }

    } catch (err) {
        console.error(`Error fetching enrolled subject count: ${err.message}`);
        throw err;
    }
};

module.exports = getEnrollmentCount;
