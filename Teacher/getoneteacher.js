const dbconnect = require('../dbconnect');

const getoneteacher = async (teacherId) => {
    try {
        if (!teacherId) {
            throw new Error('Teacher ID is required.');
        }

        const pool = await dbconnect();

        // Get teacher + user data
        const teacherResult = await pool.request()
            .input('TeacherId', teacherId)
            .query(`
                SELECT 
                    U.Uid AS TeacherId,
                    U.FName,
                    U.LName,
                    U.FatherName,
                    U.DOB,
                    U.Email,
                    U.PhoneNo,
                    U.CNIC,
                    U.City,
                    U.Picture,
                    T.Salary
                FROM Teacher T
                INNER JOIN [User] U ON T.Tid = U.Uid
                WHERE U.Uid = @TeacherId
            `);

        if (teacherResult.recordset.length === 0) {
            throw new Error('Teacher not found.');
        }

        const teacher = teacherResult.recordset[0];

        // Get qualifications
        const qualificationResult = await pool.request()
            .input('TeacherId', teacherId)
            .query(`
                SELECT Qualification 
                FROM Teacher_Qualification 
                WHERE Qid = @TeacherId
            `);

        teacher.Qualifications = qualificationResult.recordset.map(q => q.Qualification);

        return teacher;

    } catch (err) {
        console.error("❌ Error fetching teacher by ID:", err.message);
        throw err;
    }
};


module.exports = getoneteacher;
