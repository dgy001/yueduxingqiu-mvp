# 通用API接口开发指南 - 悦读星球项目 (AI专用)

## 概述
本指南基于悦读星球项目的实际开发经验，总结了一套标准的API接口开发流程、代码模板和最佳实践。适用于Node.js + Express.js + SQLite + Vue.js技术栈。

**技术栈**:
- 后端: Node.js + Express.js + SQLite
- 前端: Vue.js 3 + Element Plus + Pinia
- 认证: JWT Token
- 权限: RBAC模型

---

## 1. API开发标准流程

### 1.1 开发前检查清单

**接口设计阶段**:
- [ ] 确定API的业务需求和功能范围
- [ ] 设计RESTful URL结构
- [ ] 定义请求/响应数据格式
- [ ] 确定权限要求和安全级别
- [ ] 设计数据库表结构（如需要）

**开发准备**:
- [ ] 检查相关依赖是否已安装
- [ ] 确认数据库连接正常
- [ ] 准备测试数据和测试用例
- [ ] 确定错误处理策略

### 1.2 开发步骤

```mermaid
graph TD
    A[1. 数据库设计] --> B[2. 后端路由定义]
    B --> C[3. 控制器实现]
    C --> D[4. 权限中间件配置]
    D --> E[5. 前端API服务]
    E --> F[6. 前端组件集成]
    F --> G[7. 测试验证]
    G --> H[8. 文档更新]
```

### 1.3 需要修改的文件结构

**后端文件**:
```
backend/
├── src/
│   ├── controllers/
│   │   └── [feature]Controller.js     # 业务逻辑控制器
│   ├── routes/
│   │   └── [feature]Routes.js         # 路由定义
│   ├── middleware/
│   │   ├── authMiddleware.js           # 认证中间件
│   │   └── permissionMiddleware.js     # 权限中间件
│   ├── services/
│   │   └── [feature]Service.js        # 业务服务层 (可选)
│   ├── utils/
│   │   ├── db.js                       # 数据库连接
│   │   └── validation.js               # 数据验证
│   └── app.js                          # 主应用文件
```

**前端文件**:
```
frontend/
├── src/
│   ├── services/
│   │   └── [feature]Api.js             # API调用服务
│   ├── store/
│   │   └── [feature].js                # 状态管理
│   ├── views/
│   │   └── [Feature]View.vue           # 页面组件
│   ├── components/
│   │   └── [Feature]/                  # 功能组件
│   └── router/
│       └── index.js                    # 路由配置
```

---

## 2. 代码模板和最佳实践

### 2.1 数据库层模板

**文件**: `backend/src/utils/db.js`

```javascript
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 数据库连接
const dbPath = path.join(__dirname, '../../data/database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('数据库连接失败:', err.message);
    } else {
        console.log('数据库连接成功');
    }
});

// 数据库操作封装
const dbUtils = {
    // 查询单条记录
    get: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) {
                    console.error('[DB ERROR]', sql, params, err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    },

    // 查询多条记录
    all: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error('[DB ERROR]', sql, params, err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    },

    // 执行插入/更新/删除
    run: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) {
                    console.error('[DB ERROR]', sql, params, err);
                    reject(err);
                } else {
                    resolve({
                        id: this.lastID,
                        changes: this.changes
                    });
                }
            });
        });
    },

    // 事务处理
    transaction: async (operations) => {
        return new Promise((resolve, reject) => {
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");
                
                Promise.all(operations)
                    .then(results => {
                        db.run("COMMIT", (err) => {
                            if (err) {
                                reject(err);
                            } else {
                                resolve(results);
                            }
                        });
                    })
                    .catch(error => {
                        db.run("ROLLBACK");
                        reject(error);
                    });
            });
        });
    }
};

module.exports = { db, dbUtils };
```

### 2.2 控制器模板

**文件**: `backend/src/controllers/[feature]Controller.js`

