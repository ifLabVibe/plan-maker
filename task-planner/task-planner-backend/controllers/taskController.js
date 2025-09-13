const { DeepseekService } = require('../services/deepseekService');
const { Task } = require('../models/task');
const { v4: uuidv4 } = require('uuid');

// 创建新任务并触发AI拆解
exports.createTask = async (req, res, next) => {
  try {
    const { goal, startTime } = req.body;
    
    if (!goal) {
      return res.status(400).json({ message: '请输入任务目标' });
    }
    
    // 创建主任务
    const mainTaskId = uuidv4();
    const mainTask = new Task({
      id: mainTaskId,
      title: goal,
      description: '主任务目标',
      startTime: startTime || new Date().toISOString(),
      status: 'processing',
      isMainTask: true
    });
    
    await mainTask.save();
    
    // 启动AI任务拆解（异步处理，不阻塞响应）
    DeepseekService.breakdownTask(goal, mainTaskId)
      .then(async (subtasks) => {
        // 更新主任务状态
        mainTask.status = 'completed';
        mainTask.subtasks = subtasks.map(t => t.id);
        await mainTask.save();
      })
      .catch(async (error) => {
        console.error('任务拆解失败:', error);
        mainTask.status = 'failed';
        mainTask.error = error.message;
        await mainTask.save();
      });
    
    // 立即返回主任务ID，客户端可以轮询结果
    res.status(202).json({
      taskId: mainTaskId,
      status: 'processing',
      message: '任务正在拆解中，请稍后查询结果'
    });
  } catch (error) {
    next(error);
  }
};

// 获取任务详情
exports.getTaskById = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findOne({ id: taskId });
    
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    
    // 如果是主任务，获取所有子任务
    if (task.isMainTask && task.subtasks && task.subtasks.length > 0) {
      const subtasks = await Task.find({ id: { $in: task.subtasks } });
      return res.status(200).json({
        ...task.toObject(),
        subtasks
      });
    }
    
    res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

// 更新任务状态
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { status, notes } = req.body;
    
    if (!['completed', 'skipped', 'in_progress'].includes(status)) {
      return res.status(400).json({ message: '无效的状态值' });
    }
    
    const task = await Task.findOne({ id: taskId });
    
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    
    task.status = status;
    if (notes) task.notes = notes;
    task.updatedAt = new Date().toISOString();
    
    await task.save();
    
    res.status(200).json({
      message: '任务状态已更新',
      task
    });
  } catch (error) {
    next(error);
  }
};

// 生成提醒消息
exports.generateReminder = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { mode, type, progress } = req.body;
    
    if (!mode || !type) {
      return res.status(400).json({ message: '请提供模式和提醒类型' });
    }
    
    const task = await Task.findOne({ id: taskId });
    
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    
    // 生成提醒消息
    const reminder = await DeepseekService.generateReminder(
      task.title, 
      mode, 
      type, 
      progress,
      task.duration
    );
    
    res.status(200).json({
      reminder
    });
  } catch (error) {
    next(error);
  }
};
