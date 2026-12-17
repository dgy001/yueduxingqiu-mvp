const jwt = require('jsonwebtoken');
const battleService = require('../services/battleService');
const db = require('../utils/db');

// 存储socket连接与用户的映射
const userSockets = new Map();

function initializeBattleSocket(io) {
    const battleNamespace = io.of('/battle');

    // 身份验证中间件
    battleNamespace.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            socket.userId = decoded.userId;
            next();
        } catch (err) {
            next(new Error('Authentication error'));
        }
    });

    battleNamespace.on('connection', (socket) => {
        console.log(`User ${socket.userId} connected to battle system`);
        // 统一使用字符串作为Map键，避免Object.keys返回字符串导致取不到socket
        userSockets.set(String(socket.userId), socket);

        // 获取用户宠物信息
        socket.on('get-pet-info', async () => {
            try {
                const pet = await getUserPet(socket.userId);
                if (!pet) {
                    socket.emit('error', { message: '您还没有宠物，请先初始化宠物' });
                    return;
                }
                socket.emit('pet-info', pet);
            } catch (error) {
                socket.emit('error', { message: '获取宠物信息失败' });
            }
        });

        // 加入匹配队列
        socket.on('join-matchmaking', async () => {
            try {
                const pet = await getUserPet(socket.userId);
                if (!pet) {
                    socket.emit('error', { message: '您还没有宠物' });
                    return;
                }

                // 检查是否已在战斗中
                const existingBattle = battleService.getPlayerBattle(socket.userId);
                if (existingBattle) {
                    socket.emit('battle-found', existingBattle);
                    return;
                }

                socket.emit('matchmaking-started');
                
                const battle = battleService.addToMatchmaking(socket.userId, pet);
                if (battle) {
                    // 找到对手，通知双方
                    notifyBattleStart(battle);
                }
            } catch (error) {
                socket.emit('error', { message: '加入匹配失败' });
            }
        });

        // 离开匹配队列
        socket.on('leave-matchmaking', () => {
            battleService.removeFromMatchmaking(socket.userId);
            socket.emit('matchmaking-cancelled');
        });

        // 玩家准备
        socket.on('player-ready', (battleId) => {
            const battle = battleService.playerReady(battleId, socket.userId);
            if (battle) {
                // 通知双方准备状态
                Object.keys(battle.players).forEach(playerId => {
                    const playerSocket = userSockets.get(String(playerId));
                    if (playerSocket) {
                        playerSocket.emit('battle-update', battle);
                    }
                });
            }
        });

        // 执行攻击
        socket.on('attack', ({ battleId, action }) => {
            const result = battleService.executeAttack(battleId, socket.userId, action);
            if (result) {
                const { battle, actionRecord } = result;
                
                // 通知双方战斗更新
                Object.keys(battle.players).forEach(playerId => {
                    const playerSocket = userSockets.get(String(playerId));
                    if (playerSocket) {
                        playerSocket.emit('battle-action', {
                            battle,
                            action: actionRecord
                        });
                    }
                });

                // 如果战斗结束
                if (battle.status === 'finished') {
                    handleBattleEnd(battle);
                }
            } else {
                socket.emit('error', { message: '无法执行攻击' });
            }
        });

        // 投降
        socket.on('surrender', (battleId) => {
            const battle = battleService.surrender(battleId, socket.userId);
            if (battle) {
                handleBattleEnd(battle);
            }
        });

        // 断开连接
        socket.on('disconnect', () => {
            console.log(`User ${socket.userId} disconnected from battle system`);
            userSockets.delete(String(socket.userId));
            
            // 从匹配队列中移除
            battleService.removeFromMatchmaking(socket.userId);
            
            // 处理进行中的战斗
            const battle = battleService.getPlayerBattle(socket.userId);
            if (battle && battle.status === 'ongoing') {
                // 给对手一些时间等待重连，否则判定为投降
                setTimeout(() => {
                    const currentBattle = battleService.getBattle(battle.id);
                    if (currentBattle && currentBattle.status === 'ongoing') {
                        battleService.surrender(battle.id, socket.userId);
                        handleBattleEnd(currentBattle);
                    }
                }, 30000); // 30秒等待时间
            }
        });
    });

    // 辅助函数
    function getUserPet(userId) {
        return new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM pets WHERE user_id = ?',
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    function notifyBattleStart(battle) {
        Object.keys(battle.players).forEach(playerId => {
            const playerSocket = userSockets.get(String(playerId));
            if (playerSocket) {
                playerSocket.emit('battle-found', battle);
            }
        });
    }

    function handleBattleEnd(battle) {
        Object.keys(battle.players).forEach(playerId => {
            const playerSocket = userSockets.get(String(playerId));
            if (playerSocket) {
                playerSocket.emit('battle-ended', {
                    battle,
                    isWinner: battle.winner === playerId,
                    rewards: {
                        experience: battle.winner === playerId ? 50 : 20
                    }
                });
            }
        });
    }
}

module.exports = initializeBattleSocket;
