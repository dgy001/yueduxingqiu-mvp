import { io } from 'socket.io-client';
import api from './api';

class BattleService {
    constructor() {
        this.socket = null;
        this.currentBattle = null;
        this.callbacks = new Map();
    }

    // 连接到战斗服务器
    connect(token) {
        if (this.socket && this.socket.connected) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            this.socket = io('http://127.0.0.1:3000/battle', {
                auth: {
                    token
                }
            });

            this.socket.on('connect', () => {
                console.log('Connected to battle server');
                this.setupEventListeners();
                resolve();
            });

            this.socket.on('connect_error', (error) => {
                console.error('Connection error:', error);
                reject(error);
            });
        });
    }

    // 设置事件监听器
    setupEventListeners() {
        // 宠物信息
        this.socket.on('pet-info', (data) => {
            this.emit('pet-info', data);
        });

        // 匹配开始
        this.socket.on('matchmaking-started', () => {
            this.emit('matchmaking-started');
        });

        // 匹配取消
        this.socket.on('matchmaking-cancelled', () => {
            this.emit('matchmaking-cancelled');
        });

        // 找到对战
        this.socket.on('battle-found', (battle) => {
            this.currentBattle = battle;
            this.emit('battle-found', battle);
        });

        // 战斗更新
        this.socket.on('battle-update', (battle) => {
            this.currentBattle = battle;
            this.emit('battle-update', battle);
        });

        // 战斗行动
        this.socket.on('battle-action', (data) => {
            this.currentBattle = data.battle;
            this.emit('battle-action', data);
        });

        // 战斗结束
        this.socket.on('battle-ended', (data) => {
            this.currentBattle = null;
            this.emit('battle-ended', data);
        });

        // 错误处理
        this.socket.on('error', (error) => {
            this.emit('error', error);
        });
    }

    // 事件订阅
    on(event, callback) {
        if (!this.callbacks.has(event)) {
            this.callbacks.set(event, []);
        }
        this.callbacks.get(event).push(callback);
    }

    // 取消订阅
    off(event, callback) {
        if (this.callbacks.has(event)) {
            const callbacks = this.callbacks.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    // 触发事件
    emit(event, data) {
        if (this.callbacks.has(event)) {
            this.callbacks.get(event).forEach(callback => {
                callback(data);
            });
        }
    }

    // 获取宠物信息
    getPetInfo() {
        this.socket.emit('get-pet-info');
    }

    // 加入匹配
    joinMatchmaking() {
        this.socket.emit('join-matchmaking');
    }

    // 离开匹配
    leaveMatchmaking() {
        this.socket.emit('leave-matchmaking');
    }

    // 玩家准备
    playerReady(battleId) {
        this.socket.emit('player-ready', battleId);
    }

    // 执行攻击
    attack(battleId, action) {
        this.socket.emit('attack', { battleId, action });
    }

    // 投降
    surrender(battleId) {
        this.socket.emit('surrender', battleId);
    }

    // 断开连接
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.currentBattle = null;
        }
    }

    // 获取匹配状态
    async getMatchmakingStatus() {
        try {
            const response = await api.get('/battles/matchmaking-status');
            return response.data;
        } catch (error) {
            console.error('Error getting matchmaking status:', error);
            throw error;
        }
    }

    // 获取战斗历史
    async getBattleHistory() {
        try {
            const response = await api.get('/battles/history');
            return response.data;
        } catch (error) {
            console.error('Error getting battle history:', error);
            throw error;
        }
    }
}

export default new BattleService();
