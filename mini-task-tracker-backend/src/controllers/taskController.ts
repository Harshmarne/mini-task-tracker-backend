import { Response } from 'express';
import { Task, TaskStatus } from '../models/Task';
import { AuthenticatedRequest } from '../middleware/auth';
import { redisClient } from '../redis/client';

function buildCacheKey(userId: string, status?: string, dueDate?: string): string {
  const statusKey = status || 'all';
  const dueKey = dueDate || 'any';
  return `tasks:user:${userId}:status:${statusKey}:due:${dueKey}`;
}

export async function getTasks(req: AuthenticatedRequest, res: Response): Promise<Response> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { status, dueDate } = req.query as { status?: TaskStatus; dueDate?: string };

    const filter: Record<string, unknown> = { owner: userId };

    if (status) {
      filter.status = status;
    }

    if (dueDate) {
      const date = new Date(dueDate);
      if (!Number.isNaN(date.getTime())) {
        filter.dueDate = { $lte: date };
      }
    }
    const cacheKey = buildCacheKey(userId, status, dueDate);

    const cached = await new Promise<string | null>((resolve) => {
      redisClient.get(cacheKey, (_err, reply) => {
        resolve(reply);
      });
    });

    if (cached) {
      const tasksFromCache = JSON.parse(cached);
      return res.json(tasksFromCache);
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 }).exec();

    void redisClient.setex(cacheKey, 60, JSON.stringify(tasks));

    return res.json(tasks);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Get tasks error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createTask(req: AuthenticatedRequest, res: Response): Promise<Response> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { title, description, status, dueDate } = req.body ?? {};

    if (!title) {
      return res.status(400).json({ message: 'Title is required.' });
    }

    const payload: Partial<InstanceType<typeof Task>> & {
      title: string;
      owner: string;
    } = {
      title,
      owner: userId,
    };

    if (description) {
      (payload as any).description = description;
    }
    if (status) {
      (payload as any).status = status;
    }
    if (dueDate) {
      (payload as any).dueDate = dueDate;
    }

    const task = await Task.create(payload as any);

    const cacheKeyPrefix = `tasks:user:${userId}:`;
    void redisClient.keys(`${cacheKeyPrefix}*`, (_err, keys) => {
      if (keys && keys.length > 0) {
        keys.forEach((key) => {
          redisClient.del(key);
        });
      }
    });

    return res.status(201).json(task);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create task error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response): Promise<Response> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;
    const { title, description, status, dueDate } = req.body ?? {};

    const update: Record<string, unknown> = {};
    if (title !== undefined) update.title = title;
    if (description !== undefined) update.description = description;
    if (status !== undefined) update.status = status;
    if (dueDate !== undefined) update.dueDate = dueDate;

    const task = await Task.findOneAndUpdate({ _id: id, owner: userId }, update, {
      new: true,
      runValidators: true,
    }).exec();

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    const cacheKeyPrefix = `tasks:user:${userId}:`;
    void redisClient.keys(`${cacheKeyPrefix}*`, (_err, keys) => {
      if (keys && keys.length > 0) {
        keys.forEach((key) => {
          redisClient.del(key);
        });
      }
    });

    return res.json(task);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update task error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response): Promise<Response> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;

    const task = await Task.findOneAndDelete({ _id: id, owner: userId }).exec();

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    const cacheKeyPrefix = `tasks:user:${userId}:`;
    void redisClient.keys(`${cacheKeyPrefix}*`, (_err, keys) => {
      if (keys && keys.length > 0) {
        keys.forEach((key) => {
          redisClient.del(key);
        });
      }
    });

    return res.status(204).send();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Delete task error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

