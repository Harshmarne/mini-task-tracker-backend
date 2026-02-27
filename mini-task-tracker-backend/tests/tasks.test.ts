import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import redisMock from 'redis-mock';
import { app } from '../src/index';
import { Task } from '../src/models/Task';
import * as redisClientModule from '../src/redis/client';

let mongoServer: MongoMemoryServer;

jest.mock('../src/redis/client', () => {
  const client = redisMock.createClient();
  return {
    redisClient: client,
  };
});

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Task.deleteMany({});
  const { redisClient } = redisClientModule as unknown as {
    redisClient: redisMock.RedisClient;
  };
  redisClient.flushall();
});

async function signupAndGetToken(): Promise<string> {
  const res = await request(app).post('/api/auth/signup').send({
    name: 'Task User',
    email: 'task@example.com',
    password: 'password123',
  });

  return res.body.token as string;
}

describe('Task routes', () => {
  it('should create and list tasks for the authenticated user with caching', async () => {
    const token = await signupAndGetToken();

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test task', status: 'pending' });

    expect(createRes.status).toBe(201);

    const listRes1 = await request(app).get('/api/tasks').set('Authorization', `Bearer ${token}`);
    expect(listRes1.status).toBe(200);
    expect(listRes1.body.length).toBe(1);

    const listRes2 = await request(app).get('/api/tasks').set('Authorization', `Bearer ${token}`);
    expect(listRes2.status).toBe(200);
    expect(listRes2.body.length).toBe(1);
  });

  it('should update and delete tasks for the authenticated user', async () => {
    const token = await signupAndGetToken();

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'To update', status: 'pending' });

    const taskId = createRes.body._id as string;

    const updateRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('completed');

    const deleteRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.status).toBe(204);
  });
});

