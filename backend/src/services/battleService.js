const db = require('../utils/db');

class BattleService {
    constructor() {
        this.battles = new Map(); // 存储进行中的战斗
        this.waitingPlayers = []; // 等待匹配的玩家
    }

    // 添加玩家到等待队列
    addToMatchmaking(playerId, petData) {
        // 检查是否已在队列中
        const existingIndex = this.waitingPlayers.findIndex(p => p.playerId === playerId);
        if (existingIndex !== -1) {
            return null;
        }

        const player = {
            playerId,
            petData,
            joinedAt: new Date()
        };

        this.waitingPlayers.push(player);

        // 尝试匹配
        if (this.waitingPlayers.length >= 2) {
            const player1 = this.waitingPlayers.shift();
            const player2 = this.waitingPlayers.shift();
            return this.createBattle(player1, player2);
        }

        return null;
    }

    // 从匹配队列中移除玩家
    removeFromMatchmaking(playerId) {
        this.waitingPlayers = this.waitingPlayers.filter(p => p.playerId !== playerId);
    }

    // 创建战斗
    createBattle(player1, player2) {
        const battleId = `battle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const battle = {
            id: battleId,
            players: {
                [String(player1.playerId)]: {
                    ...player1,
                    hp: this.calculateHP(player1.petData),
                    maxHp: this.calculateHP(player1.petData),
                    attack: this.calculateAttack(player1.petData),
                    defense: this.calculateDefense(player1.petData),
                    isReady: false
                },
                [String(player2.playerId)]: {
                    ...player2,
                    hp: this.calculateHP(player2.petData),
                    maxHp: this.calculateHP(player2.petData),
                    attack: this.calculateAttack(player2.petData),
                    defense: this.calculateDefense(player2.petData),
                    isReady: false
                }
            },
            currentTurn: String(player1.playerId),
            turnCount: 0,
            status: 'preparing', // preparing, ongoing, finished
            winner: null,
            createdAt: new Date()
        };

        this.battles.set(battleId, battle);
        return battle;
    }

    // 计算宠物属性
    calculateHP(petData) {
        return 100 + (petData.level * 20) + Math.floor(petData.experience_points / 50);
    }

    calculateAttack(petData) {
        return 20 + (petData.level * 5) + Math.floor(petData.experience_points / 100);
    }

    calculateDefense(petData) {
        return 10 + (petData.level * 3) + Math.floor(petData.experience_points / 150);
    }

    // 玩家准备
    playerReady(battleId, playerId) {
        const battle = this.battles.get(battleId);
        if (!battle || battle.status !== 'preparing') return null;

        if (battle.players[String(playerId)]) {
            battle.players[String(playerId)].isReady = true;

            // 检查是否所有玩家都准备好了
            const allReady = Object.values(battle.players).every(p => p.isReady);
            if (allReady) {
                battle.status = 'ongoing';
            }
        }

        return battle;
    }

    // 执行攻击
    executeAttack(battleId, attackerId, action) {
        const battle = this.battles.get(battleId);
        if (!battle || battle.status !== 'ongoing') return null;
        if (battle.currentTurn !== String(attackerId)) return null;

        const attacker = battle.players[String(attackerId)];
        const defenderId = Object.keys(battle.players).find(id => id !== String(attackerId));
        const defender = battle.players[defenderId];

        // 简单的伤害计算
        let damage = attacker.attack - defender.defense;
        damage = Math.max(damage, 5); // 最小伤害为5

        // 技能效果（如果使用技能）
        if (action.type === 'skill') {
            damage = Math.floor(damage * 1.5);
        }

        // 随机因素
        damage = Math.floor(damage * (0.9 + Math.random() * 0.2));

        // 应用伤害
        defender.hp = Math.max(0, defender.hp - damage);

        // 记录行动
        const actionRecord = {
            turn: battle.turnCount,
            attacker: attackerId,
            defender: defenderId,
            action: action.type,
            damage,
            timestamp: new Date()
        };

        // 检查战斗是否结束
        if (defender.hp <= 0) {
            battle.status = 'finished';
            battle.winner = String(attackerId);
            this.handleBattleEnd(battle);
        } else {
            // 切换回合
            battle.currentTurn = defenderId;
            battle.turnCount++;
        }

        return {
            battle,
            actionRecord
        };
    }

    // 处理战斗结束
    async handleBattleEnd(battle) {
        const winnerId = String(battle.winner);
        const loserId = Object.keys(battle.players).find(id => id !== winnerId);

        // 计算经验奖励
        const winnerExp = 50 + (battle.turnCount * 5);
        const loserExp = 20 + (battle.turnCount * 2);

        // 更新数据库中的宠物经验
        try {
            await this.updatePetExperience(winnerId, winnerExp);
            await this.updatePetExperience(loserId, loserExp);
        } catch (error) {
            console.error('Error updating pet experience:', error);
        }

        // 5分钟后清理战斗数据
        setTimeout(() => {
            this.battles.delete(battle.id);
        }, 5 * 60 * 1000);
    }

    // 更新宠物经验
    updatePetExperience(userId, expGain) {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE pets SET 
                    experience_points = experience_points + ?,
                    level = CASE 
                        WHEN experience_points + ? >= level * 100 
                        THEN level + 1 
                        ELSE level 
                    END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?`,
                [expGain, expGain, userId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });
    }

    // 获取战斗信息
    getBattle(battleId) {
        return this.battles.get(battleId);
    }

    // 获取玩家当前的战斗
    getPlayerBattle(playerId) {
        for (const [battleId, battle] of this.battles) {
            if (battle.players[String(playerId)]) {
                return battle;
            }
        }
        return null;
    }

    // 玩家投降
    surrender(battleId, playerId) {
        const battle = this.battles.get(battleId);
        if (!battle || battle.status === 'finished') return null;

        const opponentId = Object.keys(battle.players).find(id => id !== String(playerId));
        battle.status = 'finished';
        battle.winner = String(opponentId);
        this.handleBattleEnd(battle);

        return battle;
    }
}

module.exports = new BattleService();
