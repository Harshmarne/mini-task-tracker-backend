import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { createTask, deleteTask, getTasks, updateTask } from '../controllers/taskController';

export const tasksRouter = Router();

tasksRouter.use(authMiddleware);

tasksRouter.get('/', getTasks);
tasksRouter.post('/', createTask);
tasksRouter.put('/:id', updateTask);
tasksRouter.delete('/:id', deleteTask);

