const db = require('../utils/db');
const crypto = require('crypto'); // For generating invite codes

// Helper to generate a unique invite code
const generateInviteCode = (length = 6) => {
    return crypto.randomBytes(Math.ceil(length / 2))
        .toString('hex') // convert to hexadecimal format
        .slice(0, length)
        .toUpperCase();
};

// Teacher: Create a new class
exports.createClass = async (req, res) => {
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ message: "只有教师可以创建班级" });
    }
    const { name } = req.body;
    const teacherId = req.user.userId;

    if (!name) {
        return res.status(400).json({ message: "班级名称是必需的" });
    }

    let inviteCode = generateInviteCode();
    let codeIsUnique = false;
    let attempts = 0;

    // Ensure invite code is unique (highly unlikely to collide, but good practice)
    while (!codeIsUnique && attempts < 5) {
        try {
            const row = await new Promise((resolve, reject) => {
                db.get("SELECT id FROM classes WHERE invite_code = ?", [inviteCode], (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                });
            });
            if (!row) {
                codeIsUnique = true;
            } else {
                inviteCode = generateInviteCode(); // Regenerate
            }
        } catch (dbErr) {
            console.error("DB error checking invite code uniqueness:", dbErr);
            return res.status(500).json({ message: "生成邀请码时出错"});
        }
        attempts++;
    }
    if (!codeIsUnique) {
         return res.status(500).json({ message: "无法生成唯一的邀请码，请重试"});
    }


    const sql = "INSERT INTO classes (name, teacher_id, invite_code) VALUES (?, ?, ?)";
    db.run(sql, [name, teacherId, inviteCode], function(err) {
        if (err) {
            console.error("DB Error on createClass:", err.message);
            return res.status(500).json({ message: '创建班级时出错', error: err.message });
        }
        res.status(201).json({
            message: '班级创建成功！',
            class: { id: this.lastID, name, teacher_id: teacherId, invite_code: inviteCode }
        });
    });
};

// Teacher: Get classes they manage
exports.getMyManagedClasses = (req, res) => {
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ message: "访问被拒绝" });
    }
    const teacherId = req.user.userId;
    const sql = "SELECT id, name, invite_code FROM classes WHERE teacher_id = ? ORDER BY created_at DESC";
    db.all(sql, [teacherId], (err, rows) => {
        if (err) {
            console.error("DB Error on getMyManagedClasses:", err.message);
            return res.status(500).json({ message: '获取班级列表时出错', error: err.message });
        }
        res.json(rows);
    });
};

// Student: Join a class
exports.joinClass = (req, res) => {
    if (req.user.role !== 'student') { // Or allow teachers to join other classes as students? For now, only students.
        return res.status(403).json({ message: "只有学生可以通过此方式加入班级" });
    }
    const { invite_code } = req.body;
    const studentId = req.user.userId;

    if (!invite_code) {
        return res.status(400).json({ message: "邀请码是必需的" });
    }

    db.get("SELECT id, name FROM classes WHERE invite_code = ?", [invite_code], (err, classRow) => {
        if (err) {
            console.error("DB Error finding class by invite code:", err.message);
            return res.status(500).json({ message: '验证邀请码时出错', error: err.message });
        }
        if (!classRow) {
            return res.status(404).json({ message: "邀请码无效或已过期" });
        }

        // Check if student is already in a class
        db.get("SELECT class_id FROM users WHERE id = ?", [studentId], (userErr, userRow) => {
            if (userErr) {
                 console.error("DB Error checking student's class:", userErr.message);
                 return res.status(500).json({ message: '检查学生状态时出错', error: userErr.message });
            }
            if (userRow && userRow.class_id) {
                if (userRow.class_id === classRow.id) {
                    return res.status(409).json({ message: "您已经在这个班级中了" });
                } else {
                    return res.status(409).json({ message: "您已经在另一个班级中了。请先退出当前班级再加入新班级" }); // MVP: one class
                }
            }

            // Add student to class
            const updateSql = "UPDATE users SET class_id = ? WHERE id = ?";
            db.run(updateSql, [classRow.id, studentId], function(updateErr) {
                if (updateErr) {
                    console.error("DB Error on joining class (updating user):", updateErr.message);
                    return res.status(500).json({ message: '加入班级时出错', error: updateErr.message });
                }
                res.json({ message: `成功加入班级"${classRow.name}"！`, classId: classRow.id });
            });
        });
    });
};

// Get details of the class a user (student or teacher) is associated with
exports.getMyClassDetails = (req, res) => {
    const userId = req.user.userId;
    const userRole = req.user.role;
    let sql;
    let params = [userId];

    if (userRole === 'teacher') {
        // For a teacher, they might manage multiple. For MVP, let's assume they query one by ID or we return the first one.
        // This endpoint might be better as "Get Class by ID (if member/teacher)"
        // For now, let's simplify: teachers use getMyManagedClasses. This is for students.
        return res.status(400).json({ message: "教师应使用'managed-classes'接口" });
    }

    // Student: Get their class
    sql = `
        SELECT c.id, c.name, c.invite_code, u_teacher.username as teacher_name 
        FROM classes c
        JOIN users u_student ON u_student.class_id = c.id
        JOIN users u_teacher ON c.teacher_id = u_teacher.id
        WHERE u_student.id = ?
    `;
    
    db.get(sql, params, (err, row) => {
        if (err) {
            console.error(`DB Error on getMyClassDetails for ${userRole}:`, err.message);
            return res.status(500).json({ message: '获取班级详情时出错', error: err.message });
        }
        if (!row && userRole === 'student') {
            return res.status(404).json({ message: "您当前没有加入任何班级" });
        }
        res.json(row);
    });
};

// Teacher: Get students in one of their classes
exports.getStudentsInClass = (req, res) => {
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ message: "访问被拒绝" });
    }
    const teacherId = req.user.userId;
    const classId = req.params.classId; // Get classId from URL parameter

    // First, verify the teacher owns this class
    db.get("SELECT id FROM classes WHERE id = ? AND teacher_id = ?", [classId, teacherId], (err, classRow) => {
        if (err) {
            console.error("DB Error verifying class ownership:", err.message);
            return res.status(500).json({ message: "验证班级时出错", error: err.message });
        }
        if (!classRow) {
            return res.status(404).json({ message: "未找到班级或您不是该班级的管理者" });
        }

        // Get students
        const studentsSql = `
            SELECT u.id, u.username, u.created_at as joined_platform_at 
            FROM users u
            WHERE u.class_id = ? AND u.role = 'student'
            ORDER BY u.username ASC
        `;
        db.all(studentsSql, [classId], (studentErr, students) => {
            if (studentErr) {
                console.error("DB Error on getStudentsInClass:", studentErr.message);
                return res.status(500).json({ message: '获取学生列表时出错', error: studentErr.message });
            }
            res.json(students);
        });
    });
};

// Student: Leave a class (Optional for MVP+)
exports.leaveClass = (req, res) => {
    if (req.user.role !== 'student') {
        return res.status(403).json({ message: "只有学生可以退出班级" });
    }
    const studentId = req.user.userId;

    // Remove class_id from user
    const sql = "UPDATE users SET class_id = NULL WHERE id = ?";
    db.run(sql, [studentId], function(err) {
        if (err) {
            console.error("DB Error on leaving class:", err.message);
            return res.status(500).json({ message: '退出班级时出错', error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: "您没有加入任何班级或学生未找到"});
        }
        res.json({ message: "成功退出班级" });
    });
}; 