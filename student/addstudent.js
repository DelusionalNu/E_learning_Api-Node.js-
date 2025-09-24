const dbconnect = require('../dbconnect');

const addstudent = async (data) => {
    try {
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid student data.');
        }

        const requiredFields = [
            'FName', 'LName', 'FatherName', 'DOB', 'Email', 'PhoneNo',
            'Password', 'CNIC', 'City', 'Score', 'Session'
        ];
        for (const field of requiredFields) {
            if (!data[field]) throw new Error(`Missing required field: ${field}`);
        }

        const pool = await dbconnect();
        const transaction = pool.transaction();
        await transaction.begin();

        const request = transaction.request();

        request
            .input('FName', data.FName)
            .input('LName', data.LName)
            .input('FatherName', data.FatherName)
            .input('DOB', data.DOB)
            .input('Email', data.Email)
            .input('PhoneNo', data.PhoneNo)
            .input('Password', data.Password)
            .input('CNIC', data.CNIC)
            .input('City', data.City)
            .input('Picture', data.Picture || null)
            .input('Role', 'Student');

        const userResult = await request.query(`
            INSERT INTO [User] 
            (FName, LName, FatherName, DOB, Email, PhoneNo, Password, CNIC, City, Picture, Role)
            OUTPUT INSERTED.Uid
            VALUES 
            (@FName, @LName, @FatherName, @DOB, @Email, @PhoneNo, @Password, @CNIC, @City, @Picture, @Role)
        `);

        const newUserId = userResult.recordset[0].Uid;

        await request
            .input('Uid', newUserId)
            .input('Score', data.Score)
            .input('Session', data.Session)
            .query(`
                INSERT INTO Student (Sid, Score, Session)
                VALUES (@Uid, @Score, @Session)
            `);

        await transaction.commit();

        console.log("✅ Student inserted:", newUserId);
        return { userId: newUserId };

    } catch (err) {
        console.error("❌ Error inserting student:", err.message);
        throw err;
    }
};

module.exports = addstudent;
