const db = require('../utils/db');

const XP_PER_RECORD = 10; // Simple XP gain for now
const XP_FOR_NEXT_LEVEL_BASE = 100; // Example: Level 1 to 2 needs 100XP

// Get current user's pet
exports.getPet = (req, res) => {
    const userId = req.user.userId;
    const sql = "SELECT * FROM pets WHERE user_id = ?";
    db.get(sql, [userId], (err, row) => {
        if (err) {
            console.error("DB Error getPet:", err.message);
            return res.status(500).json({ message: '获取宠物数据时出错', error: err.message });
        }
        if (!row) {
            return res.status(404).json({ message: '未找到该用户的宠物' });
        }
        res.json(row);
    });
};

// Initialize/Create a pet for the current user
exports.initializePet = (req, res) => {
    const userId = req.user.userId;
    const { name, type } = req.body;
    
    if (!name || !type) {
        return res.status(400).json({ message: '宠物名称和类型是必需的' });
    }
    
    // Check if user already has a pet
    const checkSql = "SELECT id FROM pets WHERE user_id = ?";
    db.get(checkSql, [userId], (err, existingPet) => {
        if (err) {
            console.error("DB Error checking existing pet:", err.message);
            return res.status(500).json({ message: '检查现有宠物时出错', error: err.message });
        }
        if (existingPet) {
            return res.status(409).json({ message: '用户已经拥有宠物了' });
        }
        
        const insertSql = "INSERT INTO pets (user_id, name, type, level, experience_points) VALUES (?, ?, ?, 1, 0)";
        db.run(insertSql, [userId, name, type], function(err) {
            if (err) {
                console.error("DB Error initializing pet:", err.message);
                return res.status(500).json({ message: '初始化宠物时出错', error: err.message });
            }
            res.status(201).json({
                message: '宠物初始化成功！',
                petId: this.lastID,
                name,
                type,
                level: 1,
                experience: 0
            });
        });
    });
};

// Function to add XP (not directly an API endpoint, but called by record creation)
// We need to export it so recordController can use it.
const addExperienceToPet = (userId, xpToAdd) => {
    return new Promise((resolve, reject) => {
        // Get current pet
        db.get("SELECT * FROM pets WHERE user_id = ?", [userId], (err, pet) => {
            if (err) return reject(err);
            if (!pet) return resolve({ message: "用户没有宠物可以添加经验值"}); // Or reject if pet is mandatory
            
            const newXP = pet.experience_points + xpToAdd;
            let currentLevel = pet.level;
            let leveledUp = false;
            
            // 改进的升级逻辑：每级所需经验值递增
            // 等级1->2需要100经验，等级2->3需要150经验，等级3->4需要200经验，以此类推
            const calculateXpForLevel = (level) => {
                return XP_FOR_NEXT_LEVEL_BASE + (level - 1) * 50;
            };
            
            // 计算当前等级应该有的总经验值
            let totalXpForCurrentLevel = 0;
            for (let i = 1; i < currentLevel; i++) {
                totalXpForCurrentLevel += calculateXpForLevel(i);
            }
            
            // 检查是否可以升级
            let tempLevel = currentLevel;
            let tempTotalXp = totalXpForCurrentLevel;
            
            while (newXP >= tempTotalXp + calculateXpForLevel(tempLevel)) {
                tempTotalXp += calculateXpForLevel(tempLevel);
                tempLevel++;
                leveledUp = true;
            }
            
            if (leveledUp) {
                currentLevel = tempLevel;
            }
            
            // Update pet
            db.run("UPDATE pets SET experience_points = ?, level = ? WHERE user_id = ?", [newXP, currentLevel, userId], function(updateErr) {
                if (updateErr) return reject(updateErr);
                
                // 计算下一级所需经验值
                const xpNeededForNextLevel = calculateXpForLevel(currentLevel);
                
                resolve({
                    message: `经验值已添加。${leveledUp ? `宠物升级到 ${currentLevel} 级！` : ''}`,
                    xp_added: xpToAdd,
                    new_xp: newXP,
                    new_level: currentLevel,
                    leveled_up: leveledUp,
                    xp_needed_for_next_level: xpNeededForNextLevel
                });
            });
        });
    });
};

// Export XP_PER_RECORD and addExperienceToPet for use in other controllers
exports.XP_PER_RECORD = XP_PER_RECORD;
exports.addExperienceToPet = addExperienceToPet; 