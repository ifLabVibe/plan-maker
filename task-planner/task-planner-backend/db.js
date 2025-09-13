const mongoose = require('mongoose');

// 初始化数据库连接
exports.initializeDatabase = async () => {
  try {
    // 从环境变量获取数据库连接字符串，默认使用本地MongoDB
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/taskPlanner';
    
    await mongoose.connect(mongoUri, {
      // 针对MongoDB Node.js驱动程序的选项
    });
    
    console.log('数据库连接成功');
    return true;
  } catch (error) {
    console.error('数据库连接失败:', error);
    throw error;
  }
};

// 获取数据库连接状态
exports.getDatabaseStatus = () => {
  return mongoose.connection.readyState;
};
