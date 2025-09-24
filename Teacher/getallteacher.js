const dbconnect = require('../dbconnect');

const getallteacher = async () => {
    try {
        const pool = await dbconnect();

        // Get teachers and their user details
        const teacherResult = await pool.request().query(`
            SELECT 
                U.Uid AS TeacherId,
                U.FName,
                U.LName,
                U.FatherName,
                U.DOB,
                U.Email,
                U.PhoneNo,
                U.password,
                U.CNIC,
                U.City,
                U.Picture,
                T.Salary
            FROM Teacher T
            INNER JOIN [User] U ON T.Tid = U.Uid
        `);

        const teachers = teacherResult.recordset;

        // Get qualifications
        const qualificationResult = await pool.request().query(`
            SELECT Qid AS TeacherId, Qualification 
            FROM Teacher_Qualification
        `);

        const qualificationMap = {};
        for (const row of qualificationResult.recordset) {
            if (!qualificationMap[row.TeacherId]) {
                qualificationMap[row.TeacherId] = [];
            }
            qualificationMap[row.TeacherId].push(row.Qualification);
        }

        // Attach qualifications to each teacher
        const enrichedTeachers = teachers.map(teacher => ({
            ...teacher,
            Qualifications: qualificationMap[teacher.TeacherId] || []
        }));

        return enrichedTeachers;

    } catch (err) {
        console.error("❌ Error fetching teachers:", err.message);
        throw err;
    }
};

module.exports = getallteacher;