```javascript
const { dbUtils } = require('../utils/db');
const { validateInput } = require('../utils/validation');

class FeatureController {
    // 获取列表 (支持分页和筛选)
    async getList(req, res) {
        try {
            const { page = 1, limit = 10, search = '', sortBy = 'created_at', sortOrder = 'DESC' } = req.query;
            const offset = (page - 1) * limit;
            
            // 构建查询条件
            let whereClause = '1=1';
            let params = [];
            
            if (search) {
                whereClause += ' AND (name LIKE ? OR description LIKE ?)';
                params.push(`%${search}%`, `%${search}%`);
            }
            
            // 获取总数
            const countSql = `SELECT COUNT(*) as total FROM features WHERE ${whereClause}`;
            const countResult = await dbUtils.get(countSql, params);
            
            // 获取数据
            const dataSql = `
                SELECT * FROM features 
                WHERE ${whereClause}
                ORDER BY ${sortBy} ${sortOrder}
                LIMIT ? OFFSET ?
            `;
            const dataParams = [...params, parseInt(limit), parseInt(offset)];
            const rows = await dbUtils.all(dataSql, dataParams);
            
            res.json({
                success: true,
                data: rows,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: countResult.total,
                    totalPages: Math.ceil(countResult.total / limit)
                }
            });
            
        } catch (error) {
            console.error('[CONTROLLER] getList error:', error);
            res.status(500).json({
                success: false,
                message: '获取列表失败',
                error: error.message
            });
        }
    }

    // 获取单个记录
    async getById(req, res) {
        try {
            const { id } = req.params;
            
            // 验证ID
            if (!id || isNaN(id)) {
                return res.status(400).json({
                    success: false,
                    message: '无效的ID参数'
                });
            }
            
            const sql = 'SELECT * FROM features WHERE id = ?';
            const row = await dbUtils.get(sql, [id]);
            
            if (!row) {
                return res.status(404).json({
                    success: false,
                    message: '记录不存在'
                });
            }
            
            res.json({
                success: true,
                data: row
            });
            
        } catch (error) {
            console.error('[CONTROLLER] getById error:', error);
            res.status(500).json({
                success: false,
                message: '获取记录失败',
                error: error.message
            });
        }
    }

    // 创建记录
    async create(req, res) {
        try {
            const { name, description, status = 'active' } = req.body;
            const userId = req.user.userId;
            
            // 数据验证
            const validation = validateInput({
                name: { value: name, required: true, minLength: 2, maxLength: 100 },
                description: { value: description, required: false, maxLength: 500 }
            });
            
            if (!validation.isValid) {
                return res.status(400).json({
                    success: false,
                    message: '数据验证失败',
                    errors: validation.errors
                });
            }
            
            // 检查重复
            const existingSql = 'SELECT id FROM features WHERE name = ?';
            const existing = await dbUtils.get(existingSql, [name]);
            
            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: '名称已存在'
                });
            }
            
            // 插入数据
            const insertSql = `
                INSERT INTO features (name, description, status, created_by, created_at)
                VALUES (?, ?, ?, ?, datetime('now'))
            `;
            const result = await dbUtils.run(insertSql, [name, description, status, userId]);
            
            // 返回创建的记录
            const newRecord = await dbUtils.get('SELECT * FROM features WHERE id = ?', [result.id]);
            
            res.status(201).json({
                success: true,
                message: '创建成功',
                data: newRecord
            });
            
        } catch (error) {
            console.error('[CONTROLLER] create error:', error);
            res.status(500).json({
                success: false,
                message: '创建失败',
                error: error.message
            });
        }
    }

    // 更新记录
    async update(req, res) {
        try {
            const { id } = req.params;
            const { name, description, status } = req.body;
            const userId = req.user.userId;
            
            // 验证ID
            if (!id || isNaN(id)) {
                return res.status(400).json({
                    success: false,
                    message: '无效的ID参数'
                });
            }
            
            // 检查记录是否存在
            const existing = await dbUtils.get('SELECT * FROM features WHERE id = ?', [id]);
            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: '记录不存在'
                });
            }
            
            // 数据验证
            const validation = validateInput({
                name: { value: name, required: true, minLength: 2, maxLength: 100 },
                description: { value: description, required: false, maxLength: 500 }
            });
            
            if (!validation.isValid) {
                return res.status(400).json({
                    success: false,
                    message: '数据验证失败',
                    errors: validation.errors
                });
            }
            
            // 检查名称重复（排除当前记录）
            const duplicateSql = 'SELECT id FROM features WHERE name = ? AND id != ?';
            const duplicate = await dbUtils.get(duplicateSql, [name, id]);
            
            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: '名称已存在'
                });
            }
            
            // 更新数据
            const updateSql = `
                UPDATE features 
                SET name = ?, description = ?, status = ?, updated_by = ?, updated_at = datetime('now')
                WHERE id = ?
            `;
            await dbUtils.run(updateSql, [name, description, status, userId, id]);
            
            // 返回更新后的记录
            const updatedRecord = await dbUtils.get('SELECT * FROM features WHERE id = ?', [id]);
            
            res.json({
                success: true,
                message: '更新成功',
                data: updatedRecord
            });
            
        } catch (error) {
            console.error('[CONTROLLER] update error:', error);
            res.status(500).json({
                success: false,
                message: '更新失败',
                error: error.message
            });
        }
    }

    // 删除记录
    async delete(req, res) {
        try {
            const { id } = req.params;
            const userId = req.user.userId;
            
            // 验证ID
            if (!id || isNaN(id)) {
                return res.status(400).json({
                    success: false,
                    message: '无效的ID参数'
                });
            }
            
            // 检查记录是否存在
            const existing = await dbUtils.get('SELECT * FROM features WHERE id = ?', [id]);
            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: '记录不存在'
                });
            }
            
            // 软删除（推荐）或硬删除
            const deleteSql = `
                UPDATE features 
                SET status = 'deleted', deleted_by = ?, deleted_at = datetime('now')
                WHERE id = ?
            `;
            // 硬删除: const deleteSql = 'DELETE FROM features WHERE id = ?';
            
            await dbUtils.run(deleteSql, [userId, id]);
            
            res.json({
                success: true,
                message: '删除成功'
            });
            
        } catch (error) {
            console.error('[CONTROLLER] delete error:', error);
            res.status(500).json({
                success: false,
                message: '删除失败',
                error: error.message
            });
        }
    }
}

module.exports = new FeatureController();
```

