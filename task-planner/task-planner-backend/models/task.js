const mongoose = require('mongoose');

// 任务 schema
const taskSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  duration: {
    type: String, // 以小时为单位，如 "1.5小时"
    default: ''
  },
  startTime: {
    type: String, // ISO 时间字符串
    default: () => new Date().toISOString()
  },
  endTime: {
    type: String, // ISO 时间字符串
    default: ''
  },
  parentId: {
    type: String,
    default: null
  },
  subtasks: {
    type: [String], // 子任务ID数组
    default: []
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'in_progress', 'completed', 'skipped', 'failed'],
    default: 'pending'
  },
  isMainTask: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    default: ''
  },
  error: {
    type: String,
    default: ''
  },
  createdAt: {
    type: String,
    default: () => new Date().toISOString()
  },
  updatedAt: {
    type: String,
    default: () => new Date().toISOString()
  }
});

// 创建模型
const Task = mongoose.model('Task', taskSchema);

module.exports = { Task };
