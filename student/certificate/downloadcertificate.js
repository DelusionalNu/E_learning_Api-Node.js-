const sql = require('mssql');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const dbconnect = require('../../dbconnect');

async function downloadCertificate(req, res) {
  const { Sid, CourseID, TeacherID } = req.body;

  if (!Sid || !CourseID || !TeacherID) {
    return res.status(400).json({ message: 'Sid, CourseID, and TeacherID are required' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('Sid', sql.Int, Sid)
      .input('CourseID', sql.Int, CourseID)
      .input('TeacherID', sql.Int, TeacherID)
      .query(`
        SELECT 
          SU.FName + ' ' + SU.LName AS StudentName,
          C.CourseName,
          TU.FName + ' ' + TU.LName AS TeacherName,
          E.S_Date AS StartDate,
          E.End_Date AS EndDate
        FROM Student S
        JOIN [User] SU ON S.Sid = SU.UID
        JOIN Enroll E ON S.Sid = E.Sid
        JOIN Course C ON C.CourseID = E.CourseID
        JOIN Allocation A ON E.AllocationID = A.AllocationID
        JOIN Teacher T ON A.Tid = T.Tid
        JOIN [User] TU ON T.Tid = TU.UID
        WHERE E.Sid = @Sid AND E.CourseID = @CourseID AND A.Tid = @TeacherID
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'No certificate data found.' });
    }

    const data = result.recordset[0];

    const outputDir = path.join(__dirname, '../../uploads/certificate');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const filename = `Certificate_${Sid}_${CourseID}_${TeacherID}.pdf`;
    const filePath = path.join(outputDir, filename);

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 72, right: 72 }
    });
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    // === Frame border ===
    doc.rect(40, 40, doc.page.width - 80, doc.page.height - 80)
      .stroke('#999');

    // === Title ===
    doc.fontSize(30)
      .fillColor('#000')
      .font('Times-Bold')
      .text('Certificate of Completion', {
        align: 'center',
        underline: true
      });

    doc.moveDown(2);

    // === Body ===
    doc.fontSize(16)
      .font('Times-Roman')
      .text('This is to certify that', {
        align: 'center'
      });

    doc.moveDown(1);

    doc.fontSize(24)
      .font('Times-Bold')
      .text(data.StudentName, {
        align: 'center'
      });

    doc.moveDown(1);

    doc.fontSize(16)
      .font('Times-Roman')
      .text('has successfully completed the course', {
        align: 'center'
      });

    doc.moveDown(1);

    doc.fontSize(22)
      .font('Times-Bold')
      .text(data.CourseName, {
        align: 'center'
      });

    doc.moveDown(2);

    doc.fontSize(16)
      .font('Times-Roman')
      .text(`Instructor: ${data.TeacherName}`, {
        align: 'center'
      });

    doc.moveDown(1);

    doc.fontSize(12)
      .text(`Start Date: ${new Date(data.StartDate).toDateString()}`, {
        align: 'center'
      });
    doc.text(`End Date: ${new Date(data.EndDate).toDateString()}`, {
      align: 'center'
    });

    doc.moveDown(2);

    doc.fontSize(12)
      .text(`Date Issued: ${new Date().toDateString()}`, {
        align: 'center'
      });

   // === Instructor footer ===
doc.moveDown(4);
doc.fontSize(12).text(`${data.TeacherName}`, {
  align: 'right'
});
doc.text('Instructor', {
  align: 'right'
});


    // === Footer ===
    doc.moveDown(2);
    doc.fontSize(8).fillColor('#666').text('This is a system-generated certificate.', {
      align: 'center'
    });

    doc.end();

    writeStream.on('finish', () => {
      return res.status(200).json({
        message: 'Certificate generated successfully',
        path: `/uploads/certificate/${filename}`
      });
    });

    writeStream.on('error', (err) => {
      console.error('❌ Error writing PDF:', err);
      res.status(500).json({ message: 'Error writing file', error: err.message });
    });

  } catch (err) {
    console.error('❌ Error generating certificate PDF:', err);
    res.status(500).json({ message: 'Internal Server Error', error: err.message });
  }
}

module.exports = downloadCertificate;
