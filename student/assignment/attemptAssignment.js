const dbconnect = require('../../dbconnect');
const mssql = require('mssql');

const attemptAssignment = async (req, res) => {
    try {
        const { StudentId, AssignmentId, File } = req.body;

        // ✅ Validate input
        if (!StudentId || !AssignmentId || !File) {
            return res.status(400).json({ message: "All fields (StudentId, AssignmentId, File) are required." });
        }

        if (typeof File !== 'string' || File.length > 1000) {
            return res.status(400).json({ message: "File path is invalid or too long." });
        }

        const pool = await dbconnect();

        // ✅ Check if student exists
        const studentCheck = await pool.request()
            .input('StudentId', mssql.Int, StudentId)
            .query(`SELECT Uid FROM [User] WHERE Uid = @StudentId AND Role = 'Student'`);

        if (studentCheck.recordset.length === 0) {
            return res.status(403).json({ message: "Invalid StudentId. Student not found." });
        }

        // ✅ Check if assignment exists and get AllocationID
        const assignmentCheck = await pool.request()
            .input('AssignmentId', mssql.Int, AssignmentId)
            .query(`SELECT AllocationID FROM Assignment WHERE Asid = @AssignmentId`);

        if (assignmentCheck.recordset.length === 0) {
            return res.status(404).json({ message: "Assignment not found." });
        }

        const AllocationID = assignmentCheck.recordset[0].AllocationID;

        // ✅ Check if student is enrolled in course via allocation
        const enrollmentCheck = await pool.request()
            .input('StudentId', mssql.Int, StudentId)
            .input('AllocationID', mssql.Int, AllocationID)
            .query(`SELECT * FROM Enroll WHERE Sid = @StudentId AND AllocationID = @AllocationID`);

        if (enrollmentCheck.recordset.length === 0) {
            return res.status(403).json({ message: "Student is not enrolled in this course." });
        }

        // ✅ Insert attempt (without marks)
        await pool.request()
            .input('File', mssql.VarChar, File)
            .input('AssignmentId', mssql.Int, AssignmentId)
            .input('StudentId', mssql.Int, StudentId)
            .query(`
                INSERT INTO Attempt (StudentID,Asid,[StdFile])
                VALUES (@StudentId,@AssignmentId,@File  )
            `);

        return res.status(201).json({ message: "✅ Assignment submitted successfully." });

    } catch (err) {
        console.error("❌ Error in attemptAssignment:", err);
        return res.status(500).json({ message: "Internal Server Error", error: err.message });
    }
};

module.exports = attemptAssignment;
