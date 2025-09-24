const dbconnect = require('../dbconnect');

const addteacher = async (data) => {
    try {
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid teacher data.');
        }

        const requiredFields = [
            'FName', 'LName', 'FatherName', 'DOB', 'Email', 'PhoneNo',
            'Password', 'CNIC', 'City', 'Picture', 'Salary', 'Qualifications'
        ];

        for (const field of requiredFields) {
            if (!data[field] || (field === 'Qualifications' && !Array.isArray(data[field]))) {
                throw new Error(`Missing or invalid field: ${field}`);
            }
        }

        const pool = await dbconnect();
        const transaction = pool.transaction();
        await transaction.begin();

        // Create a new request for each query
        const userRequest = transaction.request();

        // Insert into User with Role
        const insertUserResult = await userRequest
            .input('FName', data.FName)
            .input('LName', data.LName)
            .input('FatherName', data.FatherName)
            .input('DOB', data.DOB)
            .input('Email', data.Email)
            .input('PhoneNo', data.PhoneNo)
            .input('Password', data.Password)
            .input('CNIC', data.CNIC)
            .input('City', data.City)
            .input('Picture', data.Picture)
            .input('Role', 'Teacher')
            .query(`
                INSERT INTO [User] 
                (FName, LName, FatherName, DOB, Email, PhoneNo, Password, CNIC, City, Picture, Role)
                OUTPUT INSERTED.Uid
                VALUES 
                (@FName, @LName, @FatherName, @DOB, @Email, @PhoneNo, @Password, @CNIC, @City, @Picture, @Role);
            `);

        const UserId = insertUserResult.recordset[0].Uid;

        // Insert into Teacher
        const teacherRequest = transaction.request();
        await teacherRequest
            .input('UserId', UserId)
            .input('Salary', data.Salary)
            .query(`
                INSERT INTO Teacher (Tid, Salary)
                VALUES (@UserId, @Salary)
            `);

        // Insert qualifications
        for (const qualification of data.Qualifications) {
            const qRequest = transaction.request(); // new request for each insert
            await qRequest
                .input('UserId', UserId)
                .input('Qualification', qualification)
                .query(`
                    INSERT INTO Teacher_Qualification (Qid, Qualification)
                    VALUES (@UserId, @Qualification)
                `);
        }

        await transaction.commit();
        console.log("✅ Teacher added:", UserId);
        return { teacherId: UserId };

    } catch (err) {
        console.error("❌ Error adding teacher:", err.message);
        throw err;
    }
};

module.exports = addteacher;
