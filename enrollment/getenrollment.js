const dbconnect = require('../dbconnect');

const getEnrollment = async (Sid) => {
    try {
        if (!Sid) {
            console.error("❗ Student ID is required.");
            return null;
        }

        const pool = await dbconnect();
        if (!pool) throw new Error("Database connection failed.");

        const result = await pool.request()
            .input('Sid', Sid)
            .query(`
                SELECT 
                    e.EnrollID,
                    CONVERT(varchar(10), e.S_Date, 120) AS S_Date,
                    CONVERT(varchar(10), e.End_Date, 120) AS End_Date,
                    e.Timeframe, e.Active_Flag, e.Certificate,

                    s.Sid, u.FName, u.LName, u.Email, u.PhoneNo, u.CNIC, u.City,

                    c.CourseID, c.CourseName, c.CDuration, c.Description, c.Status,

                    t.Tid AS TeacherID,
                    tu.FName + ' ' + tu.LName AS TeacherName

                FROM Enroll e
                JOIN Student s ON e.Sid = s.Sid
                JOIN [User] u ON s.Sid = u.Uid
                JOIN Course c ON e.CourseID = c.CourseID
                JOIN Allocation a ON e.AllocationID = a.AllocationID
                JOIN Teacher t ON a.Tid = t.Tid
                JOIN [User] tu ON t.Tid = tu.Uid
                WHERE e.Sid = @Sid;
            `);

        if (!result.recordset || result.recordset.length === 0) {
            console.warn(`No enrollments found for student ID ${Sid}`);
            return null;
        }

        return result.recordset.map(row => ({
            EnrollID: row.EnrollID,
            Timeframe: row.Timeframe,
            S_Date: row.S_Date,
            End_Date: row.End_Date,
            Active_Flag: row.Active_Flag,
            Certificate: row.Certificate,
            TeacherID: row.TeacherID,
            TeacherName: row.TeacherName,
            Student: {
                Sid: row.Sid,
                FName: row.FName,
                LName: row.LName,
                Email: row.Email,
                PhoneNo: row.PhoneNo,
                CNIC: row.CNIC,
                City: row.City
            },
            Course: {
                CourseID: row.CourseID,
                CourseName: row.CourseName,
                CDuration: row.CDuration,
                Description: row.Description,
                Status: row.Status
            }
        }));

    } catch (err) {
        console.error(`❌ Error fetching enrollment details: ${err.message}`);
        throw err;
    }
};

module.exports = getEnrollment;