### 2.3 路由模板

**文件**: `backend/src/routes/[feature]Routes.js`

```javascript
const express = require('express');
const router = express.Router();
const featureController = require('../controllers/featureController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkPermission } = require('../middleware/permissionMiddleware');

// 应用认证中间件到所有路由
router.use(authMiddleware);

// 获取列表 - 需要读取权限
router.get('/', 
    checkPermission('read', 'features'), 
    featureController.getList
);

// 获取单个记录 - 需要读取权限
router.get('/:id', 
    checkPermission('read', 'features'), 
    featureController.getById
);

// 创建记录 - 需要创建权限
router.post('/', 
    checkPermission('create', 'features'), 
    featureController.create
);

// 更新记录 - 需要更新权限
router.put('/:id', 
    checkPermission('update', 'features'), 
    featureController.update
);

// 删除记录 - 需要删除权限
router.delete('/:id', 
    checkPermission('delete', 'features'), 
    featureController.delete
);

module.exports = router;
```

### 2.4 数据验证工具

**文件**: `backend/src/utils/validation.js`

```javascript
// 数据验证工具
const validateInput = (fields) => {
    const errors = [];
    let isValid = true;

    for (const [fieldName, rules] of Object.entries(fields)) {
        const { value, required, minLength, maxLength, pattern, type } = rules;

        // 必填验证
        if (required && (value === undefined || value === null || value === '')) {
            errors.push(`${fieldName} 是必填字段`);
            isValid = false;
            continue;
        }

        // 如果字段为空且非必填，跳过其他验证
        if (!required && (value === undefined || value === null || value === '')) {
            continue;
        }

        // 类型验证
        if (type) {
            switch (type) {
                case 'email':
                    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailPattern.test(value)) {
                        errors.push(`${fieldName} 必须是有效的邮箱地址`);
                        isValid = false;
                    }
                    break;
                case 'number':
                    if (isNaN(value)) {
                        errors.push(`${fieldName} 必须是数字`);
                        isValid = false;
                    }
                    break;
                case 'integer':
                    if (!Number.isInteger(Number(value))) {
                        errors.push(`${fieldName} 必须是整数`);
                        isValid = false;
                    }
                    break;
            }
        }

        // 长度验证
        if (typeof value === 'string') {
            if (minLength && value.length < minLength) {
                errors.push(`${fieldName} 长度不能少于 ${minLength} 个字符`);
                isValid = false;
            }
            if (maxLength && value.length > maxLength) {
                errors.push(`${fieldName} 长度不能超过 ${maxLength} 个字符`);
                isValid = false;
            }
        }

        // 正则验证
        if (pattern && !pattern.test(value)) {
            errors.push(`${fieldName} 格式不正确`);
            isValid = false;
        }
    }

    return { isValid, errors };
};

// 常用验证规则
const validationRules = {
    username: {
        required: true,
        minLength: 3,
        maxLength: 20,
        pattern: /^[a-zA-Z0-9_]+$/
    },
    password: {
        required: true,
        minLength: 6,
        maxLength: 50
    },
    email: {
        required: true,
        type: 'email',
        maxLength: 100
    },
    phone: {
        required: false,
        pattern: /^1[3-9]\d{9}$/
    }
};

module.exports = {
    validateInput,
    validationRules
};
```

