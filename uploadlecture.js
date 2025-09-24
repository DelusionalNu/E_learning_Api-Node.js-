const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ✅ Set absolute Windows path (double backslashes or use raw string)
const lecturePath = "E:\\New folder (2)\\api's related document\\final\\uploads\\lectures";
console.log('📁 Lecture upload directory:', lecturePath);

// ✅ Ensure the directory exists
if (!fs.existsSync(lecturePath)) {
  fs.mkdirSync(lecturePath, { recursive: true });
}

// ✅ Allowed extensions
const allowed = ['.pdf'];

// ✅ Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, lecturePath);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

// ✅ Multer instance
const uploadLecture = multer({
  storage,
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Only ${allowed.join(', ')} files are allowed.`));
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB
});

module.exports = uploadLecture;
