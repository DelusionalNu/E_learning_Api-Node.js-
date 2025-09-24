const dbconnect = require('./dbconnect'); // Import the dbconnect module

const updateUser = async (data) => {
    try {
        if (!data || typeof data !== 'object') {
            throw new Error('Data object is invalid or undefined.');
        }

        // Ensure UID is provided for update
        if (!data.UID) {
            throw new Error('Missing required field: UID');
        }

        // Connect to the database
        const pool = await dbconnect();

        // Update data in the table
        const result = await pool.request()
            .input('UID', data.UID)
            .input('FName', data.FName)
            .input('LName', data.LName)
            .input('DOB', data.DOB)
            .input('Email', data.Email)
            .input('PhoneNo', data.PhoneNo)
            .input('City', data.City)
            .input('Role', data.Role)
            .query(`
                UPDATE [User]
                SET 
                    FName = @FName,
                    LName = @LName,
                    DOB = @DOB,
                    Email = @Email,
                    PhoneNo = @PhoneNo,
                    City = @City,
                    Role = @Role
                WHERE UID = @UID
            `);

        console.log("Data updated successfully:", result.rowsAffected);
        return result.rowsAffected; // Return rows affected
    } catch (err) {
        console.error("Error updating data:", err);
        throw err; // Re-throw the error for the caller to handle
    }
};

module.exports = updateUser; // Export the updateUser function