### 2.5 前端API服务模板

**文件**: `frontend/src/services/[feature]Api.js`

```javascript
import api from './api';

class FeatureApi {
    // 获取列表
    async getList(params = {}) {
        try {
            const response = await api.get('/features', { params });
            return response.data;
        } catch (error) {
            console.error('[API] getList error:', error);
            throw this.handleError(error);
        }
    }

    // 获取单个记录
    async getById(id) {
        try {
            const response = await api.get(`/features/${id}`);
            return response.data;
        } catch (error) {
            console.error('[API] getById error:', error);
            throw this.handleError(error);
        }
    }

    // 创建记录
    async create(data) {
        try {
            const response = await api.post('/features', data);
            return response.data;
        } catch (error) {
            console.error('[API] create error:', error);
            throw this.handleError(error);
        }
    }

    // 更新记录
    async update(id, data) {
        try {
            const response = await api.put(`/features/${id}`, data);
            return response.data;
        } catch (error) {
            console.error('[API] update error:', error);
            throw this.handleError(error);
        }
    }

    // 删除记录
    async delete(id) {
        try {
            const response = await api.delete(`/features/${id}`);
            return response.data;
        } catch (error) {
            console.error('[API] delete error:', error);
            throw this.handleError(error);
        }
    }

    // 批量操作
    async batchDelete(ids) {
        try {
            const response = await api.post('/features/batch-delete', { ids });
            return response.data;
        } catch (error) {
            console.error('[API] batchDelete error:', error);
            throw this.handleError(error);
        }
    }

    // 错误处理
    handleError(error) {
        if (error.response) {
            // 服务器响应错误
            const { status, data } = error.response;
            return {
                status,
                message: data.message || '操作失败',
                errors: data.errors || []
            };
        } else if (error.request) {
            // 网络错误
            return {
                status: 0,
                message: '网络连接失败，请检查网络设置',
                errors: []
            };
        } else {
            // 其他错误
            return {
                status: -1,
                message: error.message || '未知错误',
                errors: []
            };
        }
    }
}

export default new FeatureApi();
```

### 2.6 前端状态管理模板

**文件**: `frontend/src/store/[feature].js`

