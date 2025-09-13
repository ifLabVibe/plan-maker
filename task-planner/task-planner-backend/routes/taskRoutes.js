const express = require('express');
const router = express.Router();
const { 
  createTask, 
  getTaskById, 
  updateTaskStatus,
  generateReminder 
} = require('../controllers/taskController');

// 创建新任务（触发AI拆解）
router.post('/', createTask);

// 获取任务详情
router.get('/:taskId', getTaskById);

// 更新任务状态（完成/跳过）
router.patch('/:taskId/status', updateTaskStatus);

// 生成提醒消息
router.post('/:taskId/reminder', generateReminder);

module.exports = { taskRouter: router };
