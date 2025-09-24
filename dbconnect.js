const sql = require('mssql');

const config = {
    user: "sa",                      // SQL Server username
    password: "123",                 // SQL Server password
    server: "UNKNOWN",       // SQL Server hostname
    database: "E_Learning",                // Database name
    options: {
        trustServerCertificate: true,  // Ignore SSL certificate warnings
        trustedConnection: false,
        enableArithAbort: true         // Enable arithmetic abort
    },
    port:1433
};

const dbconnect = async () => {
    try {
        const pool = await sql.connect(config); // Establish connection
        console.log("Connected to SQL Server");
        return pool; // Return the connection pool
    } catch (err) {
        console.error("SQL Server connection error:", err);
        throw err;
    }
};

module.exports = dbconnect; // Ensure dbconnect is exported as a function