```javascript
import { defineStore } from 'pinia';
import featureApi from '../services/featureApi';
import { ElMessage } from 'element-plus';

export const useFeatureStore = defineStore('feature', {
    state: () => ({
        // 数据状态
        list: [],
        currentItem: null,
        
        // 分页状态
        pagination: {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0
        },
        
        // 查询状态
        searchParams: {
            search: '',
            sortBy: 'created_at',
            sortOrder: 'DESC'
        },
        
        // 加载状态
        loading: {
            list: false,
            detail: false,
            create: false,
            update: false,
            delete: false
        },
        
        // 错误状态
        error: null
    }),

    getters: {
        // 是否有数据
        hasData: (state) => state.list.length > 0,
        
        // 是否正在加载
        isLoading: (state) => Object.values(state.loading).some(loading => loading),
        
        // 获取指定ID的项目
        getItemById: (state) => (id) => {
            return state.list.find(item => item.id === id);
        }
    },

    actions: {
        // 获取列表
        async fetchList(params = {}) {
            this.loading.list = true;
            this.error = null;
            
            try {
                const mergedParams = {
                    ...this.searchParams,
                    page: this.pagination.page,
                    limit: this.pagination.limit,
                    ...params
                };
                
                const response = await featureApi.getList(mergedParams);
                
                if (response.success) {
                    this.list = response.data;
                    this.pagination = response.pagination;
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                this.error = error.message;
                ElMessage.error(error.message || '获取列表失败');
                console.error('[STORE] fetchList error:', error);
            } finally {
                this.loading.list = false;
            }
        },

        // 获取详情
        async fetchDetail(id) {
            this.loading.detail = true;
            this.error = null;
            
            try {
                const response = await featureApi.getById(id);
                
                if (response.success) {
                    this.currentItem = response.data;
                    return response.data;
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                this.error = error.message;
                ElMessage.error(error.message || '获取详情失败');
                console.error('[STORE] fetchDetail error:', error);
                return null;
            } finally {
                this.loading.detail = false;
            }
        },

        // 创建记录
        async createItem(data) {
            this.loading.create = true;
            this.error = null;
            
            try {
                const response = await featureApi.create(data);
                
                if (response.success) {
                    // 添加到列表开头
                    this.list.unshift(response.data);
                    this.pagination.total++;
                    
                    ElMessage.success(response.message || '创建成功');
                    return response.data;
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                this.error = error.message;
                ElMessage.error(error.message || '创建失败');
                console.error('[STORE] createItem error:', error);
                throw error;
            } finally {
                this.loading.create = false;
            }
        },

        // 更新记录
        async updateItem(id, data) {
            this.loading.update = true;
            this.error = null;
            
            try {
                const response = await featureApi.update(id, data);
                
                if (response.success) {
                    // 更新列表中的项目
                    const index = this.list.findIndex(item => item.id === id);
                    if (index !== -1) {
                        this.list[index] = response.data;
                    }
                    
                    // 更新当前项目
                    if (this.currentItem && this.currentItem.id === id) {
                        this.currentItem = response.data;
                    }
                    
                    ElMessage.success(response.message || '更新成功');
                    return response.data;
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                this.error = error.message;
                ElMessage.error(error.message || '更新失败');
                console.error('[STORE] updateItem error:', error);
                throw error;
            } finally {
                this.loading.update = false;
            }
        },

        // 删除记录
        async deleteItem(id) {
            this.loading.delete = true;
            this.error = null;
            
            try {
                const response = await featureApi.delete(id);
                
                if (response.success) {
                    // 从列表中移除
                    this.list = this.list.filter(item => item.id !== id);
                    this.pagination.total--;
                    
                    // 清除当前项目
                    if (this.currentItem && this.currentItem.id === id) {
                        this.currentItem = null;
                    }
                    
                    ElMessage.success(response.message || '删除成功');
                    return true;
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                this.error = error.message;
                ElMessage.error(error.message || '删除失败');
                console.error('[STORE] deleteItem error:', error);
                return false;
            } finally {
                this.loading.delete = false;
            }
        },

        // 设置搜索参数
        setSearchParams(params) {
            this.searchParams = { ...this.searchParams, ...params };
            this.pagination.page = 1; // 重置到第一页
        },

        // 设置分页
        setPagination(pagination) {
            this.pagination = { ...this.pagination, ...pagination };
        },

        // 重置状态
        resetState() {
            this.list = [];
            this.currentItem = null;
            this.pagination = {
                page: 1,
                limit: 10,
                total: 0,
                totalPages: 0
            };
            this.searchParams = {
                search: '',
                sortBy: 'created_at',
                sortOrder: 'DESC'
            };
            this.error = null;
        }
    }
});
```

---

## 3. 测试和验证

### 3.1 后端API测试脚本

**文件**: `test_api.sh`

```bash
#!/bin/bash

# API测试脚本
API_BASE="http://localhost:3000/api"
FEATURE_ENDPOINT="$API_BASE/features"

# 获取测试用的Token
echo "=== 获取认证Token ==="
TOKEN=$(curl -s -X POST "$API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}' | jq -r '.token')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
    echo "❌ 获取Token失败"
    exit 1
fi

echo "✅ Token获取成功: ${TOKEN:0:20}..."

# 测试创建
echo -e "\n=== 测试创建记录 ==="
CREATE_RESULT=$(curl -s -X POST "$FEATURE_ENDPOINT" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "测试功能",
    "description": "这是一个测试功能",
    "status": "active"
  }')

echo "$CREATE_RESULT" | jq '.'
CREATED_ID=$(echo "$CREATE_RESULT" | jq -r '.data.id')

if [ "$CREATED_ID" = "null" ]; then
    echo "❌ 创建记录失败"
    exit 1
fi

echo "✅ 创建成功，ID: $CREATED_ID"

# 测试获取列表
echo -e "\n=== 测试获取列表 ==="
curl -s -X GET "$FEATURE_ENDPOINT?page=1&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq '.data | length'

# 测试获取详情
echo -e "\n=== 测试获取详情 ==="
curl -s -X GET "$FEATURE_ENDPOINT/$CREATED_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.name'

# 测试更新
echo -e "\n=== 测试更新记录 ==="
UPDATE_RESULT=$(curl -s -X PUT "$FEATURE_ENDPOINT/$CREATED_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "更新后的功能",
    "description": "这是更新后的描述",
    "status": "active"
  }')

echo "$UPDATE_RESULT" | jq '.message'

# 测试删除
echo -e "\n=== 测试删除记录 ==="
DELETE_RESULT=$(curl -s -X DELETE "$FEATURE_ENDPOINT/$CREATED_ID" \
  -H "Authorization: Bearer $TOKEN")

echo "$DELETE_RESULT" | jq '.message'

echo -e "\n✅ API测试完成"
```

