// middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 🔄 Changed directory from assignments to studentsolution
const studentSolutionPath = path.join( './uploads/studentsolution');
console.log('📁 Student solution upload directory:', studentSolutionPath);

if (!fs.existsSync(studentSolutionPath)) {
  fs.mkdirSync(studentSolutionPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, studentSolutionPath);  // 🔄 Updated destination
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const uploadstudentsolution = multer({
  storage,
  fileFilter: function (req, file, cb) {
    const allowed = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only doc, pdf, ppt files are allowed.'));
    }
  }
});

module.exports = uploadstudentsolution;
