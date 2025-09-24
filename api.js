const express = require('express');
const path = require('path');
const sql = require('mssql');
const fs = require('fs');
const multer = require('multer');
const dbconnect = require('./dbconnect'); // Import dbconnect module
const uploadfile = require('../final/upload.js');
const getLectureIds  = require('../final/quiz/getlectureids.js');
const createquiz = require('../final/quiz/createquiz.js')
const getQuizCount = require('../final/quiz/quizcounts.js');
const courseinfo = require('./course/addcourseinfo');
const insert = require('./insertusertable'); // Import insert module
const updateUser = require('./update'); // Import update module
const deleteUser = require('./deleteuser'); // Import delete module
const insertStudent = require('./student/addstudent'); // import addstudent module
const addteacher = require('./Teacher/addteacher'); // import addteacher module
const { getCourseWithLectures } = require('./course/getcourse'); // import getCourseWithLectures module
const { allocateTeacherToCourse } = require('./allocationcourse/allocation'); // import allocateTeacherToCourse module
const { insertSemester } = require('./semester/insertsemester');// import insertSemester module
const updatecourse  = require('./course/updatecourse');
const deletecourse = require('./course/deletecourse');
const getEnrollment = require('./enrollment/getenrollment'); 
const enrollSubject = require('./enrollment/enrollsubject');
const getallcourses = require('./course/getallcourses');
const getCourseContent = require('./course/getcoursecontent');
const login = require('./course/login'); 
const upload = require('./imageuploader');
const uploadLecture = require('./uploadlecture');
const uploadstudentsolution = require('./uploadstudentsolution.js');
const getallteacher = require('./Teacher/getallteacher');
const getoneteacher = require('./Teacher/getoneteacher');
const getassignedcourse = require('./Teacher/getassignedcourse');
const uploadQuestion = require('./Teacher/uploadQuestion');
const deleteTeacher = require('./Teacher/deleteTeacher');
const getCourseRatings = require('./Teacher/getcourserating.js');
const attemptQuiz = require('./student/Quiz/stdattemptQuiz');
const checkQuizAttempt = require('./student/Quiz/checkquizattempt.js');
const attemptAssignment = require('./student/assignment/attemptAssignment.js');
const checkAssignment = require('./student/assignment/checkAssignment.js');
const getEnrollSubject = require('./enrollment/getenrollmentcount.js');
const fetchCourseContent = require('./course/fetchcoursecontent.js');
const getEnrolledStudentsByCourse = require('./course/getenrollstudentofsubject.js');
const getStudentProgress  = require('./student/getstudentprogress.js');
const getallsemseter = require('./semester/getallsemester');
const addCourseToSemester = require('./semester/addcoursetosemester.js');
const removeCourseFromSemester = require('./semester/removecoursefromsemester');
const getCounts  = require('./getcount.js');
const getActiveCourses = require('./course/getactivecoursesbysemester.js');
const getActiveSemesters  = require('./semester/getactivesemester.js');
const getActiveCoursesBySemesterForStudent = require('./course/getactivecoursesbysemesterforstudent.js');
const recordView = require('./student/recordview.js');
const markViewed = require('./student/markViewd.js');
const fetchLectures = require('./course/fetchlectures.js');
const submitRating  = require('./student/submitRating.js');
const getEnrolledCoursesOfStudent = require('./enrollment/getenrollsubjectofstudent.js');
const getteachercourserating = require('./student/getTeacherCourseRatings.js');
const notification = require('./Teacher/notifications.js');
const getAllocation = require('./Teacher/getAllocationId .js');

const getEnrolledCoursesOfStudentforrating = require('./enrollment/getenrollsubjectofstudentforrating.js');

const getStudentCertificates = require('./student/certificate/getstudentsertificate.js');
const createCertificateRequest = require('./student/certificate/createcertificaterequest.js');
const downloadCertificate = require('./student/certificate/downloadcertificate.js');


// certificate

const getEnrolledCoursesforcertificate = require('./student/certificate/getenrollcoursesforcertificate.js');

const { MAX_LECTURE_LIMIT } = require('./config');
const { MAX_ASSIGNMENT_LIMIT } = require('./config');
const {  MAX_QUIZ_LIMIT  } = require('./config');




const app = express();

app.use(express.json());
  // <-- This will set req.user

app.post('/login', login);


// certificates 

// api to get enroll courses for certificate
app.post('/getenrollcoursesforcertificate', getEnrolledCoursesforcertificate);


// api to download the api 

app.post('/downloadcertificate', downloadCertificate);