### 3.2 前端组件测试

**文件**: `frontend/src/views/FeatureTestView.vue`

```vue
<template>
  <div class="feature-test">
    <h2>功能测试页面</h2>
    
    <!-- 操作按钮 -->
    <div class="actions">
      <el-button @click="testFetchList" :loading="store.loading.list">
        测试获取列表
      </el-button>
      <el-button @click="testCreate" :loading="store.loading.create">
        测试创建
      </el-button>
      <el-button @click="testUpdate" :loading="store.loading.update">
        测试更新
      </el-button>
      <el-button @click="testDelete" :loading="store.loading.delete">
        测试删除
      </el-button>
    </div>
    
    <!-- 状态显示 -->
    <div class="status">
      <el-alert v-if="store.error" :title="store.error" type="error" />
      <div v-if="store.isLoading">加载中...</div>
    </div>
    
    <!-- 数据显示 -->
    <div class="data-display">
      <h3>列表数据 ({{ store.list.length }} 条)</h3>
      <el-table :data="store.list" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="description" label="描述" />
        <el-table-column prop="status" label="状态" />
        <el-table-column prop="created_at" label="创建时间" />
      </el-table>
      
      <!-- 分页 -->
      <el-pagination
        v-if="store.pagination.total > 0"
        :current-page="store.pagination.page"
        :page-size="store.pagination.limit"
        :total="store.pagination.total"
        @current-change="handlePageChange"
        layout="prev, pager, next, total"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useFeatureStore } from '../store/feature';
import { ElMessage } from 'element-plus';

const store = useFeatureStore();

// 测试获取列表
const testFetchList = async () => {
  await store.fetchList();
  ElMessage.success('列表获取测试完成');
};

// 测试创建
const testCreate = async () => {
  try {
    await store.createItem({
      name: `测试功能_${Date.now()}`,
      description: '这是一个测试创建的功能',
      status: 'active'
    });
  } catch (error) {
    // 错误已在store中处理
  }
};

// 测试更新
const testUpdate = async () => {
  if (store.list.length === 0) {
    ElMessage.warning('请先创建一些数据');
    return;
  }
  
  const firstItem = store.list[0];
  try {
    await store.updateItem(firstItem.id, {
      ...firstItem,
      name: `${firstItem.name}_updated`,
      description: '这是更新后的描述'
    });
  } catch (error) {
    // 错误已在store中处理
  }
};

// 测试删除
const testDelete = async () => {
  if (store.list.length === 0) {
    ElMessage.warning('请先创建一些数据');
    return;
  }
  
  const lastItem = store.list[store.list.length - 1];
  await store.deleteItem(lastItem.id);
};

// 分页处理
const handlePageChange = (page) => {
  store.setPagination({ page });
  store.fetchList();
};

// 初始化
onMounted(() => {
  store.fetchList();
});
</script>

<style scoped>
.feature-test {
  padding: 20px;
}

.actions {
  margin-bottom: 20px;
}

.actions .el-button {
  margin-right: 10px;
}

.status {
  margin-bottom: 20px;
}

.data-display {
  margin-top: 20px;
}
</style>
```

---

## 4. 常见问题和解决方案

### 4.1 数据库相关问题

**问题**: SQLite GROUP BY 严格模式错误
```sql
-- ❌ 错误写法
SELECT user_id, username, COUNT(*) 
FROM reading_records r 
JOIN users u ON r.user_id = u.id 
GROUP BY user_id;

-- ✅ 正确写法
SELECT r.user_id, u.username, COUNT(*) 
FROM reading_records r 
JOIN users u ON r.user_id = u.id 
GROUP BY r.user_id, u.username;
```

