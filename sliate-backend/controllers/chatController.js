const { GoogleGenerativeAI } = require("@google/generative-ai");
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const AttendanceSession = require('../models/AttendanceSession');
const Timetable = require('../models/Timetable');
const Payment = require('../models/Payment');
const BiometricLog = require('../models/BiometricLog');

// Access your API key as an environment variable
// Ensure GEMINI_API_KEY is set in your .env file
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.handleChat = async (req, res) => {
    try {
        const { message, role, empId, department } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        const userRole = role ? role.toLowerCase() : 'guest';
        const queryDept = department ? { department: department } : {};
        
        // --- Intent Recognition ---
        const isTimetableIntent = /timetable|schedule|lecture|class|time|day|teach|when/i.test(message);
        const isPaymentIntent = /payment|salary|money|earn|pay|pending|rate|wage/i.test(message);
        const isSubjectIntent = /subject|module|course|syllabus/i.test(message);
        const isAttendanceIntent = /attendance|exam|eligib|present|absent|late/i.test(message);

        // --- RAG Context Holders ---
        let lecturers = [];
        let lateArrivals = [];
        let studentEligibilityContext = [];
        let timetableContext = [];
        let paymentContext = [];
        let subjectContext = [];

        // Fetch Timetable Context
        if (isTimetableIntent) {
            try {
                if (userRole === 'hod' || userRole === 'registrar') {
                    timetableContext = await Timetable.find(queryDept).populate('lecturerId', 'name empId');
                } else if (userRole === 'lecturer' && empId) {
                    const me = await User.findOne({ empId });
                    if (me) timetableContext = await Timetable.find({ lecturerId: me._id });
                }
            } catch (e) { console.error("Error fetching timetable RAG:", e); }
        }

        // Fetch Payment Context
        if (isPaymentIntent) {
            try {
                if (userRole === 'hod' || userRole === 'registrar') {
                    paymentContext = await Payment.find(queryDept).populate('lecturerId', 'name empId');
                } else if (userRole === 'lecturer' && empId) {
                    const me = await User.findOne({ empId });
                    if (me) paymentContext = await Payment.find({ lecturerId: me._id });
                }
            } catch (e) { console.error("Error fetching payment RAG:", e); }
        }

        // Fetch Subject Context
        if (isSubjectIntent || isTimetableIntent) { 
            try {
                if (userRole === 'hod' || userRole === 'registrar') {
                    subjectContext = await Subject.find(queryDept);
                } else if (userRole === 'lecturer' && empId) {
                    const me = await User.findOne({ empId });
                    if (me) {
                        const myTimetables = await Timetable.find({ lecturerId: me._id });
                        const mySubjectNames = [...new Set(myTimetables.map(t => t.subject))];
                        subjectContext = await Subject.find({ subjectName: { $in: mySubjectNames } });
                    }
                }
            } catch (e) { console.error("Error fetching subject RAG:", e); }
        }

        // --- Database RAG Logic (Attendance & Late Arrivals) ---
        if (isAttendanceIntent) {
            if (userRole === 'hod' || userRole === 'registrar') {
                lecturers = await User.find({ role: 'lecturer', ...queryDept }).select('name empId isActive');
                
                const recentAttendances = await Attendance.find(queryDept)
                    .sort({ date: -1 })
                    .limit(50)
                    .populate('lecturerId', 'empId');
                    
                const parseTime = (timeStr) => {
                    if (!timeStr) return 0;
                    const match = timeStr.trim().match(/(\d+):(\d+)\s*(AM|PM)/i);
                    if (!match) return 0;
                    let [_, h, m, ampm] = match;
                    h = parseInt(h); m = parseInt(m);
                    if (ampm.toUpperCase() === 'PM' && h < 12) h += 12;
                    if (ampm.toUpperCase() === 'AM' && h === 12) h = 0;
                    return h * 60 + m;
                };

                for (const att of recentAttendances) {
                    if (!att.lecturerId || !att.lecturerId.empId) continue;
                    
                    const startOfDay = new Date(att.date);
                    startOfDay.setHours(0,0,0,0);
                    const endOfDay = new Date(att.date);
                    endOfDay.setHours(23,59,59,999);

                    const log = await BiometricLog.findOne({
                        lecturerId: att.lecturerId.empId,
                        date: { $gte: startOfDay, $lte: endOfDay }
                    });

                    if (log && att.timeRange) {
                        const scheduledStart = parseTime(att.timeRange.split('-')[0].trim());
                        const actualStart = parseTime(log.punchInTime);
                        const delayMins = actualStart - scheduledStart;

                        if (delayMins >= 15) {
                            lateArrivals.push({
                                lecturerName: att.lecturerName,
                                date: new Date(att.date).toLocaleDateString(),
                                scheduledTime: att.timeRange.split('-')[0].trim(),
                                arrivalTime: log.punchInTime,
                                delayMins: delayMins,
                                penalty: delayMins >= 30 ? 'Rs. 300' : 'Rs. 250'
                            });
                        }
                    }
                }
                
                lateArrivals.sort((a, b) => b.delayMins - a.delayMins);
                lateArrivals = lateArrivals.slice(0, 10);
            }

            // --- Student & Attendance RAG Logic ---
            try {
                let subjectQuery = {};
                if (userRole === 'hod' || userRole === 'registrar') {
                    if (department) subjectQuery.department = department;
                }

                const subjects = await Subject.find(subjectQuery);
                const allStudents = await Student.find(department ? { department } : {});
                const allSessions = await AttendanceSession.find();

                for (const sub of subjects) {
                    const subCode = sub.subjectCode;
                    const sessions = allSessions.filter(s => s.subjectCode === subCode);
                    const totalClassesCount = sessions.length;

                    // Find enrolled students for this subject
                    const enrolledStudents = allStudents.filter(st => {
                        if (st.enrolledSubjects && st.enrolledSubjects.includes(subCode)) return true;
                        if (st.year === sub.year && st.department === sub.department) return true;
                        return false;
                    });

                    if (enrolledStudents.length > 0 && totalClassesCount > 0) {
                        const subjectEligibility = enrolledStudents.map(student => {
                            let attendedClasses = 0;
                            let approvedMedicalDays = 0;
                            const studentIdStr = student._id.toString();

                            sessions.forEach(session => {
                                if (session.presentStudents && session.presentStudents.some(id => id.toString() === studentIdStr)) {
                                    attendedClasses++;
                                }
                                if (session.medicalStudents && session.medicalStudents.some(id => id.toString() === studentIdStr)) {
                                    approvedMedicalDays++;
                                }
                            });

                            const effectiveTotal = totalClassesCount - approvedMedicalDays;
                            const pct = effectiveTotal <= 0 ? 100 : ((attendedClasses / effectiveTotal) * 100).toFixed(1);

                            return {
                                studentIndex: student.indexNo || student.studentIndex || 'N/A',
                                name: student.name,
                                attendedClasses,
                                approvedMedicals: approvedMedicalDays,
                                totalClasses: totalClassesCount,
                                attendancePercentage: `${pct}%`
                            };
                        });

                        studentEligibilityContext.push({
                            subjectCode: subCode,
                            subjectName: sub.subjectName,
                            students: subjectEligibility
                        });
                    }
                }
            } catch (e) {
                console.error("Error fetching student RAG context:", e);
            }
        } // End of Attendance Intent

        // Define Dynamic System Instructions based on RBAC
        let systemInstruction = "You are a professional, helpful, and academic AI assistant for SLIATE.\n";
        systemInstruction += "You must maintain a supportive and polite tone suitable for an academic environment.\n";
        systemInstruction += "Always be proactive: if answering about a lecture or subject, you may politely offer to check student attendance, timetable, or related details.\n\n";

        if (userRole === 'guest') {
            systemInstruction += "You are interacting with a public user or guest. You MUST politely refuse to answer any questions about internal data, salaries, attendance, timetables, or specific individuals. Only provide general public information.";
        } else if (userRole === 'lecturer') {
            systemInstruction += `You are assisting a SLIATE Lecturer (Emp ID: ${empId || 'Unknown'}). You have access to their personal data including timetable, payments, subjects, and student attendance.\n`;
        } else if (userRole === 'hod' || userRole === 'registrar') {
            systemInstruction += `You are assisting the SLIATE ${userRole.toUpperCase()} of the ${department || 'entire system'}. You have administrative access to department-wide data including lecturers, timetables, payments, and student eligibility.\n`;
        }

        // Inject Data Contexts if relevant intents were detected
        if (isTimetableIntent) {
            systemInstruction += `\n[TIMETABLE DATA]: ${timetableContext.length > 0 ? JSON.stringify(timetableContext) : "No lectures/timetable scheduled."}`;
        }
        if (isPaymentIntent) {
            systemInstruction += `\n[PAYMENT DATA]: ${paymentContext.length > 0 ? JSON.stringify(paymentContext) : "No payment history or pending payments found."}`;
        }
        if (isSubjectIntent) {
            systemInstruction += `\n[SUBJECT DATA]: ${subjectContext.length > 0 ? JSON.stringify(subjectContext) : "No subjects assigned or found."}`;
        }
        if (isAttendanceIntent) {
            if (lecturers.length > 0) systemInstruction += `\n[LECTURERS LIST]: ${JSON.stringify(lecturers)}`;
            if (lateArrivals.length > 0) systemInstruction += `\n[LATE ARRIVALS REPORT]: ${JSON.stringify(lateArrivals)}`;
            systemInstruction += `\n[STUDENT ATTENDANCE & EXAM ELIGIBILITY]: ${studentEligibilityContext.length > 0 ? JSON.stringify(studentEligibilityContext) : "No student attendance records available."}`;
        }

        systemInstruction += `\n\nCRITICAL RULES: 
1. DO NOT invent, guess, or hallucinate any data (no fake names, subjects, percentages, or salaries). 
2. Answer queries based ONLY on the provided JSON data context. 
3. If the provided data array is empty or says 'No data found' for a topic the user asked about, you MUST gracefully inform them (e.g. 'I see you don't have any lectures scheduled yet' or 'There are no pending payments found in the system.').
4. Do not generate placeholder tables under any circumstances.`;

        // Initialize Gemini model with the strict system instructions
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash",
            systemInstruction: systemInstruction 
        });

        // Generate the response with an automatic retry mechanism
        let result;
        let retries = 2;
        let delay = 2000;

        for (let i = 0; i <= retries; i++) {
            try {
                result = await model.generateContent(message);
                break;
            } catch (error) {
                if (error.status === 503 && i < retries) {
                    console.warn(`Gemini API 503 error. Retrying in ${delay}ms... (Attempt ${i + 1} of ${retries})`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    delay *= 2; // Exponential backoff
                } else {
                    throw error; // Let the outer catch handle it
                }
            }
        }

        const response = await result.response;
        const text = response.text();

        // Send the text back to the frontend
        res.status(200).json({ reply: text });

    } catch (error) {
        console.error("Chatbot Error:", error);
        
        // Handle Gemini 503 High Demand Error gracefully
        if (error.status === 503) {
            return res.status(200).json({ 
                reply: "The SLIATE AI is currently experiencing high demand. Please try again in a few moments." 
            });
        }

        res.status(500).json({ error: "Failed to generate AI response. Please try again later or check API key." });
    }
};
