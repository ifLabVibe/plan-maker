const axios = require('axios');
const { Task } = require('../models/task');
const { v4: uuidv4 } = require('uuid');

class DeepseekService {
  // 基础URL和配置
  static baseUrl = 'https://api.deepseek.com/v1';
  
  // 获取API配置
  static getApiConfig() {
    return {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
      }
    };
  }
  
  // 递归拆解任务
  static async breakdownTask(goal, parentTaskId, depth = 0, maxDepth = 3) {
    // 达到最大深度，停止递归
    if (depth >= maxDepth) {
      return [];
    }
    
    console.log(`拆解任务: ${goal}, 深度: ${depth}`);
    
    // 构建提示词
    const prompt = `
      请将以下任务拆解为具体的子任务，每个子任务需要有:
      1. 明确的标题
      2. 详细的描述
      3. 估计的完成时间（以小时为单位）
      
      任务: ${goal}
      
      请以JSON数组格式返回，每个元素包含"title", "description", "duration"字段。
      不要添加任何额外的解释或文本。
    `;
    
    try {
      // 调用Deepseek API
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "你是一个任务拆解专家，擅长将复杂任务分解为可执行的子任务。" },
            { role: "user", content: prompt.trim() }
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        this.getApiConfig()
      );
      
      // 解析API响应
      const content = response.data.choices[0].message.content;
      const subtasks = JSON.parse(content);
      
      // 计算子任务的开始时间
      let currentTime = new Date();
      
      // 如果是第一层子任务，从主任务的开始时间计算
      if (depth === 0) {
        const parentTask = await Task.findOne({ id: parentTaskId });
        if (parentTask && parentTask.startTime) {
          currentTime = new Date(parentTask.startTime);
        }
      }
      
      // 保存子任务并可能继续递归拆解
      const savedTasks = [];
      
      for (const subtask of subtasks) {
        const taskId = uuidv4();
        
        // 计算结束时间
        const endTime = new Date(currentTime);
        endTime.setHours(endTime.getHours() + parseFloat(subtask.duration));
        
        // 创建子任务
        const task = new Task({
          id: taskId,
          title: subtask.title,
          description: subtask.description,
          duration: subtask.duration,
          startTime: currentTime.toISOString(),
          endTime: endTime.toISOString(),
          parentId: parentTaskId,
          status: 'pending',
          isMainTask: false
        });
        
        await task.save();
        savedTasks.push(task);
        
        // 更新当前时间为下一个任务的开始时间
        currentTime = endTime;
        
        // 递归拆解子任务（如果不是最后一层）
        if (depth < maxDepth - 1) {
          const childTasks = await this.breakdownTask(
            subtask.title, 
            taskId, 
            depth + 1, 
            maxDepth
          );
          
          // 更新当前任务的子任务列表
          task.subtasks = childTasks.map(t => t.id);
          await task.save();
        }
      }
      
      return savedTasks;
    } catch (error) {
      console.error('Deepseek API调用失败:', error.response?.data || error.message);
      throw new Error('任务拆解失败: ' + (error.response?.data?.error?.message || error.message));
    }
  }
  
  // 生成提醒消息
  static async generateReminder(taskTitle, mode, type, progress = 50, duration = "未知") {
    // 模式描述
    const modeDescriptions = {
      normal: "正式、礼貌的标准提醒语气",
      tech: "简洁、逻辑化的技术型语言，像程序员一样描述",
      playful: "幽默、俏皮、有点挑逗的语气，比较骚气",
      encourage: "积极、激励性的语言，给予用户信心和鼓励"
    };
    
    // 提醒类型描述
    const typeDescriptions = {
      taskStart: "任务开始时的提醒",
      taskReminder: "任务进行中的进度提醒",
      taskOverdue: "任务超时未完成的催促",
      taskCompleted: "任务完成后的祝贺",
      taskSkipped: "任务被跳过的提示"
    };
    
    // 构建提示词
    const prompt = `
      为任务"${taskTitle}"生成一条${typeDescriptions[type]}消息，使用${modeDescriptions[mode]}。
      任务预计时长${duration}，当前进度约${progress}%。
      消息要简短有力，不超过30个字。
      不要添加任何额外的解释或文本，只返回提醒消息。
    `;
    
    try {
      // 调用Deepseek API
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "你是一个提醒消息生成专家，能根据不同场景和语气生成合适的提醒内容。" },
            { role: "user", content: prompt.trim() }
          ],
          temperature: mode === 'playful' ? 0.9 : 0.7,
          max_tokens: 100
        },
        this.getApiConfig()
      );
      
      return response.data.choices[0].message.content.trim();
    } catch (error) {
      console.error('提醒消息生成失败:', error.response?.data || error.message);
      // 返回默认消息
      return `该${typeDescriptions[type].replace('的', '')}了：${taskTitle}`;
    }
  }
}

module.exports = { DeepseekService };
