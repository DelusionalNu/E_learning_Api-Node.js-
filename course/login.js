const dbconnect = require('../dbconnect');
const mssql = require('mssql');

// Simple email validation regex
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

async function login(req, res) {
    const { email, password } = req.body;

    // Step 1: Validate input
    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Invalid email format." });
    }

    try {
        const pool = await dbconnect();

        // Step 2: Authenticate user and retrieve role
        const result = await pool.request()
            .input('email', mssql.VarChar, email)
            .input('password', mssql.VarChar, password)
            .query(`
                SELECT Uid, Email, FName, Role
                FROM [User]
                WHERE Email = @email AND Password = @password
            `);

        if (result.recordset.length === 0) {
            return res.status(400).json({ message: "Invalid email or password." });
        }

        const user = result.recordset[0];

        // Step 3: Return structured response
        res.status(200).json({
            message: "Login successful",
            user: {
                userId: user.Uid,
                firstName: user.FName,
                email: user.Email,
                role: user.Role
            }
        });

    } catch (err) {
        console.error("Error during login:", err.message);
        res.status(500).json({ message: "Internal Server Error", error: err.message });
    }
}

module.exports = login;