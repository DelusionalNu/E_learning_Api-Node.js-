const dbconnect = require('./dbconnect'); // Import dbconnect module

const deleteUser = async (UID) => {
    try {
        if (!UID) {
            throw new Error('UID is required to delete a user.');
        }

        // Connect to the database
        const pool = await dbconnect();

        // Delete data from the table
        const result = await pool.request()
            .input('UID', UID) // Bind UID to parameter
            .query(`
                DELETE FROM [User]
                WHERE UID = @UID
            `);

        if (result.rowsAffected[0] === 0) {
            throw new Error('User not found.');
        }

        console.log("User deleted successfully:", result.rowsAffected);
        return result.rowsAffected; // Return rows affected
    } catch (err) {
        console.error("Error deleting user:", err);
        throw err; // Re-throw the error for the caller to handle
    }
};

module.exports = deleteUser; // Export the deleteUser function
