CREATE DATABASE IF NOT EXISTS taskdb;
USE taskdb;

CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'in-progress', 'completed') DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    due_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO tasks (title, description, status, priority, due_date) VALUES
('Learn Docker', 'Understand Docker containers and orchestration', 'in-progress', 'high', '2024-02-15'),
('Build CRUD App', 'Create three-tier architecture application', 'pending', 'medium', '2024-02-20'),
('Deploy to Production', 'Deploy the application to production server', 'pending', 'low', '2024-03-01');
