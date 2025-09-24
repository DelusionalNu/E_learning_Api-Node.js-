const dbconnect = require('../dbconnect');

const insertSemester = async (data) => {
    let transaction;

    try {
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid semester data.');
        }

        const requiredFields = ['SemesterName', 'S_StartDate', 'S_EndDate'];
        for (const field of requiredFields) {
            if (!data[field]) throw new Error(`Missing required field: ${field}`);
        }

        // ✅ Automatically determine active status
        const today = new Date();
        const startDate = new Date(data.S_StartDate);
        const endDate = new Date(data.S_EndDate);

        const statusValue = (today >= startDate && today <= endDate) ? 1 : 0;

        const pool = await dbconnect();
        transaction = pool.transaction();
        await transaction.begin();

        const checkSemester = await transaction.request()
            .input('SemesterName', data.SemesterName)
            .query(`
                SELECT * FROM Semester WHERE SemesterName = @SemesterName;
            `);

        if (checkSemester.recordset.length > 0) {
            throw new Error('Semester already exists.');
        }

        await transaction.request()
            .input('SemesterName', data.SemesterName)
            .input('S_StartDate', data.S_StartDate)
            .input('S_EndDate', data.S_EndDate)
            .input('S_Status', statusValue)
            .query(`
                INSERT INTO Semester (SemesterName, S_StartDate, S_EndDate, S_Status)
                VALUES (@SemesterName, @S_StartDate, @S_EndDate, @S_Status);
            `);

        await transaction.commit();
        console.log(`✅ Semester '${data.SemesterName}' added successfully with status ${statusValue}`);
        return { message: "Semester added successfully!", status: statusValue };

    } catch (err) {
        if (transaction) await transaction.rollback();
        console.error("❌ Error adding semester:", err.message);
        throw err;
    }
};

module.exports = { insertSemester };
