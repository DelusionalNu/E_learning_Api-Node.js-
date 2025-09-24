const dbconnect = require('../dbconnect');

const deleteTeacher = async (data) => {
    try {
        const { TeacherId } = data;

        // Validate required field
        if (!TeacherId) {
            throw new Error("TeacherId is required.");
        }

        const pool = await dbconnect();

        // Verify teacher exists
        const teacherCheck = await pool.request()
            .input('TeacherId', TeacherId)
            .query(`
                SELECT Tid 
                FROM Teacher 
                WHERE Tid = @TeacherId
            `);

        if (teacherCheck.recordset.length === 0) {
            throw new Error("Teacher not found.");
        }

        // Check for dependencies in related tables
        const dependencyCheck = await pool.request()
            .input('TeacherId', TeacherId)
            .query(`
                SELECT 
                    (SELECT COUNT(*) FROM Allocation WHERE Tid = @TeacherId) AS AllocationCount,
                    (SELECT COUNT(*) FROM Enroll WHERE Tid = @TeacherId) AS EnrollCount,
                    (SELECT COUNT(*) FROM Rates WHERE Tid = @TeacherId) AS RatesCount
            `);

        const { AllocationCount, EnrollCount, RatesCount } = dependencyCheck.recordset[0];

        if (AllocationCount > 0 || EnrollCount > 0 || RatesCount > 0) {
            throw new Error("Cannot delete teacher: dependencies exist in Allocation, Enroll, or Rates tables.");
        }

        // Begin transaction to ensure data consistency
        const transaction = pool.transaction();
        await transaction.begin();

        try {
            // Delete from Teacher_Qualification
            await transaction.request()
                .input('TeacherId', TeacherId)
                .query(`
                    DELETE FROM Teacher_Qualification 
                    WHERE Qid = @TeacherId
                `);

            // Delete from Teacher
            const teacherDelete = await transaction.request()
                .input('TeacherId', TeacherId)
                .query(`
                    DELETE FROM Teacher 
                    WHERE Tid = @TeacherId
                `);

            // Delete from User
            const userDelete = await transaction.request()
                .input('TeacherId', TeacherId)
                .query(`
                    DELETE FROM [User] 
                    WHERE Uid = @TeacherId
                `);

            // Commit transaction
            await transaction.commit();

            return {
                message: "Teacher and associated user deleted successfully",
                rowsAffected: {
                    teacher: teacherDelete.rowsAffected[0],
                    user: userDelete.rowsAffected[0]
                }
            };
        } catch (err) {
            // Rollback transaction on error
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error("❌ Error in deleteTeacher:", err.message);
        throw err;
    }
};

module.exports = deleteTeacher;