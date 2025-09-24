const dbconnect = require('./dbconnect'); // Import the dbconnect module

const insert = async (data) => {
    try {
        if (!data || typeof data !== 'object') {
            throw new Error('Data object is invalid or undefined.');
        }

        // Check if required properties exist
        const requiredFields = ['FName', 'LName','FatherName', 'DOB', 'Email', 'PhoneNo', 'Password', 'CNIC','City', 'Picture'];
       
        for (const field of requiredFields) {
            if (!data[field]) {
                throw new Error(`Missing required field: ${field}`);
            }
        }

        // Validate CNIC
        const cnicRegex = /^[0-9]{5}-[0-9]{7}-[0-9]$/;
        if (!cnicRegex.test(data.CNIC)) {
            throw new Error('Invalid CNIC format. Correct format is XXXXX-XXXXXXX-X.');
        }

       


        // Connect to the database
        const pool = await dbconnect();
        const result = await pool.request()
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
            .query(`
                INSERT INTO [USER] 
                (FName,LName, FatherName, DOB, Email, PhoneNo, Password,CNIC, City, Picture)
                VALUES (@FName,@LName, @FatherName, @DOB, @Email, @PhoneNo, @Password,@CNIC, @City, @Picture)
            `);



        console.log("Data inserted successfully:", result.rowsAffected);
        return result.rowsAffected; // Return rows affected
    } catch (err) {
        console.error("Error inserting data:", err);
        throw err; // Re-throw the error for the caller to handle
    }
};

module.exports = insert; // Export the insert function
