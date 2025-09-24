// middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const assignmentPath = path.join(__dirname, './uploads/assignments');
console.log('📁 Assignment upload directory:', assignmentPath);
if (!fs.existsSync(assignmentPath)) {
  fs.mkdirSync(assignmentPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, assignmentPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const upload = multer({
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

module.exports = upload;
