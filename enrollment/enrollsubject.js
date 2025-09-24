const dbconnect = require('../dbconnect');

const enrollSubject = async (timeframe, courseId, studentId, teacherId) => {
    let pool;
    let transaction;

    try {
        if (![timeframe, courseId, studentId, teacherId].every(Number.isInteger)) {
            return { success: false, message: "Invalid input: All parameters must be integers." };
        }

        pool = await dbconnect();
        transaction = pool.transaction();
        await transaction.begin();

        // 🔹 Step 1: Get Allocation ID (no semester involved)
        const allocationResult = await transaction.request()
            .input('TeacherID', teacherId)
            .input('CourseID', courseId)
            .query(`
                SELECT AllocationID 
                FROM Allocation 
                WHERE Tid = @TeacherID AND Courseid = @CourseID;
            `);

        if (allocationResult.recordset.length === 0) {
            throw new Error("No matching allocation found.");
        }

        const allocationId = allocationResult.recordset[0].AllocationID;

        // 🔹 Step 2: Check for existing active or expired enrollment
        const existing = await transaction.request()
            .input('StudentID', studentId)
            .input('CourseID', courseId)
            .input('AllocationID', allocationId)
            .query(`
                SELECT End_Date
                FROM Enroll 
                WHERE Sid = @StudentID AND CourseID = @CourseID AND AllocationID = @AllocationID
                ORDER BY End_Date DESC;
            `);

        if (existing.recordset.length > 0) {
            const latestEnroll = existing.recordset[0];
            const endDate = new Date(latestEnroll.End_Date);
            const now = new Date();

            if (endDate >= now) {
                // ✅ Already enrolled and still active
                throw new Error("Student is already enrolled and the course has not expired.");
            }
            // ✅ Course is expired → allow re-enrollment
        }

        // 🔹 Step 3: Insert new enrollment
        await transaction.request()
            .input('StudentID', studentId)
            .input('CourseID', courseId)
            .input('Timeframe', timeframe)
            .input('AllocationID', allocationId)
            .query(`
                INSERT INTO Enroll 
                (Sid, CourseID, Timeframe, S_Date, End_Date, Active_Flag, Certificate, AllocationID)
                VALUES 
                (@StudentID, @CourseID, @Timeframe, GETDATE(), DATEADD(WEEK, @Timeframe, GETDATE()), 1, 0, @AllocationID);
            `);

        await transaction.commit();
        return { success: true, message: "Student enrolled successfully." };

    } catch (err) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error("⚠️ Rollback failed:", rollbackErr);
            }
        }

        console.error("❌ Enrollment Error:", err);
        return { success: false, message: `Enrollment failed: ${err.message}` };
    }
};

module.exports = enrollSubject;
