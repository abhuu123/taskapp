const db = require('./database');

class Task {
  static async getAll(filters = {}) {
    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.priority) {
      query += ' AND priority = ?';
      params.push(filters.priority);
    }

    query += ' ORDER BY created_at DESC';

    try {
      const [rows] = await db.getPool().execute(query, params);
      return rows;
    } catch (error) {
      console.error('Error in Task.getAll:', error);
      throw new Error('Failed to fetch tasks from database');
    }
  }

  static async getById(id) {
    try {
      const [rows] = await db.getPool().execute('SELECT * FROM tasks WHERE id = ?', [id]);
      return rows[0];
    } catch (error) {
      console.error('Error in Task.getById:', error);
      throw new Error('Failed to fetch task from database');
    }
  }

  static async create(taskData) {
    const { title, description, status, priority, dueDate } = taskData;
    
    try {
      const [result] = await db.getPool().execute(
        'INSERT INTO tasks (title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?)',
        [title, description || '', status || 'pending', priority || 'medium', dueDate || null]
      );
      
      return await this.getById(result.insertId);
    } catch (error) {
      console.error('Error in Task.create:', error);
      throw new Error('Failed to create task in database');
    }
  }

  static async update(id, taskData) {
    const { title, description, status, priority, dueDate } = taskData;
    
    try {
      await db.getPool().execute(
        'UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, due_date = ? WHERE id = ?',
        [title, description, status, priority, dueDate, id]
      );
      
      return await this.getById(id);
    } catch (error) {
      console.error('Error in Task.update:', error);
      throw new Error('Failed to update task in database');
    }
  }

  static async delete(id) {
    try {
      const [result] = await db.getPool().execute('DELETE FROM tasks WHERE id = ?', [id]);
      
      if (result.affectedRows === 0) {
        throw new Error('Task not found');
      }
      
      return true;
    } catch (error) {
      console.error('Error in Task.delete:', error);
      throw new Error('Failed to delete task from database');
    }
  }

  static async getStats() {
    try {
      const [rows] = await db.getPool().execute(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
        FROM tasks
      `);
      
      return rows[0];
    } catch (error) {
      console.error('Error in Task.getStats:', error);
      throw new Error('Failed to fetch task statistics');
    }
  }
}

module.exports = Task;