// api to request for certificate 

app.post('/createcertificaterequest', createCertificateRequest);

// api to check sligibility for certifiacte
app.post('/getstudentcertificate' , getStudentCertificates);

// api tp get allocation

app.post('/get-allocation', getAllocation);

// api to get limit against quiz lecture and assignment
app.get('/get-limits', (req, res) => {
  res.json({
    lectureLimit: MAX_LECTURE_LIMIT,
    assignmentLimit: MAX_ASSIGNMENT_LIMIT,
    quizLimit: MAX_QUIZ_LIMIT
  });
});

// to get the count of the student teacher and studnet from database
app.get('/get-counts', async (req, res) => {
    try {
        const data = await getCounts();
        res.status(200).json(data);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
});

// GET users from the database
app.get('/get-users', async (req, res) => {
    try {
        const pool = await dbconnect(); 
        const result = await pool.request().query('SELECT * FROM [User]');
        res.status(200).json(result.recordset); // Send the data in JSON format
    } catch (err) {
        console.error("Error fetching users:", err); 
        res.status(500).send(err.message); 
    }
});
// add course in admin side
app.post('/courseinfo', async (req, res) => {
    try {
        const result = await courseinfo(req.body);
        res.status(200).json({ message: "Course added successfully", courseId: result.courseId });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

//get all teachers
app.get('/get-teachers', async (req, res) => {
    try {
        const pool = await dbconnect(); 
        const result = await pool.request().query(`
            SELECT 
                u.*, t.* 
            FROM 
                [User] u
            INNER JOIN 
                Teacher t ON u.Uid = t.Tid
        `); //get all teacher 
        res.status(200).json(result.recordset); // Send the data in JSON format
    } catch (err) {
        console.error("Error fetching teachers:", err); 
        res.status(500).send(err.message);
    }
});


// get all students
app.get('/get-students', async (req, res) => {
    try {
        const pool = await dbconnect(); 
        const result = await pool.request().query(`
            SELECT 
                u.*
            FROM 
                [User] u
            INNER JOIN 
                Student s ON u.Uid = s.Sid
        `); // Query to get all students joined with user data
        res.status(200).json(result.recordset); // Send the data as a JSON response
    } catch (err) {
        console.error("Error fetching students:", err); // Log the error
        res.status(500).send(err.message); // Send the error message in response
    }
});

// get activecoursesbyactivesemesterforstudent
app.post('/get-active-courses-student', getActiveCoursesBySemesterForStudent);
// get one student detail
app.post('/getonestudent', async (req, res) => {
    try {
        const { Sid } = req.body;

        if (!Sid) {
            return res.status(400).json({ error: "Student ID (Sid) is required in the request body." });
        }

        const pool = await dbconnect();
        const result = await pool.request()
            .input('Sid', Sid)
            .query(`
                SELECT 
                    u.*
                FROM 
                    [User] u
                INNER JOIN 
                    Student s ON u.Uid = s.Sid
                WHERE u.Uid = @Sid
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: "Student not found." });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error("Error fetching student:", err);
        res.status(500).send(err.message);
    }
});



//get all courses
app.get('/getallcourses', async (req, res) => {
    try {
        const courses = await getallcourses();
        res.json(courses);
    } catch (err) {
        res.status(500).send(err.message);
    }
});



app.get('/get-students', async (req, res) => {
    try {
        const pool = await dbconnect();
        const result = await pool.request().query(`
             SELECT u.uid, u.FName, u.Picture
            FROM [User] u
            INNER JOIN Student s ON u.uid = s.Sid
        `);

        res.json(result.recordset); // Send students' data as JSON response
    } catch (err) {
        console.error("Error fetching students:", err);
        res.status(500).send(err.message);
    }
});

//add semster
app.post('/add-semester', async (req, res) => {
    try {
        const result = await insertSemester(req.body);
        res.status(201).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// PUT endpoint to update a user
app.put('/update-user', async (req, res) => {
    try {
        const data = req.body; // Expecting JSON body with user details to update
        const rowsAffected = await updateUser(data); // Update user data
        res.status(200).send(`User updated successfully. Rows affected: ${rowsAffected}`);
    } catch (err) {
        console.error("Error updating user:", err);
        res.status(500).send(err.message); // Send error message in response
    }
});

// POST endpoint to add a user and student
app.post('/add-student', async (req, res) => {
    try {
        const data = req.body;
        const result = await insertStudent(data);
        res.status(200).json({ message: "User and Student added successfully", userId: result.userId });
    } catch (err) {
        console.error("Error adding student:", err);
        res.status(500).send(err.message);
    }
});


// POST endpoint to add a user
app.post('/add-user', async (req, res) => {
    try {
        const data = req.body; // Expecting JSON body with user details
        const rowsAffected = await insert(data); // Insert data
        res.status(200).send(`User added successfully. Rows affected: ${rowsAffected}`);
    } catch (err) {
        console.error("Error adding user:", err);
        res.status(500).send(err.message); // Send error message in response
    }
});


// DELETE endpoint to remove a user
app.delete('/delete-user', async (req, res) => {
    try {
        const { UID } = req.body; // Expecting UID in the body to delete a user
        if (!UID) {
            return res.status(400).send('UID is required.');
        }
        
        const rowsAffected = await deleteUser(UID); // Delete user by UID
        res.status(200).send(`User deleted successfully. Rows affected: ${rowsAffected}`);
    } catch (err) {
        console.error("Error deleting user:", err);
        res.status(500).send(err.message); // Send error message in response
    }
});



//  add teacher 

app.post('/add-teacher', async (req, res) => {
    try {
        const data = req.body;
        const result = await addteacher(data);
        res.status(200).json({ message: "Teacher and qualifications added successfully", teacherId: result.teacherId });
    } catch (err) {
        console.error("Error adding teacher:", err);
        res.status(400).send(err.message);
    }
});



// add course
app.post('/add-course-with-lectures', async (req, res) => {
    try {
        const data = req.body;
        const result = await insertCourseWithLectures(data);
        res.status(200).json({ message: "Course, Lectures, and Lessons added successfully", courseId: result.courseId });
    } catch (err) {
        console.error("Error adding course:", err);
        res.status(400).send(err.message);
    }
});


//get course 
app.get('/get-course-with-lectures/:courseId', async (req, res) => {
    try {
        const courseId = req.params.courseId;
        console.log(`📌 Received GET request for CourseID: ${courseId}`);

        if (!courseId) {
            console.error("❌ CourseID is missing in request.");
            return res.status(400).json({ error: "CourseID is required." });
        }

        const course = await getCourseWithLectures(courseId);
        
        console.log("✅ Course Data:", JSON.stringify(course, null, 2));
        res.status(200).json(course);
    } catch (err) {
        console.error("❌ Error fetching course:", err.message);
        res.status(400).json({ error: err.message });
    }
});


//allocate course 
app.post('/allocate-course', async (req, res) => {
    try {
        const result = await allocateTeacherToCourse(req.body);
        res.status(201).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// update coures
app.put('/updatecourse', async (req, res) => {
    try {
      const { Courseid, CourseName, Cduration, Description, Status } = req.body; // Get course data from request body
  
      if (!Courseid) {
        return res.status(400).json({ error: "CourseId is required." });
      }
  
      const updatedData = { CourseName, Cduration, Description, Status };
  
      const rowsAffected = await updatecourse(Courseid, updatedData);
  
      if (rowsAffected > 0) {
        res.json({ message: "Course updated successfully." });
      } else {
        res.status(404).json({ error: "Course not found or not updated." });
      }
    } catch (err) {
      // Handle any errors during the update process
      res.status(500).json({ error: err.message });
    }
  });
// delete course from course table
app.delete('/deletecourse/:id', async (req, res) => {
    try {
      const CourseID = req.params.id;
  
      if (!CourseID) {
        return res.status(400).json({ error: "CourseID is required." });
      }
  
      const rowsAffected = await deletecourse(CourseID);
  
      if (rowsAffected > 0) {
        res.json({ message: "Course deleted successfully." });
      } else {
        res.status(404).json({ error: "Course not found or already deleted." });
      }
  
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  
//get enroll 
app.get('/get-enrollment', async (req, res) => {
    try {
        const { Sid } = req.query; // use req.query instead of req.body

        if (!Sid) {
            return res.status(400).json({ error: "Student ID (Sid) is required." });
        }

        const enrollments = await getEnrollment(Sid); // call with Sid now

        if (!enrollments || enrollments.length === 0) {
            return res.status(404).json({ error: "No enrollments found for the student." });
        }

        res.status(200).json(enrollments);

    } catch (err) {
        console.error("❌ Error in /get-enrollment:", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// enroll subject required timeframe courseid studentid
app.post('/enroll-subject', async (req, res) => {
    try {
        const { UserID, CourseID, Timeframe, TeacherID } = req.body;

        if (!UserID || !CourseID || !Timeframe || !TeacherID) {
            return res.status(400).json({ message: "Missing required fields (UserID, CourseID, Timeframe, TeacherID)." });
        }

        const response = await enrollSubject(Timeframe, CourseID, UserID, TeacherID);
        res.status(201).json(response);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// api for to upload image
app.post('/uploadimage', upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        res.status(200).json({
            message: 'Image uploaded successfully',
            filePath: req.file.path,
            fileName: req.file.filename
        });
    } catch (err) {
        console.error("Error uploading image:", err);
        res.status(500).json({ error: 'Failed to upload image' });
    }
});

app.use('/uploads', express.static('uploads'));



app.get('/teachers', async (req, res) => {
    try {
        const teachers = await getallteacher();
        res.status(200).json(teachers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.post('/oneteacher', async (req, res) => {
    try {
        const { TeacherId } = req.body;

        if (!TeacherId) {
            return res.status(400).json({ error: "TeacherId is required in the request body." });
        }

        const teacher = await getoneteacher(TeacherId);
        res.status(200).json(teacher);
    } catch (err) {
        res.status(404).json({ error: err.message });
    }
});

//get assigned courses of teacher (teacher id is required)

app.post('/getassignedcourses', async (req, res) => 
    {
       try{
        const {Tid} = req.body;
        if(!Tid){
            return res.status(400).json({ error: "Tid is required in the request body." });
        }
        const result = await getassignedcourse(Tid);
        res.status(200).json(result);
        

       }catch(err){
        res.status(500).json({ error: err.message });
       }
        });
// api for teacher to upload course for the assigned subject
app.post('/uploadcourselectures', async(req, res) => {
    
    try{
        const result = await uploadLecture(req.body);
        res.status(200).json(result);
    }
    catch(err){
        res.status(400).json({ error: err.message });    

    }
});
   

// api to upload vedio link
app.post('/upload-video-link', async (req, res) => {
  const { lectureId, videoUrl } = req.body;

  // Validate input
  if (!lectureId || !videoUrl) {
    return res.status(400).json({ message: 'lectureId and videoUrl are required.' });
  }

  try {
    const pool = await dbconnect();

    // Optional: check if the lecture exists
    const checkLecture = await pool.request()
      .input('LID', sql.Int, lectureId)
      .query(`SELECT LID FROM Lectures_Plan WHERE LID = @LID`);

    if (checkLecture.recordset.length === 0) {
      return res.status(404).json({ message: 'Lecture not found.' });
    }

    // Insert the video link into Lessons table
    await pool.request()
      .input('LID', sql.Int, lectureId)
      .input('Type', sql.VarChar(255), 'Video')
      .input('Link', sql.VarChar(sql.MAX), videoUrl)
      .query(`
        INSERT INTO Lessons (LID, Type, Link)
        VALUES (@LID, @Type, @Link)
      `);

    return res.status(200).json({
      success: true,
      message: 'Video link added successfully.',
      lectureId,
      videoUrl
    });

  } catch (error) {
    console.error('🚨 Video upload error:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// api for to upload questions in the quiz bank
app.post('/uploadquestions', async(req, res) => {
    
    try{
        const result = await uploadQuestion(req.body);
        res.status(200).json(result);
    }
    catch(err){
        res.status(400).json({ error: err.message });
    }
});

// api for delete teacher
app.delete('/delete-teacher', async (req, res) => {
    try {
        const result = await deleteTeacher(req.body);
        res.status(200).json(result);
    } catch (err) {
        console.error("Error deleting teacher:", err.message);
        res.status(400).json({ error: err.message });
    }
});

// API to get enrolled courses of a student with actual and selected durations

app.post('/getenrollcourseofstudent', getEnrolledCoursesOfStudent);

app.post('/getenrollcourseofstudentforrating', getEnrolledCoursesOfStudentforrating);

app.get('/api/quiz-result', async (req, res) => {
  const { studentId, quizId } = req.query;

  if (!studentId || !quizId) {
    return res.status(400).json({ error: "Missing studentId or quizId" });
  }

  try {
    const pool = await dbconnect();

    // Get total correct and total questions
    const result = await pool.request()
      .input('Sid', sql.Int, studentId)
      .input('Quiz_id', sql.Int, quizId)
      .query(`
        SELECT
          SUM(CASE WHEN QAT.IsCorrect = 1 THEN 1 ELSE 0 END) AS totalCorrect,
          COUNT(*) AS totalQuestions
        FROM Quiz_Attempt QA
        JOIN Question_Attempt QAT ON QA.QuizAttemptID = QAT.QuizAttemptID
        WHERE QA.Sid = @Sid AND QA.Quiz_id = @Quiz_id
      `);

    const totalCorrect = result.recordset[0].totalCorrect || 0;
    const totalQuestions = result.recordset[0].totalQuestions || 0;

    let percentage = 0;
    if (totalQuestions > 0) {
      percentage = (totalCorrect / totalQuestions) * 100;
    }

    if (percentage < 50) {
      await pool.request()
        .input('Sid', sql.Int, studentId)
        .input('Quiz_id', sql.Int, quizId)
        .query(`
          DELETE FROM Question_Attempt 
          WHERE QuizAttemptID IN (
            SELECT QuizAttemptID FROM Quiz_Attempt WHERE Sid = @Sid AND Quiz_id = @Quiz_id
          );

          DELETE FROM Quiz_Attempt 
          WHERE Sid = @Sid AND Quiz_id = @Quiz_id;
        `);
    }

    return res.status(200).json({
      totalCorrect,
      totalQuestions,
      percentage,
      deleted: percentage < 50
    });

  } catch (err) {
    console.error('❌ Error fetching quiz result:', err.message);
    res.status(500).json({ error: 'Failed to fetch quiz result' });
  }
});



app.get('/api/get-question-by-id/:id', async (req, res) => {
  const questionId = req.params.id;

  try {
    const pool = await dbconnect();
    const result = await pool.request()
      .input('id', sql.Int, questionId)
      .query(`
        SELECT QsNO, question, Op1, Op2, Op3, Op4
        FROM Questions
        WHERE QsNO = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Question not found' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error('❌ Error fetching question:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// call the attempt quiz api 
app.post("/attempt-quiz/:quizId", attemptQuiz);

// attempts assignment student side api 
app.post('/attemptassignment', attemptAssignment);

// check assignment teacher side api 
app.post('/checkassignment', checkAssignment);
app.post('/getcoursecontent', getCourseContent);


// get enroll subjects of the student

app.post('/enroll-subject', async (req, res) => {
    try {
        const { StudentID, CourseID, Timeframe, TeacherID } = req.body;

        // Input validation
        if (!StudentID || !CourseID || !Timeframe || !TeacherID) {
            return res.status(400).json({ error: "Missing required fields (StudentID, CourseID, Timeframe, TeacherID)." });
        }

        const response = await enrollSubject(Timeframe, CourseID, StudentID, TeacherID);
        res.status(201).json(response);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// show course content according to student timeframe
app.use('/fetchcoursecontent', fetchCourseContent);



app.post('/coursecontenteacher', async (req, res) => {
  const { TeacherID, CourseID } = req.body;

  if (!TeacherID || !CourseID) {
    return res.status(400).json({ success: false, message: 'TeacherID and CourseID are required.' });
  }

  try {
    // 1. Find AllocationID
    const allocationResult = await pool.request()
      .input('TeacherID', sql.Int, TeacherID)
      .input('CourseID', sql.Int, CourseID)
      .query(`
        SELECT AllocationID 
        FROM Allocation 
        WHERE TeacherID = @TeacherID AND CourseID = @CourseID
      `);

    if (allocationResult.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'No allocation found.' });
    }

    const allocationId = allocationResult.recordset[0].AllocationID;

    // 2. Fetch Quizzes
    const quizResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT QID, QuizTitle, TotalMarks 
        FROM Quiz 
        WHERE AllocationID = @AllocationID
      `);

    // 3. Fetch Assignments
    const assignmentResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT Asid, [File] 
        FROM Assignment 
        WHERE AllocationID = @AllocationID
      `);

    // 4. Respond with data
   res.json({
  success: true,
  allocationId,
  quizMessage: 'Quizzes fetched successfully.',
  quizzes: quizResult.recordset,
  assignmentMessage: 'Assignments fetched successfully.',
  assignments: assignmentResult.recordset
});


  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ success: false, message: 'Server error occurred.' });
  }
});




app.post('/enrolled-students', async (req, res) => {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({ message: 'Both courseId and teacherId are required.' });
  }

  try {
    const students = await getEnrolledStudentsByCourse(courseId, teacherId);
    if (!students.length) {
      return res.status(404).json({ message: 'No students found for this course and teacher.' });
    }
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// api for to get student progress 
app.post('/student-progress', getStudentProgress);


//api for to get all semester 

app.get('/getallsemesters', async (req, res) => {
  try {
    const semesters = await getallsemseter();
    res.json(semesters);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching semesters.' });
  }
});
// api to add course in semester
app.post('/addcoursetosemester', async (req, res) => {
    const { semesterId, courseIds } = req.body;

    if (!Array.isArray(courseIds)) {
        return res.status(400).json({ error: 'courseIds must be an array' });
    }
    if (!semesterId) {
        return res.status(400).json({ error: 'semesterId is required' });
    }
    try {
        const result = await addCourseToSemester(semesterId, courseIds);
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// api to remove course from semester
app.delete('/removecoursefromsemester', async (req, res) => {
    const { semesterId, courseId } = req.body;
    try {
        const result = await removeCourseFromSemester(semesterId, courseId);
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// api to get acitve courses against semester
app.get('/active-courses', async (req, res) => {
  try {
    const courses = await getActiveCourses();
    res.status(200).json(courses);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch active courses' });
  }
});

// api to get activesemester 


app.get('/active-semester', getActiveSemesters);

  //  Upload Assignment api 
  app.post('/upload-assignment', uploadfile.single('file'), async (req, res) => {
  const file = req.file;
  const { courseId, teacherId, totalMarks, status } = req.body;

  const filePath = file ? path.join(__dirname, '../uploads/assignments', file.filename) : null;

  if (!file || !courseId || !teacherId || !totalMarks || !status) {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return res.status(400).json({ message: 'All fields and the file are required.' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('CourseID', courseId)
      .input('TeacherID', teacherId)
      .query(`
        SELECT AllocationID FROM Allocation 
        WHERE CourseID = @CourseID AND Tid = @TeacherID
      `);

    if (result.recordset.length === 0) {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(404).json({ message: 'No allocation found for this teacher and course.' });
    }

    const allocationId = result.recordset[0].AllocationID;

    // ✅ Count current assignments
    const countResult = await pool.request()
      .input('AllocationID', allocationId)
      .query(`
        SELECT COUNT(*) AS AssignmentCount 
        FROM Assignment 
        WHERE AllocationID = @AllocationID
      `);

    const assignmentCount = countResult.recordset[0].AssignmentCount;
    if (assignmentCount >= MAX_ASSIGNMENT_LIMIT) {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(400).json({ message: `Assignment limit of ${MAX_ASSIGNMENT_LIMIT} reached.` });
    }

    // ✅ Insert Assignment
    await pool.request()
      .input('T_Marks', totalMarks)
      .input('Status', status)
      .input('File', file.filename)
      .input('AllocationID', allocationId)
      .query(`
        INSERT INTO Assignment (T_Marks, Status, [File], AllocationID) 
        VALUES (@T_Marks, @Status, @File, @AllocationID)
      `);

    return res.status(200).json({
      success: true,
      message: 'Assignment uploaded and saved successfully.',
      fileName: file.filename,
      filePath: `uploads/assignments/${file.filename}`
    });
  } catch (err) {
    console.error('Upload error:', err.message);
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return res.status(500).json({ message: 'Server error during upload.' });
  }
});


  // api to upload lecture 

  app.post('/upload-lecture', (req, res, next) => {
  uploadLecture.single('lectureFile')(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: 'Upload error: ' + err.message });
    } else if (err) {
      return res.status(415).json({ message: err.message });
    }
    next();
  });
}, async (req, res) => {
  const file = req.file;
  const { courseId, teacherId, content } = req.body;
  const fileType = 'PDF';
  const fullFilePath = file ? path.join(__dirname, '../uploads/lectures', file.filename) : null;

  // ✅ Validate all required fields
  if (!file || !courseId || !teacherId || !content) {
    if (fullFilePath && fs.existsSync(fullFilePath)) {
      fs.unlinkSync(fullFilePath);
    }
    return res.status(400).json({ message: 'All fields and a file are required.' });
  }

  try {
    const pool = await dbconnect();

    // ✅ Step 1: Fetch AllocationID
    const allocationResult = await pool.request()
      .input('Courseid', sql.Int, courseId)
      .input('Tid', sql.Int, teacherId)
      .query(`
        SELECT AllocationID FROM Allocation
        WHERE Courseid = @Courseid AND Tid = @Tid
      `);

    if (allocationResult.recordset.length === 0) {
      if (fs.existsSync(fullFilePath)) fs.unlinkSync(fullFilePath);
      return res.status(404).json({ message: 'No allocation found for this teacher and course.' });
    }

    const allocationId = allocationResult.recordset[0].AllocationID;

    // ✅ Step 2: Check lecture count limit
    const countResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`SELECT COUNT(*) AS LectureCount FROM Lectures_Plan WHERE AllocationID = @AllocationID`);

    const lectureCount = countResult.recordset[0].LectureCount;
    if (lectureCount >= MAX_LECTURE_LIMIT) {
      if (fs.existsSync(fullFilePath)) fs.unlinkSync(fullFilePath);
      return res.status(400).json({ message: `Lecture limit of ${MAX_LECTURE_LIMIT} reached.` });
    }

    // ✅ Step 3: Insert into Lectures_Plan
    const lectureInsert = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .input('Content', sql.VarChar(255), content)
      .input('Status', sql.Bit, 1)
      .query(`
        INSERT INTO Lectures_Plan (AllocationID, Content, Status)
        VALUES (@AllocationID, @Content, @Status);
        SELECT SCOPE_IDENTITY() AS LID;
      `);

    const lectureId = lectureInsert.recordset[0].LID;

    // ✅ Step 4: Insert into Lessons table
    const dbPath = `uploads/lectures/${file.filename}`;
    await pool.request()
      .input('LID', sql.Int, lectureId)
      .input('Type', sql.VarChar(255), fileType)
      .input('Link', sql.VarChar(sql.MAX), dbPath)
      .query(`
        INSERT INTO Lessons (LID, Type, Link)
        VALUES (@LID, @Type, @Link);
      `);

    // ✅ Success response
    return res.status(200).json({
      success: true,
      message: 'Lecture uploaded and saved successfully.',
      lectureId,
      filePath: dbPath,
      content,
    });

  } catch (error) {
    console.error('📛 Upload error:', error);
    if (fs.existsSync(fullFilePath)) fs.unlinkSync(fullFilePath);
    return res.status(500).json({ message: 'Server error during upload.', error: error.message });
  }
});


// api to get all assignments 

app.post('/all-assignments', async (req, res) => {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({ message: 'courseId and teacherId are required in request body' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('CourseID', courseId)
      .input('TeacherID', teacherId)
      .query(`
              SELECT A.Asid, A.T_Marks, A.Status, A.[File], A.AllocationID
        FROM Assignment A
        INNER JOIN Allocation AL ON A.AllocationID = AL.AllocationID
        WHERE AL.CourseID = @CourseID AND AL.Tid = @TeacherID

      `);

    const assignments = result.recordset.map(row => ({
      id: row.Asid,
      totalMarks: row.T_Marks,
      status: row.Status,
      fileName: row.File,
      fileUrl: `/uploads/assignments/${row.File}`,      
    }));

    res.status(200).json(assignments);
  } catch (err) {
    console.error("❌ Error fetching assignments:", err);
    res.status(500).json({ message: 'Error fetching assignments' });
  }
});


// api to get all lectures

app.post('/all-lectures', async (req, res) => {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({ message: 'courseId and teacherId are required in request body' });
  }

  try {
    const pool = await dbconnect();

    const result = await pool.request()
      .input('CourseID', courseId)
      .input('TeacherID', teacherId)
      .query(`
        SELECT LP.LID AS LID, LP.Content, LS.Link
        FROM Lectures_Plan LP
        INNER JOIN Allocation A ON A.CourseID = LP.CourseID
        LEFT JOIN Lessons LS ON LP.LID = LS.LID
        WHERE A.CourseID = @CourseID AND A.Tid = @TeacherID
      `);

    const lectures = result.recordset.map(row => ({
      lid: row.LID,
      content: row.Content,
      fileUrl: row.Link ? `/uploads/lectures/${row.Link.split('\\').pop()}` : null
    }));

    res.status(200).json(lectures);
  } catch (err) {
    console.error("❌ Error fetching lectures:", err);
    res.status(500).json({ message: 'Error fetching lectures' });
  }
});

// api to get lecture ids 

app.post('/lecture-ids', getLectureIds);

// api to get all quizes
app.post('/all-quizzes', async (req, res) => {
  const { courseId, teacherId } = req.body;

  if (!courseId || !teacherId) {
    return res.status(400).json({ message: 'Missing courseId or teacherId' });
  }

  try {
    const pool = await dbconnect();

    // Step 1: Get AllocationID
    const allocResult = await pool.request()
      .input('CourseID', sql.Int, courseId)
      .input('Tid', sql.Int, teacherId)
      .query(`
        SELECT AllocationID FROM Allocation
        WHERE CourseID = @CourseID AND Tid = @Tid
      `);

    if (allocResult.recordset.length === 0) {
      return res.status(404).json({ message: 'No allocation found' });
    }

    const allocationId = allocResult.recordset[0].AllocationID;

    // Step 2: Get Quizzes
    const quizResult = await pool.request()
      .input('AllocationID', sql.Int, allocationId)
      .query(`
        SELECT QID, QuizTitle, TQUES
        FROM Quiz
        WHERE AllocationID = @AllocationID
      `);

    res.status(200).json(quizResult.recordset);

  } catch (err) {
    console.error('❌ Error fetching quizzes:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});


// api to check quiz attempted or not

app.post('/check-quiz-attempt', checkQuizAttempt);
     
// api to upload quiz 

app.post('/upload-quiz', async (req, res) => {
  try {
    const result = await createquiz(req.body);
    res.status(200).json(result);
  } catch (err) {
    console.error("API Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// api to add data in view table 

app.post('/record-view', recordView);


app.get('/api/get-shuffled-question-ids', async (req, res) => {
  const { quizId } = req.query;

  if (!quizId) {
    return res.status(400).json({ message: "quizId is required." });
  }

  try {
    await dbconnect(); // Connect to DB

    // ✅ Step 1: Get LectureID and TQUES from Quiz table using JOIN
    const quizLectureResult = await sql.query`
      SELECT QL.LectureID, Q.TQUES 
      FROM Quiz_Lectures QL
      INNER JOIN Quiz Q ON QL.QuizID = Q.QID
      WHERE QL.QuizID = ${quizId}
    `;

    if (quizLectureResult.recordset.length === 0) {
      return res.status(404).json({ message: "No lecture found for the given quiz ID." });
    }

    const lectureId = quizLectureResult.recordset[0].LectureID;
    const totalQuestions = quizLectureResult.recordset[0].TQUES;

    // ✅ Step 2: Get all QsNO from Questions table by LectureID
    const qidResult = await sql.query`
      SELECT QsNO FROM Questions WHERE LectureID = ${lectureId}
    `;

    let questionIds = qidResult.recordset.map(q => q.QsNO);

    // ✅ Step 3: Shuffle question IDs
    questionIds = questionIds.sort(() => Math.random() - 0.5);

    // ✅ Step 4: Limit question list to TQUES
    const limitedQuestions = questionIds.slice(0, totalQuestions);

    // ✅ Step 5: Return JSON with TQUES
    res.status(200).json({ 
      lectureId, 
      totalQuestions, 
      questionIds: limitedQuestions 
    });

  } catch (error) {
    console.error("❌ Error fetching shuffled questions:", error);
    res.status(500).json({ message: "Server error." });
  }
});


// api to mark view quizes lectures and assignment 

app.post('/mark-viewed', markViewed);

//api to fetch lecture against courseid and teacherid for teacherside 
app.post('/fetchlectures', fetchLectures);

// api to submit rating in rates table

app.post('/submit-rating', submitRating);


// api to get quiz count
app.post('/quiz-count', async (req, res) => {
  const { teacherId, courseId } = req.body;

  try {
    const count = await getQuizCount(teacherId, courseId);
    res.json({ success: true, quizCount: count });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});


// api to uplaod student assigment solution file 

app.post('/upload-student-assignment', uploadstudentsolution.single('file'), async (req, res) => {
  const { studentId, assignmentId } = req.body;
  const filePath = req.file?.path;

  console.log('🧾 Raw studentId:', studentId, 'assignmentId:', assignmentId);

  const parsedStudentId = parseInt(studentId);
  const parsedAssignmentId = parseInt(assignmentId);

  if (!parsedStudentId || !parsedAssignmentId || !filePath) {
    return res.status(400).json({
      success: false,
      message: 'Missing or invalid studentId, assignmentId, or file',
    });
  }

  try {
    const pool = await dbconnect();

    await pool.request()
      .input('StudentID', sql.Int, parsedStudentId)
      .input('Asid', sql.BigInt, parsedAssignmentId)
      .input('StdFile', sql.VarChar(sql.MAX), filePath)
      .query(`
        INSERT INTO Attempt (StudentID, Asid, StdFile)
        VALUES (@StudentID, @Asid, @StdFile)
      `);

    res.status(200).json({
      success: true,
      message: '📤 Student assignment uploaded and recorded!',
      filePath,
    });
  } catch (err) {
    console.error('❌ Error uploading solution:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to upload and save attempt.',
      error: err.message,
    });
  }
});

// api to get teacher course rating 

app.get('/get-teachercourserating',getteachercourserating)

//api for notifications

app.post('/notification' , notification)


// api to get course rating 

app.post('/get-course-ratings', getCourseRatings);

// Start the server
app.listen(5000, () => {
    console.log("Server is running on port 5000");
});
