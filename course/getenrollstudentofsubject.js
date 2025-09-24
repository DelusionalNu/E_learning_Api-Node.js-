const dbconnect = require('../dbconnect');

const getEnrolledStudentsByCourse = async (CourseID, TeacherID) => {
  try {
    if (!CourseID || !TeacherID) {
      throw new Error("Both CourseID and TeacherID are required.");
    }

    const pool = await dbconnect();
    const result = await pool.request()
      .input('CourseID', CourseID)
      .input('TeacherID', TeacherID)
      .query(`
        SELECT 
          s.Sid, u.FName, u.LName, u.Email, u.PhoneNo, u.CNIC, u.City,
          e.EnrollID, e.S_Date, e.End_Date, e.Timeframe, e.Active_Flag, e.Certificate
        FROM Enroll e
        JOIN Student s ON e.Sid = s.Sid
        JOIN [User] u ON s.Sid = u.Uid
        JOIN Allocation a ON e.AllocationID = a.AllocationID
        WHERE a.Tid = @TeacherID AND a.Courseid = @CourseID
      `);

    return result.recordset.map(row => ({
      EnrollID: row.EnrollID,
      S_Date: row.S_Date,
      End_Date: row.End_Date,
      Timeframe: row.Timeframe,
      Active_Flag: row.Active_Flag,
      Certificate: row.Certificate,
      Student: {
        Sid: row.Sid,
        FName: row.FName,
        LName: row.LName,
        Email: row.Email,
        PhoneNo: row.PhoneNo,
        CNIC: row.CNIC,
        City: row.City
      }
    }));
  } catch (err) {
    console.error("Error fetching students:", err.message);
    throw err;
  }
};

module.exports = getEnrolledStudentsByCourse;