**问题**: 数据库连接池管理
```javascript
// ✅ 推荐的连接管理
const dbPool = {
    connections: new Map(),
    maxConnections: 10,
    
    getConnection() {
        // 连接池逻辑
    },
    
    releaseConnection(conn) {
        // 释放连接
    }
};
```

### 4.2 权限相关问题

**问题**: 权限检查顺序错误
```javascript
// ❌ 错误顺序
if (req.user.role !== 'admin') {
    return res.status(403).json({ message: '权限不足' });
}
// 业务逻辑...

// ✅ 正确顺序
// 1. 认证检查
if (!req.user) {
    return res.status(401).json({ message: '未登录' });
}

// 2. 权限检查
if (!hasPermission(req.user, 'read', 'features')) {
    return res.status(403).json({ message: '权限不足' });
}

// 3. 业务逻辑
```

### 4.3 前端状态管理问题

**问题**: 状态更新不及时
```javascript
// ❌ 直接修改状态
state.list.push(newItem);

// ✅ 使用响应式更新
state.list = [...state.list, newItem];
```

**问题**: 内存泄漏
```javascript
// ✅ 组件卸载时清理
onUnmounted(() => {
    store.resetState();
});
```

---

## 5. 性能优化建议

### 5.1 数据库优化

```sql
-- 添加索引
CREATE INDEX idx_features_name ON features(name);
CREATE INDEX idx_features_status ON features(status);
CREATE INDEX idx_features_created_at ON features(created_at);

-- 复合索引
CREATE INDEX idx_features_status_created ON features(status, created_at);
```

### 5.2 API响应优化

```javascript
// 分页查询优化
const getListOptimized = async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    
    // 限制最大页面大小
    const maxLimit = 100;
    const actualLimit = Math.min(parseInt(limit), maxLimit);
    
    // 使用子查询优化大数据量分页
    const sql = `
        SELECT * FROM features 
        WHERE id IN (
            SELECT id FROM features 
            ORDER BY created_at DESC 
            LIMIT ? OFFSET ?
        )
        ORDER BY created_at DESC
    `;
    
    // 执行查询...
};
```

### 5.3 前端性能优化

```javascript
// 防抖搜索
import { debounce } from 'lodash-es';

const debouncedSearch = debounce(async (searchTerm) => {
    await store.fetchList({ search: searchTerm });
}, 300);

// 虚拟滚动（大数据量）
import { ElVirtualList } from 'element-plus';
```

---

## 6. 部署和监控

### 6.1 环境配置

```javascript
// config/environment.js
const config = {
    development: {
        port: 3000,
        database: './data/dev.sqlite',
        jwtSecret: 'dev-secret',
        logLevel: 'debug'
    },
    production: {
        port: process.env.PORT || 3000,
        database: process.env.DB_PATH || './data/prod.sqlite',
        jwtSecret: process.env.JWT_SECRET,
        logLevel: 'error'
    }
};

module.exports = config[process.env.NODE_ENV || 'development'];
```

### 6.2 日志记录

```javascript
// utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' })
    ]
});

if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: winston.format.simple()
    }));
}

module.exports = logger;
```

---

## 7. 快速开发检查清单

### 7.1 开发前准备
- [ ] 确认需求和API设计
- [ ] 检查数据库表结构
- [ ] 准备测试数据
- [ ] 确认权限要求

### 7.2 后端开发
- [ ] 创建控制器文件
- [ ] 实现CRUD操作
- [ ] 添加数据验证
- [ ] 配置路由和权限
- [ ] 编写单元测试

### 7.3 前端开发
- [ ] 创建API服务
- [ ] 实现状态管理
- [ ] 开发页面组件
- [ ] 添加错误处理
- [ ] 测试用户交互

### 7.4 测试验证
- [ ] API功能测试
- [ ] 权限验证测试
- [ ] 前端交互测试
- [ ] 性能测试
- [ ] 错误处理测试

### 7.5 部署上线
- [ ] 环境配置检查
- [ ] 数据库迁移
- [ ] 日志配置
- [ ] 监控设置
- [ ] 备份策略

---

*指南版本: 1.0*  
*创建日期: 2024-05-23*  
*基于项目: 悦读星球 MVP实际开发经验*  
*适用技术栈: Node.js + Express.js + SQLite + Vue.js 3* 