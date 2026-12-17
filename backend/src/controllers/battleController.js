const battleService = require('../services/battleService');

// 获取当前等待匹配的玩家数量
exports.getMatchmakingStatus = (req, res) => {
    const waitingCount = battleService.waitingPlayers.length;
    const activeBattles = battleService.battles.size;
    
    res.json({
        waitingPlayers: waitingCount,
        activeBattles: activeBattles
    });
};

// 获取玩家的战斗历史（未来可以扩展）
exports.getBattleHistory = (req, res) => {
    const userId = req.user.userId;
    
    // 目前只返回空数组，未来可以从数据库获取历史记录
    res.json({
        battles: [],
        totalBattles: 0,
        wins: 0,
        losses: 0
    });
};
